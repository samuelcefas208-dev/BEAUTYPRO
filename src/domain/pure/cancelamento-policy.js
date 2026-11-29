/* BeautyPro — cancelamento-policy.js (browser)
 * Espelho de src/domain/pure/cancelamento-policy.mjs — manter alinhado.
 */
(function (global) {
  'use strict';
  var CANCEL_WINDOW_MS = 15 * 60 * 1000;
  var CANCEL_STATUS = { cancelado: 1, cancelada: 1, anulado: 1, anulada: 1 };

  function isVendaCancelada(mov) {
    if (!mov) return false;
    var s = String(mov.status || mov.estado || '').toLowerCase().trim();
    return !!CANCEL_STATUS[s];
  }

  function vendaInstant(mov) {
    if (!mov || typeof mov !== 'object') return null;
    function tryParse(v) {
      if (v == null || v === '') return null;
      if (v instanceof Date && !isNaN(v.getTime())) return v;
      var d = new Date(v);
      return isNaN(d.getTime()) ? null : d;
    }
    var d = tryParse(mov.created_at);
    if (d) return d;
    d = tryParse(mov.updated_at);
    if (d) return d;
    if (mov.data && mov.hora) {
      d = tryParse(String(mov.data).slice(0, 10) + 'T' + String(mov.hora).slice(0, 8));
      if (d) return d;
    }
    if (mov.data) {
      d = tryParse(String(mov.data).slice(0, 10) + 'T12:00:00');
      if (d) return d;
    }
    return null;
  }

  function vendaAgeMinutes(mov, now) {
    now = now || new Date();
    var inst = vendaInstant(mov);
    if (!inst) return Number.POSITIVE_INFINITY;
    var ms = now.getTime() - inst.getTime();
    if (!isFinite(ms) || ms < 0) return 0;
    return ms / 60000;
  }

  function normalizeActor(raw) {
    var a = raw && typeof raw === 'object' ? raw : {};
    return {
      userId: a.userId || a.user_id || null,
      role: String(a.role || '').toLowerCase() || null,
      isOwner: !!(a.isOwner || a.is_owner),
      cancelSolicitar: !!(a.cancelSolicitar || a.cancel_solicitar),
      cancelAprovar: !!(a.cancelAprovar || a.cancel_aprovar),
      cancelExecutar: !!(a.cancelExecutar || a.cancel_executar),
      schemaCaps: a.schemaCaps !== false && a.schemaCaps !== 0,
    };
  }

  function evaluateCancelPolicy(input) {
    var mov = input && input.mov;
    var actor = normalizeActor(input && input.actor);
    var online = !input || input.online !== false;
    var now = input && input.now instanceof Date ? input.now : new Date();
    var motivo = String((input && input.motivo) || '').trim();
    var chave = String((input && input.chave) || '').trim();
    var suspenso = !!(input && input.salon && input.salon.cancelamentos_suspensos);
    var approvalGranted = !!(input && input.approvalGranted);

    function deny(code, message, extra) {
      var o = {
        ok: false,
        code: code,
        message: message,
        requireKey: false,
        requireApproval: false,
        ageMinutes: 0,
        withinWindow: false,
      };
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      return o;
    }

    if (!mov || mov.tipo !== 'venda') return deny('NO_SALE', 'Venda não encontrada.');
    if (isVendaCancelada(mov)) return deny('ALREADY', 'Esta venda já está cancelada.');

    var ageMinutes = vendaAgeMinutes(mov, now);
    var withinWindow = ageMinutes <= 15;
    var baseMeta = { ageMinutes: ageMinutes, withinWindow: withinWindow };

    if (suspenso && !actor.isOwner) {
      return deny(
        'SUSPENDED',
        'Os cancelamentos estão suspensos pelo proprietário. Só o proprietário pode intervir.',
        baseMeta
      );
    }
    if (!online) {
      return deny(
        'OFFLINE',
        'Sem ligação. O cancelamento de uma venda só se conclui com rede para validar permissões.',
        baseMeta
      );
    }
    if (!motivo) {
      return deny('NEED_MOTIVO', 'Indique o motivo do cancelamento.', baseMeta);
    }

    if (actor.isOwner) {
      return Object.assign(
        { ok: true, code: 'OK_OWNER', message: '', requireKey: false, requireApproval: false },
        baseMeta
      );
    }

    if (actor.schemaCaps) {
      if (!actor.cancelExecutar && !actor.cancelSolicitar) {
        return deny(
          'FORBIDDEN',
          'Não tem autorização para cancelar vendas. Peça ao proprietário em Acessos → Cancelamentos.',
          baseMeta
        );
      }
      if (!withinWindow) {
        var canApprove = actor.cancelAprovar;
        if (!canApprove && !approvalGranted) {
          return deny(
            'NEED_APPROVAL',
            'Esta venda tem mais de 15 minutos. É necessária aprovação de quem o proprietário autorizou a aprovar cancelamentos.',
            Object.assign({ requireApproval: true, requireKey: true }, baseMeta)
          );
        }
        if (!chave) {
          return deny(
            'NEED_KEY',
            'Introduza a chave de cancelamento atribuída a quem aprova.',
            Object.assign({ requireKey: true, requireApproval: true }, baseMeta)
          );
        }
      } else if (!actor.cancelExecutar) {
        return deny(
          'FORBIDDEN',
          'Não tem autorização para executar cancelamentos neste período.',
          baseMeta
        );
      }
      return Object.assign(
        {
          ok: true,
          code: withinWindow ? 'OK_WINDOW' : 'OK_APPROVED',
          message: '',
          requireKey: !withinWindow,
          requireApproval: !withinWindow,
        },
        baseMeta
      );
    }

    var role = actor.role;
    if (role === 'admin' || role === 'gerente') {
      if (!withinWindow && !chave) {
        return deny(
          'NEED_KEY',
          'Venda com mais de 15 minutos: introduza a chave de cancelamento (ou conclua a configuração em Acessos).',
          Object.assign({ requireKey: true }, baseMeta)
        );
      }
      return Object.assign(
        {
          ok: true,
          code: 'OK_LEGACY_ROLE',
          message: '',
          requireKey: !withinWindow,
          requireApproval: false,
        },
        baseMeta
      );
    }
    return deny('FORBIDDEN', 'Não tem autorização para cancelar vendas.', baseMeta);
  }

  function buildReversalMovement(mov, opts) {
    var o = opts || {};
    var id = o.id;
    if (!mov || !id) return null;
    var valor = Math.abs(Number(mov.valor) || 0);
    var at = o.at || new Date().toISOString();
    var data = typeof o.data === 'string' ? o.data : at.slice(0, 10);
    return {
      id: id,
      tipo: 'estorno_venda',
      venda_id: mov.id,
      descricao: 'Estorno de venda' + (mov.descricao ? ' · ' + String(mov.descricao).slice(0, 80) : ''),
      valor: valor,
      sinal: -1,
      cliente: mov.cliente || null,
      cliente_id: mov.cliente_id || null,
      profissional_id: mov.profissional_id || null,
      profissional: mov.profissional || null,
      data: data,
      status: 'activo',
      motivo: o.motivo || '',
      cancelado_por: o.actorUserId || null,
      pagamentos: Array.isArray(mov.pagamentos)
        ? mov.pagamentos.map(function (p) { return Object.assign({}, p); })
        : undefined,
      metodo_pagamento: mov.metodo_pagamento || mov.pagamento || null,
      created_at: at,
      updated_at: at,
      salao_id: mov.salao_id || null,
    };
  }

  global.BPCancelPolicy = {
    CANCEL_WINDOW_MS: CANCEL_WINDOW_MS,
    isVendaCancelada: isVendaCancelada,
    vendaInstant: vendaInstant,
    vendaAgeMinutes: vendaAgeMinutes,
    normalizeActor: normalizeActor,
    evaluateCancelPolicy: evaluateCancelPolicy,
    buildReversalMovement: buildReversalMovement,
  };
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
