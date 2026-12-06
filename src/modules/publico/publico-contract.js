/**
 * BeautyPro — Contrato de dados públicos do salão
 * Uma única fonte de verdade: public.saloes (+ profissionais/servicos relacionados).
 * Presença pública (gestão) e circuito cliente (Explorar) leem/escrevem o mesmo modelo.
 *
 * NÃO criar tabela paralela de «perfil público».
 * Campos internos (financeiro, credenciais, RBAC) nunca entram neste contrato.
 */
(function (global) {
  'use strict';

  /** Colunas REST de vitrine em public.saloes (anon SELECT filtrado por publicado_publico). */
  var SALAO_PUBLIC_COLUMNS = [
    'id',
    'nome',
    'zona',
    'cidade',
    'morada',
    'telefone',
    'whatsapp',
    'resumo',
    'horario',
    'foto_url',
    'publicado_publico',
    'criado_em'
  ];

  /**
   * Campos editáveis na Presença pública → coluna DB.
   * publishFlag separado: guardar rascunho vs tornar visível ao cliente.
   */
  var VITRINE_FIELDS = {
    nome: { column: 'nome', label: 'Nome público', required: true, max: 120 },
    resumo: { column: 'resumo', label: 'Descrição', required: false, max: 500 },
    zona: { column: 'zona', label: 'Zona', required: false, max: 80 },
    cidade: { column: 'cidade', label: 'Cidade', required: false, max: 80 },
    morada: { column: 'morada', label: 'Morada', required: false, max: 200 },
    telefone: { column: 'telefone', label: 'Telefone', required: false, max: 40 },
    whatsapp: { column: 'whatsapp', label: 'WhatsApp', required: false, max: 40 },
    horario: { column: 'horario', label: 'Horário', required: false, max: 200 },
    foto_url: { column: 'foto_url', label: 'Fotografia (URL)', required: false, max: 2000 },
    publicado_publico: { column: 'publicado_publico', label: 'Visível no Explorar', required: false }
  };

  function selectSalaoPublic() {
    return SALAO_PUBLIC_COLUMNS.join(',');
  }

  /** Row DB → vista pública estável (mesma forma em Explorar e gestão). */
  function rowToPublicView(row) {
    row = row || {};
    return {
      id: row.id || null,
      nome: row.nome != null ? String(row.nome) : '',
      zona: row.zona != null ? String(row.zona) : '',
      cidade: row.cidade != null ? String(row.cidade) : '',
      morada: row.morada != null ? String(row.morada) : '',
      telefone: row.telefone != null ? String(row.telefone) : '',
      whatsapp: row.whatsapp != null ? String(row.whatsapp) : '',
      resumo: row.resumo != null ? String(row.resumo) : '',
      horario: row.horario != null ? String(row.horario) : '',
      foto_url: row.foto_url != null ? String(row.foto_url) : '',
      publicado_publico: row.publicado_publico !== false && row.publicado_publico !== 'false',
      criado_em: row.criado_em || null
    };
  }

  /**
   * Formulário UI → payload PATCH só com colunas do contrato.
   * Ignora chaves desconhecidas (nunca envia dados financeiros).
   */
  function formToPatch(form) {
    form = form || {};
    var patch = {};
    Object.keys(VITRINE_FIELDS).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(form, key)) return;
      var meta = VITRINE_FIELDS[key];
      var col = meta.column;
      var val = form[key];
      if (key === 'publicado_publico') {
        patch[col] = val === true || val === 'true' || val === 1 || val === '1';
        return;
      }
      if (val == null) return;
      var s = String(val).trim();
      if (meta.max && s.length > meta.max) s = s.slice(0, meta.max);
      patch[col] = s;
    });
    return patch;
  }

  function validateVitrine(form) {
    form = form || {};
    var errors = {};
    var nome = String(form.nome || '').trim();
    if (!nome) errors.nome = 'Indique o nome público do salão.';
    if (nome.length > 120) errors.nome = 'Nome demasiado longo.';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  /** Campos que NUNCA devem ir para REST anon / listSaloesPublicos. */
  var FORBIDDEN_PUBLIC = {
    nif: 1,
    email_interno: 1,
    password: 1,
    plano: 1,
    trial: 1,
    owner_user_id: 1,
    acessos: 1,
    financeiro: 1
  };

  function assertNoForbidden(obj) {
    if (!obj) return true;
    var bad = [];
    Object.keys(obj).forEach(function (k) {
      if (FORBIDDEN_PUBLIC[k]) bad.push(k);
    });
    return bad.length === 0 ? true : bad;
  }

  var API = {
    SALAO_PUBLIC_COLUMNS: SALAO_PUBLIC_COLUMNS,
    VITRINE_FIELDS: VITRINE_FIELDS,
    selectSalaoPublic: selectSalaoPublic,
    rowToPublicView: rowToPublicView,
    formToPatch: formToPatch,
    validateVitrine: validateVitrine,
    assertNoForbidden: assertNoForbidden,
    SOURCE: 'public.saloes',
    VERSION: '2026-12-06-e2'
  };

  global.BPPublicoContract = API;
})(typeof window !== 'undefined' ? window : this);
