/**
 * BeautyPro — Benza Voice (Web Speech API)
 * Hold-to-talk → texto em #ia-input → revisão → envio normal.
 * Sem API externa paga. Sem gravação de ficheiro áudio no servidor.
 *
 * Regras:
 * - Feature detection: sem API → botão oculto
 * - Pressão < 500ms → ignorar
 * - continuous + reinício se dedo ainda baixo
 * - buffer ~450ms após soltar
 * - timeout 3s sem resultado
 * - dicionário local de alta confiança
 * - marca window.__bpIaInputOrigin = 'voice' para o pedido à Edge
 */
(function (global) {
  'use strict';

  var MIN_HOLD_MS = 500;
  var END_BUFFER_MS = 450;
  var SILENCE_TIMEOUT_MS = 3000;
  var MAX_SESSION_MS = 60000;

  var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
  var supported = typeof SR === 'function';

  var state = {
    listening: false,
    pointerDown: false,
    holdStart: 0,
    prefix: '',
    sessionText: '',
    recognition: null,
    endTimer: null,
    silenceTimer: null,
    maxTimer: null,
    cancelled: false,
    slideCancel: false,
    startX: 0,
    startY: 0
  };

  /** Correcções de alta confiança (STT → produto BeautyPro). */
  var DICT = [
    [/bensa/gi, 'Benza'],
    [/venza/gi, 'Benza'],
    [/\bpensa\b(?=\s+(qual|o|a|me|como|ia))/gi, 'Benza'],
    [/\bbeauty\s*pro\b/gi, 'BeautyPro'],
    [/\bbeautipro\b/gi, 'BeautyPro'],
    [/\bbeleza\s*pro\b/gi, 'BeautyPro'],
    [/\bcaxa\b/gi, 'caixa'],
    [/\bagenda\b/gi, 'agenda'],
    [/\bequipa\b/gi, 'equipa'],
    [/\bclientes?\b/gi, function (m) { return m.toLowerCase().indexOf('s') >= 0 ? 'clientes' : 'cliente'; }],
    [/\bresumo\b/gi, 'resumo'],
    [/\bsalao\b/gi, 'salão'],
    [/\bsalões\b/gi, 'salões']
  ];

  function normalizeTranscript(raw) {
    var t = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    DICT.forEach(function (pair) {
      t = t.replace(pair[0], pair[1]);
    });
    return t.replace(/\s+/g, ' ').trim();
  }

  function $(id) { return document.getElementById(id); }

  function getEls() {
    return {
      btn: $('ia-mic-btn'),
      input: $('ia-input'),
      hint: $('ia-voice-hint'),
      row: document.querySelector('.ia-composer-row')
    };
  }

  function setHint(msg) {
    var h = $('ia-voice-hint');
    if (!h) return;
    if (!msg) {
      h.hidden = true;
      h.textContent = '';
      return;
    }
    h.hidden = false;
    h.textContent = msg;
  }

  function setMicState(mode) {
    var btn = $('ia-mic-btn');
    if (!btn) return;
    btn.classList.remove('is-listening', 'is-processing', 'is-unsupported');
    if (mode === 'listening') btn.classList.add('is-listening');
    if (mode === 'processing') btn.classList.add('is-processing');
    btn.setAttribute('aria-pressed', mode === 'listening' ? 'true' : 'false');
    if (mode === 'listening') btn.setAttribute('aria-label', 'A ouvir — solte para terminar');
    else if (mode === 'processing') btn.setAttribute('aria-label', 'A processar voz');
    else btn.setAttribute('aria-label', 'Falar com a Benza');
  }

  function applyTextToInput(full) {
    var input = $('ia-input');
    if (!input) return;
    input.value = full;
    try {
      if (typeof global.bpIaAutosizeInput === 'function') global.bpIaAutosizeInput();
      if (typeof global.bpIaSyncSendState === 'function') global.bpIaSyncSendState();
    } catch (_) {}
  }

  function composeDisplay() {
    var base = state.prefix || '';
    var voice = state.sessionText || '';
    if (base && voice) return (base.replace(/\s+$/, '') + ' ' + voice).replace(/\s+/g, ' ').trim();
    return (base || voice || '').trim();
  }

  function clearTimers() {
    if (state.endTimer) { clearTimeout(state.endTimer); state.endTimer = null; }
    if (state.silenceTimer) { clearTimeout(state.silenceTimer); state.silenceTimer = null; }
    if (state.maxTimer) { clearTimeout(state.maxTimer); state.maxTimer = null; }
  }

  function armSilenceTimer() {
    if (state.silenceTimer) clearTimeout(state.silenceTimer);
    state.silenceTimer = setTimeout(function () {
      if (!state.listening || !state.pointerDown) return;
      /* Sem resultado recente — manter continuous; só avisar se ainda vazio */
      if (!(state.sessionText || '').trim()) {
        setHint('Fale agora…');
      }
    }, SILENCE_TIMEOUT_MS);
  }

  function createRecognition() {
    if (!supported) return null;
    var rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    try {
      var lang = 'pt-PT';
      if (document.documentElement && document.documentElement.lang) {
        var l = String(document.documentElement.lang).toLowerCase();
        if (l.indexOf('pt') === 0) lang = 'pt-PT';
        else if (l.indexOf('en') === 0) lang = 'en-US';
        else if (l.indexOf('fr') === 0) lang = 'fr-FR';
        else if (l.indexOf('es') === 0) lang = 'es-ES';
      }
      rec.lang = lang;
    } catch (_) {}

    rec.onresult = function (event) {
      if (state.cancelled) return;
      armSilenceTimer();
      var interim = '';
      var finalChunk = '';
      try {
        for (var i = event.resultIndex; i < event.results.length; i++) {
          var res = event.results[i];
          var txt = res[0] && res[0].transcript ? res[0].transcript : '';
          if (res.isFinal) finalChunk += txt;
          else interim += txt;
        }
      } catch (_) {}
      if (finalChunk) {
        var part = normalizeTranscript(finalChunk);
        if (part) {
          state.sessionText = (state.sessionText ? state.sessionText + ' ' : '') + part;
          state.sessionText = state.sessionText.replace(/\s+/g, ' ').trim();
        }
      }
      var live = normalizeTranscript(state.sessionText + (interim ? ' ' + interim : ''));
      var display = state.prefix
        ? (state.prefix.replace(/\s+$/, '') + (live ? ' ' + live : '')).replace(/\s+/g, ' ').trim()
        : live;
      applyTextToInput(display);
    };

    rec.onerror = function (event) {
      var err = event && event.error ? String(event.error) : '';
      if (err === 'aborted' || err === 'no-speech') return;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        /* Permissão: o browser mostra o diálogo nativo no start(). Não escrever em #ia-status / perguntas. */
        state.cancelled = true;
        hardStop();
        setHint('');
        setMicState('idle');
      }
    };

    rec.onend = function () {
      if (state.cancelled) return;
      /* Dedo ainda pressionado → reiniciar (mobile corta continuous) */
      if (state.pointerDown && state.listening) {
        try {
          state.recognition.start();
        } catch (_) {
          try {
            state.recognition = createRecognition();
            if (state.recognition) state.recognition.start();
          } catch (e2) {}
        }
        return;
      }
      /* Sessão a terminar */
      if (state.listening) {
        finishSession();
      }
    };

    return rec;
  }

  function hardStop() {
    state.listening = false;
    state.pointerDown = false;
    clearTimers();
    try {
      if (state.recognition) {
        state.recognition.onend = null;
        state.recognition.stop();
      }
    } catch (_) {}
    state.recognition = null;
  }

  function finishSession() {
    clearTimers();
    state.listening = false;
    setMicState('processing');
    setHint('');

    var done = function () {
      try {
        if (state.recognition) {
          state.recognition.onend = null;
          state.recognition.stop();
        }
      } catch (_) {}
      state.recognition = null;

      var text = normalizeTranscript(composeDisplay());
      applyTextToInput(text);

      if (state.cancelled || state.slideCancel) {
        applyTextToInput(state.prefix || '');
        state.sessionText = '';
        setMicState('idle');
        setHint('');
        state.slideCancel = false;
        return;
      }

      if (!text || text === (state.prefix || '').trim()) {
        setMicState('idle');
        setHint('Não consegui ouvir bem. Mantenha premido e fale com clareza.');
        setTimeout(function () { setHint(''); }, 3200);
        return;
      }

      try {
        global.__bpIaInputOrigin = 'voice';
      } catch (_) {}

      setMicState('idle');
      setHint('Reveja o texto e toque em enviar.');
      setTimeout(function () { setHint(''); }, 2800);
      try {
        var input = $('ia-input');
        if (input) input.focus();
      } catch (_) {}
    };

    /* Buffer para não cortar a última palavra */
    state.endTimer = setTimeout(done, END_BUFFER_MS);
  }

  function startSession(e) {
    if (!supported) return;
    if (state.listening) return;
    try {
      if (global.BP_IA_GEN && global.BP_IA_GEN.status === 'processing') {
        setHint('Aguarde a Benza terminar a resposta.');
        setTimeout(function () { setHint(''); }, 2500);
        return;
      }
    } catch (_) {}

    state.cancelled = false;
    state.slideCancel = false;
    state.pointerDown = true;
    state.holdStart = Date.now();
    state.sessionText = '';
    var input = $('ia-input');
    state.prefix = input && input.value ? String(input.value) : '';
    if (e && e.clientX != null) {
      state.startX = e.clientX;
      state.startY = e.clientY;
    }

    /* Toque curto tratado no pointerup */
    state.listening = true;
    setMicState('listening');
    setHint('A ouvir…');
    armSilenceTimer();
    state.maxTimer = setTimeout(function () {
      state.pointerDown = false;
      finishSession();
    }, MAX_SESSION_MS);

    try {
      state.recognition = createRecognition();
      if (state.recognition) state.recognition.start();
    } catch (err) {
      hardStop();
      setMicState('idle');
      setHint('Não foi possível iniciar o microfone.');
      setTimeout(function () { setHint(''); }, 3000);
    }
  }

  function onPointerUp(e) {
    if (!state.pointerDown && !state.listening) return;
    var held = Date.now() - (state.holdStart || 0);
    state.pointerDown = false;

    if (held < MIN_HOLD_MS) {
      state.cancelled = true;
      hardStop();
      setMicState('idle');
      setHint('');
      /* restaurar prefix se começámos a escrever */
      applyTextToInput(state.prefix || '');
      return;
    }

    if (state.listening) finishSession();
  }

  function onPointerMove(e) {
    if (!state.pointerDown || !state.listening) return;
    if (e.clientX == null) return;
    var dx = e.clientX - state.startX;
    var dy = e.clientY - state.startY;
    /* Deslize horizontal tipo WhatsApp → cancelar */
    if (Math.abs(dx) > 72 && Math.abs(dx) > Math.abs(dy)) {
      state.slideCancel = true;
      state.cancelled = true;
      state.pointerDown = false;
      hardStop();
      applyTextToInput(state.prefix || '');
      state.sessionText = '';
      setMicState('idle');
      setHint('Gravação cancelada.');
      setTimeout(function () { setHint(''); }, 2000);
    }
  }

  function bindMic() {
    var btn = $('ia-mic-btn');
    if (!btn || btn.dataset.bpVoiceBound === '1') return;
    btn.dataset.bpVoiceBound = '1';

    if (!supported) {
      btn.hidden = true;
      btn.classList.add('is-unsupported');
      return;
    }
    btn.hidden = false;

    btn.addEventListener('pointerdown', function (e) {
      try { e.preventDefault(); } catch (_) {}
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      startSession(e);
    });
    btn.addEventListener('pointerup', function (e) {
      try { e.preventDefault(); } catch (_) {}
      onPointerUp(e);
    });
    btn.addEventListener('pointercancel', function (e) {
      state.cancelled = true;
      onPointerUp(e);
    });
    btn.addEventListener('pointermove', onPointerMove);
    btn.addEventListener('contextmenu', function (e) {
      try { e.preventDefault(); } catch (_) {}
    });
  }

  function init() {
    bindMic();
  }

  global.BP_IA_VOICE = {
    supported: supported,
    init: init,
    normalize: normalizeTranscript
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 0);
  }
})(typeof window !== 'undefined' ? window : this);
