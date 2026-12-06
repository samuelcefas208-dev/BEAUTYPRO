/**
 * BeautyPro — circuito público: dados no servidor (Supabase REST + anon key).
 * Fixtures locais removidos. Sem catálogo remoto → lista vazia + erro explícito.
 */
(function (global) {
  'use strict';

  var STORAGE_PERFIL = 'bp_publico_perfil_v1';
  var STORAGE_PEDIDOS_CACHE = 'bp_publico_pedidos_cache_v1';
  var STORAGE_NOTIFS = 'bp_publico_notifs_v1';

  function restBase() {
    var u = (typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL) || '';
    return u ? String(u).replace(/\/$/, '') + '/rest/v1' : '';
  }

  function anonKey() {
    return (typeof SUPABASE_ANON_KEY !== 'undefined' && SUPABASE_ANON_KEY) || '';
  }

  function headers(extra) {
    var h = {
      apikey: anonKey(),
      Authorization: 'Bearer ' + anonKey(),
      Accept: 'application/json',
      'Content-Type': 'application/json'
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) {
        h[k] = extra[k];
      });
    }
    return h;
  }

  function restGet(path) {
    var base = restBase();
    if (!base || !anonKey()) {
      return Promise.reject(new Error('Supabase não configurado'));
    }
    return fetch(base + path, { method: 'GET', headers: headers() }).then(function (res) {
      return res.text().then(function (txt) {
        var body = null;
        try {
          body = txt ? JSON.parse(txt) : null;
        } catch (e) {
          body = { raw: txt };
        }
        if (!res.ok) {
          var msg =
            (body && (body.message || body.error_description || body.hint)) ||
            ('HTTP ' + res.status);
          var err = new Error(msg);
          err.status = res.status;
          err.body = body;
          throw err;
        }
        return body;
      });
    });
  }

  function restPost(path, payload) {
    var base = restBase();
    if (!base || !anonKey()) {
      return Promise.reject(new Error('Supabase não configurado'));
    }
    return fetch(base + path, {
      method: 'POST',
      headers: headers({ Prefer: 'return=representation' }),
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.text().then(function (txt) {
        var body = null;
        try {
          body = txt ? JSON.parse(txt) : null;
        } catch (e) {
          body = { raw: txt };
        }
        if (!res.ok) {
          var msg =
            (body && (body.message || body.error_description || body.hint)) ||
            ('HTTP ' + res.status);
          var err = new Error(msg);
          err.status = res.status;
          throw err;
        }
        return body;
      });
    });
  }

  function restPatch(path, payload) {
    var base = restBase();
    return fetch(base + path, {
      method: 'PATCH',
      headers: headers({ Prefer: 'return=representation' }),
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.text().then(function (txt) {
        var body = null;
        try {
          body = txt ? JSON.parse(txt) : null;
        } catch (e) {
          body = null;
        }
        if (!res.ok) throw new Error((body && body.message) || ('HTTP ' + res.status));
        return body;
      });
    });
  }

  function fotoDe(row) {
    if (!row) return '';
    if (row.foto_url) return String(row.foto_url);
    if (row.foto && String(row.foto).indexOf('data:') === 0) return String(row.foto);
    if (row.foto && String(row.foto).indexOf('http') === 0) return String(row.foto);
    return '';
  }

  function mapProfissional(p) {
    return {
      id: p.id,
      nome: p.nome || 'Profissional',
      especialidade: p.especialidade || p.cargo || p.funcao || '',
      fotoUrl: fotoDe(p)
    };
  }

  function mapServico(s) {
    var preco = s.preco != null ? Number(s.preco) : s.preco_kz != null ? Number(s.preco_kz) : 0;
    return {
      id: s.id,
      nome: s.nome || 'Serviço',
      preco: preco,
      duracaoMin: s.duracao_min || s.duracaoMin || 30
    };
  }

  function mapSalao(s, profs, servs) {
    profs = profs || [];
    servs = servs || [];
    var precoDesde = 0;
    servs.forEach(function (sv) {
      var pr = Number(sv.preco);
      if (isFinite(pr) && pr > 0 && (precoDesde === 0 || pr < precoDesde)) precoDesde = pr;
    });
    var foto =
      fotoDe(s) ||
      (profs[0] && profs[0].fotoUrl) ||
      '';
    return {
      id: s.id,
      nome: s.nome || 'Salão',
      zona: s.zona || '',
      cidade: s.cidade || '',
      morada: s.morada || '',
      telefone: s.telefone || '',
      whatsapp: String(s.whatsapp || s.telefone || '').replace(/\D/g, ''),
      precoDesde: precoDesde,
      alcance: s.alcance != null ? Number(s.alcance) : 0,
      fotoUrl: foto,
      tags: [],
      resumo: s.resumo || '',
      horario: s.horario || '',
      publicado: s.publicado_publico !== false,
      updatedAt: s.criado_em || s.updated_at || '',
      servicos: servs.map(mapServico),
      profissionais: profs.map(mapProfissional)
    };
  }

  var _cacheSaloes = null;
  var _cacheAt = 0;
  var CACHE_MS = 60 * 1000;

  function loadCatalogo(force) {
    var now = Date.now();
    if (!force && _cacheSaloes && now - _cacheAt < CACHE_MS) {
      return Promise.resolve(_cacheSaloes);
    }

    function fetchSaloes() {
      /* 1) com flag de publicação 2) sem filtro 3) colunas mínimas */
      return restGet(
        (function(){ var c = (global.BPPublicoContract && global.BPPublicoContract.selectSalaoPublic) ? global.BPPublicoContract.selectSalaoPublic() : 'id,nome,zona,cidade,morada,telefone,whatsapp,resumo,horario,foto_url,publicado_publico,criado_em'; return '/saloes?select=' + c + '&order=nome.asc'; })()
      )
        .catch(function () {
          return restGet(
            (function(){ var c = (global.BPPublicoContract && global.BPPublicoContract.selectSalaoPublic) ? global.BPPublicoContract.selectSalaoPublic() : 'id,nome,zona,cidade,morada,telefone,whatsapp,resumo,horario,foto_url,publicado_publico'; return '/saloes?publicado_publico=eq.true&select=' + c + '&order=nome.asc'; })()
          );
        })
        .catch(function () {
          return restGet('/saloes?select=id,nome,foto_url&order=nome.asc');
        })
        .catch(function () {
          return restGet('/saloes?select=id,nome&order=nome.asc');
        });
    }

    function fetchProfs(ids) {
      if (!ids.length) return Promise.resolve([]);
      var inList =
        '(' +
        ids
          .map(function (id) {
            return '"' + String(id).replace(/"/g, '') + '"';
          })
          .join(',') +
        ')';
      return restGet(
        '/profissionais?salao_id=in.' + inList + '&select=id,salao_id,nome,foto_url,foto,ativo,deleted_at'
      ).catch(function () {
        return restGet(
          '/profissionais?salao_id=in.' + inList + '&select=id,salao_id,nome,foto_url,ativo'
        ).catch(function () {
          return [];
        });
      });
    }

    function fetchServs(ids) {
      if (!ids.length) return Promise.resolve([]);
      var inList =
        '(' +
        ids
          .map(function (id) {
            return '"' + String(id).replace(/"/g, '') + '"';
          })
          .join(',') +
        ')';
      return restGet(
        '/servicos?salao_id=in.' + inList + '&select=id,salao_id,nome,preco,duracao_min,ativo,deleted_at'
      ).catch(function () {
        return restGet(
          '/servicos?salao_id=in.' + inList + '&select=id,salao_id,nome,preco,ativo'
        ).catch(function () {
          return [];
        });
      });
    }

    return fetchSaloes()
      .then(function (saloes) {
        saloes = Array.isArray(saloes) ? saloes : [];
        saloes = saloes.filter(function (s) {
          if (!s || !s.id) return false;
          if (s.publicado_publico === false) return false;
          return true;
        });
        if (!saloes.length) {
          _cacheSaloes = [];
          _cacheAt = Date.now();
          try {
            console.warn('[BPPublicoData] Catálogo vazio. Confirme RLS anon em saloes e publicado_publico.');
          } catch (e) {}
          return [];
        }
        var ids = saloes.map(function (s) {
          return s.id;
        });
        return Promise.all([fetchProfs(ids), fetchServs(ids)]).then(function (pair) {
          var profs = Array.isArray(pair[0]) ? pair[0] : [];
          var servs = Array.isArray(pair[1]) ? pair[1] : [];
          profs = profs.filter(function (p) {
            return p && p.ativo !== false && !p.deleted_at;
          });
          servs = servs.filter(function (s) {
            return s && s.ativo !== false && !s.deleted_at;
          });
          var bySalaoP = {};
          var bySalaoS = {};
          profs.forEach(function (p) {
            var k = String(p.salao_id);
            if (!bySalaoP[k]) bySalaoP[k] = [];
            bySalaoP[k].push(p);
          });
          servs.forEach(function (s) {
            var k = String(s.salao_id);
            if (!bySalaoS[k]) bySalaoS[k] = [];
            bySalaoS[k].push(s);
          });
          var mapped = saloes.map(function (s) {
            var id = String(s.id);
            return mapSalao(s, bySalaoP[id] || [], bySalaoS[id] || []);
          });
          _cacheSaloes = mapped;
          _cacheAt = Date.now();
          return mapped;
        });
      })
      .catch(function (err) {
        try {
          console.warn('[BPPublicoData] loadCatalogo falhou', err && err.message, err && err.status);
        } catch (e) {}
        _cacheSaloes = [];
        _cacheAt = Date.now();
        return [];
      });
  }

  function filterList(list, opts) {
    opts = opts || {};
    var q = String(opts.q || '')
      .trim()
      .toLowerCase();
    var zona = String(opts.zona || '').trim();
    return list.filter(function (s) {
      if (!s || s.publicado === false) return false;
      if (zona && String(s.zona || '') !== zona) return false;
      if (!q) return true;
      var blob = (
        (s.nome || '') +
        ' ' +
        (s.zona || '') +
        ' ' +
        (s.cidade || '') +
        ' ' +
        (s.resumo || '') +
        ' ' +
        (s.tags || []).join(' ')
      ).toLowerCase();
      return blob.indexOf(q) !== -1;
    });
  }


  function invalidateCatalogCache() {
    _cacheSaloes = null;
    _cacheAt = 0;
  }

  function resolveSalaoIdGestao() {
    try {
      if (global.state && global.state.config && global.state.config.salaoId) {
        return String(global.state.config.salaoId);
      }
    } catch (e) {}
    try {
      var c = localStorage.getItem('bp_salao_id_cache');
      if (c) return String(c).trim();
    } catch (e2) {}
    return '';
  }

  function authHeaders() {
    var h = headers();
    try {
      var client = global.supabaseClient || global.supabase;
      if (client && client.auth && typeof client.auth.getSession === 'function') {
        /* sync path: session may be in localStorage */
      }
      var raw = localStorage.getItem('sb-' + (String((typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL) || '').split('//')[1] || '').split('.')[0] + '-auth-token');
      /* Prefer bearer from supabaseClient if available via global helper */
      if (global.__bp_access_token) {
        h.Authorization = 'Bearer ' + global.__bp_access_token;
      }
    } catch (e) {}
    return h;
  }

  /**
   * Lê a vitrine do salão autenticado (gestão) — mesma tabela public.saloes.
   * Usa sessão se existir; senão REST anon por id (só se já publicado).
   */
  function loadVitrineGestao() {
    var sid = resolveSalaoIdGestao();
    if (!sid) {
      return Promise.reject(new Error('Salão da sessão não identificado.'));
    }
    var cols =
      (global.BPPublicoContract && global.BPPublicoContract.selectSalaoPublic && global.BPPublicoContract.selectSalaoPublic()) ||
      'id,nome,zona,cidade,morada,telefone,whatsapp,resumo,horario,foto_url,publicado_publico,criado_em';

    function withClient() {
      var client = global.supabaseClient;
      if (!client || !client.from) return Promise.reject(new Error('no-client'));
      return client
        .from('saloes')
        .select(cols)
        .eq('id', sid)
        .maybeSingle()
        .then(function (res) {
          if (res.error) throw res.error;
          var row = res.data;
          if (!row) throw new Error('Salão não encontrado.');
          var view =
            global.BPPublicoContract && global.BPPublicoContract.rowToPublicView
              ? global.BPPublicoContract.rowToPublicView(row)
              : row;
          return view;
        });
    }

    return withClient().catch(function () {
      return restGet('/saloes?id=eq.' + encodeURIComponent(sid) + '&select=' + cols).then(function (rows) {
        var row = Array.isArray(rows) && rows[0] ? rows[0] : null;
        if (!row) throw new Error('Não foi possível carregar a vitrine.');
        return global.BPPublicoContract && global.BPPublicoContract.rowToPublicView
          ? global.BPPublicoContract.rowToPublicView(row)
          : row;
      });
    });
  }

  /**
   * Grava campos de vitrine na mesma linha public.saloes.
   * Invalida cache do catálogo público para o Explorar ver a versão nova.
   */
  function saveVitrineGestao(form) {
    var sid = resolveSalaoIdGestao();
    if (!sid) {
      return Promise.reject(new Error('Salão da sessão não identificado.'));
    }
    var contract = global.BPPublicoContract;
    if (contract && contract.validateVitrine) {
      var v = contract.validateVitrine(form);
      if (!v.ok) {
        var first = v.errors.nome || Object.keys(v.errors).map(function (k) { return v.errors[k]; })[0];
        return Promise.reject(new Error(first || 'Dados inválidos.'));
      }
    }
    var patch = contract && contract.formToPatch ? contract.formToPatch(form) : form;
    if (contract && contract.assertNoForbidden) {
      var bad = contract.assertNoForbidden(patch);
      if (bad !== true) {
        return Promise.reject(new Error('Campos não permitidos no contrato público.'));
      }
    }
    if (!patch || !Object.keys(patch).length) {
      return Promise.reject(new Error('Nada para guardar.'));
    }

    var client = global.supabaseClient;
    if (!client || !client.from) {
      return Promise.reject(new Error('Sessão indisponível para gravar. Inicie sessão de novo.'));
    }

    return client
      .from('saloes')
      .update(patch)
      .eq('id', sid)
      .select(
        (contract && contract.selectSalaoPublic && contract.selectSalaoPublic()) ||
          'id,nome,zona,cidade,morada,telefone,whatsapp,resumo,horario,foto_url,publicado_publico'
      )
      .maybeSingle()
      .then(function (res) {
        if (res.error) throw res.error;
        invalidateCatalogCache();
        var row = res.data;
        var view =
          contract && contract.rowToPublicView && row
            ? contract.rowToPublicView(row)
            : row;
        try {
          global.dispatchEvent(
            new CustomEvent('bp-vitrine-saved', { detail: { salaoId: sid, view: view } })
          );
        } catch (e) {}
        return { ok: true, view: view };
      });
  }

  function listSaloesPublicos(opts) {
    return loadCatalogo(false)
      .then(function (rows) {
        return filterList(rows, opts);
      })
      .catch(function (err) {
        console.warn('[BPPublicoData] listSaloesPublicos', err && err.message);
        return [];
      });
  }

  function getSalaoPublico(id) {
    return loadCatalogo(false).then(function (rows) {
      for (var i = 0; i < rows.length; i++) {
        if (String(rows[i].id) === String(id)) return rows[i];
      }
      return null;
    });
  }

  function listZonas() {
    return loadCatalogo(false).then(function (rows) {
      var map = {};
      rows.forEach(function (s) {
        if (s.zona) map[s.zona] = true;
      });
      return Object.keys(map).sort();
    });
  }

  function formatPrecoDesde(n) {
    var v = Number(n);
    if (!isFinite(v) || v <= 0) return 'Sob consulta';
    try {
      return 'A partir de ' + v.toLocaleString('pt-AO', { maximumFractionDigits: 0 }) + ' Kz';
    } catch (e) {
      return 'A partir de ' + v + ' Kz';
    }
  }

  function formatPreco(n) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    try {
      return v.toLocaleString('pt-AO', { maximumFractionDigits: 0 }) + ' Kz';
    } catch (e) {
      return v + ' Kz';
    }
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var o = JSON.parse(raw);
      return o == null ? fallback : o;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function normalizePedido(row) {
    if (!row) return null;
    var st = row.status === 'pedido' ? 'pendente' : row.status || 'pendente';
    return {
      id: row.id,
      salaoId: row.salao_id || row.salaoId,
      salaoNome: row.salao_nome || row.salaoNome || '',
      clienteNome: row.cliente_nome || row.clienteNome || '',
      clienteTelefone: row.cliente_telefone || row.clienteTelefone || '',
      servicoId: row.servico_id || row.servicoId || '',
      servicoNome: row.servico_nome || row.servicoNome || '',
      servicoPreco: row.servico_preco != null ? row.servico_preco : row.servicoPreco,
      profissionalId: row.profissional_id || row.profissionalId || '',
      profissionalNome: row.profissional_nome || row.profissionalNome || '',
      data: row.data || '',
      hora: row.hora || '',
      status: st,
      createdAt: row.created_at || row.createdAt || '',
      updatedAt: row.updated_at || row.updatedAt || ''
    };
  }

  function listPedidos() {
    return restGet('/pedidos_publicos?select=*&order=created_at.desc')
      .then(function (rows) {
        rows = Array.isArray(rows) ? rows : [];
        var mapped = rows.map(normalizePedido).filter(Boolean);
        writeJson(STORAGE_PEDIDOS_CACHE, mapped);
        return mapped;
      })
      .catch(function (err) {
        console.warn('[BPPublicoData] listPedidos servidor', err && err.message);
        /* sem fallback de fixtures — cache só se já houve resposta válida */
        var cached = readJson(STORAGE_PEDIDOS_CACHE, []);
        return Array.isArray(cached) ? cached : [];
      });
  }

  function createPedido(payload) {
    payload = payload || {};
    return getSalaoPublico(payload.salaoId).then(function (salao) {
      if (!salao) {
        return { ok: false, message: 'Salão não encontrado no catálogo.' };
      }
      var body = {
        salao_id: salao.id,
        cliente_nome: String(payload.clienteNome || payload.nome || '').trim(),
        cliente_telefone: String(payload.clienteTelefone || payload.telefone || '').trim(),
        servico_id: payload.servicoId || null,
        servico_nome: payload.servicoNome || '',
        servico_preco: payload.servicoPreco != null ? Number(payload.servicoPreco) : null,
        profissional_id: payload.profissionalId || null,
        profissional_nome: payload.profissionalNome || '',
        data: payload.data || null,
        hora: payload.hora || null,
        status: 'pendente',
        notas: payload.notas || null
      };
      if (!body.cliente_nome) {
        return { ok: false, message: 'Indique o seu nome.' };
      }
      return restPost('/pedidos_publicos', body)
        .then(function (rows) {
          var row = Array.isArray(rows) ? rows[0] : rows;
          var ped = normalizePedido(row);
          return { ok: true, pedido: ped };
        })
        .catch(function (err) {
          return {
            ok: false,
            message:
              (err && err.message) ||
              'Não foi possível registar o pedido no servidor. Confirme as políticas PUBLIC_CATALOG_RLS.'
          };
        });
    });
  }

  function cancelPedido(id) {
    if (!id) return Promise.resolve({ ok: false, message: 'Pedido inválido.' });
    return restPatch('/pedidos_publicos?id=eq.' + encodeURIComponent(id), {
      status: 'cancelado',
      updated_at: new Date().toISOString()
    })
      .then(function () {
        return { ok: true };
      })
      .catch(function (err) {
        return { ok: false, message: (err && err.message) || 'Não foi possível cancelar.' };
      });
  }

  function updatePedido(id, patch) {
    return cancelPedido(id).then(function () {
      return { ok: false, message: 'Use cancelar ou criar novo pedido.' };
    });
  }

  function getPerfilCliente() {
    return Promise.resolve(readJson(STORAGE_PERFIL, { nome: '', telefone: '', fotoUrl: '' }));
  }

  function savePerfilCliente(p) {
    var prev = readJson(STORAGE_PERFIL, { nome: '', telefone: '', fotoUrl: '' });
    var next = {
      nome: String((p && p.nome) != null ? p.nome : prev.nome || '').trim(),
      telefone: String((p && p.telefone) != null ? p.telefone : prev.telefone || '').trim(),
      fotoUrl: String((p && p.fotoUrl) != null ? p.fotoUrl : prev.fotoUrl || '')
    };
    writeJson(STORAGE_PERFIL, next);
    return Promise.resolve(next);
  }

  function clearPerfilCliente() {
    try {
      localStorage.removeItem(STORAGE_PERFIL);
    } catch (e) {}
    return Promise.resolve(true);
  }

  function getNotifs() {
    return Promise.resolve(readJson(STORAGE_NOTIFS, []));
  }

  function addNotif(notif) {
    var list = readJson(STORAGE_NOTIFS, []);
    if (!Array.isArray(list)) list = [];
    list.unshift(notif);
    writeJson(STORAGE_NOTIFS, list.slice(0, 50));
    return Promise.resolve(true);
  }

  function markNotifRead(id) {
    var list = readJson(STORAGE_NOTIFS, []);
    list.forEach(function (n) {
      if (n && String(n.id) === String(id)) n.read = true;
    });
    writeJson(STORAGE_NOTIFS, list);
    return Promise.resolve(true);
  }

  function markAllNotifsRead() {
    var list = readJson(STORAGE_NOTIFS, []);
    list.forEach(function (n) {
      if (n) n.read = true;
    });
    writeJson(STORAGE_NOTIFS, list);
    return Promise.resolve(true);
  }

  function clearNotifs() {
    try {
      localStorage.removeItem(STORAGE_NOTIFS);
    } catch (e) {}
    return Promise.resolve(true);
  }

  global.BPPublicoData = {
    listSaloesPublicos: listSaloesPublicos,
    getSalaoPublico: getSalaoPublico,
    invalidateCatalogCache: invalidateCatalogCache,
    loadVitrineGestao: loadVitrineGestao,
    saveVitrineGestao: saveVitrineGestao,
    resolveSalaoIdGestao: resolveSalaoIdGestao,
    listZonas: listZonas,
    formatPrecoDesde: formatPrecoDesde,
    formatPreco: formatPreco,
    listPedidos: listPedidos,
    createPedido: createPedido,
    getPerfilCliente: getPerfilCliente,
    savePerfilCliente: savePerfilCliente,
    clearPerfilCliente: clearPerfilCliente,
    cancelPedido: cancelPedido,
    updatePedido: updatePedido,
    getNotifs: getNotifs,
    addNotif: addNotif,
    markNotifRead: markNotifRead,
    markAllNotifsRead: markAllNotifsRead,
    clearNotifs: clearNotifs,
    refreshCatalogo: function () {
      return loadCatalogo(true);
    },
    _fixtures: null
  };
})(typeof window !== 'undefined' ? window : this);
