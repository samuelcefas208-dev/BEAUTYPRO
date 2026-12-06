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
      '<button type="button" class="bp-pub-cta-primary" data-go-agendar="' + esc(s.id) + '">Agendar</button>' +
      '<button type="button" class="bp-pub-cta-secondary" data-open-salao="' + esc(s.id) + '">Ver salão</button>' +
      (s.whatsapp
        ? ('<a class="bp-pub-cta-wa" href="https://wa.me/' + esc(s.whatsapp) + '" target="_blank" rel="noopener" aria-label="WhatsApp">'
          + '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>'
          + '<span>WhatsApp</span></a>')
        : '') +
      '</div></article>'
    );
  }

  function mountExplore(main, data) {
    if (window._bpPubPlaceholderInterval) { clearInterval(window._bpPubPlaceholderInterval); }
    main.innerHTML =

      '<header class="bp-pub-page-head">' +
      '<h1 class="bp-pub-tab-title">Explorar</h1>' +
      '<p class="bp-pub-tab-sub">Salões perto de si</p>' +
      '</header>' +
      '<div class="bp-pub-search" role="search">' +
      '<svg class="bp-pub-search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
      + '<circle cx="11" cy="11" r="8"/>'
      + '<path d="M21 21l-4.35-4.35"/></svg>' +
      '<input type="search" id="bp-pub-q" class="bp-pub-search-input" placeholder="Pesquisar salões ou serviços" autocomplete="off" enterkeyhint="search" />' +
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
      if (listEl) {
        listEl.innerHTML =
          '<p class="bp-pub-loading" role="status">A carregar salões…</p>';
      }
      if (emptyEl) emptyEl.hidden = true;
      var loader = data.refreshCatalogo
        ? data.refreshCatalogo()
        : data.listSaloesPublicos({ q: q, zona: '' });
      var listPromise = data.refreshCatalogo
        ? data.refreshCatalogo().then(function () {
            return data.listSaloesPublicos({ q: q, zona: '' });
          })
        : data.listSaloesPublicos({ q: q, zona: '' });
      listPromise.then(function (rows) {
        rows = rows || [];
        if (storiesEl) {
          if (rows.length) {
            storiesEl.innerHTML = rows.slice(0, 12).map(storyHtml).join('');
            storiesEl.hidden = false;
          } else {
            storiesEl.innerHTML =
              '<div class="bp-pub-stories-empty">Sem salões publicados no momento</div>';
            storiesEl.hidden = false;
          }
        }
        if (!listEl) return;
        if (!rows.length) {
          listEl.innerHTML = '';
          if (emptyEl) {
            emptyEl.hidden = false;
            emptyEl.textContent =
              'Não há salões no catálogo. Se já correu o SQL, confirme políticas anon e publicado_publico.';
          }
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


  global.BPPublicoMounts.explore = mountExplore;
  global.BPPublicoMounts.cardHtml = cardHtml;
})(typeof window !== 'undefined' ? window : globalThis);
