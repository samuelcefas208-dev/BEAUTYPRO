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
      '<div class="bp-pub-post-cta" style="display:flex; gap:8px; align-items:center; padding:12px 16px 16px;">' +
      '<a href="https://wa.me/' + esc(s.whatsapp || '') + '" target="_blank" rel="noopener" class="btn btn-secondary" style="width:44px; height:44px; padding:0; flex-shrink:0; color:#25D366; border-color:rgba(37,211,102,0.3);" title="WhatsApp">' +
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>' +
      '</a>' +
      '<button type="button" class="btn btn-primary" style="flex:1;" data-go-agendar="' + esc(s.id) + '">Agendar</button>' +
      '<button type="button" class="btn btn-secondary" style="flex:1;" data-open-salao="' + esc(s.id) + '">Ver empresa</button>' +
      "</div></article>"
    );
  }

  function mountExplore(main, data) {
    if (window._bpPubPlaceholderInterval) { clearInterval(window._bpPubPlaceholderInterval); }
    main.innerHTML =
      
      '<header style="padding-bottom:16px; margin-bottom:16px; border-bottom:1px solid var(--border-soft);">' +
      '<h1 class="text-title" style="margin:0 0 4px 0; font-size:1.5rem;">Explorar</h1>' +
      '<p class="text-body-sm" style="margin:0; color:var(--text-secondary);">Encontre o seu próximo momento</p>' +
      '</header>' +
      '<div class="bp-pub-main-inner bp-pub-explore">' +
      '<div class="bp-pub-composer">' +
      '<input type="search" id="bp-pub-q" class="bp-pub-composer-input" placeholder="O que procura?" autocomplete="off" style="flex:1; border:0; background:transparent; outline:none;" />' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" stroke-width="2" style="flex-shrink:0; margin-left:8px;"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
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
    if (qInput) {
      var frases = [
        "Corte de cabelo...",
        "Manicure e Pedicure...",
        "Massagens relaxantes...",
        "Barbearia premium...",
        "Spa e estética..."
      ];
      var fraseIndex = 0;
      if (!qInput.value) qInput.placeholder = frases[0];
      
      window._bpPubPlaceholderInterval = setInterval(function() {
        if (!document.body.contains(qInput)) { clearInterval(window._bpPubPlaceholderInterval); return; }
        if (qInput === document.activeElement || qInput.value) return;
        
        fraseIndex = (fraseIndex + 1) % frases.length;
        qInput.style.transition = 'opacity 0.2s ease';
        qInput.style.opacity = '0.5';
        setTimeout(function() {
          qInput.placeholder = frases[fraseIndex];
          qInput.style.opacity = '1';
        }, 200);
      }, 3000);
    }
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
    if (qInput) {
      // qOpen removido - input sempre visível
      // blur removido - input sempre visível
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
      var agBtn = e.target.closest && e.target.closest('[data-go-agendar]');
      if (agBtn) {
        setHash({ name: 'agendar', id: agBtn.getAttribute('data-go-agendar') });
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
    main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center" style="padding:40px;">A carregar salão…</p></div>';
    
    data.getSalaoPublico(id).then(function (s) {
      if (!s) {
        main.innerHTML = '<div class="bp-pub-main-inner"><button type="button" class="bp-back-btn" data-go="explorar">Voltar</button><p class="text-body">Este salão não está disponível.</p></div>';
        bindDetailNav(main); return;
      }
      
      var initial = esc((s.nome || "?").charAt(0).toUpperCase());
      var heroBg = s.fotoUrl 
        ? 'background-image: url(' + String.fromCharCode(39) + esc(s.fotoUrl) + String.fromCharCode(39) + '); background-size: cover; background-position: center;' 
        : 'background: linear-gradient(135deg, var(--gold), var(--gold-900));';

      var backSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';

      
      
      
      
      var telLink = s.telefone ? '<a class="btn btn-secondary" style="flex:1;" href="tel:' + esc(String(s.telefone).replace(/[ ]/g, "")) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:6px;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>Ligar</a>' : "";
      var waLink = s.whatsapp ? '<a class="btn btn-secondary" style="flex:1; color:#25D366;" href="https://wa.me/' + esc(s.whatsapp) + '" target="_blank" rel="noopener"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="margin-right:6px;"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>WhatsApp</a>' : "";
        

      var galeria = s.galeria || [
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&q=80",
        "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=400&q=80",
        "https://images.unsplash.com/photo-1522337660859-02fbefca4702?w=400&q=80",
        "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=400&q=80"
      ];
      var galeriaHtml = galeria.map(function(url) {
        return '<div class="pub-gallery-item"><img src="' + esc(url) + '" alt="Publicação do salão" /></div>';
      }).join("");

      main.innerHTML =
        '<div class="bp-pub-main-inner" style="padding:0; padding-bottom:100px;">' +
        
        '<div class="pub-hero" style="' + heroBg + '">' +
        '<button type="button" class="pub-hero-back" data-go="explorar">' + backSvg + '</button>' +
        '<div class="pub-hero-overlay">' +
        '<h1 class="text-display-lg" style="color:#fff; margin-bottom:4px; text-shadow:0 2px 4px rgba(0,0,0,0.5);">' + esc(s.nome) + '</h1>' +
        '<p class="text-body-sm" style="color:rgba(255,255,255,0.9); text-transform:uppercase; letter-spacing:0.05em;">' + esc(s.zona) + (s.cidade ? " · " + esc(s.cidade) : "") + '</p>' +
        '</div></div>' +

        '<div style="padding:16px; margin-top:-16px; position:relative; z-index:2; border-radius:var(--radius-lg) var(--radius-lg) 0 0; background:var(--bg-soft);">' +
        
        (s.resumo ? '<p class="text-body" style="margin-bottom:24px;">' + esc(s.resumo) + '</p>' : '') +

        '<div class="pub-card" style="padding:20px; margin-bottom:16px;">' +
        '<h2 class="text-label" style="color:var(--gold); margin-bottom:16px;">Local e Contacto</h2>' +
        '<div class="pub-row" style="border:none; padding:0 0 12px;"><span class="text-body-sm" style="color:var(--text-secondary);">Morada</span><span class="text-body-sm" style="font-weight:500; text-align:right;">' + esc(s.morada || "—") + '</span></div>' +
        '<div class="pub-row" style="border:none; padding:0 0 16px;"><span class="text-body-sm" style="color:var(--text-secondary);">Horário</span><span class="text-body-sm" style="font-weight:500; text-align:right;">' + esc(s.horario || "—") + '</span></div>' +
        '<div style="display:flex; gap:12px;">' + telLink + waLink + '</div></div>' +

        // GALERIA DE PUBLICAÇÕES
        '<div class="pub-card" style="padding:20px; margin-bottom:16px;">' +
        '<h2 class="text-label" style="color:var(--gold); margin-bottom:16px;">Publicações</h2>' +
        '<div class="pub-gallery-grid">' + galeriaHtml + '</div>' +
        '</div>' +

        

        

        '</div></div>' +

        '<div class="pub-sticky-action"><div class="pub-sticky-inner">' +
        '<button type="button" class="btn btn-primary btn-block" style="height:48px; font-size:1rem;" data-go-agendar="' + esc(s.id) + '">Agendar Horário</button>' +
        '</div></div>';
        
      bindDetailNav(main);
    });
    setNavActive("explorar");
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
    main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center" style="padding:40px;">A carregar…</p></div>';
    
    Promise.all([data.getSalaoPublico(salaoId), data.getPerfilCliente()]).then(function (pair) {
        var s = pair[0]; var perfil = pair[1] || {};
        if (!s) { main.innerHTML = '<div class="bp-pub-main-inner"><button type="button" class="bp-back-btn" data-go="explorar">Voltar</button><p class="text-body">Salão indisponível.</p></div>'; bindDetailNav(main); return; }
        
        var optsServ = (s.servicos || []).map(function (sv) { return '<option value="' + esc(sv.id) + '">' + esc(sv.nome) + ' — ' + esc(data.formatPreco(sv.preco)) + '</option>'; }).join("");
        var optsProf = '<option value="">Sem preferência</option>' + (s.profissionais || []).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nome) + '</option>'; }).join("");

        var backSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';

        main.innerHTML =
          '<div class="bp-pub-main-inner" style="padding:0; padding-bottom:120px;">' +
          
          // MINI HERO (Contexto do Salão)
          '<div class="pub-hero" style="height:180px; ' + (s.fotoUrl ? 'background-image: url(' + String.fromCharCode(39) + esc(s.fotoUrl) + String.fromCharCode(39) + '); background-size: cover; background-position: center;' : 'background: linear-gradient(135deg, var(--gold), var(--gold-900));') + '">' +
          '<button type="button" class="pub-hero-back" data-go-salao="' + esc(s.id) + '">' + backSvg + '</button>' +
          '<div class="pub-hero-overlay" style="padding:16px;">' +
          '<h2 class="text-title" style="color:#fff; margin-bottom:2px; text-shadow:0 1px 3px rgba(0,0,0,0.5);">' + esc(s.nome) + '</h2>' +
          '<p class="text-caption" style="color:rgba(255,255,255,0.9);">' + esc(s.zona) + '</p>' +
          '</div></div>' +

          '<div style="padding:16px; margin-top:-16px; position:relative; z-index:2; border-radius:var(--radius-lg) var(--radius-lg) 0 0; background:var(--bg-soft);">' +
          '<div class="pub-stepper" style="margin-top:8px;">' +
          '<div class="pub-step-dot active" data-step="1">1</div>' +
          '<div class="pub-step-dot" data-step="2">2</div>' +
          '<div class="pub-step-dot" data-step="3">3</div>' +
          '</div>' +

          '<div class="pub-card" style="padding:24px;">' +
          '<form id="bp-pub-agendar-form" novalidate>' +
          
          // PASSO 1
          '<div class="pub-form-step active" data-step="1">' +
          '<h2 class="text-title" style="margin-bottom:20px;">O que deseja fazer?</h2>' +
          '<div class="input-group">' +
          '<label class="input-label">Serviço *</label>' +
          '<select id="bp-ag-servico" class="input-field" required><option value="">Seleccione...</option>' + optsServ + '</select>' +
          '<p class="input-error" id="err-servico">Seleccione um serviço para continuar.</p>' +
          '</div>' +
          '<div class="input-group"><label class="input-label">Profissional</label><select id="bp-ag-prof" class="input-field">' + optsProf + '</select></div>' +
          '</div>' +

          // PASSO 2
          '<div class="pub-form-step" data-step="2">' +
          '<h2 class="text-title" style="margin-bottom:20px;">Quando prefere?</h2>' +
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
          '<h2 class="text-title" style="margin-bottom:20px;">Os seus dados</h2>' +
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
          '<button type="button" class="btn btn-primary btn-block" id="bp-ag-next" style="height:48px; font-size:1rem;">Continuar</button>' +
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
            showToast("Por favor, corrija os campos destacados.", "err");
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
                  showToast(res.message || "Verifique os dados.", "err");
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
                
                showToast("Pedido enviado com sucesso!", "success"); 
                setTimeout(function(){ setHash("chat"); }, 800);
              }).catch(function() {
                btnNext.disabled = false; btnNext.classList.remove("is-loading"); 
                showToast("Falha de rede. Tente novamente.", "err");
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
          '<div style="flex:1;">' +
          '<div class="text-title" style="margin:0;">' + esc(nome) + '</div>' +
          '<div class="text-caption" style="color:var(--text-secondary);">' + esc(salao.zona || '') + '</div>' +
          '</div></div>';

        var contentHtml = '';
        
        if (!currentPedido) {
          contentHtml =
            '<div style="padding:48px 24px; text-align:center;">' +
            '<p class="text-body" style="color:var(--text-secondary); margin-bottom:24px;">Ainda não tem pedidos neste salão.</p>' +
            '<button type="button" class="btn btn-primary btn-block" data-go-salao="' + esc(salaoId) + '" style="max-width:240px; margin:0 auto;">Ver Salão e Agendar</button>' +
            '</div>';
        } else {
          var st = currentPedido.status;
          var stLabel = st === 'pendente' ? 'Aguarda Confirmação' : st === 'confirmado' ? 'Confirmado' : st === 'cancelado' ? 'Cancelado' : st;
          var stClass = 'status-' + st;

          contentHtml =
            '<div style="padding:16px;">' +
            
            '<div class="pub-status-badge ' + stClass + '">' +
            '<span class="pub-status-dot"></span>' + stLabel +
            '</div>' +

            '<div class="pub-ticket">' +
            '<div class="pub-ticket-head">' +
            '<div>' +
            '<div class="text-label" style="color:var(--gold); margin-bottom:4px;">Serviço</div>' +
            '<div class="text-title" style="margin:0;">' + esc(currentPedido.servicoNome) + '</div>' +
            '<div class="text-caption" style="color:var(--text-secondary); margin-top:2px;">' + esc(currentPedido.profissionalNome || 'Qualquer profissional') + '</div>' +
            '</div>' +
            '<div style="text-align:right;">' +
            '<div class="text-label" style="color:var(--text-secondary); margin-bottom:4px;">Preço</div>' +
            '<div class="text-title" style="color:var(--gold); margin:0;">' + esc(data.formatPreco(currentPedido.servicoPreco)) + '</div>' +
            '</div></div>' +

            '<div class="pub-ticket-foot">' +
            '<div>' +
            '<div class="text-label" style="color:var(--text-secondary); margin-bottom:4px;">Data</div>' +
            '<div class="text-body" style="font-weight:600;">' + esc(currentPedido.data) + '</div>' +
            '</div>' +
            '<div>' +
            '<div class="text-label" style="color:var(--text-secondary); margin-bottom:4px;">Hora</div>' +
            '<div class="text-body" style="font-weight:600;">' + esc(String(currentPedido.hora).slice(0,5)) + '</div>' +
            '</div>' +
            '</div></div>' +

            (st !== 'cancelado' ? 
              '<div class="pub-ticket-actions">' +
              '<button type="button" class="btn btn-secondary" style="flex:1;" data-edit-pedido="' + esc(currentPedido.id) + '">Editar</button>' +
              '<button type="button" class="btn btn-secondary" style="flex:1; color:var(--red); border-color:rgba(180,35,24,0.2);" data-cancel-pedido="' + esc(currentPedido.id) + '">Cancelar</button>' +
              '</div>'
            : '') +

            '<h3 class="text-label" style="color:var(--text-secondary); margin-bottom:12px;">Avisos do Salão</h3>' +
            '<div class="pub-alert-box">' +
            '<p class="text-body-sm" style="margin:0; color:var(--text-secondary); font-style:italic;">Ainda não existem mensagens do salão para este pedido. O salão entrará em contacto via SMS se houver alterações.</p>' +
            '</div>' +
            
            '</div>';
        }

        main.innerHTML =
          '<div class="bp-pub-main-inner" style="padding:0; background:var(--bg-soft); padding-bottom:100px;">' +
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
            if (window.confirm && confirm("Tem a certeza que deseja cancelar este pedido?")) {
              data.cancelPedido(pedId).then(function(res) {
                if (res.ok) { showToast("Pedido cancelado.", "success"); mountChat(main, data, salaoId); }
                else { showToast(res.message, "err"); }
              });
            }
            return;
          }

          if (e.target.closest && e.target.closest('[data-go-salao]')) {
            setHash({ name: 'salao', id: e.target.closest('[data-go-salao]').getAttribute('data-go-salao') });
            return;
          }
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
          '<header style="padding-bottom:16px; margin-bottom:16px; border-bottom:1px solid var(--border-soft);">' +
          '<h1 class="text-title" style="margin:0 0 4px 0; font-size:1.5rem;">Conversas</h1>' +
          '<p class="text-body-sm" style="margin:0; color:var(--text-secondary);">Ainda não há conversas</p>' +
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
        '<header style="padding-bottom:16px; margin-bottom:16px; border-bottom:1px solid var(--border-soft);">' +
        '<h1 class="text-title" style="margin:0 0 4px 0; font-size:1.5rem;">Conversas</h1>' +
        '<p class="text-body-sm" style="margin:0; color:var(--text-secondary);">Os seus pedidos e mensagens</p>' +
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

  

  function formatTimeAgo(iso) {
    if (!iso) return '';
    var diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'agora';
    if (diff < 3600) return 'há ' + Math.floor(diff/60) + ' min';
    if (diff < 86400) return 'há ' + Math.floor(diff/3600) + 'h';
    if (diff < 172800) return 'Ontem';
    return Math.floor(diff/86400) + 'd';
  }

  function mountNotificacoes(main, data) {
    setNavActive('notificacoes');
    
    if (!data || typeof data.getNotifs !== 'function') {
      main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center" style="padding:40px; color:var(--red);">Erro: função de notificações não carregada. Faz Ctrl+Shift+R.</p></div>';
      return;
    }
    
    main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center" style="padding:40px;">A carregar…</p></div>';
    
    data.getNotifs().then(function (notifs) {
      if (!Array.isArray(notifs)) notifs = [];
      
      if (!notifs.length) {
        main.innerHTML =
          '<div class="bp-pub-main-inner" style="padding:16px;">' +
          '<header style="padding-bottom:16px; margin-bottom:16px; border-bottom:1px solid var(--border-soft);">' +
          '<h1 class="text-title" style="margin:0 0 4px 0; font-size:1.5rem;">Notificações</h1>' +
          '<p class="text-body-sm" style="margin:0; color:var(--text-secondary);">Tudo em dia</p>' +
          '</header>' +
          '<div style="text-align:center; padding:48px 24px; background:var(--card-white); border-radius:var(--radius-lg); box-shadow:var(--shadow-rest); border:1px solid var(--border-soft);">' +
          '<div style="color:var(--border-soft); margin-bottom:16px;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></div>' +
          '<h2 class="text-title" style="margin-bottom:8px;">Tudo em dia</h2>' +
          '<p class="text-body-sm" style="color:var(--text-secondary); margin-bottom:24px;">Os alertas de pedidos e atualizações aparecem aqui.</p>' +
          '<button type="button" class="btn btn-primary btn-block" data-go="explorar" style="max-width:240px; margin:0 auto;">Explorar Salões</button>' +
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
          '<span class="text-body" style="font-weight:600;">' + esc(n.titulo) + unreadDot + '</span>' +
          '<span class="text-caption" style="color:var(--text-secondary); white-space:nowrap;">' + esc(timeAgo) + '</span>' +
          '</div>' +
          '<div class="text-body-sm" style="color:var(--text-secondary);">' + esc(n.corpo) + '</div>' +
          '</div></div>'
        );
      }).join('');

      main.innerHTML =
        '<div class="bp-pub-main-inner" style="padding:16px;">' +
        '<header style="padding-bottom:16px; margin-bottom:16px; border-bottom:1px solid var(--border-soft); display:flex; justify-content:space-between; align-items:flex-start;">' +
        '<div>' +
        '<h1 class="text-title" style="margin:0 0 4px 0; font-size:1.5rem;">Notificações</h1>' +
        '<p class="text-body-sm" style="margin:0; color:var(--text-secondary);">' + (unreadCount > 0 ? unreadCount + ' nova' + (unreadCount > 1 ? 's' : '') : 'Tudo lido') + '</p>' +
        '</div>' +
        (unreadCount > 0 ? '<button type="button" class="btn btn-secondary" data-mark-all style="height:36px; font-size:0.75rem; padding:0 12px;">Marcar lidas</button>' : '') +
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
      main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center" style="padding:40px; color:var(--red);">Erro ao carregar notificações. Verifica a consola (F12).</p></div>';
    });
  }

  function formatTimeAgo(iso) {
    if (!iso) return '';
    try {
      var diff = (Date.now() - new Date(iso).getTime()) / 1000;
      if (diff < 60) return 'agora';
      if (diff < 3600) return 'há ' + Math.floor(diff/60) + ' min';
      if (diff < 86400) return 'há ' + Math.floor(diff/3600) + 'h';
      if (diff < 172800) return 'Ontem';
      return Math.floor(diff/86400) + 'd';
    } catch (e) { return ''; }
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
        '<header style="padding-bottom:16px; margin-bottom:16px; border-bottom:1px solid var(--border-soft);">' +
        '<h1 class="text-title" style="margin:0 0 4px 0; font-size:1.5rem;">Perfil</h1>' +
        '<p class="text-body-sm" style="margin:0; color:var(--text-secondary);">Gerir conta e preferências</p>' +
        '</header>' +
        '<div class="bp-pf-hero">' +
        '<button type="button" class="bp-pf-av" data-pf="foto" aria-label="Alterar foto">' +
        (foto
          ? '<img src="' + esc(foto) + '" alt="" id="bp-pf-av-img" />'
          : '<span id="bp-pf-av-letter">' + esc(letter) + '</span>') +
        '</button>' +
        '<input type="file" id="bp-pf-file" accept="image/*" hidden />' +
        '<button type="button" class="bp-pf-foto-link" data-pf="foto">Alterar foto</button>' +
        '<div class="text-title" style="margin-top:8px;">' + esc(nome || 'O seu nome') + '</div>' +
        '<div class="text-caption" style="color:var(--text-secondary); margin-top:2px;">' + esc(handle) + '</div>' +
        '</div>' +
        '<div class="bp-pf-stats">' +
        '<div class="bp-pf-stat"><strong>' + nPedidos + '</strong><span class="text-caption">Pedidos</span></div>' +
        '<div class="bp-pf-stat"><strong>' + nConversas + '</strong><span class="text-caption">Conversas</span></div>' +
        '<div class="bp-pf-stat"><strong>' + nSaloes + '</strong><span class="text-caption">Salões</span></div>' +
        '</div>' +
        '<p class="text-label" style="margin:24px 16px 8px; color:var(--text-secondary);">Conta</p>' +
        '<div class="bp-pf-group">' +
        row('Editar nome e telefone', 'editar') +
        row('Os meus dados', 'dados') +
        '</div>' +
        '<p class="text-label" style="margin:24px 16px 8px; color:var(--text-secondary);">App</p>' +
        '<div class="bp-pf-group">' +
        row('Configurações', 'config') +
        row('Política de privacidade', 'privacidade') +
        row('Termos de uso', 'termos') +
        '</div>' +
        '<p class="text-label" style="margin:24px 16px 8px; color:var(--text-secondary);">Zona sensível</p>' +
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
              showToast('Dados guardados!', 'success');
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
              showToast('Conta eliminada.', 'success');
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
          '<p class="input-error" id="err-nome" style="display:none;"></p>' +
          '</div>' +
          '<div class="input-group">' +
          '<label class="input-label">Telefone</label>' +
          '<input type="tel" id="bp-conta-tel" class="input-field" value="' + esc(tel) + '" />' +
          '<p class="input-error" id="err-telefone" style="display:none;"></p>' +
          '</div>';
      }

      var editActions = '<button type="button" class="btn btn-secondary" data-pub-modal-close>Cancelar</button>' +
                        '<button type="button" class="btn btn-primary" data-pub-modal-save>Guardar</button>';

      var deleteActions = '<button type="button" class="btn btn-secondary" data-pub-modal-close>Cancelar</button>' +
                          '<button type="button" class="btn btn-primary" data-pub-modal-delete style="background:var(--red);">Eliminar</button>';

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
            '<p class="text-body-sm" style="color:var(--text-secondary); line-height:1.6;">Preferências deste dispositivo. A ligação à conta BeautyPro no servidor será feita numa fase posterior, sem perder estes dados locais.</p>',
            '<button type="button" class="btn btn-primary btn-block" data-pub-modal-close>Fechar</button>');
          return;
        }

        if (k === 'privacidade') {
          openPubModal('Política de privacidade',
            '<p class="text-body-sm" style="color:var(--text-secondary); line-height:1.6;">Nome, telefone, foto e pedidos ficam guardados neste dispositivo para facilitar novos contactos com salões. Não são enviados a outros salões além do pedido que o utilizador confirma.</p>',
            '<button type="button" class="btn btn-primary btn-block" data-pub-modal-close>Fechar</button>');
          return;
        }

        if (k === 'termos') {
          openPubModal('Termos de uso',
            '<p class="text-body-sm" style="color:var(--text-secondary); line-height:1.6;">O BeautyPro público permite descobrir salões, pedir horários e acompanhar contactos. O utilizador é responsável pelos dados que indica. A área de gestão do salão é separada e exige conta de empresário.</p>',
            '<button type="button" class="btn btn-primary btn-block" data-pub-modal-close>Fechar</button>');
          return;
        }

        if (k === 'eliminar') {
          openPubModal('Eliminar conta',
            '<p class="text-body-sm" style="color:var(--text-secondary); line-height:1.6;">Remove o perfil e os pedidos guardados neste dispositivo. Não altera dados dos salões nem a área do empresário. Esta ação não pode ser revertida.</p>',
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
            showToast('Imagem demasiado grande. Máx 2,5 MB.', 'err');
            fileInput.value = '';
            return;
          }
          var reader = new FileReader();
          reader.onload = function () {
            var url = String(reader.result || '');
            data.savePerfilCliente({ nome: nome, telefone: tel, fotoUrl: url }).then(function (res) {
              if (!res.ok) return;
              showToast('Foto atualizada!', 'success');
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
