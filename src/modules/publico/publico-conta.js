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

  function mountConta(main, data) {
    setNavActive('conta');
    main.innerHTML =
      '<div class="bp-pf"><p class="bp-pub-muted">A carregar…</p></div>';

    Promise.all([
      data.getPerfilCliente(),
      data.listPedidos(),
      data.listSaloesPublicos({})
    ]).then(function (pair) {
      var perfil = pair[0] || {};
      var pedidos = pair[1] || [];
      var saloes = pair[2] || [];
      var nome = perfil.nome || '';
      var tel = perfil.telefone || '';
      var foto = perfil.fotoUrl || '';
      var letter = (nome || tel || '?').charAt(0).toUpperCase();
      var handle = tel
        ? tel.replace(/\s/g, '')
        : nome
          ? '@' + nome.toLowerCase().replace(/\s+/g, '')
          : '@cliente';
      var nPedidos = pedidos.length;
      var nChat = {};
      pedidos.forEach(function (p) { if (p.salaoId) nChat[p.salaoId] = true; });
      var nConversas = Object.keys(nChat).length;
      var nSaloes = saloes.length;

      function row(label, action, danger) {
        return (
          '<button type="button" class="bp-pf-row' + (danger ? ' is-danger' : '') + '" data-pf="' + action + '">' +
          '<span class="bp-pf-row-label">' + esc(label) + '</span>' +
          '<span class="bp-pf-chev" aria-hidden="true">›</span></button>'
        );
      }

      main.innerHTML =
        '<div class="bp-pf">' +
        '<header class="bp-pub-page-head">' +
        '<h1 class="bp-pub-tab-title">Perfil</h1>' +
        '<p class="text-body-sm bp-pub-tab-sub">Gerir conta e preferências</p>' +
        '</header>' +
        '<div class="bp-pf-hero">' +
        '<button type="button" class="bp-pf-av" data-pf="foto" aria-label="Alterar foto">' +
        (foto
          ? '<img src="' + esc(foto) + '" alt="" id="bp-pf-av-img" />'
          : '<span id="bp-pf-av-letter">' + esc(letter) + '</span>') +
        '</button>' +
        '<input type="file" id="bp-pf-file" accept="image/*" hidden />' +
        '<button type="button" class="bp-pf-foto-link" data-pf="foto">Alterar foto</button>' +
        '<div class="text-title bp-pub-mt-sm">' + esc(nome || 'O seu nome') + '</div>' +
        '<div class="text-caption" class="text-caption bp-pub-muted-text bp-pub-mt-xs">' + esc(handle) + '</div>' +
        '</div>' +
        '<div class="bp-pf-stats">' +
        '<div class="bp-pf-stat"><strong>' + nPedidos + '</strong><span class="text-caption">Pedidos</span></div>' +
        '<div class="bp-pf-stat"><strong>' + nConversas + '</strong><span class="text-caption">Conversas</span></div>' +
        '<div class="bp-pf-stat"><strong>' + nSaloes + '</strong><span class="text-caption">Salões</span></div>' +
        '</div>' +
        '<p class="text-label" class="text-label bp-pub-sec-label">Conta</p>' +
        '<div class="bp-pf-group">' +
        row('Editar nome e telefone', 'editar') +
        row('Os meus dados', 'dados') +
        '</div>' +
        '<p class="text-label" class="text-label bp-pub-sec-label">App</p>' +
        '<div class="bp-pf-group">' +
        row('Configurações', 'config') +
        row('Política de privacidade', 'privacidade') +
        row('Termos de uso', 'termos') +
        '</div>' +
        '<p class="text-label" class="text-label bp-pub-sec-label">Zona sensível</p>' +
        '<div class="bp-pf-group">' +
        row('Eliminar conta', 'eliminar', true) +
        '</div>' +
        '<div class="bp-pf-actions">' +
        '<button type="button" class="btn btn-primary btn-block" data-pub-action="sair-empresario">Área do empresário</button>' +
        '<button type="button" class="btn btn-secondary btn-block" data-pub-action="voltar-login">Sair</button>' +
        '</div>' +
        '</div>';

      /* =========================================================
         FUNÇÃO openPubModal — Modal NATIVO (overlay verdadeiro)
         Usa .modal-overlay + .modal-sheet do sistema BeautyPro
         ========================================================= */
      function openPubModal(title, bodyHtml, actionsHtml) {
        // Remover modal existente
        var existing = document.getElementById('bp-pub-modal');
        if (existing) existing.remove();

        var overlay = document.createElement('div');
        overlay.id = 'bp-pub-modal';
        overlay.className = 'modal-overlay pub-modal';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        overlay.innerHTML =
          '<div class="modal-sheet">' +
          '<div class="handle"></div>' +
          '<div class="modal-title">' + esc(title) + '</div>' +
          '<div class="modal-body">' + bodyHtml + '</div>' +
          '<div class="modal-actions">' + actionsHtml + '</div>' +
          '</div>';

        document.body.appendChild(overlay);
        document.body.style.overflow = 'hidden';

        // Animação de entrada
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            overlay.classList.add('active');
          });
        });

        function closeModal() {
          overlay.classList.remove('active');
          document.body.style.overflow = '';
          setTimeout(function () { if (overlay.parentNode) overlay.remove(); }, 300);
        }

        // Fechar ao clicar no backdrop
        overlay.addEventListener('click', function (e) {
          if (e.target === overlay) closeModal();
        });

        // Handler de botões dentro do modal
        overlay.addEventListener('click', function (e) {
          var closeBtn = e.target.closest && e.target.closest('[data-pub-modal-close]');
          if (closeBtn) { closeModal(); return; }

          var saveBtn = e.target.closest && e.target.closest('[data-pub-modal-save]');
          if (saveBtn) {
            var nn = overlay.querySelector('#bp-conta-nome').value;
            var nt = overlay.querySelector('#bp-conta-tel').value;
            data.savePerfilCliente({ nome: nn, telefone: nt, fotoUrl: foto }).then(function (res) {
              if (!res.ok) {
                if (res.erros) {
                  var errNome = overlay.querySelector('#err-nome');
                  var errTel = overlay.querySelector('#err-telefone');
                  if (res.erros.nome && errNome) { errNome.textContent = res.erros.nome; errNome.style.display = 'block'; }
                  if (res.erros.telefone && errTel) { errTel.textContent = res.erros.telefone; errTel.style.display = 'block'; }
                }
                return;
              }
              closeModal();
              showToastSafe('Dados guardados!', 'success');
              setTimeout(function () { mountConta(main, data); refreshHeaderAvatar(); }, 300);
            });
            return;
          }

          var delBtn = e.target.closest && e.target.closest('[data-pub-modal-delete]');
          if (delBtn) {
            var clearFn = data.clearPerfilCliente || function () {
              try { localStorage.removeItem('bp_publico_perfil_v1'); localStorage.removeItem('bp_publico_pedidos_v1'); } catch (err) {}
              return Promise.resolve({ ok: true });
            };
            clearFn.call(data).then(function () {
              closeModal();
              showToastSafe('Conta eliminada.', 'success');
              setTimeout(function () { mountConta(main, data); refreshHeaderAvatar(); }, 300);
            });
            return;
          }
        });

        return closeModal;
      }

      /* Conteúdo dos modais */
      function editModalContent() {
        return '<div class="input-group">' +
          '<label class="input-label">Nome</label>' +
          '<input type="text" id="bp-conta-nome" class="input-field" value="' + esc(nome) + '" />' +
          '<p class="input-error" id="err-nome" hidden></p>' +
          '</div>' +
          '<div class="input-group">' +
          '<label class="input-label">Telefone</label>' +
          '<input type="tel" id="bp-conta-tel" class="input-field" value="' + esc(tel) + '" />' +
          '<p class="input-error" id="err-telefone" hidden></p>' +
          '</div>';
      }

      var editActions = '<button type="button" class="btn btn-secondary" data-pub-modal-close>Cancelar</button>' +
                        '<button type="button" class="btn btn-primary" data-pub-modal-save>Guardar</button>';

      var deleteActions = '<button type="button" class="btn btn-secondary" data-pub-modal-close>Cancelar</button>' +
                          '<button type="button" class="btn btn-primary" data-pub-modal-delete class="bp-pub-btn-danger">Eliminar</button>';

      /* Handler dos cliques na lista */
      main.onclick = function (e) {
        var act = e.target.closest && e.target.closest('[data-pf]');
        if (!act) return;
        var k = act.getAttribute('data-pf');

        if (k === 'foto') {
          var file = qs('#bp-pf-file', main);
          if (file) file.click();
          return;
        }

        if (k === 'editar' || k === 'dados') {
          openPubModal(k === 'dados' ? 'Os meus dados' : 'Editar perfil', editModalContent(), editActions);
          return;
        }

        if (k === 'config') {
          openPubModal('Configurações',
            '<p class="text-body-sm" class="text-body-sm bp-pub-muted-text bp-pub-leading">Preferências deste dispositivo. A ligação à conta BeautyPro no servidor será feita numa fase posterior, sem perder estes dados locais.</p>',
            '<button type="button" class="btn btn-primary btn-block" data-pub-modal-close>Fechar</button>');
          return;
        }

        if (k === 'privacidade') {
          openPubModal('Política de privacidade',
            '<p class="text-body-sm" class="text-body-sm bp-pub-muted-text bp-pub-leading">Nome, telefone, foto e pedidos ficam guardados neste dispositivo para facilitar novos contactos com salões. Não são enviados a outros salões além do pedido que o utilizador confirma.</p>',
            '<button type="button" class="btn btn-primary btn-block" data-pub-modal-close>Fechar</button>');
          return;
        }

        if (k === 'termos') {
          openPubModal('Termos de uso',
            '<p class="text-body-sm" class="text-body-sm bp-pub-muted-text bp-pub-leading">O BeautyPro público permite descobrir salões, pedir horários e acompanhar contactos. O utilizador é responsável pelos dados que indica. A área de gestão do salão é separada e exige conta de empresário.</p>',
            '<button type="button" class="btn btn-primary btn-block" data-pub-modal-close>Fechar</button>');
          return;
        }

        if (k === 'eliminar') {
          openPubModal('Eliminar conta',
            '<p class="text-body-sm" class="text-body-sm bp-pub-muted-text bp-pub-leading">Remove o perfil e os pedidos guardados neste dispositivo. Não altera dados dos salões nem a área do empresário. Esta ação não pode ser revertida.</p>',
            deleteActions);
          return;
        }
      };

      /* Upload de foto (mantido) */
      var fileInput = qs('#bp-pf-file', main);
      if (fileInput) {
        fileInput.addEventListener('change', function () {
          var f = fileInput.files && fileInput.files[0];
          if (!f) return;
          if (f.size > 2.5 * 1024 * 1024) {
            showToastSafe('Imagem demasiado grande. Máx 2,5 MB.', 'err');
            fileInput.value = '';
            return;
          }
          var reader = new FileReader();
          reader.onload = function () {
            var url = String(reader.result || '');
            data.savePerfilCliente({ nome: nome, telefone: tel, fotoUrl: url }).then(function (res) {
              if (!res.ok) return;
              showToastSafe('Foto atualizada!', 'success');
              refreshHeaderAvatar();
              mountConta(main, data);
            });
          };
          reader.readAsDataURL(f);
        });
      }
    });
  }

  var BELL_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
  var CHECK_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
  var WARN_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';


  global.BPPublicoMounts.conta = mountConta;
})(typeof window !== 'undefined' ? window : globalThis);
