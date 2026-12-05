/**
 * BeautyPro — Acessos (aba completa)
 * Reauth verdadeiro · níveis dinâmicos · CTAs tipográficos neutros
 */
(function (g) {
  'use strict';

  var STACK = [];
  var RETURN_TAB = null;
  /** Seleção de abas por convite em curso { role, tabs: { id: bool } } */
  var INVITE_ACCESS = null;

  var SO_RESPONSAVEL = Object.freeze([
    'Gerir membros e convites',
    'Alterar níveis de acesso (gerente e operador)',
    'Suspender ou repor o acesso de contas',
    'Operações e abas reservadas ao responsável na matriz de permissões'
  ]);

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function mountEl() {
    return document.getElementById('bp-acessos-mount');
  }

  function setHead(title, eyebrow) {
    var t = document.getElementById('bp-acessos-title');
    var e = document.getElementById('bp-acessos-eyebrow');
    if (t) t.textContent = title || 'Acessos';
    if (e) e.textContent = eyebrow || 'Configurações';
  }

  function entendi(mensagem, titulo) {
    var msg = String(mensagem || '');
    var title = titulo || 'Informação';
    if (typeof bpInfoEntendi === 'function') {
      bpInfoEntendi(msg, title);
      return;
    }
    if (typeof mostrarErro === 'function' && document.getElementById('modal-erro')) {
      mostrarErro(msg, null, title, null, { okLabel: 'Entendi' });
      return;
    }
    if (typeof toast === 'function') toast(msg, 'info');
  }

  /** Força CTAs do #modal-confirm para tipografia neutra (sem fundo de botão). */
  function styleNeutralConfirmCtas(opts) {
    opts = opts || {};
    setTimeout(function () {
      try {
        var ok = document.getElementById('confirm-ok-btn');
        var cancel = document.getElementById('confirm-cancel-btn');
        if (ok) {
          ok.className = 'btn bp-btn-ink-strong btn-modal-compact';
          ok.textContent = opts.okLabel || 'Entendi';
          ok.style.background = 'transparent';
          ok.style.boxShadow = 'none';
          ok.style.border = 'none';
        }
        if (cancel) {
          if (opts.hideCancel) {
            cancel.style.display = 'none';
          } else {
            cancel.className = 'btn bp-btn-ink-muted btn-modal-compact';
            cancel.textContent = opts.cancelLabel || 'Cancelar';
            cancel.style.background = 'transparent';
            cancel.style.boxShadow = 'none';
            cancel.style.border = 'none';
            cancel.style.display = '';
          }
        }
      } catch (_) {}
    }, 40);
  }

  function iconWarn() {
    return (
      '<span class="bp-acessos-ico-warn" aria-hidden="true">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none">' +
      '<path d="M12 9v4M12 17h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>' +
      '</svg></span>'
    );
  }

  function roleLabel(r) {
    if (r === 'admin') return 'Administrador';
    if (r === 'gerente') return 'Gerente';
    if (r === 'operador') return 'Operador';
    return r || '—';
  }

  function defaultTabsForRole(role) {
    var map = {};
    if (typeof BP_ACCESS_TABS === 'undefined') return map;
    var defaults = typeof bpAccessDefaults === 'function' ? bpAccessDefaults() : {};
    var over = typeof bpLoadAccessOverrides === 'function' ? bpLoadAccessOverrides() : {};
    BP_ACCESS_TABS.forEach(function (tab) {
      var on = defaults[role] && defaults[role][tab.id];
      if (over[role] && typeof over[role][tab.id] === 'boolean') on = over[role][tab.id];
      map[tab.id] = !!on;
    });
    return map;
  }

  function showAcessosTab() {
    try {
      if (typeof activeTab !== 'undefined' && activeTab && activeTab !== 'acessos') {
        RETURN_TAB = activeTab;
      }
    } catch (_) {}
    try {
      if (typeof activeTab !== 'undefined') activeTab = 'acessos';
      g.activeTab = 'acessos';
    } catch (_) {}
    document.querySelectorAll('.tab-pane').forEach(function (p) {
      p.classList.remove('active');
    });
    var pane = document.getElementById('tab-acessos');
    if (pane) pane.classList.add('active');
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.classList.remove('active');
      n.setAttribute('aria-selected', 'false');
    });
    try {
      document.body.classList.add('bp-acessos-open');
    } catch (_) {}
  }

  function leaveAcessosTab() {
    STACK = [];
    INVITE_ACCESS = null;
    try {
      document.body.classList.remove('bp-acessos-open');
    } catch (_) {}
    var ret = RETURN_TAB || 'dashboard';
    RETURN_TAB = null;
    try {
      if (typeof activeTab !== 'undefined') activeTab = ret;
      g.activeTab = ret;
    } catch (_) {}
    var pane = document.getElementById('tab-acessos');
    if (pane) pane.classList.remove('active');
    var target = document.getElementById('tab-' + ret);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-item').forEach(function (n) {
      var on = n.getAttribute('data-tab') === ret;
      n.classList.toggle('active', on);
      n.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (typeof ativarAbaAtiva === 'function') {
      try {
        ativarAbaAtiva();
      } catch (_) {}
    }
  }

  function pushView(name) {
    STACK.push(name);
  }

  function popView() {
    if (STACK.length <= 1) {
      leaveAcessosTab();
      return;
    }
    STACK.pop();
    var top = STACK[STACK.length - 1];
    if (top === 'hub') renderHub();
    else if (top === 'org') openOrg(true);
    else if (top === 'conta') openConta(true);
    else if (top === 'membros') openMembros(true);
    else if (top === 'niveis') openNiveis(true);
    else if (top === 'convidar') openConvidar(true);
    else renderHub();
  }

  async function authHeaders() {
    var session = null;
    try {
      var r = await supabaseClient.auth.getSession();
      session = r && r.data && r.data.session;
    } catch (_) {}
    if (!session || !session.access_token) {
      throw new Error('Sessão terminada. Volte a iniciar sessão.');
    }
    return {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + session.access_token,
      apikey: typeof SUPABASE_ANON_KEY !== 'undefined' ? SUPABASE_ANON_KEY : ''
    };
  }

  /**
   * Classificação honesta de erros de rede:
   * só NETWORK se o fetch falhar de verdade (TypeError / Failed to fetch).
   * Nunca usar navigator.onLine sozinho para acusar “rede instável”.
   */
  async function edgePost(url, body) {
    var headers = await authHeaders();
    var resp;
    try {
      resp = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body || {})
      });
    } catch (e) {
      var net = new Error(
        'Não foi possível contactar o servidor. Verifique a ligação e tente novamente.'
      );
      net.code = 'NETWORK';
      throw net;
    }
    var data = null;
    try {
      data = await resp.json();
    } catch (_) {
      data = {};
    }
    if (!resp.ok) {
      var msg = (data && data.error) || 'Pedido não concluído.';
      if (resp.status === 404) {
        msg =
          'Função no servidor não encontrada (404). Publique super-worker (convite) / set-membro-bloqueio no Supabase ou confirme o URL.';
      }
      var ex = new Error(msg);
      ex.code = resp.status === 404 ? 'NOT_FOUND' : 'EDGE';
      ex.status = resp.status;
      throw ex;
    }
    return data;
  }

  function explainEdgeError(e) {
    if (!e) {
      entendi('Não foi possível concluir a operação.', 'Operação incompleta');
      return;
    }
    if (e.code === 'NETWORK') {
      entendi(e.message, 'Ligação');
      return;
    }
    entendi(e.message || 'Não foi possível concluir a operação.', 'Operação incompleta');
  }

  /**
   * Step-up sem mentir sobre a rede.
   * 1) Preferência: supabase.auth.signInWithPassword (mesmo caminho do login)
   *    com __bpAuthReauthInProgress para NÃO reentrar app / sync de login.
   * 2) Fallback HTTP /auth/v1/token se o cliente falhar de forma atípica.
   * 404 = URL/função em falta (mensagem explícita, não "rede instável").
   */
  function isAuthCredentialError(err) {
    if (!err) return false;
    var m = String(err.message || err.error_description || err.msg || '').toLowerCase();
    var st = err.status || err.statusCode || 0;
    if (st === 400 || st === 401) return true;
    return /invalid login|invalid credentials|wrong password|email not confirmed|user not found|invalid_grant/.test(m);
  }

  function isNetworkFailure(err) {
    if (!err) return false;
    if (typeof TypeError !== 'undefined' && err instanceof TypeError) return true;
    var m = String(err.message || '').toLowerCase();
    return /failed to fetch|networkerror|load failed|err_network|econnrefused|enotfound/.test(m);
  }

  async function verifyPasswordWithAuthApi(email, password) {
    window.__bpAuthReauthInProgress = true;
    try {
      /* Caminho principal: mesmo do ecrã de login */
      var res = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
      if (res && res.error) {
        if (isAuthCredentialError(res.error)) {
          return { ok: false, reason: 'credentials', message: 'Palavra-passe incorrecta.' };
        }
        if (isNetworkFailure(res.error)) {
          return {
            ok: false,
            reason: 'network',
            message: 'Não foi possível contactar o servidor de autenticação. Tente novamente.'
          };
        }
        var st = res.error.status || 0;
        if (st === 404) {
          return {
            ok: false,
            reason: 'not_found',
            message: 'Serviço de autenticação não encontrado (404). Verifique a URL do projecto Supabase.'
          };
        }
        return {
          ok: false,
          reason: 'server',
          message: res.error.message || 'Não foi possível validar a palavra-passe.'
        };
      }
      return { ok: true };
    } catch (e) {
      if (isNetworkFailure(e)) {
        return {
          ok: false,
          reason: 'network',
          message: 'Não foi possível contactar o servidor de autenticação. Tente novamente.'
        };
      }
      /* Fallback HTTP explícito */
      try {
        var baseUrl = String((typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL) || '').replace(/\/$/, '');
        var anon = (typeof SUPABASE_ANON_KEY !== 'undefined' && SUPABASE_ANON_KEY) || '';
        if (!baseUrl || !anon) {
          return { ok: false, reason: 'config', message: 'Configuração Auth incompleta.' };
        }
        var url = baseUrl + '/auth/v1/token?grant_type=password';
        var resp = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: anon,
            Authorization: 'Bearer ' + anon
          },
          body: JSON.stringify({ email: email, password: password })
        });
        if (resp.ok) return { ok: true };
        if (resp.status === 400 || resp.status === 401) {
          return { ok: false, reason: 'credentials', message: 'Palavra-passe incorrecta.' };
        }
        if (resp.status === 404) {
          return {
            ok: false,
            reason: 'not_found',
            message: 'Endpoint Auth 404. Confirme SUPABASE_URL do projecto.'
          };
        }
        return {
          ok: false,
          reason: 'server',
          message: 'Autenticação devolveu HTTP ' + resp.status + '.'
        };
      } catch (e2) {
        if (isNetworkFailure(e2)) {
          return {
            ok: false,
            reason: 'network',
            message: 'Não foi possível contactar o servidor de autenticação. Tente novamente.'
          };
        }
        return {
          ok: false,
          reason: 'server',
          message: (e && e.message) || 'Não foi possível validar a palavra-passe.'
        };
      }
    } finally {
      try {
        window.__bpAuthReauthInProgress = false;
      } catch (_) {}
    }
  }

  function bpReauthPassword() {
    return new Promise(function (resolve) {
      var email = '';

      function run() {
        var ov = document.getElementById('bp-reauth-overlay');
        if (ov) ov.remove();
        ov = document.createElement('div');
        ov.id = 'bp-reauth-overlay';
        ov.className = 'modal-overlay modal-overlay--center open';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-labelledby', 'bp-reauth-title');
        ov.style.display = 'flex';
        ov.innerHTML =
          '<div class="modal-confirm-sheet bp-reauth-sheet">' +
          '<h2 id="bp-reauth-title" class="confirm-title">Confirmar palavra-passe</h2>' +
          '<p class="confirm-message">Para continuar, introduza a palavra-passe desta conta.</p>' +
          '<div class="input-group bp-reauth-field">' +
          '<label class="input-label" for="bp-reauth-pass">Palavra-passe</label>' +
          '<input type="password" id="bp-reauth-pass" class="input-field" autocomplete="current-password" />' +
          '</div>' +
          '<p class="login-error bp-reauth-err" id="bp-reauth-err" hidden></p>' +
          '<div class="confirm-actions">' +
          '<button type="button" class="btn bp-btn-ink-muted btn-modal-compact" data-reauth-cancel>Cancelar</button>' +
          '<button type="button" class="btn bp-btn-ink-strong btn-modal-compact" data-reauth-ok>Confirmar</button>' +
          '</div></div>';
        document.body.appendChild(ov);

        var settled = false;
        function close(ok) {
          if (settled) return;
          settled = true;
          try {
            document.removeEventListener('keydown', onEsc, true);
          } catch (_) {}
          try {
            ov.remove();
          } catch (_) {}
          resolve(!!ok);
        }
        function onEsc(e) {
          if (e.key !== 'Escape') return;
          e.preventDefault();
          close(false);
        }
        document.addEventListener('keydown', onEsc, true);
        ov.addEventListener('click', function (e) {
          if (e.target === ov) close(false);
        });
        ov.querySelector('[data-reauth-cancel]').onclick = function () {
          close(false);
        };
        ov.querySelector('[data-reauth-ok]').onclick = async function () {
          var passEl = document.getElementById('bp-reauth-pass');
          var pass = (passEl && passEl.value) || '';
          var err = document.getElementById('bp-reauth-err');
          function showErr(text) {
            if (err) {
              err.textContent = text;
              err.hidden = false;
            }
          }
          if (!pass) {
            showErr('Indique a palavra-passe.');
            return;
          }
          if (!email) {
            showErr('Não foi possível identificar o email da sessão. Volte a iniciar sessão.');
            return;
          }
          var okBtn = ov.querySelector('[data-reauth-ok]');
          if (okBtn) {
            okBtn.disabled = true;
            okBtn.setAttribute('aria-busy', 'true');
          }
          try {
            var result = await verifyPasswordWithAuthApi(email, pass);
            if (result.ok) {
              close(true);
              return;
            }
            showErr(result.message || 'Não foi possível validar a palavra-passe.');
          } catch (e) {
            showErr((e && e.message) || 'Não foi possível validar a palavra-passe.');
          }
          if (okBtn) {
            okBtn.disabled = false;
            okBtn.removeAttribute('aria-busy');
          }
        };
        setTimeout(function () {
          try {
            document.getElementById('bp-reauth-pass').focus();
          } catch (_) {}
        }, 120);
      }

      function loadEmailThenRun() {
        try {
          supabaseClient.auth.getSession().then(function (s) {
            email =
              (s && s.data && s.data.session && s.data.session.user && s.data.session.user.email) || '';
            if (email) {
              run();
              return;
            }
            supabaseClient.auth.getUser().then(function (r) {
              email = (r && r.data && r.data.user && r.data.user.email) || '';
              run();
            }).catch(function () {
              run();
            });
          }).catch(function () {
            run();
          });
        } catch (_) {
          run();
        }
      }

      loadEmailThenRun();
    });
  }

  /** Modal dinâmico: abas efectivamente seleccionadas + reservas do responsável */
  function explicarNivelDinamico(role, tabsMap) {
    return new Promise(function (resolve) {
      var labelsOn = [];
      var labelsOff = [];
      if (typeof BP_ACCESS_TABS !== 'undefined' && tabsMap) {
        BP_ACCESS_TABS.forEach(function (tab) {
          if (tabsMap[tab.id]) labelsOn.push(tab.label);
          else labelsOff.push(tab.label);
        });
      }
      var titulo = role === 'gerente' ? 'Nível gerente' : 'Nível operador';
      var intro =
        role === 'gerente'
          ? 'Com base na selecção actual, este gerente terá acesso às áreas indicadas abaixo.'
          : 'Com base na selecção actual, este operador terá acesso às áreas indicadas abaixo.';

      var html =
        '<div class="bp-acessos-nivel-doc">' +
        '<p class="bp-acessos-nivel-intro">' +
        esc(intro) +
        '</p>' +
        '<p class="bp-acessos-nivel-h">Áreas com acesso</p>';
      if (labelsOn.length) {
        html +=
          '<ul class="bp-acessos-nivel-list">' +
          labelsOn
            .map(function (x) {
              return '<li>' + esc(x) + '</li>';
            })
            .join('') +
          '</ul>';
      } else {
        html += '<p class="bp-acessos-meta">Nenhuma área seleccionada.</p>';
      }
      if (labelsOff.length) {
        html +=
          '<p class="bp-acessos-nivel-h">Áreas sem acesso</p><ul class="bp-acessos-nivel-list">' +
          labelsOff
            .map(function (x) {
              return '<li>' + esc(x) + '</li>';
            })
            .join('') +
          '</ul>';
      }
      html +=
        '<p class="bp-acessos-nivel-h bp-acessos-nivel-h--risk">' +
        iconWarn() +
        'Reservado ao responsável</p><ul class="bp-acessos-nivel-list bp-acessos-nivel-list--risk">' +
        SO_RESPONSAVEL.map(function (x) {
          return '<li>' + esc(x) + '</li>';
        }).join('') +
        '</ul></div>';

      if (typeof showConfirmModal === 'function') {
        var p = showConfirmModal(titulo, ' ', false, {
          confirmLabel: 'Entendi',
          cancelLabel: 'Fechar',
          inkButtons: true
        });
        styleNeutralConfirmCtas({ okLabel: 'Entendi', hideCancel: true });
        setTimeout(function () {
          try {
            var msg = document.getElementById('confirm-message');
            if (msg) {
              msg.innerHTML = html;
              msg.classList.add('bp-acessos-confirm-rich');
            }
          } catch (_) {}
        }, 60);
        p.then(function () {
          resolve(true);
        }).catch(function () {
          resolve(true);
        });
        return;
      }
      entendi(intro, titulo);
      resolve(true);
    });
  }

  /** Escolher abas para o novo membro (após escolher nível) */
  function escolherAcessosNivel(role) {
    return new Promise(function (resolve) {
      if (typeof BP_ACCESS_TABS === 'undefined') {
        resolve(defaultTabsForRole(role));
        return;
      }
      var defaults = defaultTabsForRole(role);
      var ov = document.getElementById('bp-access-pick-overlay');
      if (ov) ov.remove();
      ov = document.createElement('div');
      ov.id = 'bp-access-pick-overlay';
      ov.className = 'modal-overlay modal-overlay--center open';
      ov.style.display = 'flex';
      var checks = BP_ACCESS_TABS.map(function (tab) {
        return (
          '<label class="bp-acessos-check"><input type="checkbox" data-tab="' +
          esc(tab.id) +
          '"' +
          (defaults[tab.id] ? ' checked' : '') +
          '/><span>' +
          esc(tab.label) +
          '</span></label>'
        );
      }).join('');
      ov.innerHTML =
        '<div class="modal-confirm-sheet bp-reauth-sheet">' +
        '<h2 class="confirm-title">Acessos do ' +
        esc(role === 'gerente' ? 'gerente' : 'operador') +
        '</h2>' +
        '<p class="confirm-message">Seleccione as áreas que este membro poderá abrir.</p>' +
        '<div class="bp-acessos-pick-list">' +
        checks +
        '</div>' +
        '<div class="confirm-actions">' +
        '<button type="button" class="btn bp-btn-ink-muted btn-modal-compact" data-pick-cancel>Cancelar</button>' +
        '<button type="button" class="btn bp-btn-ink-strong btn-modal-compact" data-pick-ok>Continuar</button>' +
        '</div></div>';
      document.body.appendChild(ov);
      function finish(map) {
        try {
          ov.remove();
        } catch (_) {}
        resolve(map);
      }
      ov.querySelector('[data-pick-cancel]').onclick = function () {
        finish(null);
      };
      ov.querySelector('[data-pick-ok]').onclick = function () {
        var map = {};
        ov.querySelectorAll('input[data-tab]').forEach(function (inp) {
          map[inp.getAttribute('data-tab')] = !!inp.checked;
        });
        finish(map);
      };
      ov.addEventListener('click', function (e) {
        if (e.target === ov) finish(null);
      });
    });
  }

  async function onRoleChosen(role) {
    if (!role) return;
    var map = await escolherAcessosNivel(role);
    if (!map) {
      /* cancelou selecção de abas — limpar nível */
      var sel = document.getElementById('bp-inv-role');
      if (sel) sel.value = '';
      INVITE_ACCESS = null;
      return;
    }
    INVITE_ACCESS = { role: role, tabs: map };
    await explicarNivelDinamico(role, map);
  }

  async function loadMembros() {
    var sid = state.config && state.config.salaoId;
    if (!sid) return [];
    var { data, error } = await supabaseClient
      .from('profiles')
      .select('user_id, nome, role, email, bloqueado, ativo, is_owner')
      .eq('salao_id', sid)
      .order('nome');
    if (error) throw error;
    return data || [];
  }

  async function loadSalaoNome() {
    var sid = state.config && state.config.salaoId;
    if (!sid) return (state.config && state.config.storeName) || 'Organização';
    try {
      var { data } = await supabaseClient.from('saloes').select('nome').eq('id', sid).maybeSingle();
      if (data && data.nome) return data.nome;
    } catch (_) {}
    return (state.config && state.config.storeName) || 'Organização';
  }

  function renderHub() {
    setHead('Acessos', 'Configurações');
    var body = mountEl();
    if (!body) return;
    body.innerHTML =
      '<ul class="bp-acessos-menu">' +
      '<li><button type="button" class="bp-acessos-row" data-go="org"><span class="bp-acessos-row-label">Organização</span><span class="bp-acessos-row-hint">Nome do espaço</span></button></li>' +
      '<li><button type="button" class="bp-acessos-row" data-go="conta"><span class="bp-acessos-row-label">A sua conta</span><span class="bp-acessos-row-hint">Nome e email</span></button></li>' +
      '<li><button type="button" class="bp-acessos-row" data-go="membros"><span class="bp-acessos-row-label">Membros</span><span class="bp-acessos-row-hint">Equipa e estados de acesso</span></button></li>' +
      '<li><button type="button" class="bp-acessos-row" data-go="niveis"><span class="bp-acessos-row-label">Níveis de acesso</span><span class="bp-acessos-row-hint">Gerente e operador</span></button></li>' +
      '<li><button type="button" class="bp-acessos-row" data-go="cancelamentos"><span class="bp-acessos-row-label">Cancelamentos</span><span class="bp-acessos-row-hint">Vendas, chaves e suspensão</span></button></li>' +
      '</ul>';
    body.querySelectorAll('[data-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var go = btn.getAttribute('data-go');
        if (go === 'org') openOrg(false);
        else if (go === 'conta') openConta(false);
        else if (go === 'membros') openMembros(false);
        else if (go === 'niveis') openNiveis(false);
        else if (go === 'cancelamentos') openCancelamentos(false);
      });
    });
  }

  /**
   * Resolve salao_id a partir das fontes reais da app (não só state.salao_id).
   * Auth grava em state.config.salaoId + bp_salao_id_cache.
   */
  function resolveSalaoId() {
    var sid = null;
    try {
      if (typeof getSalaoId === 'function') {
        sid = getSalaoId();
        if (sid) return String(sid);
      }
    } catch (_) {}
    try {
      var st = typeof state !== 'undefined' ? state : window.state;
      if (st) {
        if (st.salao_id) return String(st.salao_id);
        if (st.config && st.config.salaoId) return String(st.config.salaoId);
        if (st.config && st.config.salao_id) return String(st.config.salao_id);
      }
    } catch (_) {}
    try {
      var cached = localStorage.getItem('bp_salao_id_cache');
      if (cached && String(cached).trim()) return String(cached).trim();
    } catch (_) {}
    return null;
  }

  /**
   * Governação de cancelamento — estado real do salão e da equipa.
   * Não executa cancelamento de venda (isso é o serviço da Caixa).
   */
  async function openCancelamentos(fromStack) {
    if (!fromStack) pushView('cancelamentos');
    setHead('Cancelamentos', 'Acessos');
    var body = mountEl();
    if (!body) return;

    body.innerHTML = '<p class="bp-acessos-status">A carregar…</p>';

    var histHtml = '';
    try {
      if (typeof BPCancelAudit !== 'undefined' && BPCancelAudit.list) {
        var events = BPCancelAudit.list(30);
        if (events.length) {
          histHtml =
            '<p class="bp-acessos-meta"><strong>Histórico neste dispositivo</strong></p><ul class="bp-acessos-audit">';
          events.forEach(function (ev) {
            var when = (ev.ts || '').replace('T', ' ').slice(0, 19);
            var label = ev.type || 'evento';
            var detail =
              ev.motivo ||
              ev.message ||
              ev.email ||
              (ev.movimento_id ? 'venda ' + ev.movimento_id : '') ||
              '';
            histHtml +=
              '<li><span class="bp-acessos-audit-when">' +
              esc(when) +
              '</span> <strong>' +
              esc(label) +
              '</strong> ' +
              esc(String(detail).slice(0, 120)) +
              '</li>';
          });
          histHtml += '</ul>';
        }
      }
    } catch (_) {}

    var suspenso = false;
    var membros = [];
    var sessionOk = true;
    var schemaCaps = true;
    var schemaSuspendCol = true;
    var loadErr = '';
    var sid = resolveSalaoId();

    if (!sid || typeof supabaseClient === 'undefined' || !supabaseClient) {
      sessionOk = false;
      loadErr =
        'Não foi possível identificar a organização desta sessão. Feche e volte a iniciar sessão.';
    } else {
      try {
        var cfg = await supabaseClient
          .from('salao_config')
          .select('cancelamentos_suspensos')
          .eq('salao_id', sid)
          .maybeSingle();
        if (cfg.error) {
          var em = String(cfg.error.message || cfg.error.code || '');
          if (/cancelamentos_suspensos|column/i.test(em)) {
            schemaSuspendCol = false;
          } else {
            loadErr = em || 'Não foi possível ler a configuração do salão.';
          }
        } else if (cfg.data) {
          suspenso = !!cfg.data.cancelamentos_suspensos;
        }
      } catch (e1) {
        loadErr = (e1 && e1.message) || 'Falha ao ler configuração.';
      }

      try {
        var mem = await supabaseClient
          .from('profiles')
          .select(
            'user_id, nome, role, is_owner, bloqueado, ativo, cancel_solicitar, cancel_aprovar, cancel_executar'
          )
          .eq('salao_id', sid)
          .order('nome');
        if (mem.error) {
          var em2 = String(mem.error.message || mem.error.code || '');
          if (/cancel_solicitar|cancel_aprovar|cancel_executar|column/i.test(em2)) {
            schemaCaps = false;
            var mem2 = await supabaseClient
              .from('profiles')
              .select('user_id, nome, role, is_owner, bloqueado, ativo')
              .eq('salao_id', sid)
              .order('nome');
            if (!mem2.error) membros = mem2.data || [];
            else loadErr = loadErr || em2;
          } else {
            loadErr = loadErr || em2;
          }
        } else {
          membros = mem.data || [];
        }
      } catch (e2) {
        if (!loadErr) loadErr = (e2 && e2.message) || 'Falha ao listar a equipa.';
      }
    }

    var estadoLine = '';
    if (!sessionOk) {
      estadoLine = 'Sessão sem organização associada.';
    } else if (suspenso) {
      estadoLine = 'Cancelamentos de venda estão suspensos neste salão.';
    } else {
      estadoLine = 'Cancelamentos de venda estão activos, sujeitos às permissões de cada membro.';
    }

    var lista = '';
    var activos = (membros || []).filter(function (m) {
      return !(m.bloqueado || m.ativo === false);
    });
    if (!sessionOk) {
      lista = '<p class="bp-acessos-meta">Equipa indisponível até a sessão estar completa.</p>';
    } else if (activos.length) {
      lista = '<ul class="bp-acessos-menu bp-acessos-cancel-list">';
      activos.forEach(function (m) {
        var caps = [];
        if (m.is_owner) caps.push('Proprietário');
        if (schemaCaps) {
          if (m.cancel_solicitar) caps.push('Solicitar');
          if (m.cancel_aprovar) caps.push('Aprovar');
          if (m.cancel_executar) caps.push('Executar');
        }
        if (!caps.length) caps.push(schemaCaps ? 'Sem poderes de cancelamento' : 'Papel: ' + roleLabel(m.role));
        lista +=
          '<li class="bp-acessos-row bp-acessos-row-static">' +
          '<span class="bp-acessos-row-label">' +
          esc(m.nome || '—') +
          '</span>' +
          '<span class="bp-acessos-row-hint">' +
          esc(roleLabel(m.role)) +
          ' · ' +
          esc(caps.join(' · ')) +
          '</span></li>';
      });
      lista += '</ul>';
    } else {
      lista =
        '<p class="bp-acessos-meta">Ainda não há membros activos listados para este salão.</p>';
    }

    var noteBits = [];
    if (!schemaCaps) {
      noteBits.push(
        'As colunas de capacidade de cancelamento em profiles ainda não estão disponíveis; a lista mostra apenas o papel.'
      );
    }
    if (!schemaSuspendCol) {
      noteBits.push(
        'O indicador de suspensão global ainda não está na configuração do salão.'
      );
    }
    var noteHtml = noteBits.length
      ? '<p class="bp-acessos-meta">' + esc(noteBits.join(' ')) + '</p>'
      : '';

    body.innerHTML =
      '<div class="bp-acessos-panel">' +
      '<p class="bp-acessos-status" role="status">' +
      esc(estadoLine) +
      '</p>' +
      (loadErr && !sessionOk
        ? '<p class="bp-acessos-meta" role="alert">' + esc(loadErr) + '</p>'
        : loadErr && sessionOk
          ? '<p class="bp-acessos-meta" role="alert">' + esc(loadErr) + '</p>'
          : '') +
      '<p class="bp-acessos-meta"><strong>Equipa e capacidades</strong></p>' +
      lista +
      noteHtml +
      histHtml +
      '</div>';
  }

  function openHub() {
    if (typeof bpPode === 'function' && !bpPode(['admin'])) {
      if (typeof toast === 'function') {
        toast('Apenas o responsável da organização gere os acessos.', 'warning');
      }
      return;
    }
    if (!document.getElementById('tab-acessos') || !mountEl()) {
      if (typeof toast === 'function') toast('Ecrã de acessos indisponível.', 'error');
      return;
    }
    STACK = ['hub'];
    showAcessosTab();
    renderHub();
  }

  async function openOrg(fromStack) {
    if (!fromStack) pushView('org');
    setHead('Organização', 'Acessos');
    var body = mountEl();
    body.innerHTML = '<p class="bp-acessos-status">A carregar…</p>';
    try {
      var nome = await loadSalaoNome();
      body.innerHTML =
        '<div class="bp-acessos-panel">' +
        '<div class="input-group"><label class="input-label">Nome da organização</label>' +
        '<input type="text" class="input-field" id="bp-org-nome" value="' +
        esc(nome) +
        '" autocomplete="organization" /></div>' +
        '<button type="button" class="btn btn-primary btn-block" id="bp-org-save">Guardar</button></div>';
      document.getElementById('bp-org-save').onclick = async function () {
        var n = (document.getElementById('bp-org-nome').value || '').trim();
        if (!n) {
          toast('Indique o nome da organização.', 'warning');
          return;
        }
        if (!(await bpReauthPassword())) return;
        try {
          var { error } = await supabaseClient.from('saloes').update({ nome: n }).eq('id', state.config.salaoId);
          if (error) throw error;
          state.config.storeName = n;
          toast('Nome actualizado.', 'success');
        } catch (e) {
          explainEdgeError(e);
        }
      };
    } catch (e) {
      body.innerHTML = '<p class="bp-acessos-status">Não foi possível carregar.</p>';
    }
  }

  async function openConta(fromStack) {
    if (!fromStack) pushView('conta');
    setHead('A sua conta', 'Acessos');
    var body = mountEl();
    body.innerHTML = '<p class="bp-acessos-status">A carregar…</p>';
    try {
      var u = await supabaseClient.auth.getUser();
      var user = u && u.data && u.data.user;
      var { data: prof } = await supabaseClient
        .from('profiles')
        .select('nome, email, role')
        .eq('user_id', user.id)
        .maybeSingle();
      body.innerHTML =
        '<div class="bp-acessos-panel">' +
        '<div class="input-group"><label class="input-label">Nome</label>' +
        '<input type="text" class="input-field" id="bp-conta-nome" value="' +
        esc((prof && prof.nome) || '') +
        '" /></div>' +
        '<div class="input-group"><label class="input-label">Email</label>' +
        '<input type="text" class="input-field" value="' +
        esc((user && user.email) || '') +
        '" disabled /></div>' +
        '<p class="bp-acessos-meta">Nível: ' +
        esc(roleLabel(prof && prof.role)) +
        '</p>' +
        '<button type="button" class="btn btn-primary btn-block" id="bp-conta-save">Guardar nome</button></div>';
      document.getElementById('bp-conta-save').onclick = async function () {
        var n = (document.getElementById('bp-conta-nome').value || '').trim();
        if (!n) {
          toast('Indique o seu nome.', 'warning');
          return;
        }
        try {
          var { error } = await supabaseClient.from('profiles').update({ nome: n }).eq('user_id', user.id);
          if (error) throw error;
          toast('Nome actualizado.', 'success');
        } catch (e) {
          explainEdgeError(e);
        }
      };
    } catch (e) {
      body.innerHTML = '<p class="bp-acessos-status">Não foi possível carregar a conta.</p>';
    }
  }

  async function openMembros(fromStack) {
    if (!fromStack) pushView('membros');
    setHead('Membros', 'Acessos');
    var body = mountEl();
    body.innerHTML = '<p class="bp-acessos-status">A carregar…</p>';
    try {
      var list = await loadMembros();
      var html =
        '<div class="bp-acessos-panel">' +
        '<button type="button" class="btn btn-primary btn-block" id="bp-membro-add">Adicionar membro</button>' +
        '<ul class="bp-acessos-menu bp-acessos-menu--members">';
      list.forEach(function (m) {
        var st = m.bloqueado ? 'Acesso suspenso' : m.ativo === false ? 'Inactivo' : 'Activo';
        html +=
          '<li><button type="button" class="bp-acessos-row" data-uid="' +
          esc(m.user_id) +
          '"><span class="bp-acessos-row-label">' +
          esc(m.nome || m.email || 'Membro') +
          '</span><span class="bp-acessos-row-hint">' +
          esc(roleLabel(m.role)) +
          ' · ' +
          esc(st) +
          '</span></button></li>';
      });
      html += '</ul></div>';
      body.innerHTML = html;
      document.getElementById('bp-membro-add').onclick = function () {
        openConvidar(false);
      };
      body.querySelectorAll('[data-uid]').forEach(function (btn) {
        btn.onclick = function () {
          openMembroDetalhe(btn.getAttribute('data-uid'));
        };
      });
    } catch (e) {
      body.innerHTML = '<p class="bp-acessos-status">' + esc((e && e.message) || 'Erro ao listar') + '</p>';
    }
  }

  /**
   * Novo membro — jornada por etapas (Etapa 3).
   * Passos: 1 Identidade → 2 Nível → 3 Áreas → 4 Cancelamento → 5 Credencial → 6 Confirmar
   * Erros por campo (vazio / formato / conflito); nenhuma acção silenciosa.
   */
  function openConvidar(fromStack) {
    if (!fromStack) pushView('convidar');
    INVITE_ACCESS = null;
    setHead('Novo membro', 'Membros');

    var wiz = {
      step: 1,
      max: 6,
      nome: '',
      email: '',
      role: '',
      tabs: null,
      cancel_solicitar: false,
      cancel_executar: false,
      cancel_aprovar: false,
      pass: '',
    };

    function fieldErr(id, msg) {
      var err = document.getElementById('err-' + id);
      var input = document.getElementById(id);
      var grp = input && input.closest ? input.closest('.input-group') : null;
      if (err) {
        err.textContent = msg || '';
        err.hidden = !msg;
      }
      if (grp) {
        if (msg) grp.classList.add('is-invalid');
        else grp.classList.remove('is-invalid');
      }
      if (msg && input) {
        try {
          input.focus();
        } catch (_) {}
      }
    }

    function clearFieldErrs() {
      ['bp-inv-nome', 'bp-inv-email', 'bp-inv-role', 'bp-inv-pass'].forEach(function (id) {
        fieldErr(id, '');
      });
      var banner = document.getElementById('bp-inv-banner');
      if (banner) {
        banner.textContent = '';
        banner.hidden = true;
      }
    }

    function banner(msg, kind) {
      var el = document.getElementById('bp-inv-banner');
      if (!el) return;
      el.textContent = msg || '';
      el.hidden = !msg;
      el.setAttribute('data-kind', kind || 'info');
      if (msg) el.removeAttribute('hidden');
    }

    function stepTitle(n) {
      return (
        {
          1: 'Identidade',
          2: 'Nível',
          3: 'Áreas da aplicação',
          4: 'Cancelamento de vendas',
          5: 'Credencial inicial',
          6: 'Confirmar',
        }[n] || ''
      );
    }

    function validateEmail(v) {
      if (!v) return 'Indique o email de acesso.';
      if (v.length > 180) return 'Email demasiado longo.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Email inválido. Use o formato nome@dominio.';
      return '';
    }

    function validateNome(v) {
      if (!v) return 'Indique o nome do colaborador.';
      if (v.length < 2) return 'Nome demasiado curto (mínimo 2 caracteres).';
      if (v.length > 80) return 'Nome demasiado longo (máximo 80 caracteres).';
      return '';
    }

    function validatePass(v) {
      if (!v) return '';
      if (v.length < 8) return 'A palavra-passe deve ter pelo menos 8 caracteres.';
      if (v.length > 72) return 'Palavra-passe demasiado longa.';
      if (!/[0-9A-Za-z]/.test(v)) return 'Use letras ou números na palavra-passe.';
      return '';
    }

    function validateStep(n) {
      clearFieldErrs();
      if (n === 1) {
        var ne = validateNome(wiz.nome);
        var ee = validateEmail(wiz.email);
        if (ne) fieldErr('bp-inv-nome', ne);
        if (ee) fieldErr('bp-inv-email', ee);
        if (ne || ee) {
          banner('Corrija os campos assinalados para continuar.', 'error');
          return false;
        }
        return true;
      }
      if (n === 2) {
        if (!wiz.role) {
          fieldErr('bp-inv-role', 'Seleccione operador ou gerente.');
          banner('Escolha o nível antes de avançar.', 'error');
          return false;
        }
        return true;
      }
      if (n === 3) {
        if (!wiz.tabs || typeof wiz.tabs !== 'object') {
          banner('Defina pelo menos as áreas de acesso deste nível.', 'error');
          return false;
        }
        return true;
      }
      if (n === 4) {
        if (wiz.cancel_aprovar && !wiz.cancel_executar && !wiz.cancel_solicitar) {
          banner(
            'Quem aprova cancelamentos deve poder solicitar ou executar. Ajuste as opções.',
            'error'
          );
          return false;
        }
        return true;
      }
      if (n === 5) {
        var pe = validatePass(wiz.pass);
        if (pe) {
          fieldErr('bp-inv-pass', pe);
          banner(pe, 'error');
          return false;
        }
        return true;
      }
      return true;
    }

    function readStepIntoWiz() {
      var n = document.getElementById('bp-inv-nome');
      var e = document.getElementById('bp-inv-email');
      var r = document.getElementById('bp-inv-role');
      var p = document.getElementById('bp-inv-pass');
      if (n) wiz.nome = (n.value || '').trim();
      if (e) wiz.email = (e.value || '').trim().toLowerCase();
      if (r) wiz.role = r.value || '';
      if (p) wiz.pass = (p.value || '').trim();
      var cs = document.getElementById('bp-inv-cancel-solicitar');
      var ce = document.getElementById('bp-inv-cancel-executar');
      var ca = document.getElementById('bp-inv-cancel-aprovar');
      if (cs) wiz.cancel_solicitar = !!cs.checked;
      if (ce) wiz.cancel_executar = !!ce.checked;
      if (ca) wiz.cancel_aprovar = !!ca.checked;
    }

    async function ensureTabs() {
      if (wiz.tabs && wiz.role) return true;
      if (!wiz.role) return false;
      var map = await escolherAcessosNivel(wiz.role);
      if (!map) {
        banner('A selecção de áreas foi cancelada. Escolha de novo o nível.', 'error');
        wiz.tabs = null;
        return false;
      }
      wiz.tabs = map;
      INVITE_ACCESS = { role: wiz.role, tabs: map };
      return true;
    }

    function render() {
      var body = mountEl();
      if (!body) return;
      var s = wiz.step;
      var progress =
        '<ol class="bp-inv-steps" role="list" aria-label="Progresso do convite">';
      for (var pi = 1; pi <= wiz.max; pi++) {
        var cls = 'bp-inv-step-item';
        if (pi < s) cls += ' is-done';
        if (pi === s) cls += ' is-active';
        progress +=
          '<li class="' +
          cls +
          '" data-inv-step="' +
          pi +
          '"><span class="bp-inv-step-node"' +
          (pi === s ? ' aria-current="step"' : '') +
          '>' +
          pi +
          '</span></li>';
      }
      progress +=
        '</ol><p class="bp-inv-step-label">' + esc(stepTitle(s)) + '</p>';
      var ban =
        '<p id="bp-inv-banner" class="bp-acessos-status" role="status" hidden></p>';

      var html = '<div class="bp-acessos-panel bp-inv-wizard">' + progress + ban;

      if (s === 1) {
        html +=
          '<div class="input-group" data-field="bp-inv-nome"><label class="input-label" for="bp-inv-nome">Nome</label>' +
          '<input type="text" class="input-field" id="bp-inv-nome" maxlength="80" autocomplete="name" value="' +
          esc(wiz.nome) +
          '" />' +
          '<p class="bp-field-error" id="err-bp-inv-nome" hidden></p></div>' +
          '<div class="input-group" data-field="bp-inv-email"><label class="input-label" for="bp-inv-email">Email de acesso</label>' +
          '<input type="email" class="input-field" id="bp-inv-email" maxlength="180" autocomplete="off" value="' +
          esc(wiz.email) +
          '" />' +
          '<p class="bp-field-error" id="err-bp-inv-email" hidden></p></div>' +
          '<p class="bp-acessos-meta">Este email será o início de sessão do colaborador neste salão.</p>';
      } else if (s === 2) {
        html +=
          '<div class="input-group" data-field="bp-inv-role"><label class="input-label" for="bp-inv-role">Nível</label>' +
          '<select class="input-field" id="bp-inv-role">' +
          '<option value=""' +
          (!wiz.role ? ' selected' : '') +
          ' disabled>Seleccionar nível</option>' +
          '<option value="operador"' +
          (wiz.role === 'operador' ? ' selected' : '') +
          '>Operador</option>' +
          '<option value="gerente"' +
          (wiz.role === 'gerente' ? ' selected' : '') +
          '>Gerente</option></select>' +
          '<p class="bp-field-error" id="err-bp-inv-role" hidden></p></div>' +
          '<p class="bp-acessos-meta">O nível não concede sozinho poderes de cancelar vendas. Isso define-se no passo seguinte de cancelamento.</p>';
      } else if (s === 3) {
        var tabSummary = '';
        if (wiz.tabs && typeof BP_ACCESS_TABS !== 'undefined') {
          var on = [];
          BP_ACCESS_TABS.forEach(function (tab) {
            if (wiz.tabs[tab.id]) on.push(tab.label);
          });
          tabSummary = on.length
            ? '<p class="bp-acessos-meta"><strong>Áreas seleccionadas:</strong> ' +
              esc(on.join(', ')) +
              '</p>'
            : '<p class="bp-acessos-meta">Nenhuma área seleccionada.</p>';
        } else {
          tabSummary =
            '<p class="bp-acessos-meta">Ainda não definiu as áreas. Use o botão abaixo.</p>';
        }
        html +=
          tabSummary +
          '<button type="button" class="btn btn-secondary btn-block" id="bp-inv-pick-tabs">Definir ou alterar áreas</button>';
      } else if (s === 4) {
        html +=
          '<p class="bp-acessos-meta">Poderes sensíveis sobre vendas já registadas. Por omissão, nenhum está activo.</p>' +
          '<label class="bp-inv-check"><input type="checkbox" id="bp-inv-cancel-solicitar"' +
          (wiz.cancel_solicitar ? ' checked' : '') +
          '/> Pode <strong>solicitar</strong> cancelamento</label>' +
          '<label class="bp-inv-check"><input type="checkbox" id="bp-inv-cancel-executar"' +
          (wiz.cancel_executar ? ' checked' : '') +
          '/> Pode <strong>executar</strong> cancelamento (dentro das regras de tempo)</label>' +
          '<label class="bp-inv-check"><input type="checkbox" id="bp-inv-cancel-aprovar"' +
          (wiz.cancel_aprovar ? ' checked' : '') +
          '/> Pode <strong>aprovar</strong> cancelamentos com mais de 15 minutos (Opção B)</label>' +
          '<p class="bp-acessos-meta">A chave individual de cancelamento é gerida depois, pelo proprietário, quando o schema de governação estiver activo no servidor.</p>';
      } else if (s === 5) {
        html +=
          '<div class="input-group" data-field="bp-inv-pass"><label class="input-label" for="bp-inv-pass">Palavra-passe inicial <span class="login-optional">(opcional)</span></label>' +
          '<input type="password" class="input-field" id="bp-inv-pass" autocomplete="new-password" placeholder="Mínimo 8 caracteres" />' +
          '<p class="bp-field-error" id="err-bp-inv-pass" hidden></p></div>' +
          '<p class="bp-acessos-meta">Se deixar em branco, o colaborador define a palavra-passe pelo email de recuperação. Informe-o por um canal seguro.</p>';
      } else if (s === 6) {
        /* Espelho do passo 6 criar conta: resumo em linhas + Alterar → edição inline */
        var caps = [];
        if (wiz.cancel_solicitar) caps.push('solicitar');
        if (wiz.cancel_executar) caps.push('executar');
        if (wiz.cancel_aprovar) caps.push('aprovar');
        function sumRow(field, label, value, editable, inputType, maxLen) {
          var v = value == null ? '' : String(value);
          var row =
            '<div class="bp-signup-sum-row" data-sum-field="' +
            field +
            '">' +
            '<div class="bp-signup-sum-view">' +
            '<dt>' +
            esc(label) +
            '</dt><dd id="sum-' +
            field +
            '">' +
            esc(v || '—') +
            '</dd></div>';
          if (editable) {
            row +=
              '<button type="button" class="bp-signup-alter" data-edit-field="' +
              field +
              '">Alterar</button>' +
              '<div class="bp-signup-sum-edit" hidden>' +
              '<input type="' +
              (inputType || 'text') +
              '" class="input-field bp-signup-inline-input" id="' +
              field +
              '" maxlength="' +
              (maxLen || 180) +
              '" value="' +
              esc(v) +
              '" />' +
              '<button type="button" class="bp-signup-confirm" data-confirm-field="' +
              field +
              '">Confirmar</button>' +
              '<p class="bp-field-error" id="err-' +
              field +
              '" hidden></p></div>';
          }
          row += '</div>';
          return row;
        }
        html +=
          '<dl class="bp-signup-summary bp-inv-summary">' +
          sumRow('bp-inv-nome', 'Nome', wiz.nome, true, 'text', 80) +
          sumRow('bp-inv-email', 'Email de acesso', wiz.email, true, 'email', 180) +
          sumRow('bp-inv-role-ro', 'Nível', roleLabel(wiz.role), false) +
          sumRow(
            'bp-inv-cancel-ro',
            'Cancelamento',
            caps.length ? caps.join(', ') : 'sem poderes sensíveis',
            false
          ) +
          sumRow(
            'bp-inv-pass-ro',
            'Palavra-passe',
            wiz.pass ? 'Definida por si' : 'A definir pelo colaborador',
            false
          ) +
          '</dl>';
      }

      html +=
        '<div class="bp-inv-actions">' +
        (s > 1
          ? '<button type="button" class="btn btn-secondary" id="bp-inv-prev">Voltar</button>'
          : '') +
        (s < wiz.max
          ? '<button type="button" class="btn btn-primary" id="bp-inv-next">Continuar</button>'
          : '<button type="button" class="btn btn-primary" id="bp-inv-submit">Confirmar e criar</button>') +
        '</div></div>';

      body.innerHTML = html;

      var prev = document.getElementById('bp-inv-prev');

      /* Passo 6: Alterar / Confirmar como no criar conta */
      if (s === 6) {
        body.querySelectorAll('.bp-signup-alter').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var field = btn.getAttribute('data-edit-field');
            var row = btn.closest('.bp-signup-sum-row');
            if (!row) return;
            var view = row.querySelector('.bp-signup-sum-view');
            var edit = row.querySelector('.bp-signup-sum-edit');
            if (view) view.hidden = true;
            btn.hidden = true;
            if (edit) {
              edit.hidden = false;
              var inp = edit.querySelector('input');
              if (inp) {
                try {
                  inp.focus();
                  inp.select();
                } catch (_) {}
              }
            }
          });
        });
        body.querySelectorAll('.bp-signup-confirm').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var field = btn.getAttribute('data-confirm-field');
            var row = btn.closest('.bp-signup-sum-row');
            if (!row || !field) return;
            var inp = row.querySelector('input');
            var val = inp ? String(inp.value || '').trim() : '';
            var errMsg = '';
            if (field === 'bp-inv-nome') {
              errMsg = validateNome(val);
              if (!errMsg) wiz.nome = val;
            } else if (field === 'bp-inv-email') {
              errMsg = validateEmail(val.toLowerCase());
              if (!errMsg) wiz.email = val.toLowerCase();
            }
            var errEl = document.getElementById('err-' + field);
            if (errEl) {
              errEl.textContent = errMsg || '';
              errEl.hidden = !errMsg;
            }
            if (errMsg) return;
            var dd = row.querySelector('dd');
            if (dd) dd.textContent = field === 'bp-inv-email' ? wiz.email : wiz.nome;
            var view = row.querySelector('.bp-signup-sum-view');
            var edit = row.querySelector('.bp-signup-sum-edit');
            var alter = row.querySelector('.bp-signup-alter');
            if (edit) edit.hidden = true;
            if (view) view.hidden = false;
            if (alter) alter.hidden = false;
            banner('', 'info');
          });
        });
      }
      var next = document.getElementById('bp-inv-next');
      var submit = document.getElementById('bp-inv-submit');
      var pick = document.getElementById('bp-inv-pick-tabs');

      if (prev) {
        prev.onclick = function () {
          readStepIntoWiz();
          wiz.step = Math.max(1, wiz.step - 1);
          render();
        };
      }
      if (next) {
        next.onclick = async function () {
          readStepIntoWiz();
          if (wiz.step === 2 && wiz.role && !wiz.tabs) {
            /* ao sair do nível, forçar áreas se ainda não há */
          }
          if (wiz.step === 3) {
            if (!wiz.tabs) {
              var okTabs = await ensureTabs();
              if (!okTabs) return;
            }
          }
          if (!validateStep(wiz.step)) return;
          if (wiz.step === 2) {
            /* após nível válido, se ainda sem tabs, abrir picker no passo 3 */
          }
          wiz.step = Math.min(wiz.max, wiz.step + 1);
          if (wiz.step === 3 && !wiz.tabs) {
            render();
            var ok2 = await ensureTabs();
            if (!ok2) {
              wiz.step = 2;
              render();
              banner('É obrigatório definir as áreas de acesso.', 'error');
              return;
            }
          }
          render();
        };
      }
      if (pick) {
        pick.onclick = async function () {
          readStepIntoWiz();
          if (!wiz.role) {
            banner('Seleccione o nível primeiro.', 'error');
            return;
          }
          var map = await escolherAcessosNivel(wiz.role);
          if (!map) {
            banner('Selecção de áreas cancelada. Nada foi alterado.', 'info');
            return;
          }
          wiz.tabs = map;
          INVITE_ACCESS = { role: wiz.role, tabs: map };
          banner('Áreas actualizadas. Pode continuar.', 'ok');
          render();
        };
      }
      if (submit) {
        submit.onclick = async function () {
          readStepIntoWiz();
          /* Se edição inline estiver aberta, ler valores actuais */
          var nInp = document.getElementById('bp-inv-nome');
          var eInp = document.getElementById('bp-inv-email');
          if (nInp) wiz.nome = String(nInp.value || '').trim();
          if (eInp) wiz.email = String(eInp.value || '').trim().toLowerCase();
          var eNome = validateNome(wiz.nome || '');
          var eMail = validateEmail(wiz.email || '');
          if (eNome || eMail) {
            banner(eNome || eMail, 'error');
            var openField = eMail ? 'bp-inv-email' : 'bp-inv-nome';
            var alterBtn = body.querySelector('.bp-signup-alter[data-edit-field="' + openField + '"]');
            if (alterBtn) alterBtn.click();
            var errEl = document.getElementById('err-' + openField);
            if (errEl) {
              errEl.textContent = eNome || eMail;
              errEl.hidden = false;
            }
            return;
          }
          if (!validateStep(2) || !validateStep(3) || !validateStep(4) || !validateStep(5)) {
            banner('Há dados em falta nos passos anteriores. Use Voltar só se precisar de alterar nível ou áreas.', 'error');
            return;
          }
          if (!wiz.tabs) {
            banner('Faltam as áreas de acesso.', 'error');
            return;
          }
          banner('A validar a sua identidade…', 'info');
          submit.disabled = true;
          try {
            if (!(await bpReauthPassword())) {
              banner('Criação cancelada: a palavra-passe do responsável não foi validada.', 'error');
              return;
            }
            banner('A criar o membro no servidor…', 'info');
            var url =
              (typeof INVITE_MEMBRO_EDGE_URL !== 'undefined' && INVITE_MEMBRO_EDGE_URL) ||
              SUPABASE_URL + '/functions/v1/super-worker';
            var res = await edgePost(url, {
              nome: wiz.nome,
              email: wiz.email,
              role: wiz.role,
              password: wiz.pass || undefined,
              access_tabs: wiz.tabs,
              cancel_solicitar: !!wiz.cancel_solicitar,
              cancel_executar: !!wiz.cancel_executar,
              cancel_aprovar: !!wiz.cancel_aprovar,
            });
            var msg =
              (res && res.note) ||
              'Membro criado. Nível e áreas aplicados. Poderes de cancelamento foram enviados ao servidor quando suportados.';
            try {
              if (typeof BPCancelAudit !== 'undefined' && BPCancelAudit.append) {
                BPCancelAudit.append({
                  type: 'membro_criado',
                  email: wiz.email,
                  nome: wiz.nome,
                  role: wiz.role,
                  cancel_solicitar: wiz.cancel_solicitar,
                  cancel_executar: wiz.cancel_executar,
                  cancel_aprovar: wiz.cancel_aprovar,
                });
              }
            } catch (_) {}
            entendi(msg, 'Membro adicionado');
            INVITE_ACCESS = null;
            openMembros(false);
          } catch (e) {
            /* Conflitos de email/IMEI: ficam no passo 6 com edição no campo — sem voltar atrás. */
            var raw = String((e && (e.message || e.error_description || e.msg)) || '');
            var low = raw.toLowerCase();
            var emailConflict =
              low.indexOf('email') >= 0 &&
              (low.indexOf('já') >= 0 ||
                low.indexOf('ja ') >= 0 ||
                low.indexOf('exist') >= 0 ||
                low.indexOf('registered') >= 0 ||
                low.indexOf('already') >= 0 ||
                low.indexOf('duplicate') >= 0 ||
                (e && (e.status === 409 || e.code === '23505')));
            if (emailConflict) {
              var msgEmail =
                raw && raw.length < 160
                  ? raw
                  : 'Este email já tem conta. Use outro email.';
              banner(msgEmail, 'error');
              var alterEmail = document.querySelector(
                '#tab-acessos .bp-signup-alter[data-edit-field="bp-inv-email"]'
              );
              if (alterEmail && !alterEmail.hidden) {
                try {
                  alterEmail.click();
                } catch (_) {}
              }
              var errEmail = document.getElementById('err-bp-inv-email');
              if (errEmail) {
                errEmail.textContent = msgEmail;
                errEmail.hidden = false;
              }
            } else if (e && e.code === 'NETWORK') {
              banner(e.message || 'Não foi possível contactar o servidor. Tente de novo.', 'error');
            } else {
              banner(raw || 'Não foi possível criar o membro.', 'error');
            }
            var m =
              (e && e.message) ||
              'Não foi possível criar o membro. Nada foi assumido como concluído.';
            banner(m, 'error');
          } finally {
            submit.disabled = false;
          }
        };
      }
    }

    render();
  }

  async function openMembroDetalhe(uid) {
    pushView('membro');
    setHead('Membro', 'Membros');
    var body = mountEl();
    body.innerHTML = '<p class="bp-acessos-status">A carregar…</p>';
    try {
      var list = await loadMembros();
      var m = list.filter(function (x) {
        return x.user_id === uid;
      })[0];
      if (!m) {
        body.innerHTML = '<p class="bp-acessos-status">Membro não encontrado.</p>';
        return;
      }
      var st = m.bloqueado ? 'Acesso suspenso' : 'Activo';
      var dangerBtn =
        !m.is_owner &&
        (m.bloqueado
          ? '<button type="button" class="btn btn-primary btn-block" id="bp-membro-block">Repor acesso</button>'
          : '<button type="button" class="btn btn-danger bp-acessos-danger btn-block" id="bp-membro-block">' +
            iconWarn() +
            ' Suspender acesso</button>');
      body.innerHTML =
        '<div class="bp-acessos-panel">' +
        '<p class="bp-acessos-person"><strong>' +
        esc(m.nome || '—') +
        '</strong></p>' +
        '<p class="bp-acessos-meta">' +
        esc(m.email || '') +
        '<br/>' +
        esc(roleLabel(m.role)) +
        ' · ' +
        esc(st) +
        (m.is_owner ? ' · Proprietário' : '') +
        '</p>' +
        (m.is_owner
          ? '<p class="bp-acessos-meta">A conta do proprietário não pode ser suspensa neste ecrã.</p>'
          : dangerBtn) +
        '</div>';
      var b = document.getElementById('bp-membro-block');
      if (b) {
        b.onclick = async function () {
          if (m.bloqueado) {
            if (!(await bpReauthPassword())) return;
            try {
              var urlR =
                (typeof SET_BLOQUEIO_EDGE_URL !== 'undefined' && SET_BLOQUEIO_EDGE_URL) ||
                SUPABASE_URL + '/functions/v1/set-membro-bloqueio';
              await edgePost(urlR, { target_user_id: uid, bloqueado: false });
              entendi('O acesso foi reposto. O membro pode voltar a iniciar sessão.', 'Acesso reposto');
              openMembros(false);
            } catch (e) {
              explainEdgeError(e);
            }
            return;
          }
          var okConfirm = true;
          if (typeof showConfirmModal === 'function') {
            okConfirm = await showConfirmModal(
              'Suspender acesso',
              'Esta pessoa deixa de poder entrar na organização até o acesso ser reposto. Os dados não são eliminados.',
              true,
              { confirmLabel: 'Suspender', cancelLabel: 'Cancelar', inkButtons: true }
            );
            styleNeutralConfirmCtas({ okLabel: 'Suspender', cancelLabel: 'Cancelar' });
            /* danger still red text optional — keep ink neutral per request for confirm */
          }
          if (!okConfirm) return;
          if (!(await bpReauthPassword())) return;
          try {
            var url =
              (typeof SET_BLOQUEIO_EDGE_URL !== 'undefined' && SET_BLOQUEIO_EDGE_URL) ||
              SUPABASE_URL + '/functions/v1/set-membro-bloqueio';
            await edgePost(url, { target_user_id: uid, bloqueado: true });
            entendi('O acesso deste membro foi suspenso. Os dados mantêm-se; só a entrada fica bloqueada até repor.', 'Acesso suspenso');
            openMembros(false);
          } catch (e) {
            explainEdgeError(e);
          }
        };
      }
    } catch (e) {
      body.innerHTML = '<p class="bp-acessos-status">Não foi possível abrir o membro.</p>';
    }
  }

  function openNiveis(fromStack) {
    if (!fromStack) pushView('niveis');
    setHead('Níveis de acesso', 'Acessos');
    var body = mountEl();
    if (typeof bpAccessDefaults !== 'function' || typeof BP_ACCESS_TABS === 'undefined') {
      body.innerHTML =
        '<div class="bp-acessos-panel"><p class="bp-acessos-meta">Definição de níveis indisponível neste momento.</p></div>';
      return;
    }
    var defaults = bpAccessDefaults();
    var over = typeof bpLoadAccessOverrides === 'function' ? bpLoadAccessOverrides() : {};
    var html =
      '<div class="bp-acessos-panel">' +
      '<p class="bp-acessos-meta">Defina o que gerente e operador podem abrir. O responsável mantém sempre o controlo total.</p>' +
      '<div class="bp-acessos-levels">';
    ['gerente', 'operador'].forEach(function (role) {
      var label = role === 'gerente' ? 'Gerente' : 'Operador';
      html +=
        '<section class="bp-acessos-level"><h2 class="bp-acessos-level-title">' +
        label +
        '</h2><ul class="bp-acessos-checks">';
      BP_ACCESS_TABS.forEach(function (tab) {
        var checked = defaults[role][tab.id];
        if (over[role] && typeof over[role][tab.id] === 'boolean') checked = over[role][tab.id];
        html +=
          '<li><label class="bp-acessos-check"><input type="checkbox" data-role="' +
          role +
          '" data-tab="' +
          tab.id +
          '"' +
          (checked ? ' checked' : '') +
          '/><span>' +
          esc(tab.label) +
          '</span></label></li>';
      });
      html += '</ul></section>';
    });
    html +=
      '</div><button type="button" class="btn btn-primary btn-block" id="bp-niveis-save">Guardar níveis</button></div>';
    body.innerHTML = html;
    document.getElementById('bp-niveis-save').onclick = async function () {
      if (!(await bpReauthPassword())) return;
      var overrides = typeof bpLoadAccessOverrides === 'function' ? bpLoadAccessOverrides() : {};
      ['gerente', 'operador'].forEach(function (role) {
        overrides[role] = overrides[role] || {};
        BP_ACCESS_TABS.forEach(function (tab) {
          var inp = body.querySelector('input[data-role="' + role + '"][data-tab="' + tab.id + '"]');
          if (inp) overrides[role][tab.id] = !!inp.checked;
        });
      });
      if (typeof bpSaveAccessOverrides === 'function') bpSaveAccessOverrides(overrides);
      if (typeof aplicarPermissoes === 'function') aplicarPermissoes();
      entendi('Os níveis de acesso de gerente e operador foram actualizados neste dispositivo.', 'Níveis actualizados');
    };
  }

  function wireBack() {
    var btn = document.getElementById('bp-acessos-back');
    if (!btn || btn.dataset.bpBound) return;
    btn.dataset.bpBound = '1';
    btn.addEventListener('click', function () {
      popView();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireBack);
  } else {
    wireBack();
  }

  g.bpOpenAcessosHub = openHub;
  g.bpReauthPassword = bpReauthPassword;
  g.bpLeaveAcessosTab = leaveAcessosTab;
  g.bpAcessosEntendi = entendi;
  g.BP_ACESSOS_SO_RESPONSAVEL = SO_RESPONSAVEL;
})(typeof window !== 'undefined' ? window : this);
