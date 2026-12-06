/**
 * BeautyPro — Circuito público (dados locais)
 * Contrato estável para Supabase: mesmos nomes de funções e formas de objecto.
 */
(function (global) {
  /**
   * Circuito público — contratos locais (pré-Supabase)
   * PerfilCliente: { nome: string, telefone: string, fotoUrl: string }
   * Pedido: gerido em listPedidos/createPedido
   * SalaoPublico: fixtures + listSaloesPublicos/getSalaoPublico
   */
  'use strict';

  var STORAGE_PEDIDOS = 'bp_publico_pedidos_v1';
  var STORAGE_PERFIL = 'bp_publico_perfil_v1';

  var FIXTURES = [
    {
      id: 'pub-sal-001',
      nome: 'Alfa Beauty Studio',
      zona: 'Talatona',
      cidade: 'Luanda',
      morada: 'Via S8, Condomínio Belas Business',
      telefone: '+244 923 000 001',
      whatsapp: '244923000001',
      precoDesde: 3500,
      alcance: 4820,
      fotoUrl: '',
      tags: ['Cabelo', 'Unhas', 'Spa'],
      resumo: 'Cabelo, unhas e tratamentos com agenda online.',
      horario: 'Seg–Sáb 09:00–19:00',
      publicado: true,
      updatedAt: '2026-11-28T10:00:00.000Z',
      servicos: [
        { id: 's1', nome: 'Corte feminino', preco: 5000, duracaoMin: 45 },
        { id: 's2', nome: 'Coloração', preco: 12000, duracaoMin: 90 },
        { id: 's3', nome: 'Manicure', preco: 3500, duracaoMin: 40 }
      ],
      profissionais: [
        { id: 'p1', nome: 'Ana Costa', especialidade: 'Cabelo' },
        { id: 'p2', nome: 'Marta Silva', especialidade: 'Unhas' }
      ]
    },
    {
      id: 'pub-sal-002',
      nome: 'Barbearia Nova Marginal',
      zona: 'Ingombota',
      cidade: 'Luanda',
      morada: 'Rua Comandante Valódia',
      telefone: '+244 923 000 002',
      whatsapp: '244923000002',
      precoDesde: 2000,
      alcance: 3610,
      fotoUrl: '',
      tags: ['Barba', 'Corte', 'Homem'],
      resumo: 'Cortes clássicos e modernos, atendimento rápido.',
      horario: 'Seg–Sáb 08:30–20:00 · Dom 09:00–14:00',
      publicado: true,
      updatedAt: '2026-11-27T15:30:00.000Z',
      servicos: [
        { id: 's1', nome: 'Corte clássico', preco: 2500, duracaoMin: 30 },
        { id: 's2', nome: 'Barba completa', preco: 2000, duracaoMin: 25 },
        { id: 's3', nome: 'Corte + barba', preco: 4000, duracaoMin: 50 }
      ],
      profissionais: [
        { id: 'p1', nome: 'João Mendes', especialidade: 'Barbeiro' },
        { id: 'p2', nome: 'Carlos Neto', especialidade: 'Barbeiro' }
      ]
    },
    {
      id: 'pub-sal-003',
      nome: 'FlorMinha Spa & Nails',
      zona: 'Maianga',
      cidade: 'Luanda',
      morada: 'Rua Rainha Ginga',
      telefone: '+244 923 000 003',
      whatsapp: '244923000003',
      precoDesde: 4500,
      alcance: 2940,
      fotoUrl: '',
      tags: ['Unhas', 'Estética', 'Noivas'],
      resumo: 'Manicure, pedicure e pacotes para ocasiões especiais.',
      horario: 'Ter–Sáb 09:00–18:30',
      publicado: true,
      updatedAt: '2026-11-26T09:00:00.000Z',
      servicos: [
        { id: 's1', nome: 'Manicure gel', preco: 5500, duracaoMin: 50 },
        { id: 's2', nome: 'Pedicure', preco: 4500, duracaoMin: 45 },
        { id: 's3', nome: 'Pacote noiva (mãos + pés)', preco: 15000, duracaoMin: 120 }
      ],
      profissionais: [
        { id: 'p1', nome: 'Sónia Dias', especialidade: 'Nail designer' }
      ]
    },
    {
      id: 'pub-sal-004',
      nome: 'Studio Benza',
      zona: 'Viana',
      cidade: 'Luanda',
      morada: 'Centralidade de Kilamba — bloco demo',
      telefone: '',
      whatsapp: '',
      precoDesde: 2500,
      fotoUrl: '',
      tags: ['Cabelo', 'Tranças'],
      resumo: 'Tranças e penteados com horários flexíveis.',
      horario: 'Seg–Sáb 10:00–18:00',
      publicado: true,
      updatedAt: '2026-11-25T12:00:00.000Z',
      servicos: [
        { id: 's1', nome: 'Tranças boxeadoras', preco: 8000, duracaoMin: 120 },
        { id: 's2', nome: 'Penteado festa', preco: 6000, duracaoMin: 60 }
      ],
      profissionais: [
        { id: 'p1', nome: 'Benza', especialidade: 'Tranças' }
      ]
    }
  ];

  function normalizeQ(q) {
    return String(q || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function filterList(list, opts) {
    opts = opts || {};
    var q = normalizeQ(opts.q);
    var zona = normalizeQ(opts.zona);
    return list.filter(function (s) {
      if (!s || s.publicado === false) return false;
      if (zona && normalizeQ(s.zona) !== zona && normalizeQ(s.cidade) !== zona) {
        return false;
      }
      if (!q) return true;
      var blob = normalizeQ(
        [s.nome, s.zona, s.cidade, s.resumo, (s.tags || []).join(' ')].join(' ')
      );
      return blob.indexOf(q) !== -1;
    });
  }

  function listSaloesPublicos(opts) {
    return Promise.resolve(filterList(FIXTURES.slice(), opts));
  }

  function getSalaoPublico(id) {
    var found = null;
    for (var i = 0; i < FIXTURES.length; i++) {
      if (String(FIXTURES[i].id) === String(id)) {
        found = FIXTURES[i];
        break;
      }
    }
    return Promise.resolve(found);
  }

  function listZonas() {
    var map = {};
    FIXTURES.forEach(function (s) {
      if (s.zona) map[s.zona] = true;
    });
    return Promise.resolve(Object.keys(map).sort());
  }

  function formatPrecoDesde(n) {
    var v = Number(n);
    if (!isFinite(v) || v <= 0) return 'Sob consulta';
    try {
      return (
        'A partir de ' +
        v.toLocaleString('pt-AO', { maximumFractionDigits: 0 }) +
        ' Kz'
      );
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

  function listPedidos() {
    var list = readJson(STORAGE_PEDIDOS, []);
    if (!Array.isArray(list)) list = [];
    return Promise.resolve(list.slice().sort(function (a, b) {
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    }));
  }

  /**
   * Cria pedido local. Futuro: POST edge/table agendamentos estado=pedido.
   * Validação: campos obrigatórios; salão e serviço existem.
   */
  
  var STORAGE_NOTIFS = 'bp_publico_notifs_v1';

  function getNotifs() {
    return Promise.resolve(readJson(STORAGE_NOTIFS, []));
  }

  function addNotif(notif) {
    var list = readJson(STORAGE_NOTIFS, []);
    if (!Array.isArray(list)) list = [];
    list.unshift({
      id: 'notif-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      createdAt: new Date().toISOString(),
      read: false,
      tipo: notif.tipo || 'info',
      titulo: notif.titulo || '',
      corpo: notif.corpo || '',
      salaoId: notif.salaoId || '',
      pedidoId: notif.pedidoId || ''
    });
    if (list.length > 50) list = list.slice(0, 50);
    writeJson(STORAGE_NOTIFS, list);
    return Promise.resolve({ ok: true });
  }

  function markNotifRead(notifId) {
    var list = readJson(STORAGE_NOTIFS, []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === notifId) { list[i].read = true; break; }
    }
    writeJson(STORAGE_NOTIFS, list);
    return Promise.resolve({ ok: true });
  }

  function markAllNotifsRead() {
    var list = readJson(STORAGE_NOTIFS, []);
    list.forEach(function (n) { n.read = true; });
    writeJson(STORAGE_NOTIFS, list);
    return Promise.resolve({ ok: true });
  }

  function clearNotifs() {
    try { localStorage.removeItem(STORAGE_NOTIFS); } catch (e) {}
    return Promise.resolve({ ok: true });
  }

  function createPedido(payload) {
    return getSalaoPublico(payload && payload.salaoId).then(function (salao) {
      if (!salao) {
        return { ok: false, code: 'salao', message: 'Salão não encontrado.' };
      }
      var nome = String((payload && payload.clienteNome) || '').trim();
      var tel = String((payload && payload.clienteTelefone) || '').trim();
      var data = String((payload && payload.data) || '').trim();
      var hora = String((payload && payload.hora) || '').trim();
      var servicoId = String((payload && payload.servicoId) || '').trim();
      var erros = {};
      if (nome.length < 2) erros.clienteNome = 'Indique o seu nome.';
      if (tel.replace(/\s/g, '').length < 8) erros.clienteTelefone = 'Indique um telefone válido.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) erros.data = 'Escolha a data.';
      if (!hora) erros.hora = 'Escolha a hora.';
      var serv = null;
      (salao.servicos || []).forEach(function (s) {
        if (String(s.id) === servicoId) serv = s;
      });
      if (!serv) erros.servicoId = 'Seleccione o serviço.';
      if (Object.keys(erros).length) {
        return { ok: false, code: 'validation', erros: erros };
      }
      var prof = null;
      var profId = String((payload && payload.profissionalId) || '').trim();
      if (profId) {
        (salao.profissionais || []).forEach(function (p) {
          if (String(p.id) === profId) prof = p;
        });
      }
      var pedido = {
        id: 'ped-' + Date.now() + '-' + Math.floor(Math.random() * 1e4),
        salaoId: salao.id,
        salaoNome: salao.nome,
        servicoId: serv.id,
        servicoNome: serv.nome,
        servicoPreco: serv.preco,
        profissionalId: prof ? prof.id : '',
        profissionalNome: prof ? prof.nome : '',
        clienteNome: nome,
        clienteTelefone: tel,
        data: data,
        hora: hora,
        notas: String((payload && payload.notas) || '').trim().slice(0, 300),
        status: 'pedido',
        createdAt: new Date().toISOString()
      };
      var list = readJson(STORAGE_PEDIDOS, []);
      if (!Array.isArray(list)) list = [];
      list.push(pedido);
      if (!writeJson(STORAGE_PEDIDOS, list)) {
        return {
          ok: false,
          code: 'storage',
          message: 'Não foi possível guardar neste dispositivo.'
        };
      }
      var perfil = readJson(STORAGE_PERFIL, {});
      perfil.nome = nome;
      perfil.telefone = tel;
      writeJson(STORAGE_PERFIL, perfil);
      
      addNotif({
        tipo: 'pedido',
        titulo: 'Pedido Enviado · ' + salao.nome,
        corpo: serv.nome + ' · ' + dataStr + ' ' + hora,
        salaoId: salao.id,
        pedidoId: pedido.id
      });
      
      return { ok: true, pedido: pedido };
    });
  }

  function getPerfilCliente() {
    return Promise.resolve(
      readJson(STORAGE_PERFIL, { nome: '', telefone: '', fotoUrl: '' })
    );
  }

  function savePerfilCliente(p) {
    var prev = readJson(STORAGE_PERFIL, {});
    var nome = String((p && p.nome) != null ? p.nome : prev.nome || '').trim();
    var telefone = String(
      (p && p.telefone) != null ? p.telefone : prev.telefone || ''
    ).trim();
    var fotoUrl = String(
      (p && p.fotoUrl) != null ? p.fotoUrl : prev.fotoUrl || ''
    ).trim();
    var erros = {};
    if (nome && nome.length < 2) erros.nome = 'Nome demasiado curto.';
    if (telefone && telefone.replace(/\s/g, '').length < 8) {
      erros.telefone = 'Telefone inválido.';
    }
    if (Object.keys(erros).length) {
      return Promise.resolve({ ok: false, erros: erros });
    }
    writeJson(STORAGE_PERFIL, {
      nome: nome,
      telefone: telefone,
      fotoUrl: fotoUrl
    });
    return Promise.resolve({ ok: true });
  }

  /** Remove perfil e pedidos deste dispositivo (conta pública local). */
  function clearPerfilCliente() {
    try {
      localStorage.removeItem(STORAGE_PERFIL);
      localStorage.removeItem(STORAGE_PEDIDOS);
    } catch (e) {
      return Promise.resolve({ ok: false });
    }
    return Promise.resolve({ ok: true });
  }

  
  function cancelPedido(pedidoId) {
    var list = readJson(STORAGE_PEDIDOS, []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === pedidoId) {
        list[i].status = 'cancelado';
        writeJson(STORAGE_PEDIDOS, list);
        if (typeof addNotif === 'function') {
          addNotif({
            tipo: 'cancelado',
            titulo: 'Pedido Cancelado · ' + (list[i].salaoNome || 'Salão'),
            corpo: (list[i].servicoNome || '') + ' · ' + (list[i].data || ''),
            salaoId: list[i].salaoId,
            pedidoId: pedidoId
          });
        }
        return Promise.resolve({ ok: true });
      }
    }
    return Promise.resolve({ ok: false, message: 'Pedido não encontrado.' });
  }

  function updatePedido(pedidoId, newData) {
    var list = readJson(STORAGE_PEDIDOS, []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === pedidoId) {
        Object.assign(list[i], newData);
        list[i].status = 'pendente';
        list[i].updatedAt = new Date().toISOString();
        writeJson(STORAGE_PEDIDOS, list);
        return Promise.resolve({ ok: true });
      }
    }
    return Promise.resolve({ ok: false, message: 'Pedido não encontrado.' });
  }

  global.BPPublicoData = {
    listSaloesPublicos: listSaloesPublicos,
    getSalaoPublico: getSalaoPublico,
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
    _fixtures: FIXTURES
  };
})(typeof window !== 'undefined' ? window : globalThis);
