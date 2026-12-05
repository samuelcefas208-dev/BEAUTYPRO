/**
 * BeautyPro — Shell público (Etapa 1+2)
 * Rotas: explorar | chat | chat/:salaoId | notificacoes | conta | salao/:id | agendar/:id
 * Etapa 1: quatro abas + rotas. Pedidos vivem no Chat.
 * Isolado de #app-view. Sem state/caixa/sync.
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

  function parseRoute() {
    var h = String(location.hash || '');
    if (h.indexOf('#/publico') !== 0 && h !== '#publico') {
      return null;
    }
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
      else routeToView();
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
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch (e) {}
    document.documentElement.classList.remove('bp-publico-mode');
    showView('login');
    var mainCard = document.getElementById('login-card-main');
    if (mainCard) mainCard.hidden = false;
  }

  function goPublicoExplore() {
    setHash('explorar');
  }

  function dataApi() {
    return global.BPPublicoData;
  }

  function setPublicMode(name, opts) {
    var pub = document.getElementById('publico-view');
    if (!pub) return;
    var mode = name || 'explorar';
    if (mode === 'salao' || mode === 'agendar') mode = 'explorar';
    if (mode === 'pedidos') mode = 'chat';
    if (mode === 'notificacoes') mode = 'alertas';
    if (mode === 'conta') mode = 'perfil';
    if (
      mode !== 'explorar' &&
      mode !== 'chat' &&
      mode !== 'alertas' &&
      mode !== 'perfil'
    ) {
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

  function refreshHeaderAvatar() {
    var letterEl = document.getElementById('bp-pub-avatar-letter');
    var imgEl = document.getElementById('bp-pub-avatar-img');
    var data = dataApi();
    if (!data || !data.getPerfilCliente) {
      if (letterEl) letterEl.textContent = '?';
      return;
    }
    data.getPerfilCliente().then(function (p) {
      var nome = (p && p.nome) || '';
      var foto = (p && p.fotoUrl) || '';
      if (letterEl) {
        letterEl.textContent = nome ? nome.charAt(0).toUpperCase() : '?';
        letterEl.hidden = !!foto;
      }
      if (imgEl) {
        if (foto) {
          imgEl.src = foto;
          imgEl.hidden = false;
        } else {
          imgEl.removeAttribute('src');
          imgEl.hidden = true;
        }
      }
    });
  }

  function cardHtml(s, data) {
    var preco = data.formatPrecoDesde(s.precoDesde);
    var initial = esc((s.nome || '?').charAt(0).toUpperCase());
    var sub = esc(s.zona || '') + (s.cidade ? ' · ' + esc(s.cidade) : '');
    var resumo = s.resumo || '';
    var long = resumo.length > 110;
    var short = long ? resumo.slice(0, 110).trim() + '…' : resumo;
    var alcance = s.alcance != null ? s.alcance : 1200 + (s.nome ? s.nome.length * 37 : 0);
    return (
      '<article class="bp-pub-post" data-salao-id="' +
      esc(s.id) +
      '">' +
      '<header class="bp-pub-post-head">' +
      '<div class="bp-pub-post-avatar" aria-hidden="true">' +
      initial +
      '</div>' +
      '<div class="bp-pub-post-who">' +
      '<span class="bp-pub-post-name">' +
      esc(s.nome) +
      '</span>' +
      '<span class="bp-pub-post-meta">' +
      sub +
      '</span>' +
      '</div></header>' +
      (resumo
        ? '<p class="bp-pub-post-text" data-full="' +
          esc(resumo) +
          '" data-short="' +
          esc(short) +
          '">' +
          esc(short) +
          (long
            ? ' <button type="button" class="bp-pub-vermais">Ver mais</button>'
            : '') +
          '</p>'
        : '') +
      '<div class="bp-pub-post-media">' +
      (s.fotoUrl
        ? '<img src="' + esc(s.fotoUrl) + '" alt="" loading="lazy" />'
        : '<div class="bp-pub-post-ph"><span>' + initial + '</span></div>') +
      '</div>' +
      '<div class="bp-pub-post-cta">' +
      '<button type="button" class="bp-pub-cta-sec" data-open-chat="' +
      esc(s.id) +
      '">Contactar</button>' +
      '<button type="button" class="bp-pub-cta-pri" data-open-salao="' +
      esc(s.id) +
      '">Ver salão</button>' +
      '<span class="bp-pub-post-alcance" title="Alcance potencial">Alcance ' +
      esc(String(alcance)) +
      '</span>' +
      '</div></article>'
    );
  }

  function mountExplore(main, data) {
    main.innerHTML =
      '<div class="bp-pub-main-inner bp-pub-explore">' +
      '<div class="bp-pub-composer">' +
      '<div class="bp-pub-composer-av" aria-hidden="true">B</div>' +
      '<button type="button" class="bp-pub-composer-field" id="bp-pub-q-open">' +
      '<span id="bp-pub-q-label">O que procura?</span></button>' +
      '<input type="search" id="bp-pub-q" class="bp-pub-composer-input" placeholder="O que procura?" autocomplete="off" hidden />' +
      '</div>' +
      '<div class="bp-pub-stories" id="bp-pub-stories" role="list" aria-label="Salões"></div>' +
      '<div class="bp-pub-feed" id="bp-pub-list"></div>' +
      '<p class="bp-pub-empty" id="bp-pub-empty" hidden>Não há salões com estes critérios.</p>' +
      '</div>';

    function storyHtml(s) {
      var initial = esc((s.nome || '?').charAt(0).toUpperCase());
      var label = esc(s.nome || '');
      return (
        '<button type="button" class="bp-pub-story" data-salao-id="' +
        esc(s.id) +
        '">' +
        '<span class="bp-pub-story-frame">' +
        (s.fotoUrl
          ? '<img src="' + esc(s.fotoUrl) + '" alt="" />'
          : '<span class="bp-pub-story-letter">' + initial + '</span>') +
        '<span class="bp-pub-story-grad"></span>' +
        '<span class="bp-pub-story-name">' +
        label +
        '</span></span></button>'
      );
    }

    function refresh() {
      var qEl = qs('#bp-pub-q', main);
      var listEl = qs('#bp-pub-list', main);
      var storiesEl = qs('#bp-pub-stories', main);
      var emptyEl = qs('#bp-pub-empty', main);
      var deskQ = document.getElementById('bp-pub-desk-q');
      var q = (qEl && qEl.value) || (deskQ && deskQ.value) || '';
      if (qEl && deskQ && deskQ.value && !qEl.value) qEl.value = deskQ.value;
      data.listSaloesPublicos({ q: q, zona: '' }).then(function (rows) {
        if (storiesEl) {
          storiesEl.innerHTML = rows.slice(0, 12).map(storyHtml).join('');
        }
        if (!listEl) return;
        if (!rows.length) {
          listEl.innerHTML = '';
          if (emptyEl) emptyEl.hidden = false;
          return;
        }
        if (emptyEl) emptyEl.hidden = true;
        listEl.innerHTML = rows
          .map(function (s) {
            return cardHtml(s, data);
          })
          .join('');
      });
    }

    var qInput = qs('#bp-pub-q', main);
    var qOpen = qs('#bp-pub-q-open', main);
    var deskQ = document.getElementById('bp-pub-desk-q');
    try {
      var saved = sessionStorage.getItem('bp_pub_desk_q');
      if (saved && qInput && !qInput.value) {
        qInput.value = saved;
        qInput.hidden = false;
        if (qOpen) qOpen.hidden = true;
      }
      if (deskQ && qInput && qInput.value && !deskQ.value) deskQ.value = qInput.value;
    } catch (err) {}
    if (qOpen && qInput) {
      qOpen.addEventListener('click', function () {
        qOpen.hidden = true;
        qInput.hidden = false;
        qInput.focus();
      });
      qInput.addEventListener('blur', function () {
        if (!qInput.value) {
          qInput.hidden = true;
          qOpen.hidden = false;
        }
      });
      var debounce;
      qInput.addEventListener('input', function () {
        clearTimeout(debounce);
        debounce = setTimeout(function () {
          if (deskQ && deskQ.value !== qInput.value) deskQ.value = qInput.value;
          refresh();
        }, 160);
      });
    }

    main.onclick = function (e) {
      var ver = e.target.closest && e.target.closest('.bp-pub-vermais');
      if (ver) {
        e.preventDefault();
        e.stopPropagation();
        var p = ver.closest('.bp-pub-post-text');
        if (!p) return;
        var open = p.getAttribute('data-open') === '1';
        if (open) {
          p.childNodes[0].textContent = p.getAttribute('data-short') || '';
          ver.textContent = 'Ver mais';
          p.setAttribute('data-open', '0');
        } else {
          p.childNodes[0].textContent = p.getAttribute('data-full') || '';
          ver.textContent = 'Ver menos';
          p.setAttribute('data-open', '1');
        }
        return;
      }
      if (e.target.closest && e.target.closest('[data-stop]')) {
        e.stopPropagation();
        return;
      }
      var chatBtn = e.target.closest && e.target.closest('[data-open-chat]');
      if (chatBtn) {
        setHash({ name: 'chat', salaoId: chatBtn.getAttribute('data-open-chat') });
        return;
      }
      var openBtn = e.target.closest && e.target.closest('[data-open-salao]');
      if (openBtn) {
        setHash({ name: 'salao', id: openBtn.getAttribute('data-open-salao') });
        return;
      }
      var t = e.target.closest && e.target.closest('[data-salao-id]');
      if (!t || t.id === 'bp-pub-q-open') return;
      var id = t.getAttribute('data-salao-id');
      if (id) setHash({ name: 'salao', id: id });
    };

    setNavActive('explorar');
    refresh();
  }

  function mountSalao(main, data, id) {
    main.innerHTML =
      '<div class="bp-pub-main-inner bp-pub-detail"><p class="bp-pub-status">A carregar…</p></div>';
    data.getSalaoPublico(id).then(function (s) {
      if (!s) {
        main.innerHTML =
          '<div class="bp-pub-main-inner bp-pub-detail">' +
          '<button type="button" class="bp-pub-back" data-go="explorar" class="bp-pub-navlink">Explorar</button>' +
          '<p class="bp-pub-empty">Este salão não está disponível.</p></div>';
        bindDetailNav(main);
        return;
      }
      var servHtml = (s.servicos || [])
        .map(function (sv) {
          return (
            '<li class="bp-pub-svc">' +
            '<span class="bp-pub-svc-nome">' +
            esc(sv.nome) +
            '</span>' +
            '<span class="bp-pub-svc-preco">' +
            esc(data.formatPreco(sv.preco)) +
            '</span></li>'
          );
        })
        .join('');
      var profHtml = (s.profissionais || [])
        .map(function (p) {
          return (
            '<li class="bp-pub-prof">' +
            '<span class="bp-pub-prof-nome">' +
            esc(p.nome) +
            '</span>' +
            '<span class="bp-pub-prof-esp">' +
            esc(p.especialidade || '') +
            '</span></li>'
          );
        })
        .join('');
      var telLink = s.telefone
        ? '<a class="bp-pub-contact" href="tel:' +
          esc(s.telefone.replace(/\s/g, '')) +
          '">Ligar</a>'
        : '';
      var waLink = s.whatsapp
        ? '<a class="bp-pub-contact" href="https://wa.me/' +
          esc(s.whatsapp) +
          '" target="_blank" rel="noopener">WhatsApp</a>'
        : '';
      main.innerHTML =
        '<div class="bp-pub-main-inner bp-pub-detail">' +
        '<button type="button" class="bp-pub-back" data-go="explorar" class="bp-pub-navlink">Explorar</button>' +
        '<header class="bp-pub-detail-head">' +
        '<h1 class="bp-pub-explore-title">' +
        esc(s.nome) +
        '</h1>' +
        '<p class="bp-pub-card-meta">' +
        esc(s.zona) +
        (s.cidade ? ' · ' + esc(s.cidade) : '') +
        '</p>' +
        (s.resumo
          ? '<p class="bp-pub-explore-sub">' + esc(s.resumo) + '</p>'
          : '') +
        '</header>' +
        '<section class="bp-pub-block">' +
        '<h2 class="bp-pub-block-title">Local e horário</h2>' +
        (s.morada ? '<p class="bp-pub-line">' + esc(s.morada) + '</p>' : '') +
        (s.horario
          ? '<p class="bp-pub-line">' + esc(s.horario) + '</p>'
          : '') +
        '<div class="bp-pub-contacts">' +
        telLink +
        waLink +
        '</div></section>' +
        '<section class="bp-pub-block">' +
        '<h2 class="bp-pub-block-title">Serviços</h2>' +
        '<ul class="bp-pub-svc-list">' +
        (servHtml || '<li class="bp-pub-line">Sem serviços listados.</li>') +
        '</ul></section>' +
        '<section class="bp-pub-block">' +
        '<h2 class="bp-pub-block-title">Equipa</h2>' +
        '<ul class="bp-pub-prof-list">' +
        (profHtml || '<li class="bp-pub-line">Equipa a anunciar em breve.</li>') +
        '</ul></section>' +
        '<div class="bp-pub-detail-cta">' +
        '<button type="button" class="btn btn-primary btn-block" data-go-agendar="' +
        esc(s.id) +
        '">Agendar</button>' +
        '</div></div>';
      bindDetailNav(main);
    });
    setNavActive('explorar');
  }

  function bindDetailNav(main) {
    main.onclick = function (e) {
      var back = e.target.closest && e.target.closest('[data-go]');
      if (back) {
        e.preventDefault();
        var g = back.getAttribute('data-go');
        if (g === 'explorar') setHash('explorar');
        if (g === 'pedidos') setHash('pedidos');
        return;
      }
      var ag = e.target.closest && e.target.closest('[data-go-agendar]');
      if (ag) {
        e.preventDefault();
        setHash({ name: 'agendar', id: ag.getAttribute('data-go-agendar') });
      }
    };
  }

  function fieldErr(id, msg) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
    var field = el.previousElementSibling;
    if (field && field.classList) {
      field.classList.toggle('bp-pub-input--invalid', !!msg);
    }
  }

  function mountAgendar(main, data, salaoId) {
    main.innerHTML =
      '<div class="bp-pub-main-inner bp-pub-detail"><p class="bp-pub-status">A carregar…</p></div>';
    Promise.all([data.getSalaoPublico(salaoId), data.getPerfilCliente()]).then(
      function (pair) {
        var s = pair[0];
        var perfil = pair[1] || {};
        if (!s) {
          main.innerHTML =
            '<div class="bp-pub-main-inner bp-pub-detail">' +
            '<button type="button" class="bp-pub-back" data-go="explorar" class="bp-pub-navlink">Explorar</button>' +
            '<p class="bp-pub-empty">Salão indisponível.</p></div>';
          bindDetailNav(main);
          return;
        }
        var optsServ = (s.servicos || [])
          .map(function (sv) {
            return (
              '<option value="' +
              esc(sv.id) +
              '">' +
              esc(sv.nome) +
              ' — ' +
              esc(data.formatPreco(sv.preco)) +
              '</option>'
            );
          })
          .join('');
        var optsProf =
          '<option value="">Sem preferência</option>' +
          (s.profissionais || [])
            .map(function (p) {
              return (
                '<option value="' +
                esc(p.id) +
                '">' +
                esc(p.nome) +
                (p.especialidade ? ' (' + esc(p.especialidade) + ')' : '') +
                '</option>'
              );
            })
            .join('');
        main.innerHTML =
          '<div class="bp-pub-main-inner bp-pub-detail">' +
          '<button type="button" class="bp-pub-back" data-go-salao="' +
          esc(s.id) +
          '">← ' +
          esc(s.nome) +
          '</button>' +
          '<h1 class="bp-pub-explore-title">Pedir horário</h1>' +
          '<p class="bp-pub-explore-sub">O salão receberá o seu pedido. Confirmação sujeita a disponibilidade.</p>' +
          '<form id="bp-pub-agendar-form" class="bp-pub-form" novalidate>' +
          '<label class="bp-pub-field bp-pub-field--full"><span class="bp-pub-label">Serviço</span>' +
          '<select id="bp-ag-servico" class="bp-pub-input" required><option value="">Seleccione</option>' +
          optsServ +
          '</select></label>' +
          '<p class="bp-pub-field-err" id="err-servicoId" hidden></p>' +
          '<label class="bp-pub-field bp-pub-field--full"><span class="bp-pub-label">Profissional</span>' +
          '<select id="bp-ag-prof" class="bp-pub-input">' +
          optsProf +
          '</select></label>' +
          '<div class="bp-pub-form-row">' +
          '<label class="bp-pub-field"><span class="bp-pub-label">Data</span>' +
          '<input type="date" id="bp-ag-data" class="bp-pub-input" required /></label>' +
          '<label class="bp-pub-field"><span class="bp-pub-label">Hora</span>' +
          '<input type="time" id="bp-ag-hora" class="bp-pub-input" required /></label>' +
          '</div>' +
          '<p class="bp-pub-field-err" id="err-data" hidden></p>' +
          '<p class="bp-pub-field-err" id="err-hora" hidden></p>' +
          '<label class="bp-pub-field bp-pub-field--full"><span class="bp-pub-label">O seu nome</span>' +
          '<input type="text" id="bp-ag-nome" class="bp-pub-input" autocomplete="name" value="' +
          esc(perfil.nome || '') +
          '" /></label>' +
          '<p class="bp-pub-field-err" id="err-clienteNome" hidden></p>' +
          '<label class="bp-pub-field bp-pub-field--full"><span class="bp-pub-label">Telefone</span>' +
          '<input type="tel" id="bp-ag-tel" class="bp-pub-input" autocomplete="tel" inputmode="tel" value="' +
          esc(perfil.telefone || '') +
          '" /></label>' +
          '<p class="bp-pub-field-err" id="err-clienteTelefone" hidden></p>' +
          '<label class="bp-pub-field bp-pub-field--full"><span class="bp-pub-label">Nota (opcional)</span>' +
          '<textarea id="bp-ag-notas" class="bp-pub-input bp-pub-textarea" rows="2" maxlength="300"></textarea></label>' +
          '<p class="bp-pub-form-banner" id="bp-ag-banner" hidden></p>' +
          '<button type="submit" class="btn btn-primary btn-block" id="bp-ag-submit">Enviar pedido</button>' +
          '</form></div>';

        var form = qs('#bp-pub-agendar-form', main);
        main.onclick = function (e) {
          var b = e.target.closest && e.target.closest('[data-go-salao]');
          if (b) {
            e.preventDefault();
            setHash({ name: 'salao', id: b.getAttribute('data-go-salao') });
          }
        };
        if (form) {
          form.addEventListener('submit', function (e) {
            e.preventDefault();
            ['servicoId', 'data', 'hora', 'clienteNome', 'clienteTelefone'].forEach(
              function (k) {
                fieldErr('err-' + k, '');
              }
            );
            var banner = qs('#bp-ag-banner', main);
            if (banner) {
              banner.hidden = true;
              banner.textContent = '';
            }
            var btn = qs('#bp-ag-submit', main);
            if (btn) btn.disabled = true;
            data
              .createPedido({
                salaoId: s.id,
                servicoId: (qs('#bp-ag-servico', main) || {}).value,
                profissionalId: (qs('#bp-ag-prof', main) || {}).value,
                data: (qs('#bp-ag-data', main) || {}).value,
                hora: (qs('#bp-ag-hora', main) || {}).value,
                clienteNome: (qs('#bp-ag-nome', main) || {}).value,
                clienteTelefone: (qs('#bp-ag-tel', main) || {}).value,
                notas: (qs('#bp-ag-notas', main) || {}).value
              })
              .then(function (res) {
                if (btn) btn.disabled = false;
                if (!res.ok) {
                  if (res.erros) {
                    Object.keys(res.erros).forEach(function (k) {
                      fieldErr('err-' + k, res.erros[k]);
                    });
                  }
                  if (banner) {
                    banner.hidden = false;
                    banner.textContent =
                      res.message || 'Corrija os campos indicados.';
                    banner.className = 'bp-pub-form-banner bp-pub-form-banner--err';
                  }
                  return;
                }
                setHash('pedidos');
              })
              .catch(function () {
                if (btn) btn.disabled = false;
                if (banner) {
                  banner.hidden = false;
                  banner.className = 'bp-pub-form-banner bp-pub-form-banner--err';
                  banner.textContent = 'Não foi possível enviar. Tente de novo.';
                }
              });
          });
        }
      }
    );
    setNavActive('explorar');
  }

  function statusLabel(st) {
    if (st === 'pedido') return 'Pedido enviado';
    if (st === 'confirmado') return 'Confirmado';
    if (st === 'cancelado') return 'Cancelado';
    return st || '—';
  }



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
          return p.salaoId === id && p.status === 'pendente';
        }).length;
      }

      /* —— Thread (conversa) —— */
      if (salaoId) {
        var salao = bySalao[salaoId] || { id: salaoId, nome: 'Salão' };
        var nome = salao.nome || 'Salão';
        var initial = (nome.charAt(0) || '?').toUpperCase();
        var rows = pedidos.filter(function (p) {
          return p.salaoId === salaoId;
        });
        var pend = pendingCount(salaoId);
        var identity =
          '<div class="bp-wa-id">' +
          '<div class="bp-wa-id-av">' +
          (salao.fotoUrl
            ? '<img src="' + esc(salao.fotoUrl) + '" alt="" />'
            : esc(initial)) +
          '</div>' +
          '<div class="bp-wa-id-text">' +
          '<div class="bp-wa-id-name">' +
          esc(nome) +
          '</div>' +
          '<div class="bp-wa-id-sub">' +
          esc(
            [salao.zona, salao.cidade].filter(Boolean).join(' · ') ||
              'Salão BeautyPro'
          ) +
          (pend ? ' · ' + pend + ' pendente' + (pend > 1 ? 's' : '') : '') +
          '</div></div>' +
          '<button type="button" class="bp-wa-id-action" data-open-salao="' +
          esc(salaoId) +
          '">Perfil</button></div>';

        var msgs =
          rows.length === 0
            ? '<div class="bp-wa-empty" role="status">' +
              '<p class="bp-wa-empty-text">Ainda sem mensagens — peça um horário ou envie contacto.</p>' +
              '<button type="button" class="bp-pub-cta-pri bp-wa-empty-cta" data-open-salao="' +
              esc(salaoId) +
              '">Ver perfil do salão</button>' +
              '<button type="button" class="bp-wa-empty-sec" data-go-explorar="">Explorar salões</button>' +
              '</div>'
            : rows
                .map(function (p) {
                  var st = statusLabel(p.status);
                  var isPend = p.status === 'pendente';
                  return (
                    '<div class="bp-wa-msg' +
                    (isPend ? ' is-pendente' : '') +
                    '">' +
                    '<div class="bp-wa-msg-card">' +
                    '<div class="bp-wa-msg-st">' +
                    esc(st) +
                    '</div>' +
                    '<div class="bp-wa-msg-body">' +
                    esc(p.servicoNome || 'Pedido') +
                    (p.profissionalNome
                      ? '<span class="bp-wa-msg-dim"> · ' +
                        esc(p.profissionalNome) +
                        '</span>'
                      : '') +
                    '</div>' +
                    '<div class="bp-wa-msg-time">' +
                    esc(p.data || '') +
                    ' · ' +
                    esc(String(p.hora || '').slice(0, 5)) +
                    '</div></div></div>'
                  );
                })
                .join('');

        main.innerHTML =
          '<div class="bp-pub-chat-full">' +
          '<div class="bp-wa-head">' +
          '<button type="button" class="bp-wa-back" data-go-chat="lista" aria-label="Voltar à lista de conversas">‹</button>' +
          identity +
          '</div>' +
          '<div class="bp-wa-stream">' +
          msgs +
          '</div></div>';

        main.onclick = function (e) {
          if (e.target.closest && e.target.closest('[data-go-chat]')) {
            /* Voltar explícito à lista — não history.back() */
            setHash('chat');
            return;
          }
          if (e.target.closest && e.target.closest('[data-go-explorar]')) {
            setHash('explorar');
            return;
          }
          var o = e.target.closest && e.target.closest('[data-open-salao]');
          if (o) setHash({ name: 'salao', id: o.getAttribute('data-open-salao') });
        };
        fillDesktopChrome(data, { salaoId: salaoId, mode: 'chat' });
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
          '<header class="bp-wa-list-head">' +
          '<h1 class="bp-wa-list-title">Conversas</h1>' +
          '<p class="bp-wa-list-sub">Ainda não há conversas com salões.</p>' +
          '</header>' +
          '<p class="bp-wa-list-hint">Explore salões e contacte para os pedidos e mensagens aparecerem aqui.</p>' +
          '<button type="button" class="bp-pub-cta-pri" data-go="explorar">Explorar salões</button>' +
          '</div>';
        main.onclick = function (e) {
          if (e.target.closest && e.target.closest('[data-go="explorar"]')) {
            setHash('explorar');
          }
        };
        fillDesktopChrome(data, { mode: 'chat' });
        return;
      }

      main.innerHTML =
        '<div class="bp-pub-main-inner bp-pub-chat-lista">' +
        '<header class="bp-wa-list-head">' +
        '<h1 class="bp-wa-list-title">Conversas</h1>' +
        '<p class="bp-wa-list-sub">Pedidos e contactos com salões</p>' +
        '</header>' +
        '<div class="bp-wa-list">' +
        threads
          .map(function (t) {
            var ini = esc((t.nome || '?').charAt(0).toUpperCase());
            return (
              '<button type="button" class="bp-wa-row" data-open-chat="' +
              esc(t.id) +
              '">' +
              '<span class="bp-wa-row-av">' +
              (t.fotoUrl
                ? '<img src="' + esc(t.fotoUrl) + '" alt="" />'
                : ini) +
              '</span>' +
              '<span class="bp-wa-row-mid">' +
              '<span class="bp-wa-row-top">' +
              '<span class="bp-wa-row-name">' +
              esc(t.nome) +
              '</span>' +
              '<span class="bp-wa-row-time">' +
              esc(t.time) +
              '</span></span>' +
              '<span class="bp-wa-row-preview">' +
              esc(t.preview) +
              '</span></span>' +
              (t.pend
                ? '<span class="bp-wa-badge">' + t.pend + '</span>'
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
      fillDesktopChrome(data, { mode: 'chat' });
    });
  }

  function mountNotificacoes(main, data) {
    setNavActive('notificacoes');
    main.innerHTML =
      '<div class="bp-pub-main-inner"><p class="bp-pub-muted">A carregar…</p></div>';
    data.listPedidos().then(function (list) {
      var notes = [];
      list.forEach(function (p) {
        notes.push({
          id: 'p-' + p.id,
          tipo: p.status === 'pendente' ? 'pedido' : 'estado',
          titulo:
            p.status === 'pendente'
              ? 'Pedido enviado · ' + (p.salaoNome || 'Salão')
              : 'Actualização · ' + (p.salaoNome || 'Salão'),
          corpo:
            (p.servicoNome || 'Serviço') +
            ' · ' +
            (p.data || '') +
            ' ' +
            String(p.hora || '').slice(0, 5) +
            ' · ' +
            statusLabel(p.status),
          salaoId: p.salaoId
        });
      });
      if (!notes.length) {
        main.innerHTML =
          '<div class="bp-pub-main-inner">' +
          '<h1 class="bp-pub-screen-title">Notificações</h1>' +
          '<p class="bp-pub-muted">Alertas de pedidos, contactos e estados do salão aparecem aqui.</p>' +
          '</div>';
        return;
      }
      main.innerHTML =
        '<div class="bp-pub-main-inner">' +
        '<h1 class="bp-pub-screen-title">Notificações</h1>' +
        '<div class="bp-pub-note-list">' +
        notes
          .map(function (n) {
            return (
              '<button type="button" class="bp-pub-note" data-open-chat="' +
              esc(n.salaoId) +
              '">' +
              '<span class="bp-pub-note-title">' +
              esc(n.titulo) +
              '</span>' +
              '<span class="bp-pub-note-body">' +
              esc(n.corpo) +
              '</span></button>'
            );
          })
          .join('') +
        '</div></div>';
      main.onclick = function (e) {
        var c = e.target.closest && e.target.closest('[data-open-chat]');
        if (c) setHash({ name: 'chat', salaoId: c.getAttribute('data-open-chat') });
      };
    });
  }

  function mountPedidos(main, data) {
    mountChat(main, data, null);
  }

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
      /* Stats: pedidos totais; conversas = salões distintos com pedido; salões = catálogo explorável */
      var nPedidos = pedidos.length;
      var nChat = {};
      pedidos.forEach(function (p) {
        if (p.salaoId) nChat[p.salaoId] = true;
      });
      var nConversas = Object.keys(nChat).length;
      var nSaloes = saloes.length;

      function row(label, action, danger) {
        return (
          '<button type="button" class="bp-pf-row' +
          (danger ? ' is-danger' : '') +
          '" data-pf="' +
          action +
          '">' +
          '<span class="bp-pf-row-label">' +
          esc(label) +
          '</span><span class="bp-pf-chev" aria-hidden="true">›</span></button>'
        );
      }

      main.innerHTML =
        '<div class="bp-pf">' +
        '<h1 class="bp-pf-title">Perfil</h1>' +
        /* hero */
        '<div class="bp-pf-hero">' +
        '<button type="button" class="bp-pf-av" data-pf="foto" aria-label="Alterar foto">' +
        (foto
          ? '<img src="' + esc(foto) + '" alt="" id="bp-pf-av-img" />'
          : '<span id="bp-pf-av-letter">' + esc(letter) + '</span>') +
        '</button>' +
        '<input type="file" id="bp-pf-file" accept="image/*" hidden />' +
        '<button type="button" class="bp-pf-foto-link" data-pf="foto">Alterar foto</button>' +
        '<div class="bp-pf-name" id="bp-pf-name">' +
        esc(nome || 'O seu nome') +
        '</div>' +
        '<div class="bp-pf-handle">' +
        esc(handle) +
        '</div>' +
        '<p class="bp-pub-field-err" id="bp-pf-foto-err" hidden></p>' +
        '</div>' +
        /* stats */
        '<div class="bp-pf-stats">' +
        '<div class="bp-pf-stat"><strong>' +
        nPedidos +
        '</strong><span>Pedidos</span></div>' +
        '<div class="bp-pf-stat"><strong>' +
        nConversas +
        '</strong><span>Conversas</span></div>' +
        '<div class="bp-pf-stat"><strong>' +
        nSaloes +
        '</strong><span>Salões</span></div></div>' +
        /* conta */
        '<p class="bp-pf-sec">Conta</p>' +
        '<div class="bp-pf-group">' +
        row('Editar nome e telefone', 'editar') +
        row('Os teus dados', 'dados') +
        '</div>' +
        /* app */
        '<p class="bp-pf-sec">App</p>' +
        '<div class="bp-pf-group">' +
        row('Configurações', 'config') +
        row('Política de privacidade', 'privacidade') +
        row('Termos de uso', 'termos') +
        '</div>' +
        /* zona sensível */
        '<p class="bp-pf-sec">Zona sensível</p>' +
        '<div class="bp-pf-group">' +
        row('Eliminar conta', 'eliminar', true) +
        '</div>' +
        /* rodapé */
        '<div class="bp-pf-actions">' +
        '<button type="button" class="bp-pf-btn-primary" data-pub-action="sair-empresario">Área do empresário</button>' +
        '<button type="button" class="bp-pf-btn-secondary" data-pub-action="voltar-login">Sair</button>' +
        '</div>' +
        /* sheet host */
        '<div class="bp-pf-panel" id="bp-pf-panel" hidden></div>' +
        '</div>';

      function closePanel() {
        var p = qs('#bp-pf-panel', main);
        if (p) {
          p.hidden = true;
          p.innerHTML = '';
        }
      }

      function showPanel() {
        var p = qs('#bp-pf-panel', main);
        if (!p) return;
        p.hidden = false;
        try {
          p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (e) {
          p.scrollIntoView(true);
        }
      }

      function openPanel(kind) {
        var panel = qs('#bp-pf-panel', main);
        if (!panel) return;

        if (kind === 'editar' || kind === 'dados') {
          var title =
            kind === 'dados' ? 'Os teus dados' : 'Editar nome e telefone';
          panel.innerHTML =
            '<div class="bp-pf-sheet">' +
            '<div class="bp-pf-sheet-title">' +
            esc(title) +
            '</div>' +
            (kind === 'dados'
              ? '<p class="bp-pf-sheet-lead">Dados usados nos pedidos de horário neste dispositivo.</p>'
              : '') +
            '<label class="bp-pub-field bp-pub-field--full"><span class="bp-pub-label">Nome</span>' +
            '<input type="text" id="bp-conta-nome" class="bp-pub-input" value="' +
            esc(nome) +
            '" autocomplete="name" /></label>' +
            '<p class="bp-pub-field-err" id="err-nome" hidden></p>' +
            '<label class="bp-pub-field bp-pub-field--full"><span class="bp-pub-label">Telefone</span>' +
            '<input type="tel" id="bp-conta-tel" class="bp-pub-input" value="' +
            esc(tel) +
            '" autocomplete="tel" /></label>' +
            '<p class="bp-pub-field-err" id="err-telefone" hidden></p>' +
            '<p class="bp-pub-form-banner" id="bp-conta-banner" hidden></p>' +
            '<div class="bp-pf-sheet-actions">' +
            '<button type="button" class="bp-pf-btn-primary" data-pf="guardar">Guardar</button>' +
            '<button type="button" class="bp-pf-btn-secondary" data-pf="fechar">Fechar</button>' +
            '</div></div>';
          showPanel();
          return;
        }

        if (kind === 'config') {
          panel.innerHTML =
            '<div class="bp-pf-sheet">' +
            '<div class="bp-pf-sheet-title">Configurações</div>' +
            '<p class="bp-pf-sheet-lead">Preferências deste dispositivo. A ligação à conta BeautyPro no servidor será feita numa fase posterior, sem perder estes dados locais.</p>' +
            '<div class="bp-pf-sheet-actions">' +
            '<button type="button" class="bp-pf-btn-secondary" data-pf="fechar">Fechar</button>' +
            '</div></div>';
          showPanel();
          return;
        }

        if (kind === 'privacidade') {
          panel.innerHTML =
            '<div class="bp-pf-sheet">' +
            '<div class="bp-pf-sheet-title">Política de privacidade</div>' +
            '<p class="bp-pf-sheet-lead">Neste circuito, nome, telefone, foto e pedidos ficam guardados neste dispositivo para facilitar novos contactos com salões. Não são enviados a outros salões além do pedido que o utilizador confirma.</p>' +
            '<div class="bp-pf-sheet-actions">' +
            '<button type="button" class="bp-pf-btn-secondary" data-pf="fechar">Fechar</button>' +
            '</div></div>';
          showPanel();
          return;
        }

        if (kind === 'termos') {
          panel.innerHTML =
            '<div class="bp-pf-sheet">' +
            '<div class="bp-pf-sheet-title">Termos de uso</div>' +
            '<p class="bp-pf-sheet-lead">O BeautyPro público permite descobrir salões, pedir horários e acompanhar contactos. O utilizador é responsável pelos dados que indica. A área de gestão do salão é separada e exige conta de empresário.</p>' +
            '<div class="bp-pf-sheet-actions">' +
            '<button type="button" class="bp-pf-btn-secondary" data-pf="fechar">Fechar</button>' +
            '</div></div>';
          showPanel();
          return;
        }

        if (kind === 'eliminar') {
          panel.innerHTML =
            '<div class="bp-pf-sheet">' +
            '<div class="bp-pf-sheet-title">Eliminar conta</div>' +
            '<p class="bp-pf-sheet-lead">Remove o perfil e os pedidos guardados neste dispositivo. Não altera dados dos salões nem a área do empresário.</p>' +
            '<div class="bp-pf-sheet-actions">' +
            '<button type="button" class="bp-pf-btn-danger" data-pf="eliminar-ok">Eliminar neste dispositivo</button>' +
            '<button type="button" class="bp-pf-btn-secondary" data-pf="fechar">Cancelar</button>' +
            '</div></div>';
          showPanel();
          return;
        }
      }

      main.onclick = function (e) {
        var act = e.target.closest && e.target.closest('[data-pf]');
        if (!act) return;
        var k = act.getAttribute('data-pf');
        if (!k) return;

        if (k === 'foto') {
          var errFoto = qs('#bp-pf-foto-err', main);
          if (errFoto) {
            errFoto.hidden = true;
            errFoto.textContent = '';
          }
          var file = qs('#bp-pf-file', main);
          if (file) file.click();
          return;
        }

        if (k === 'fechar') {
          closePanel();
          return;
        }

        if (k === 'guardar') {
          fieldErr('err-nome', '');
          fieldErr('err-telefone', '');
          var banner = qs('#bp-conta-banner', main);
          if (banner) {
            banner.hidden = true;
            banner.textContent = '';
          }
          data
            .savePerfilCliente({
              nome: (qs('#bp-conta-nome', main) || {}).value,
              telefone: (qs('#bp-conta-tel', main) || {}).value,
              fotoUrl: foto
            })
            .then(function (res) {
              if (!res.ok) {
                if (res.erros) {
                  Object.keys(res.erros).forEach(function (key) {
                    fieldErr('err-' + key, res.erros[key]);
                  });
                }
                return;
              }
              if (banner) {
                banner.hidden = false;
                banner.className = 'bp-pub-form-banner bp-pub-form-banner--ok';
                banner.textContent = 'Dados guardados.';
              }
              if (typeof refreshHeaderAvatar === 'function') refreshHeaderAvatar();
              mountConta(main, data);
            });
          return;
        }

        if (k === 'eliminar-ok') {
          var clearFn =
            data.clearPerfilCliente ||
            function () {
              try {
                localStorage.removeItem('bp_publico_perfil_v1');
                localStorage.removeItem('bp_publico_pedidos_v1');
              } catch (err) {}
              return Promise.resolve({ ok: true });
            };
          Promise.resolve(clearFn.call(data)).then(function () {
            if (typeof refreshHeaderAvatar === 'function') refreshHeaderAvatar();
            mountConta(main, data);
          });
          return;
        }

        openPanel(k);
      };

      var fileInput = qs('#bp-pf-file', main);
      if (fileInput) {
        fileInput.addEventListener('change', function () {
          var f = fileInput.files && fileInput.files[0];
          if (!f) return;
          var errFoto = qs('#bp-pf-foto-err', main);
          if (f.size > 2.5 * 1024 * 1024) {
            if (errFoto) {
              errFoto.hidden = false;
              errFoto.textContent =
                'A imagem é demasiado grande. Use até cerca de 2,5 MB.';
            }
            fileInput.value = '';
            return;
          }
          var reader = new FileReader();
          reader.onload = function () {
            var url = String(reader.result || '');
            data
              .savePerfilCliente({
                nome: nome,
                telefone: tel,
                fotoUrl: url
              })
              .then(function (res) {
                if (!res.ok) return;
                if (typeof refreshHeaderAvatar === 'function') refreshHeaderAvatar();
                mountConta(main, data);
              });
          };
          reader.onerror = function () {
            if (errFoto) {
              errFoto.hidden = false;
              errFoto.textContent = 'Não foi possível ler a imagem.';
            }
          };
          reader.readAsDataURL(f);
        });
      }
    });
  }


  /** Desktop: coluna esquerda (mensagens) + direita (perfil/alertas). Sem abas de navegação. */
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
            pend: ped.status === 'pendente' ? 1 : 0
          };
        } else if (ped.status === 'pendente') {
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
              ped.status === 'pendente'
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
              if (main && data) mountExplore(main, data);
            }
          }
        }, 160);
      });
    }
  }

  function routeToView() {
    var data = dataApi();
    var main = document.getElementById('bp-publico-main');
    var route = parseRoute();
    if (!route || !main || !data) return;
    showView('publico');
    bindDesktopChromeOnce();
    fillDesktopChrome(data);
    setPublicMode(route.name);
    if (route.name === 'explorar') mountExplore(main, data);
    else if (route.name === 'salao') mountSalao(main, data, route.id);
    else if (route.name === 'agendar') mountAgendar(main, data, route.id);
    else if (route.name === 'chat') mountChat(main, data, route.salaoId || null);
    else if (route.name === 'notificacoes') mountNotificacoes(main, data);
    else if (route.name === 'pedidos') mountChat(main, data, null);
    else if (route.name === 'conta') mountConta(main, data);
    else mountExplore(main, data);
  }

  function openPublico() {
    if (!parseRoute()) {
      setHash('explorar');
      return;
    }
    routeToView();
  }

  function bindChrome() {
    var pub = document.getElementById('publico-view');
    if (!pub || pub.dataset.bound === '1') return;
    pub.dataset.bound = '1';

    pub.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-pub-action]');
      if (t) {
        var act = t.getAttribute('data-pub-action');
        if (act === 'sair-empresario' || act === 'voltar-login') {
          e.preventDefault();
          goLoginEmpresario();
        }
        return;
      }
      var nav = e.target.closest && e.target.closest('[data-pub-nav]');
      if (nav && !nav.disabled) {
        e.preventDefault();
        var k = nav.getAttribute('data-pub-nav');
        if (k === 'explorar') setHash('explorar');
        if (k === 'chat' || k === 'pedidos') setHash('chat');
        if (k === 'notificacoes') setHash('notificacoes');
        if (k === 'conta') setHash('conta');
      }
    });

    var entry = document.getElementById('login-publico-entry');
    if (entry && entry.dataset.bound !== '1') {
      entry.dataset.bound = '1';
      entry.addEventListener('click', function (e) {
        e.preventDefault();
        goPublicoExplore();
      });
    }

    /* Etapa 1: quatro abas activas */
  }

  function onHash() {
    if (parseRoute()) openPublico();
  }

  function init() {
    bindChrome();
    window.addEventListener('hashchange', onHash);
    if (parseRoute()) openPublico();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.BPPublico = {
    open: goPublicoExplore,
    closeToLogin: goLoginEmpresario,
    showView: showView,
    routeToView: routeToView
  };
})(typeof window !== 'undefined' ? window : globalThis);
