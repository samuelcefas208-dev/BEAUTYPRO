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

  function mountChat(main, data, salaoId) {
    setNavActive('chat');
    setPublicMode('chat', { thread: !!salaoId, salaoId: salaoId || '' });
    main.innerHTML =
      '<div class="bp-pub-main-inner bp-pub-chat"><p class="bp-pub-muted">A carregar…</p></div>';

    Promise.all([
      data.listPedidos(),
      data.listSaloesPublicos({}),
      data.getPerfilCliente ? data.getPerfilCliente() : Promise.resolve({})
    ]).then(function (pair) {
      var pedidos = pair[0] || [];
      var saloes = pair[1] || [];
      var bySalao = {};
      saloes.forEach(function (s) {
        bySalao[s.id] = s;
      });
      pedidos.forEach(function (p) {
        if (!bySalao[p.salaoId]) {
          bySalao[p.salaoId] = {
            id: p.salaoId,
            nome: p.salaoNome || 'Salão',
            zona: ''
          };
        }
      });

      function pendingCount(id) {
        return pedidos.filter(function (p) {
          return p.salaoId === id && isPedidoPendente(p.status);
        }).length;
      }

      /* —— Thread (Gestão de Pedido) —— */
      if (salaoId) {
        var salao = bySalao[salaoId] || { id: salaoId, nome: 'Salão' };
        var nome = salao.nome || 'Salão';
        var initial = (nome.charAt(0) || '?').toUpperCase();
        var rows = pedidos.filter(function (p) { return p.salaoId === salaoId; });

        // Pega o pedido mais recente
        var currentPedido = rows[0];

        var backSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';

        var headerHtml =
          '<div class="pub-thread-header">' +
          '<button type="button" class="pub-thread-back" data-go="chat">' + backSvg + '</button>' +
          '<div class="pub-thread-avatar">' + esc(initial) + '</div>' +
          '<div class="bp-pub-flex1">' +
          '<div class="text-title">' + esc(nome) + '</div>' +
          '<div class="text-caption bp-pub-muted-text">' + esc(salao.zona || '') + '</div>' +
          '</div></div>';

        var contentHtml = '';

        if (!currentPedido) {
          contentHtml =
            '<div class="bp-pub-empty-block">' +
            '<p class="text-body bp-pub-empty-lead">Ainda não tem pedidos neste salão.</p>' +
            '<button type="button" class="btn btn-primary btn-block" data-go-salao="' + esc(salaoId) + '" class="bp-pub-cta-narrow">Ver Salão e Agendar</button>' +
            '</div>';
        } else {
          var st = currentPedido.status;
          var stLabel = st === 'pendente' ? 'Aguarda Confirmação' : st === 'confirmado' ? 'Confirmado' : st === 'cancelado' ? 'Cancelado' : st;
          var stClass = 'status-' + st;

          contentHtml =
            '<div class="bp-pub-pad">' +

            '<div class="pub-status-badge ' + stClass + '">' +
            '<span class="pub-status-dot"></span>' + stLabel +
            '</div>' +

            '<div class="pub-ticket">' +
            '<div class="pub-ticket-head">' +
            '<div>' +
            '<div class="text-label" class="pub-field-label pub-label-gold">Serviço</div>' +
            '<div class="text-title">' + esc(currentPedido.servicoNome) + '</div>' +
            '<div class="text-caption" class="text-caption bp-pub-muted-text bp-pub-mt-xs">' + esc(currentPedido.profissionalNome || 'Qualquer profissional') + '</div>' +
            '</div>' +
            '<div class="text-right">' +
            '<div class="text-label pub-field-label">Preço</div>' +
            '<div class="text-title pub-price">' + esc(data.formatPreco(currentPedido.servicoPreco)) + '</div>' +
            '</div></div>' +

            '<div class="pub-ticket-foot">' +
            '<div>' +
            '<div class="text-label pub-field-label">Data</div>' +
            '<div class="text-body bp-pub-strong">' + esc(currentPedido.data) + '</div>' +
            '</div>' +
            '<div>' +
            '<div class="text-label pub-field-label">Hora</div>' +
            '<div class="text-body bp-pub-strong">' + esc(String(currentPedido.hora).slice(0,5)) + '</div>' +
            '</div>' +
            '</div></div>' +

            (st !== 'cancelado' ?
              '<div class="pub-ticket-actions">' +
              '<button type="button" class="btn btn-secondary bp-pub-flex1" data-edit-pedido="' + esc(currentPedido.id) + '">Editar</button>' +
              '<button type="button" class="btn btn-secondary bp-pub-flex1 bp-pub-btn-danger-outline" data-cancel-pedido="' + esc(currentPedido.id) + '">Cancelar</button>' +
              '</div>'
            : '') +

            '<h3 class="text-label bp-pub-section-label">Avisos do Salão</h3>' +
            '<div class="pub-alert-box">' +
            '<p class="text-body-sm bp-pub-alert-copy">Ainda não existem mensagens do salão para este pedido. O salão entrará em contacto via SMS se houver alterações.</p>' +
            '</div>' +

            '</div>';
        }

        main.innerHTML =
          '<div class="bp-pub-main-inner bp-pub-thread-page">' +
          headerHtml + contentHtml + '</div>';

        main.onclick = function (e) {
          if (e.target.closest && e.target.closest('[data-go="chat"]')) { setHash('chat'); return; }

          if (e.target.closest && e.target.closest('[data-edit-pedido]')) {
            setHash({ name: 'agendar', id: salaoId });
            return;
          }

          if (e.target.closest && e.target.closest('[data-cancel-pedido]')) {
            var pedId = e.target.closest('[data-cancel-pedido]').getAttribute('data-cancel-pedido');

            // Modal de confirmação nativo do sistema (ou fallback simples)
            C.confirmAction("Tem a certeza que deseja cancelar este pedido?", {
              okLabel: "Cancelar pedido",
              cancelLabel: "Manter",
              danger: true
            }).then(function (ok) {
              if (!ok) return;
              data.cancelPedido(pedId).then(function (res) {
                if (res.ok) {
                  showToastSafe("Pedido cancelado.", "success");
                  mountChat(main, data, salaoId);
                } else {
                  showToastSafe(res.message || "Não foi possível cancelar.", "err");
                }
              });
            });
            return;
          }

          if (e.target.closest && e.target.closest('[data-go-salao]')) {
            setHash({ name: 'salao', id: e.target.closest('[data-go-salao]').getAttribute('data-go-salao') });
            return;
          }
        };

        var _fd = global.BPPublicoMounts.fillDesktopChrome; if (_fd) _fd(data, { salaoId: salaoId, mode: "chat" });
        return;
      }

      /* —— Lista de conversas (WhatsApp) —— */
      var ids = {};
      pedidos.forEach(function (p) {
        ids[p.salaoId] = true;
      });
      var threads = Object.keys(ids)
        .map(function (id) {
          var s = bySalao[id] || { id: id, nome: 'Salão' };
          var ps = pedidos.filter(function (p) {
            return p.salaoId === id;
          });
          var last = ps[0];
          var pend = pendingCount(id);
          return {
            id: id,
            nome: s.nome,
            fotoUrl: s.fotoUrl || '',
            preview: last
              ? statusLabel(last.status) + ' · ' + (last.servicoNome || '')
              : 'Conversa',
            time: last ? String(last.data || '') : '',
            pend: pend
          };
        })
        .sort(function (a, b) {
          return (b.pend || 0) - (a.pend || 0);
        });

      if (!threads.length) {
        main.innerHTML =
          '<div class="bp-pub-main-inner bp-pub-chat-lista">' +
          '<header class="bp-pub-page-head">' +
          '<h1 class="bp-pub-tab-title">Conversas</h1>' +
          '<p class="text-body-sm bp-pub-tab-sub">Ainda não há conversas</p>' +
          '</header>' +
          '<p class="pub-chat-list-hint">Explore salões e contacte para os pedidos e mensagens aparecerem aqui.</p>' +
          '<button type="button" class="bp-pub-cta-pri" data-go="explorar">Explorar salões</button>' +
          '</div>';
        main.onclick = function (e) {
          if (e.target.closest && e.target.closest('[data-go="explorar"]')) {
            setHash('explorar');
          }
        };
        var _fd = global.BPPublicoMounts.fillDesktopChrome; if (_fd) _fd(data, { mode: "chat" });
        return;
      }

      main.innerHTML =
        '<div class="bp-pub-main-inner bp-pub-chat-lista">' +
        '<header class="bp-pub-page-head">' +
        '<h1 class="bp-pub-tab-title">Conversas</h1>' +
        '<p class="text-body-sm bp-pub-tab-sub">Os seus pedidos e mensagens</p>' +
        '</header>' +
        '<div class="pub-chat-list">' +
        threads
          .map(function (t) {
            var ini = esc((t.nome || '?').charAt(0).toUpperCase());
            return (
              '<button type="button" class="pub-chat-row" data-open-chat="' +
              esc(t.id) +
              '">' +
              '<span class="pub-chat-row-av">' +
              (t.fotoUrl
                ? '<img src="' + esc(t.fotoUrl) + '" alt="" />'
                : ini) +
              '</span>' +
              '<span class="pub-chat-row-mid">' +
              '<span class="pub-chat-row-top">' +
              '<span class="pub-chat-row-name">' +
              esc(t.nome) +
              '</span>' +
              '<span class="pub-chat-row-time">' +
              esc(t.time) +
              '</span></span>' +
              '<span class="pub-chat-row-preview">' +
              esc(t.preview) +
              '</span></span>' +
              (t.pend
                ? '<span class="pub-chat-badge">' + t.pend + '</span>'
                : '') +
              '</button>'
            );
          })
          .join('') +
        '</div></div>';

      main.onclick = function (e) {
        var c = e.target.closest && e.target.closest('[data-open-chat]');
        if (c) setHash({ name: 'chat', salaoId: c.getAttribute('data-open-chat') });
      };
      var _fd = global.BPPublicoMounts.fillDesktopChrome; if (_fd) _fd(data, { mode: "chat" });
    });
  }




  global.BPPublicoMounts.chat = mountChat;
  global.BPPublicoMounts.pedidos = function (main, data) { mountChat(main, data, null); };
})(typeof window !== 'undefined' ? window : globalThis);
