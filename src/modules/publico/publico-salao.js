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

  function mountSalao(main, data, id) {
    main.innerHTML = '<div class="bp-pub-main-inner"><p class="text-body text-center bp-pub-pad-lg text-center">A carregar salão…</p></div>';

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





      var telLink = s.telefone ? '<a class="btn btn-secondary bp-pub-flex1" href="tel:' + esc(String(s.telefone).replace(/[ ]/g, "")) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="bp-pub-ico-gap"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>Ligar</a>' : "";
      var waLink = s.whatsapp ? '<a class="btn btn-secondary bp-pub-flex1 bp-pub-wa-link" href="https://wa.me/' + esc(s.whatsapp) + '" target="_blank" rel="noopener"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="bp-pub-ico-gap"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>WhatsApp</a>' : "";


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
        '<div class="bp-pub-main-inner bp-pub-detail-page">' +

        '<div class="pub-hero" style="' + heroBg + '">' +
        '<button type="button" class="pub-hero-back" data-go="explorar">' + backSvg + '</button>' +
        '<div class="pub-hero-overlay">' +
        '<h1 class="text-display-lg pub-hero-title">' + esc(s.nome) + '</h1>' +
        '<p class="text-body-sm pub-hero-meta">' + esc(s.zona) + (s.cidade ? " · " + esc(s.cidade) : "") + '</p>' +
        '</div></div>' +

        '<div class="pub-detail-body">' +

        (s.resumo ? '<p class="text-body bp-pub-mb-lg">' + esc(s.resumo) + '</p>' : '') +

        '<div class="pub-card pub-card-pad">' +
        '<h2 class="text-label pub-card-title">Local e Contacto</h2>' +
        '<div class="pub-row pub-row-plain"><span class="text-body-sm bp-pub-muted-text">Morada</span><span class="text-body-sm pub-row-val">' + esc(s.morada || "—") + '</span></div>' +
        '<div class="pub-row pub-row-plain is-last"><span class="text-body-sm bp-pub-muted-text">Horário</span><span class="text-body-sm pub-row-val">' + esc(s.horario || "—") + '</span></div>' +
        '<div class="pub-row-actions">' + telLink + waLink + '</div></div>' +

        // GALERIA DE PUBLICAÇÕES
        '<div class="pub-card pub-card-pad">' +
        '<h2 class="text-label pub-card-title">Publicações</h2>' +
        '<div class="pub-gallery-grid">' + galeriaHtml + '</div>' +
        '</div>' +





        '</div></div>' +

        '<div class="pub-sticky-action"><div class="pub-sticky-inner">' +
        '<button type="button" class="btn btn-primary btn-block bp-pub-cta-lg" data-go-agendar="' + esc(s.id) + '">Agendar Horário</button>' +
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


  global.BPPublicoMounts.salao = mountSalao;
  global.BPPublicoMounts.bindDetailNav = bindDetailNav;
})(typeof window !== 'undefined' ? window : globalThis);
