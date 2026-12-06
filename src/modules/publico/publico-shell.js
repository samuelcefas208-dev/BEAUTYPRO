/**
 * BeautyPro Público — orquestrador (shell fino)
 * Etapa 1: só routing, chrome global e bootstrap.
 * Mounts vivem em publico-*.js registados em BPPublicoMounts.
 */
(function (global) {
  'use strict';
  var C = global.BPPublicoCore;
  if (!C) {
    console.error('[BeautyPro Público] BPPublicoCore em falta.');
    return;
  }

  function mounts() {
    return global.BPPublicoMounts || {};
  }

  function routeToView() {
    var data = C.dataApi();
    var main = document.getElementById('bp-publico-main');
    var route = C.parseRoute();
    if (!route || !main || !data) return;
    C.showView('publico');
    var M = mounts();
    if (M.bindDesktopChromeOnce) M.bindDesktopChromeOnce();
    if (M.fillDesktopChrome) M.fillDesktopChrome(data);
    C.setPublicMode(route.name, {
      thread: !!(route.name === 'chat' && route.salaoId),
      salaoId: route.salaoId || ''
    });
    if (route.name === 'explorar' && M.explore) M.explore(main, data);
    else if (route.name === 'salao' && M.salao) M.salao(main, data, route.id);
    else if (route.name === 'agendar' && M.agendar) M.agendar(main, data, route.id);
    else if (route.name === 'chat' && M.chat) M.chat(main, data, route.salaoId || null);
    else if (route.name === 'notificacoes' && M.notificacoes) M.notificacoes(main, data);
    else if (route.name === 'pedidos' && M.pedidos) M.pedidos(main, data);
    else if (route.name === 'conta' && M.conta) M.conta(main, data);
    else if (M.explore) M.explore(main, data);
  }

  global.BPPublicoRouteToView = routeToView;

  function openPublico() {
    if (!C.parseRoute()) {
      C.setHash('explorar');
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
          C.goLoginEmpresario();
        }
        return;
      }
      var nav = e.target.closest && e.target.closest('[data-pub-nav]');
      if (nav && !nav.disabled) {
        e.preventDefault();
        var k = nav.getAttribute('data-pub-nav');
        if (k === 'explorar') C.setHash('explorar');
        if (k === 'chat' || k === 'pedidos') C.setHash('chat');
        if (k === 'notificacoes') C.setHash('notificacoes');
        if (k === 'conta') C.setHash('conta');
      }
    });

    var entry = document.getElementById('login-publico-entry');
    if (entry && entry.dataset.bound !== '1') {
      entry.dataset.bound = '1';
      entry.addEventListener('click', function (e) {
        e.preventDefault();
        C.goPublicoExplore();
      });
    }
  }

  function onHash() {
    if (C.parseRoute()) openPublico();
  }

  function init() {
    bindChrome();
    window.addEventListener('hashchange', onHash);
    if (C.parseRoute()) openPublico();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.BPPublico = {
    open: C.goPublicoExplore,
    closeToLogin: C.goLoginEmpresario,
    showView: C.showView,
    routeToView: routeToView,
    core: C
  };
})(typeof window !== 'undefined' ? window : globalThis);
