/**
 * BeautyPro — política pura de cancelamento de vendas (Etapa 2).
 * Sem DOM, sem Supabase, sem state global.
 * Testável com Vitest. Runtime browser espelha via cancelamento-policy.js.
 */
export const CANCEL_WINDOW_MS = 15 * 60 * 1000;

export const CANCEL_STATUS = Object.freeze({
  cancelado: true,
  cancelada: true,
  anulado: true,
  anulada: true,
});

/**
 * @param {object|null} mov
 * @returns {boolean}
 */
export function isVendaCancelada(mov) {
  if (!mov) return false;
  const s = String(mov.status || mov.estado || '')
    .toLowerCase()
    .trim();
  return !!CANCEL_STATUS[s];
}

/**
 * Instantâneo da venda para idade. Preferência: created_at → updated_at → data+hora → data.
 * @param {object} mov
 * @returns {Date|null}
 */
export function vendaInstant(mov) {
  if (!mov || typeof mov !== 'object') return null;
  const tryParse = (v) => {
    if (v == null || v === '') return null;
    if (v instanceof Date && !isNaN(v.getTime())) return v;
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  };
  let d = tryParse(mov.created_at);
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

/**
 * @param {object} mov
 * @param {Date} [now]
 * @returns {number} minutos (Infinity se desconhecido)
 */
export function vendaAgeMinutes(mov, now = new Date()) {
  const inst = vendaInstant(mov);
  if (!inst) return Number.POSITIVE_INFINITY;
  const ms = now.getTime() - inst.getTime();
  if (!isFinite(ms) || ms < 0) return 0;
  return ms / 60000;
}

/**
 * Actor de runtime normalizado.
 * @param {object} raw
 */
export function normalizeActor(raw) {
  const a = raw && typeof raw === 'object' ? raw : {};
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

/**
 * Avalia se o cancelamento pode avançar (antes da escrita).
 * Não valida hash da chave (servidor/Edge); só se a chave é exigida e foi fornecida.
 *
 * @param {object} input
 * @returns {{ ok: boolean, code: string, message: string, requireKey: boolean, requireApproval: boolean, ageMinutes: number, withinWindow: boolean }}
 */
export function evaluateCancelPolicy(input) {
  const mov = input && input.mov;
  const actor = normalizeActor(input && input.actor);
  const online = input && input.online !== false;
  const now = (input && input.now) instanceof Date ? input.now : new Date();
  const motivo = String((input && input.motivo) || '').trim();
  const chave = String((input && input.chave) || '').trim();
  const suspenso = !!(input && input.salon && input.salon.cancelamentos_suspensos);
  const approvalGranted = !!(input && input.approvalGranted);

  const deny = (code, message, extra) =>
    Object.assign(
      {
        ok: false,
        code,
        message,
        requireKey: false,
        requireApproval: false,
        ageMinutes: 0,
        withinWindow: false,
      },
      extra || {},
    );

  if (!mov || mov.tipo !== 'venda') {
    return deny('NO_SALE', 'Venda não encontrada.');
  }
  if (isVendaCancelada(mov)) {
    return deny('ALREADY', 'Esta venda já está cancelada.');
  }

  const ageMinutes = vendaAgeMinutes(mov, now);
  const withinWindow = ageMinutes <= 15;
  const baseMeta = { ageMinutes, withinWindow };

  if (suspenso && !actor.isOwner) {
    return deny(
      'SUSPENDED',
      'Os cancelamentos estão suspensos pelo proprietário. Só o proprietário pode intervir.',
      baseMeta,
    );
  }

  if (!online) {
    return deny(
      'OFFLINE',
      'Sem ligação. O cancelamento de uma venda só se conclui com rede para validar permissões.',
      baseMeta,
    );
  }

  if (!motivo) {
    return deny('NEED_MOTIVO', 'Indique o motivo do cancelamento.', baseMeta);
  }

  // Proprietário: pode executar (v1) sem chave de colaborador
  if (actor.isOwner) {
    return Object.assign(
      {
        ok: true,
        code: 'OK_OWNER',
        message: '',
        requireKey: false,
        requireApproval: false,
      },
      baseMeta,
    );
  }

  // Schema de capacidades presente: regra estrita (não por cargo)
  if (actor.schemaCaps) {
    if (!actor.cancelExecutar && !actor.cancelSolicitar) {
      return deny(
        'FORBIDDEN',
        'Não tem autorização para cancelar vendas. Peça ao proprietário em Acessos → Cancelamentos.',
        baseMeta,
      );
    }
    if (!withinWindow) {
      // Opção B: >15 min exige aprovador com cancel_aprovar (pode ser o próprio se tiver)
      const canApprove = actor.cancelAprovar;
      if (!canApprove && !approvalGranted) {
        return deny(
          'NEED_APPROVAL',
          'Esta venda tem mais de 15 minutos. É necessária aprovação de quem o proprietário autorizou a aprovar cancelamentos.',
          Object.assign({ requireApproval: true, requireKey: true }, baseMeta),
        );
      }
      if (!chave) {
        return deny(
          'NEED_KEY',
          'Introduza a chave de cancelamento atribuída a quem aprova.',
          Object.assign({ requireKey: true, requireApproval: true }, baseMeta),
        );
      }
    } else {
      // ≤15 min: quem tem executar pode; chave opcional na v1 dentro da janela se só executar
      if (!actor.cancelExecutar) {
        return deny(
          'FORBIDDEN',
          'Não tem autorização para executar cancelamentos neste período.',
          baseMeta,
        );
      }
    }
    return Object.assign(
      {
        ok: true,
        code: withinWindow ? 'OK_WINDOW' : 'OK_APPROVED',
        message: '',
        requireKey: !withinWindow,
        requireApproval: !withinWindow,
      },
      baseMeta,
    );
  }

  // Transição legada (sem colunas cancel_*): admin/gerente apenas — documentado como temporário
  const role = actor.role;
  if (role === 'admin' || role === 'gerente') {
    if (!withinWindow && !chave) {
      return deny(
        'NEED_KEY',
        'Venda com mais de 15 minutos: introduza a chave de cancelamento (ou conclua a configuração em Acessos).',
        Object.assign({ requireKey: true }, baseMeta),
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
      baseMeta,
    );
  }

  return deny(
    'FORBIDDEN',
    'Não tem autorização para cancelar vendas.',
    baseMeta,
  );
}

/**
 * Constrói movimento de reversão (não apaga a venda).
 * @param {object} mov venda original
 * @param {object} opts { id, motivo, actorUserId, at }
 */
export function buildReversalMovement(mov, opts) {
  const o = opts || {};
  const id = o.id;
  if (!mov || !id) return null;
  const valor = Math.abs(Number(mov.valor) || 0);
  const at = o.at || new Date().toISOString();
  const data =
    typeof o.data === 'string'
      ? o.data
      : at.slice(0, 10);
  return {
    id,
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
    pagamentos: Array.isArray(mov.pagamentos) ? mov.pagamentos.map(function (p) { return Object.assign({}, p); }) : undefined,
    metodo_pagamento: mov.metodo_pagamento || mov.pagamento || null,
    created_at: at,
    updated_at: at,
    salao_id: mov.salao_id || null,
  };
}
