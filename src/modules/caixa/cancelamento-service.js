/* BeautyPro — modules/caixa/cancelamento-service.js
 * Etapa 2: orquestra política + escrita local + fila sync.
 * Não valida hash da chave no cliente como fonte de verdade final:
 * se existir Edge verify-cancel-key, usa-a; senão regista tentativa e
 * só o owner/legacy role dentro da política avançam.
 */
(function (global) {
  'use strict';

  function _notify(msg, kind) {
    var el = document.getElementById('cancel-venda-error');
    if (el) {
      el.textContent = msg || '';
      el.hidden = !msg;
      if (msg) {
        el.removeAttribute('hidden');
      } else {
        el.setAttribute('hidden', '');
      }
      return;
    }
    if (typeof bpNotifyFormError === 'function' && kind !== 'ok') {
      bpNotifyFormError(msg);
      return;
    }
    if (typeof toast === 'function') toast(msg, kind === 'ok' ? 'success' : 'warning');
  }

  function readActor() {
    var cfg = typeof state !== 'undefined' && state.config ? state.config : {};
    var caps = cfg.cancelCaps || {};
    var schemaCaps =
      cfg.cancelSchemaReady === true ||
      caps.schemaReady === true ||
      !!(caps.cancel_executar != null || caps.cancel_solicitar != null);
    return {
      userId: cfg.userId || cfg.user_id || null,
      role: cfg.userRole || cfg.role || null,
      is_owner: !!(cfg.isOwner || cfg.is_owner),
      cancel_solicitar: !!caps.cancel_solicitar,
      cancel_aprovar: !!caps.cancel_aprovar,
      cancel_executar: !!caps.cancel_executar,
      schemaCaps: schemaCaps,
    };
  }

  function readSalonFlags() {
    var cfg = typeof state !== 'undefined' && state.config ? state.config : {};
    return {
      cancelamentos_suspensos: !!cfg.cancelamentos_suspensos,
    };
  }

  function isOnline() {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    } catch (_) {}
    return true;
  }

  /**
   * @returns {Promise<boolean>}
   */
  async function executeCancelVenda(movimentoId, motivo, chave) {
    var P = global.BPCancelPolicy;
    if (!P || typeof P.evaluateCancelPolicy !== 'function') {
      _notify('Política de cancelamento indisponível. Recarregue a aplicação.', 'error');
      return false;
    }
    if (!movimentoId || typeof state === 'undefined') return false;

    var mov = (state.movimentos || []).find(function (m) {
      return m.id === movimentoId;
    });
    var actor = readActor();
    var decision = P.evaluateCancelPolicy({
      mov: mov,
      actor: actor,
      salon: readSalonFlags(),
      online: isOnline(),
      motivo: motivo,
      chave: chave,
      now: new Date(),
    });

    if (!decision.ok) {
      try {
        if (global.BPCancelAudit && typeof global.BPCancelAudit.append === 'function') {
          global.BPCancelAudit.append({
            type: 'cancelamento_bloqueado',
            movimento_id: movimentoId,
            code: decision.code,
            message: decision.message,
            actor_user_id: actor.userId,
            actor_role: actor.role,
          });
        }
      } catch (_) {}
      _notify(decision.message || 'Não é possível cancelar.', 'error');
      return false;
    }

    // Chave: se exigida, tentar Edge; sem Edge, owner já passou; legacy com chave não vazia segue com audit local
    if (decision.requireKey && String(chave || '').trim()) {
      var verified = await verifyCancelKeyRemote(String(chave).trim());
      if (verified === false) {
        _notify('Chave de cancelamento inválida ou revogada.', 'error');
        return false;
      }
      // verified === null → Edge ausente; política legacy/owner já filtrada
    }

    // Escrita: reutiliza motor canónico se já existir após patch
    if (typeof global.__bpCancelVendaCore === 'function') {
      var doneCore = await global.__bpCancelVendaCore(movimentoId, motivo, {
        policyCode: decision.code,
        ageMinutes: decision.ageMinutes,
        actorUserId: actor.userId,
      });
      if (doneCore) {
        try {
          if (global.BPCancelAudit && typeof global.BPCancelAudit.append === 'function') {
            var row = global.BPCancelAudit.append({
              type: 'venda_cancelada',
              movimento_id: movimentoId,
              motivo: String(motivo || '').slice(0, 500),
              policy: decision.code,
              age_min: decision.ageMinutes,
              actor_user_id: actor.userId,
              actor_role: actor.role,
              cliente: mov && mov.cliente,
              valor: mov && mov.valor,
              descricao: mov && mov.descricao,
            });
            global.BPCancelAudit.notifyOwner(
              'Venda cancelada',
              (mov && mov.descricao ? mov.descricao + ' · ' : '') +
                'Motivo: ' +
                String(motivo || '').slice(0, 120),
              row
            );
          }
        } catch (_) {}
      }
      return doneCore;
    }
    if (typeof global.cancelarVenda === 'function') {
      var doneLegacy = await global.cancelarVenda(movimentoId, motivo);
      if (doneLegacy && global.BPCancelAudit) {
        try {
          global.BPCancelAudit.append({
            type: 'venda_cancelada',
            movimento_id: movimentoId,
            motivo: String(motivo || '').slice(0, 500),
            policy: decision.code,
            actor_user_id: actor.userId,
          });
        } catch (_) {}
      }
      return doneLegacy;
    }
    _notify('Operação de cancelamento indisponível.', 'error');
    return false;
  }

  /**
   * @returns {Promise<boolean|null>} true ok, false invalid, null unavailable
   */
  async function verifyCancelKeyRemote(chave) {
    try {
      if (typeof supabaseClient === 'undefined' || !supabaseClient) return null;
      var url =
        (typeof global.VERIFY_CANCEL_KEY_URL === 'string' && global.VERIFY_CANCEL_KEY_URL) ||
        (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL + '/functions/v1/verify-cancel-key' : '');
      if (!url) return null;
      var session = null;
      try {
        var s = await supabaseClient.auth.getSession();
        session = s && s.data && s.data.session;
      } catch (_) {}
      if (!session || !session.access_token) return null;
      var res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session.access_token,
          apikey: typeof SUPABASE_ANON_KEY !== 'undefined' ? SUPABASE_ANON_KEY : '',
        },
        body: JSON.stringify({ chave: chave }),
      });
      if (res.status === 404) return null;
      if (!res.ok) return false;
      var body = await res.json().catch(function () {
        return {};
      });
      return !!(body && body.ok);
    } catch (_) {
      return null;
    }
  }

  global.BPCancelService = {
    executeCancelVenda: executeCancelVenda,
    readActor: readActor,
    evaluatePreview: function (mov, motivo, chave) {
      var P = global.BPCancelPolicy;
      if (!P) return { ok: false, message: 'Política indisponível.' };
      return P.evaluateCancelPolicy({
        mov: mov,
        actor: readActor(),
        salon: readSalonFlags(),
        online: isOnline(),
        motivo: motivo,
        chave: chave,
        now: new Date(),
      });
    },
  };

  var _cancelTargetId = null;

  function openCancelarVendaModal(mov) {
    _cancelTargetId = mov && mov.id ? mov.id : null;
    var modal = document.getElementById('modal-cancelar-venda');
    if (!modal || !_cancelTargetId) return;
    var resumo = document.getElementById('cancelar-venda-resumo');
    if (resumo) {
      var val = mov.valor != null ? mov.valor : '';
      resumo.textContent =
        (mov.descricao || 'Venda') +
        (mov.cliente ? ' · ' + mov.cliente : '') +
        (val !== '' ? ' · ' + val + ' Kz' : '');
    }
    var motivo = document.getElementById('cancel-venda-motivo');
    var chave = document.getElementById('cancel-venda-chave');
    var chaveWrap = document.getElementById('cancel-venda-chave-wrap');
    var err = document.getElementById('cancel-venda-error');
    if (motivo) motivo.value = '';
    if (chave) chave.value = '';
    if (err) {
      err.textContent = '';
      err.hidden = true;
    }
    var preview = global.BPCancelService.evaluatePreview(mov, 'x', '');
    if (chaveWrap) {
      var need =
        preview &&
        (preview.requireKey || preview.code === 'NEED_KEY' || preview.code === 'NEED_APPROVAL' ||
          (preview.withinWindow === false && !readActor().isOwner && !readActor().is_owner));
      /* mostrar chave se fora da janela e não owner */
      var ageNeed = preview && preview.withinWindow === false && !(readActor().isOwner || readActor().is_owner);
      chaveWrap.hidden = !ageNeed;
    }
    try { modal.removeAttribute('hidden'); } catch (_) {}
    modal.hidden = false;
    modal.classList.add('active');
    modal.classList.add('bp-caixa-fs--stack');
    try {
      /* Acima do detalhe da venda: não fechar o detalhe ainda — só empilhar */
      if (typeof openModal === 'function') openModal('modal-cancelar-venda');
      modal.style.zIndex = '2400';
      modal.style.display = 'flex';
    } catch (_) {}
  }

  function closeCancelarVendaModal() {
    var modal = document.getElementById('modal-cancelar-venda');
    if (modal) {
      try {
        if (typeof closeModal === 'function') closeModal('modal-cancelar-venda');
      } catch (_) {}
      modal.hidden = true;
      try { modal.setAttribute('hidden', ''); } catch (_) {}
      modal.classList.remove('active');
      modal.classList.remove('open');
      modal.style.display = 'none';
      modal.style.zIndex = '';
    }
    _cancelTargetId = null;
  }

  function wireCancelModal() {
    var back = document.getElementById('modal-cancelar-venda-back');
    var conf = document.getElementById('modal-cancelar-venda-confirm');
    if (back && !back.dataset.bpCancelWire) {
      back.dataset.bpCancelWire = '1';
      back.addEventListener('click', function () {
        closeCancelarVendaModal();
      });
    }
    var dismiss = document.getElementById('modal-cancelar-venda-dismiss');
    if (dismiss && !dismiss.dataset.bpCancelWire) {
      dismiss.dataset.bpCancelWire = '1';
      dismiss.addEventListener('click', function () {
        closeCancelarVendaModal();
      });
    }
    if (conf && !conf.dataset.bpCancelWire) {
      conf.dataset.bpCancelWire = '1';
      conf.addEventListener('click', async function () {
        var motivo = (document.getElementById('cancel-venda-motivo') || {}).value || '';
        var chave = (document.getElementById('cancel-venda-chave') || {}).value || '';
        var errMotivo = document.getElementById('err-cancel-venda-motivo');
        if (errMotivo) {
          errMotivo.textContent = '';
          errMotivo.hidden = true;
        }
        if (!String(motivo).trim()) {
          if (errMotivo) {
            errMotivo.textContent = 'Indique o motivo do cancelamento.';
            errMotivo.hidden = false;
          }
          return;
        }
        conf.disabled = true;
        try {
          var ok = await executeCancelVenda(_cancelTargetId, motivo, chave);
          if (ok) {
            closeCancelarVendaModal();
            try {
              if (typeof closeModal === 'function') closeModal('modal-detalhe-venda');
            } catch (_) {}
            var okEl = document.getElementById('cancel-venda-error');
            if (typeof toast === 'function') {
              toast('Venda cancelada. O registo e o estorno ficaram no histórico.', 'success');
            }
          }
        } finally {
          conf.disabled = false;
        }
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', wireCancelModal);
    } else {
      try {
        wireCancelModal();
      } catch (_) {}
    }
  }

  global.openCancelarVendaModal = openCancelarVendaModal;
  global.closeCancelarVendaModal = closeCancelarVendaModal;

})(typeof window !== 'undefined' ? window : this);
