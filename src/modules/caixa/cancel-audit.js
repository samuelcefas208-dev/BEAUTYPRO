/* BeautyPro — cancel-audit.js
 * Etapa 3: registo local de eventos sensíveis de cancelamento/governação.
 * Persistência: localStorage por salão (complementa tabela SQL quando existir).
 * Toda acção deixa rasto legível para o proprietário.
 */
(function (global) {
  'use strict';

  var MAX = 200;
  var PREFIX = 'bp_cancel_audit_v1_';

  function salaoKey() {
    try {
      var sid =
        (typeof state !== 'undefined' && state.config && state.config.salaoId) ||
        (typeof getSalaoId === 'function' && getSalaoId()) ||
        'unknown';
      return PREFIX + String(sid);
    } catch (_) {
      return PREFIX + 'unknown';
    }
  }

  function readAll() {
    try {
      var raw = localStorage.getItem(salaoKey());
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeAll(arr) {
    try {
      localStorage.setItem(salaoKey(), JSON.stringify(arr.slice(0, MAX)));
    } catch (_) {}
  }

  /**
   * @param {object} ev
   * @returns {object} event with id/ts
   */
  function append(ev) {
    var list = readAll();
    var row = Object.assign(
      {
        id: 'ca_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        ts: new Date().toISOString(),
      },
      ev || {}
    );
    list.unshift(row);
    writeAll(list);
    try {
      if (typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('bp-cancel-audit', { detail: row }));
      }
    } catch (_) {}
    return row;
  }

  function list(limit) {
    var n = typeof limit === 'number' && limit > 0 ? limit : 50;
    return readAll().slice(0, n);
  }

  /** Notificação in-app + sistema (se permitido) — nunca silenciosa. */
  function notifyOwner(title, body, data) {
    var msg = String(body || title || 'Evento de cancelamento');
    try {
      if (typeof state !== 'undefined') {
        if (!Array.isArray(state.bpAlertas)) state.bpAlertas = [];
        state.bpAlertas.unshift({
          id: 'al_' + Date.now(),
          title: title || 'Cancelamento',
          body: msg,
          ts: new Date().toISOString(),
          data: data || null,
          read: false,
        });
        state.bpAlertas = state.bpAlertas.slice(0, 50);
      }
    } catch (_) {}
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(title || 'BeautyPro', { body: msg, tag: 'bp-cancel' });
      }
    } catch (_) {}
    /* feedback visível na sessão actual */
    try {
      if (typeof entendi === 'function') {
        /* não bloquear com modal em cada cancel — status em banner se existir */
      }
    } catch (_) {}
    return msg;
  }

  global.BPCancelAudit = {
    append: append,
    list: list,
    notifyOwner: notifyOwner,
    readAll: readAll,
  };
})(typeof window !== 'undefined' ? window : this);
