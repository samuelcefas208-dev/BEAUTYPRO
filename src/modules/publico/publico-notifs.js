/**
 * BeautyPro — circuito público (cliente)
 * Módulo gerado na Etapa 1: modularização do shell monolítico.
 * Não alterar comportamento observável; apenas fronteiras de ficheiro + contrato de status.
 */
(function (global) {
  'use strict';
  var C = global.BPPublicoCore;
  if (!C) {
    console.error('[BeautyPro Público] BPPublicoCore em falta. Carregue publico-core.js antes.');
    return;
  }
  var qs = C.qs, qsa = C.qsa, esc = C.esc;
  var setHash = C.setHash, setNavActive = C.setNavActive, setPublicMode = C.setPublicMode;
  var dataApi = C.dataApi, statusLabel = C.statusLabel, formatTimeAgo = C.formatTimeAgo;
  var fieldErr = C.fieldErr, showToastSafe = C.showToastSafe;
  var isPedidoPendente = C.isPedidoPendente;
  global.BPPublicoMounts = global.BPPublicoMounts || {};

  function mountNotificacoes(main, data) {
    setNavActive('notificacoes');

    if (!data || typeof data.getNotifs !== 'function') {
      main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center bp-pub-pad-lg text-center bp-pub-err">Erro: função de notificações não carregada. Faz Ctrl+Shift+R.</p></div>';
      return;
    }

    main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center bp-pub-pad-lg text-center">A carregar…</p></div>';

    data.getNotifs().then(function (notifs) {
      if (!Array.isArray(notifs)) notifs = [];

      if (!notifs.length) {
        main.innerHTML =
          '<div class="bp-pub-main-inner bp-pub-pad">' +
          '<header class="bp-pub-page-head">' +
          '<h1 class="bp-pub-tab-title">Notificações</h1>' +
          '<p class="text-body-sm bp-pub-tab-sub">Tudo em dia</p>' +
          '</header>' +
          '<div class="bp-pub-empty-card">' +
          '<div class="bp-pub-empty-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></div>' +
          '<h2 class="text-title bp-pub-mb-sm">Tudo em dia</h2>' +
          '<p class="text-body-sm bp-pub-empty-lead">Os alertas de pedidos e atualizações aparecem aqui.</p>' +
          '<button type="button" class="btn btn-primary btn-block" data-go="explorar" class="bp-pub-cta-narrow">Explorar Salões</button>' +
          '</div></div>';
        main.onclick = function (e) {
          if (e.target.closest && e.target.closest('[data-go="explorar"]')) setHash('explorar');
        };
        return;
      }

      var unreadCount = notifs.filter(function (n) { return !n.read; }).length;

      var notesHtml = notifs.map(function (n) {
        var iconSvg, iconClass;
        if (n.tipo === 'cancelado') { iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'; iconClass = 'status-cancelado'; }
        else if (n.tipo === 'pedido') { iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>'; iconClass = 'status-pendente'; }
        else { iconSvg = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'; iconClass = 'status-confirmado'; }

        var timeAgo = formatTimeAgo(n.createdAt);
        var unreadDot = !n.read ? '<span class="pub-notif-dot"></span>' : '';

        return (
          '<div class="pub-notif-card' + (!n.read ? ' is-unread' : '') + '" data-notif-id="' + esc(n.id) + '" data-salao-id="' + esc(n.salaoId) + '">' +
          '<div class="pub-notif-icon ' + iconClass + '">' + iconSvg + '</div>' +
          '<div class="pub-notif-content">' +
          '<div class="pub-notif-top">' +
          '<span class="text-body bp-pub-strong">' + esc(n.titulo) + unreadDot + '</span>' +
          '<span class="text-caption bp-pub-time">' + esc(timeAgo) + '</span>' +
          '</div>' +
          '<div class="text-body-sm bp-pub-muted-text">' + esc(n.corpo) + '</div>' +
          '</div></div>'
        );
      }).join('');

      main.innerHTML =
        '<div class="bp-pub-main-inner bp-pub-pad">' +
        '<header class="bp-pub-page-head bp-pub-page-head-row">' +
        '<div>' +
        '<h1 class="bp-pub-tab-title">Notificações</h1>' +
        '<p class="text-body-sm bp-pub-tab-sub">' + (unreadCount > 0 ? unreadCount + ' nova' + (unreadCount > 1 ? 's' : '') : 'Tudo lido') + '</p>' +
        '</div>' +
        (unreadCount > 0 ? '<button type="button" class="btn btn-secondary" data-mark-all class="bp-pub-btn-sm">Marcar lidas</button>' : '') +
        '</header>' +
        '<div class="pub-notif-list">' + notesHtml + '</div>' +
        '</div>';

      main.onclick = function (e) {
        if (e.target.closest && e.target.closest('[data-mark-all]')) {
          data.markAllNotifsRead().then(function() { mountNotificacoes(main, data); });
          return;
        }
        var card = e.target.closest && e.target.closest('[data-notif-id]');
        if (card) {
          var notifId = card.getAttribute('data-notif-id');
          var salaoId = card.getAttribute('data-salao-id');
          data.markNotifRead(notifId).then(function() {
            if (salaoId) setHash({ name: 'chat', salaoId: salaoId });
            else mountNotificacoes(main, data);
          });
        }
      };
    }).catch(function (err) {
      console.error("[BeautyPro] getNotifs error:", err);
      main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center bp-pub-pad-lg text-center bp-pub-err">Erro ao carregar notificações. Verifica a consola (F12).</p></div>';
    });
  }


  global.BPPublicoMounts.notificacoes = mountNotificacoes;
})(typeof window !== 'undefined' ? window : globalThis);
