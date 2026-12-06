/**
 * BeautyPro Público — núcleo partilhado (util + router + contrato de status)
 * Etapa 1: fonte única de verdade para estados de pedido e navegação.
 */
(function (global) {
  'use strict';

  function qs(sel, root) {
    return (root || document).querySelector(sel);
  }
  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Contrato canónico de status de pedido (público local). */
  var STATUS = {
    PENDENTE: 'pendente',
    CONFIRMADO: 'confirmado',
    CANCELADO: 'cancelado'
  };

  /** Normaliza legados ('pedido') → canónico. */
  function normalizeStatus(st) {
    var s = String(st || '').toLowerCase().trim();
    if (s === 'pedido' || s === 'pendente' || s === 'enviado') return STATUS.PENDENTE;
    if (s === 'confirmado' || s === 'aceite') return STATUS.CONFIRMADO;
    if (s === 'cancelado' || s === 'recusado') return STATUS.CANCELADO;
    return s || STATUS.PENDENTE;
  }

  function isPedidoPendente(st) {
    return normalizeStatus(st) === STATUS.PENDENTE;
  }

  function statusLabel(st) {
    var s = normalizeStatus(st);
    if (s === STATUS.PENDENTE) return 'Pedido enviado';
    if (s === STATUS.CONFIRMADO) return 'Confirmado';
    if (s === STATUS.CANCELADO) return 'Cancelado';
    return st || '—';
  }

  function formatTimeAgo(iso) {
    if (!iso) return '';
    try {
      var diff = (Date.now() - new Date(iso).getTime()) / 1000;
      if (diff < 60) return 'agora';
      if (diff < 3600) return 'há ' + Math.floor(diff / 60) + ' min';
      if (diff < 86400) return 'há ' + Math.floor(diff / 3600) + 'h';
      if (diff < 172800) return 'Ontem';
      return Math.floor(diff / 86400) + 'd';
    } catch (e) {
      return '';
    }
  }

  function fieldErr(id, msg) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  function showToastSafe(msg, type) {
    if (typeof global.showToast === 'function') {
      try {
        global.showToast(msg, type);
        return;
      } catch (e) {}
    }
    if (type === 'err') console.warn('[BeautyPro Público]', msg);
    else console.info('[BeautyPro Público]', msg);
  }

  function dataApi() {
    return global.BPPublicoData;
  }

  function parseRoute() {
    var h = String(location.hash || '');
    if (h.indexOf('#/publico') !== 0 && h !== '#publico') return null;
    var path = h.replace(/^#\/?publico\/?/, '').replace(/^\//, '');
    if (!path || path === 'explorar') return { name: 'explorar' };
    if (path === 'chat' || path === 'pedidos') return { name: 'chat' };
    var mChat = path.match(/^chat\/([^/]+)\/?$/);
    if (mChat) return { name: 'chat', salaoId: decodeURIComponent(mChat[1]) };
    if (path === 'notificacoes') return { name: 'notificacoes' };
    if (path === 'conta') return { name: 'conta' };
    var mSalao = path.match(/^salao\/([^/]+)\/?$/);
    if (mSalao) return { name: 'salao', id: decodeURIComponent(mSalao[1]) };
    var mAg = path.match(/^agendar\/([^/]+)\/?$/);
    if (mAg) return { name: 'agendar', id: decodeURIComponent(mAg[1]) };
    return { name: 'explorar' };
  }

  function setHash(route) {
    var h = '#/publico/explorar';
    if (route === 'explorar') h = '#/publico/explorar';
    else if (route === 'chat' || route === 'pedidos') h = '#/publico/chat';
    else if (route === 'notificacoes') h = '#/publico/notificacoes';
    else if (route === 'conta') h = '#/publico/conta';
    else if (route && route.name === 'chat') {
      h = route.salaoId
        ? '#/publico/chat/' + encodeURIComponent(route.salaoId)
        : '#/publico/chat';
    } else if (route && route.name === 'salao') {
      h = '#/publico/salao/' + encodeURIComponent(route.id);
    } else if (route && route.name === 'agendar') {
      h = '#/publico/agendar/' + encodeURIComponent(route.id);
    }
    try {
      if (location.hash !== h) location.hash = h;
      else if (typeof global.BPPublicoRouteToView === 'function') global.BPPublicoRouteToView();
    } catch (e) {
      location.hash = h;
    }
  }

  function showView(name) {
    var login = document.getElementById('login-view');
    var app = document.getElementById('app-view');
    var pub = document.getElementById('publico-view');
    document.documentElement.classList.toggle('bp-publico-mode', name === 'publico');
    if (login) {
      login.style.display = name === 'login' ? '' : 'none';
      login.classList.toggle('active', name === 'login');
    }
    if (app) {
      app.style.display = name === 'app' ? '' : 'none';
      if (name !== 'app') app.classList.remove('active');
    }
    if (pub) {
      pub.hidden = name !== 'publico';
      pub.style.display = name === 'publico' ? 'flex' : 'none';
      pub.classList.toggle('active', name === 'publico');
    }
  }

  function goLoginEmpresario() {
    showView('login');
    try {
      if (location.hash && location.hash.indexOf('#/publico') === 0) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    } catch (e) {}
  }

  function goPublicoExplore() {
    setHash('explorar');
  }

  function setPublicMode(name, opts) {
    var pub = document.getElementById('publico-view');
    if (!pub) return;
    var mode = name || 'explorar';
    if (mode === 'salao' || mode === 'agendar') mode = 'explorar';
    if (mode === 'pedidos') mode = 'chat';
    if (mode === 'notificacoes') mode = 'alertas';
    if (mode === 'conta') mode = 'perfil';
    if (mode !== 'explorar' && mode !== 'chat' && mode !== 'alertas' && mode !== 'perfil') {
      mode = 'explorar';
    }
    pub.setAttribute('data-pub-mode', mode);
    opts = opts || {};
    if (mode === 'chat') {
      pub.setAttribute('data-pub-chat', opts.thread ? 'thread' : 'lista');
      if (opts.salaoId) pub.setAttribute('data-pub-salao', String(opts.salaoId));
      else pub.removeAttribute('data-pub-salao');
    } else {
      pub.removeAttribute('data-pub-chat');
      pub.removeAttribute('data-pub-salao');
    }
  }

  function refreshHeaderAvatar() {
    var letterEl = document.getElementById('bp-pub-avatar-letter');
    var imgEl = document.getElementById('bp-pub-avatar-img');
    var data = dataApi();
    if (!data || !data.getPerfilCliente) return;
    data.getPerfilCliente().then(function (p) {
      p = p || {};
      var nome = p.nome || '';
      var foto = p.fotoUrl || '';
      if (letterEl) letterEl.textContent = nome ? nome.charAt(0).toUpperCase() : '?';
      if (imgEl) {
        if (foto) {
          imgEl.src = foto;
          imgEl.hidden = false;
          if (letterEl) letterEl.hidden = true;
        } else {
          imgEl.hidden = true;
          imgEl.removeAttribute('src');
          if (letterEl) letterEl.hidden = false;
        }
      }
    });
  }

  function setNavActive(key) {
    var pub = document.getElementById('publico-view');
    if (!pub) return;
    var tab = key === 'salao' || key === 'agendar' ? 'explorar' : key;
    if (tab === 'pedidos') tab = 'chat';
    setPublicMode(tab === 'notificacoes' ? 'alertas' : tab === 'conta' ? 'perfil' : tab);
    qsa('.bp-pub-nav-item', pub).forEach(function (el) {
      var k = el.getAttribute('data-pub-nav');
      el.classList.toggle('is-active', k === tab);
      el.disabled = false;
    });
    var title = document.getElementById('bp-pub-top-title');
    if (title) {
      var labels = {
        explorar: 'BeautyPro',
        chat: 'Chat',
        notificacoes: 'Notificações',
        conta: 'Conta'
      };
      title.textContent = labels[tab] || 'BeautyPro';
    }
    refreshHeaderAvatar();
  }


  /** Confirmação in-app (substitui window.confirm no circuito público). */
  function confirmAction(message, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var existing = document.getElementById('bp-pub-confirm');
      if (existing) existing.remove();
      var ov = document.createElement('div');
      ov.id = 'bp-pub-confirm';
      ov.className = 'bp-pub-confirm-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.innerHTML =
        '<div class="bp-pub-confirm-sheet">' +
        '<p class="bp-pub-confirm-msg"></p>' +
        '<div class="bp-pub-confirm-actions">' +
        '<button type="button" class="btn btn-secondary bp-pub-confirm-cancel"></button>' +
        '<button type="button" class="btn btn-primary bp-pub-confirm-ok"></button>' +
        '</div></div>';
      ov.querySelector('.bp-pub-confirm-msg').textContent = message || 'Confirmar?';
      ov.querySelector('.bp-pub-confirm-cancel').textContent = opts.cancelLabel || 'Cancelar';
      var okBtn = ov.querySelector('.bp-pub-confirm-ok');
      okBtn.textContent = opts.okLabel || 'Confirmar';
      if (opts.danger) okBtn.classList.add('is-danger');
      function close(val) {
        try { ov.remove(); } catch (e) {}
        resolve(!!val);
      }
      ov.querySelector('.bp-pub-confirm-cancel').onclick = function () { close(false); };
      okBtn.onclick = function () { close(true); };
      ov.addEventListener('click', function (e) {
        if (e.target === ov) close(false);
      });
      document.body.appendChild(ov);
      okBtn.focus();
    });
  }

  global.BPPublicoCore = {
    qs: qs,
    qsa: qsa,
    esc: esc,
    STATUS: STATUS,
    normalizeStatus: normalizeStatus,
    isPedidoPendente: isPedidoPendente,
    statusLabel: statusLabel,
    formatTimeAgo: formatTimeAgo,
    fieldErr: fieldErr,
    showToastSafe: showToastSafe,
    dataApi: dataApi,
    parseRoute: parseRoute,
    setHash: setHash,
    showView: showView,
    goLoginEmpresario: goLoginEmpresario,
    goPublicoExplore: goPublicoExplore,
    setPublicMode: setPublicMode,
    setNavActive: setNavActive,
    refreshHeaderAvatar: refreshHeaderAvatar,
    confirmAction: confirmAction
  };
})(typeof window !== 'undefined' ? window : globalThis);
