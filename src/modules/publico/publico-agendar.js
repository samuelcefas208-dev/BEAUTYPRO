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

  function mountAgendar(main, data, salaoId) {
    main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center bp-pub-pad-lg text-center">A carregar…</p></div>';

    Promise.all([data.getSalaoPublico(salaoId), data.getPerfilCliente()]).then(function (pair) {
        var s = pair[0]; var perfil = pair[1] || {};
        if (!s) { main.innerHTML = '<div class="bp-pub-main-inner"><button type="button" class="bp-back-btn" data-go="explorar">Voltar</button><p class="text-body">Salão indisponível.</p></div>'; bindDetailNav(main); return; }

        var optsServ = (s.servicos || []).map(function (sv) { return '<option value="' + esc(sv.id) + '">' + esc(sv.nome) + ' — ' + esc(data.formatPreco(sv.preco)) + '</option>'; }).join("");
        var optsProf = '<option value="">Sem preferência</option>' + (s.profissionais || []).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nome) + '</option>'; }).join("");

        var backSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';

        main.innerHTML =
          '<div class="bp-pub-main-inner bp-pub-detail-page is-agendar">' +

          // MINI HERO (Contexto do Salão)
          '<div class="pub-hero" style="height:180px; ' + (s.fotoUrl ? 'background-image: url(' + String.fromCharCode(39) + esc(s.fotoUrl) + String.fromCharCode(39) + '); background-size: cover; background-position: center;' : 'background: linear-gradient(135deg, var(--gold), var(--gold-900));') + '">' +
          '<button type="button" class="pub-hero-back" data-go-salao="' + esc(s.id) + '">' + backSvg + '</button>' +
          '<div class="pub-hero-overlay bp-pub-pad">' +
          '<h2 class="text-title pub-hero-title">' + esc(s.nome) + '</h2>' +
          '<p class="text-caption pub-hero-meta">' + esc(s.zona) + '</p>' +
          '</div></div>' +

          '<div class="pub-detail-body">' +
          '<div class="pub-stepper bp-pub-mt-sm">' +
          '<div class="pub-step-dot active" data-step="1">1</div>' +
          '<div class="pub-step-dot" data-step="2">2</div>' +
          '<div class="pub-step-dot" data-step="3">3</div>' +
          '</div>' +

          '<div class="pub-card pub-card-pad-lg">' +
          '<form id="bp-pub-agendar-form" novalidate>' +

          // PASSO 1
          '<div class="pub-form-step active" data-step="1">' +
          '<h2 class="text-title bp-pub-mb-md">O que deseja fazer?</h2>' +
          '<div class="input-group">' +
          '<label class="input-label">Serviço *</label>' +
          '<select id="bp-ag-servico" class="input-field" required><option value="">Seleccione...</option>' + optsServ + '</select>' +
          '<p class="input-error" id="err-servico">Seleccione um serviço para continuar.</p>' +
          '</div>' +
          '<div class="input-group"><label class="input-label">Profissional</label><select id="bp-ag-prof" class="input-field">' + optsProf + '</select></div>' +
          '</div>' +

          // PASSO 2
          '<div class="pub-form-step" data-step="2">' +
          '<h2 class="text-title bp-pub-mb-md">Quando prefere?</h2>' +
          '<div class="input-group">' +
          '<label class="input-label">Data *</label>' +
          '<input type="date" id="bp-ag-data" class="input-field" required min="' + new Date().toISOString().split('T')[0] + '" />' +
          '<p class="input-error" id="err-data">Escolha uma data válida.</p>' +
          '</div>' +
          '<div class="input-group">' +
          '<label class="input-label">Hora *</label>' +
          '<input type="time" id="bp-ag-hora" class="input-field" required />' +
          '<p class="input-error" id="err-hora">Escolha uma hora.</p>' +
          '</div>' +
          '</div>' +

          // PASSO 3
          '<div class="pub-form-step" data-step="3">' +
          '<h2 class="text-title bp-pub-mb-md">Os seus dados</h2>' +
          '<div class="input-group">' +
          '<label class="input-label">Nome *</label>' +
          '<input type="text" id="bp-ag-nome" class="input-field" value="' + esc(perfil.nome || "") + '" placeholder="O seu nome" required />' +
          '<p class="input-error" id="err-clienteNome">Indique o seu nome.</p>' +
          '</div>' +
          '<div class="input-group">' +
          '<label class="input-label">Telefone *</label>' +
          '<input type="tel" id="bp-ag-tel" class="input-field" value="' + esc(perfil.telefone || "") + '" placeholder="+244 9XX XXX XXX" required />' +
          '<p class="input-error" id="err-clienteTelefone">Indique um telefone válido.</p>' +
          '</div>' +
          '<div class="input-group"><label class="input-label">Nota (opcional)</label><textarea id="bp-ag-notas" class="input-field" rows="2"></textarea></div>' +
          '</div>' +
          '</form></div></div>' +

          '<div class="pub-sticky-action"><div class="pub-sticky-inner">' +
          '<button type="button" class="btn btn-primary btn-block" id="bp-ag-next" class="bp-pub-cta-lg">Continuar</button>' +
          '</div></div>';

        var currentStep = 1;
        var btnNext = qs("#bp-ag-next", main);
        var steps = main.querySelectorAll('.pub-form-step');
        var dots = main.querySelectorAll('.pub-step-dot');

        function showError(inputId, errId) {
            var el = document.getElementById(inputId);
            var errEl = document.getElementById(errId);
            if (el) el.classList.add('has-error');
            if (errEl) errEl.style.display = 'block';
        }

        function clearErrors() {
            main.querySelectorAll('.input-field').forEach(function(el){ el.classList.remove('has-error'); });
            main.querySelectorAll('.input-error').forEach(function(el){ el.style.display = 'none'; });
        }

        function updateWizard() {
          steps.forEach(function(el){ el.classList.toggle('active', parseInt(el.getAttribute('data-step')) === currentStep); });
          dots.forEach(function(el){ var s = parseInt(el.getAttribute('data-step')); el.classList.toggle('active', s === currentStep); el.classList.toggle('done', s < currentStep); });
          btnNext.innerHTML = currentStep === 3 ? 'Enviar Pedido' : 'Continuar';
          clearErrors();
        }

        // Real-time: limpar erro ao digitar (nome e telefone)
        var nomeInput = qs("#bp-ag-nome", main);
        if (nomeInput) {
          nomeInput.addEventListener('input', function() {
            if (this.value.trim().length >= 3) {
              this.classList.remove('has-error');
              var err = document.getElementById('err-clienteNome');
              if (err) err.style.display = 'none';
            }
          });
        }

        var telInput = qs("#bp-ag-tel", main);
        if (telInput) {
          telInput.addEventListener('input', function() {
            var digits = this.value.replace(/[^0-9]/g, '');
            if (digits.length >= 9) {
              this.classList.remove('has-error');
              var err = document.getElementById('err-clienteTelefone');
              if (err) err.style.display = 'none';
            }
          });
        }

        btnNext.onclick = function() {
          var hasError = false;
          clearErrors();

          // PASSO 1: Serviço
          if (currentStep === 1) {
            if (!qs("#bp-ag-servico", main).value) { showError("bp-ag-servico", "err-servico"); hasError = true; }
          }

          // PASSO 2: Data e Hora
          if (currentStep === 2) {
            if (!qs("#bp-ag-data", main).value) { showError("bp-ag-data", "err-data"); hasError = true; }
            if (!qs("#bp-ag-hora", main).value) { showError("bp-ag-hora", "err-hora"); hasError = true; }
          }

          // PASSO 3: Nome e Telefone (NOVA VALIDAÇÃO)
          if (currentStep === 3) {
            var nomeEl = qs("#bp-ag-nome", main);
            var telEl = qs("#bp-ag-tel", main);
            var nomeVal = nomeEl ? nomeEl.value.trim() : "";
            var telVal = telEl ? telEl.value.trim() : "";
            var telDigits = telVal.replace(/[^0-9]/g, "");

            if (nomeVal.length < 3) {
              showError("bp-ag-nome", "err-clienteNome");
              hasError = true;
            }
            if (telDigits.length < 9) {
              showError("bp-ag-tel", "err-clienteTelefone");
              hasError = true;
            }
          }

          if (hasError) {
            showToastSafe("Por favor, corrija os campos destacados.", "err");
            // Scroll automático para o primeiro campo com erro
            var firstErr = main.querySelector('.input-field.has-error');
            if (firstErr) {
              firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
              firstErr.focus({ preventScroll: true });
            }
            return;
          }

          // Avançar passo
          if (currentStep < 3) {
            currentStep++; updateWizard();
          } else {
            // SUBMIT FINAL
            btnNext.disabled = true; btnNext.classList.add("is-loading");

            data.createPedido({
                salaoId: s.id, servicoId: qs("#bp-ag-servico", main).value, profissionalId: qs("#bp-ag-prof", main).value,
                data: qs("#bp-ag-data", main).value, hora: qs("#bp-ag-hora", main).value,
                clienteNome: qs("#bp-ag-nome", main).value, clienteTelefone: qs("#bp-ag-tel", main).value, notas: qs("#bp-ag-notas", main).value,
              }).then(function (res) {
                btnNext.disabled = false; btnNext.classList.remove("is-loading");

                if (!res.ok) {
                  showToastSafe(res.message || "Verifique os dados.", "err");
                  if (res.erros) {
                    if (res.erros.servicoId) { currentStep = 1; showError("bp-ag-servico", "err-servico"); }
                    if (res.erros.data) { currentStep = 2; showError("bp-ag-data", "err-data"); }
                    if (res.erros.hora) { currentStep = 2; showError("bp-ag-hora", "err-hora"); }
                    if (res.erros.clienteNome) { currentStep = 3; showError("bp-ag-nome", "err-clienteNome"); }
                    if (res.erros.clienteTelefone) { currentStep = 3; showError("bp-ag-tel", "err-clienteTelefone"); }
                    updateWizard();
                  }
                  return;
                }

                showToastSafe("Pedido enviado com sucesso!", "success");
                setTimeout(function(){ setHash("chat"); }, 800);
              }).catch(function() {
                btnNext.disabled = false; btnNext.classList.remove("is-loading");
                showToastSafe("Falha de rede. Tente novamente.", "err");
              });
          }
        };

        main.onclick = function (e) {
          var b = e.target.closest && e.target.closest("[data-go-salao]");
          if (b) { e.preventDefault(); setHash({ name: "salao", id: b.getAttribute("data-go-salao") }); }
        };
      });
    setNavActive("explorar");
  }


  global.BPPublicoMounts.agendar = mountAgendar;
})(typeof window !== 'undefined' ? window : globalThis);
