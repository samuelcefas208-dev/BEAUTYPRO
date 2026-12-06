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

  function fillDesktopChrome(data, ctx) {
    if (!data) data = dataApi();
    if (!data) return;
    ctx = ctx || {};
    var activeSalao = ctx.salaoId ? String(ctx.salaoId) : '';
    try {
      var pubEl = document.getElementById('publico-view');
      if (pubEl && pubEl.getAttribute('data-pub-salao')) {
        activeSalao = activeSalao || String(pubEl.getAttribute('data-pub-salao'));
      }
    } catch (err) {}

    var chatsEl = document.getElementById('bp-pub-desk-chats');
    var notesEl = document.getElementById('bp-pub-desk-notes');
    var nameEl = document.getElementById('bp-pub-desk-name');
    var avEl = document.getElementById('bp-pub-desk-av');

    data.getPerfilCliente().then(function (p) {
      p = p || {};
      var nome = p.nome || '';
      var foto = p.fotoUrl || '';
      if (nameEl) nameEl.textContent = nome || 'O seu perfil';
      if (avEl) {
        if (foto) {
          avEl.innerHTML = '<img src="' + esc(foto) + '" alt="" />';
        } else {
          avEl.textContent = nome ? nome.charAt(0).toUpperCase() : '?';
        }
      }
    });

    data.listPedidos().then(function (list) {
      list = list || [];
      var bySalao = {};
      list.forEach(function (ped) {
        if (!ped.salaoId) return;
        if (!bySalao[ped.salaoId]) {
          bySalao[ped.salaoId] = {
            salaoId: ped.salaoId,
            nome: ped.salaoNome || 'Salão',
            preview: ped.servicoNome || 'Pedido',
            status: ped.status || '',
            pend: isPedidoPendente(ped.status) ? 1 : 0
          };
        } else if (isPedidoPendente(ped.status)) {
          bySalao[ped.salaoId].pend += 1;
        }
      });
      var threads = Object.keys(bySalao).map(function (k) {
        return bySalao[k];
      });

      if (chatsEl) {
        if (!threads.length) {
          chatsEl.innerHTML =
            '<p class="bp-pub-desk-empty">Ainda sem mensagens. Contacte um salão a partir do Explorar.</p>';
        } else {
          chatsEl.innerHTML = threads
            .map(function (t) {
              var letter = (t.nome || '?').charAt(0).toUpperCase();
              var isAct = activeSalao && activeSalao === String(t.salaoId);
              return (
                '<button type="button" class="bp-pub-desk-chat' +
                (isAct ? ' is-active' : '') +
                '" data-open-desk-chat="' +
                esc(t.salaoId) +
                '" role="listitem"' +
                (isAct ? ' aria-current="true"' : '') +
                '>' +
                '<span class="bp-pub-desk-chat-av">' +
                esc(letter) +
                '</span>' +
                '<span class="bp-pub-desk-chat-mid">' +
                '<span class="bp-pub-desk-chat-name">' +
                esc(t.nome) +
                '</span>' +
                '<span class="bp-pub-desk-chat-prev">' +
                esc(t.preview) +
                (t.pend ? ' · pendente' : '') +
                '</span></span></button>'
              );
            })
            .join('');
        }
      }

      if (notesEl) {
        var notesSrc = list;
        if (activeSalao) {
          notesSrc = list.filter(function (ped) {
            return String(ped.salaoId) !== activeSalao;
          });
        }
        var notes = notesSrc.slice(0, 8).map(function (ped) {
          return {
            salaoId: ped.salaoId,
            titulo:
              isPedidoPendente(ped.status)
                ? 'Pedido enviado'
                : 'Actualização de pedido',
            corpo:
              (ped.salaoNome || 'Salão') +
              ' · ' +
              (ped.servicoNome || '') +
              ' · ' +
              (ped.data || '')
          };
        });
        if (!notes.length) {
          notesEl.innerHTML =
            '<p class="bp-pub-desk-empty">Alertas de pedidos e contactos aparecem aqui.</p>';
        } else {
          notesEl.innerHTML = notes
            .map(function (n) {
              return (
                '<button type="button" class="bp-pub-desk-note" data-open-desk-chat="' +
                esc(n.salaoId || '') +
                '" role="listitem">' +
                '<span class="bp-pub-desk-note-t">' +
                esc(n.titulo) +
                '</span>' +
                '<span class="bp-pub-desk-note-b">' +
                esc(n.corpo) +
                '</span></button>'
              );
            })
            .join('');
        }
      }
    });
  }

  function bindDesktopChromeOnce() {
    var pub = document.getElementById('publico-view');
    if (!pub || pub.dataset.deskBound === '1') return;
    pub.dataset.deskBound = '1';

    pub.addEventListener('click', function (e) {
      var chat = e.target.closest && e.target.closest('[data-open-desk-chat]');
      if (chat) {
        var id = chat.getAttribute('data-open-desk-chat');
        if (id) setHash({ name: 'chat', salaoId: id });
        else setHash('chat');
      }
    });

    var deskQ = document.getElementById('bp-pub-desk-q');
    if (deskQ && deskQ.dataset.bound !== '1') {
      deskQ.dataset.bound = '1';
      var debounce;
      deskQ.addEventListener('input', function () {
        clearTimeout(debounce);
        debounce = setTimeout(function () {
          var route = parseRoute();
          if (!route || route.name !== 'explorar') {
            setHash('explorar');
          }
          var mainQ = document.getElementById('bp-pub-q');
          if (mainQ) {
            mainQ.hidden = false;
            mainQ.value = deskQ.value;
            mainQ.dispatchEvent(new Event('input', { bubbles: true }));
          } else {
            /* explore ainda não montou — guarda e mountExplore lê location */
            try {
              sessionStorage.setItem('bp_pub_desk_q', deskQ.value);
            } catch (err) {}
            if (!route || route.name !== 'explorar') setHash('explorar');
            else {
              var main = document.getElementById('bp-publico-main');
              var data = dataApi();
              if (main && data) { var _ex = global.BPPublicoMounts.explore; if (_ex) _ex(main, data); }
            }
          }
        }, 160);
      });
    }
  }


  global.BPPublicoMounts.fillDesktopChrome = fillDesktopChrome;
  global.BPPublicoMounts.bindDesktopChromeOnce = bindDesktopChromeOnce;
})(typeof window !== 'undefined' ? window : globalThis);
