/* BeautyPro — menu ☰ acordeão (fonte: menu-accordion.js)
 * E1 MENU 2026-12-06:
 * - Elimina grupos Comercial e Automação
 * - Elimina grupo Operações; stock/fornecedores passam a Gestão
 * - Nova área Presença pública (elo salão ↔ circuito cliente)
 * Offline / render: acções abrem shell por aba; estado de rede no mount
 */

// ================================================================
// Menu ☰ — acordeão: grupos visíveis; subsecções só ao expandir
// + scroll do dropdown (max-height / overflow-y)
// ================================================================
(function () {
  "use strict";

  /* false = áreas disponíveis; true = só Configurações/Sair */
  var BP_MENU_AREAS_LOCKED = false;

  function lockSvg() {
    return (
      '<svg class="bp-acc-lock" viewBox="0 0 24 24" width="14" height="14" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="5" y="11" width="14" height="10" rx="2"/>' +
      '<path d="M8 11V8a4 4 0 0 1 8 0v3"/>' +
      '</svg>'
    );
  }

  /**
   * Mapa de áreas (Etapa 1)
   * Comercial / Automação / Operações (grupo) — removidos
   * Stock + Fornecedores → Gestão
   * Presença pública — soberania do perfil visto pelo cliente
   */
  var GROUPS = [
    {
      key: "finance",
      label: "Financeiro",
      items: [
        { action: "fluxo", label: "Fluxo de caixa" },
        { action: "rentab", label: "Rentabilidade" },
        { action: "meta", label: "Meta do salão" },
        { action: "despesas", label: "Despesas" }
      ]
    },
    {
      key: "mkt",
      label: "Marketing",
      items: [
        { action: "fidelidade", label: "Fidelidade" },
        { action: "indicacao", label: "Indicações" },
        { action: "lembretes", label: "Lembretes WhatsApp" },
        { action: "push", label: "Notificações" }
      ]
    },
    {
      key: "equipa",
      label: "Equipa",
      items: [
        { action: "ranking", label: "Ranking" },
        { action: "horarios", label: "Horários e folgas" },
        { action: "chat", label: "Chat interno" }
      ]
    },
    {
      key: "crm",
      label: "CRM",
      items: [
        { action: "nps", label: "Avaliação NPS" },
        { action: "timeline", label: "Histórico do cliente" },
        { action: "cal", label: "Calendário (.ics)" },
        { action: "galeria", label: "Galeria de serviços" }
      ]
    },
    {
      key: "gestao",
      label: "Gestão",
      items: [
        { action: "dash", label: "Dashboard executivo" },
        { action: "stock", label: "Stock de produtos" },
        { action: "forn", label: "Fornecedores e compras" },
        { action: "export", label: "Exportar relatórios" },
        { action: "backup", label: "Backups" },
        { action: "audit", label: "Auditoria" },
        { action: "filiais", label: "Filiais" }
      ]
    },
    {
      key: "presenca",
      label: "Presença pública",
      accent: true,
      items: [
        { action: "presenca_hub", label: "Perfil no BeautyPro" },
        { action: "presenca_vitrine", label: "Dados da vitrine" },
        { action: "presenca_posts", label: "Publicações" },
        { action: "presenca_pedidos", label: "Pedidos e mensagens" },
        { action: "presenca_preview", label: "Ver como o cliente" }
      ]
    },
    {
      key: "config",
      label: "Configurações",
      items: [
        { action: "acessos", label: "Acessos" }
      ]
    }
  ];

  function chevronSvg() {
    return '<svg class="bp-acc-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>';
  }

  /** Rede: true se online ou se o browser não expõe onLine (assume online). */
  function bpIsOnline() {
    try {
      if (typeof navigator === "undefined") return true;
      if (typeof navigator.onLine !== "boolean") return true;
      return navigator.onLine === true;
    } catch (e) {
      return true;
    }
  }

  /**
   * Abre a aba ops (mesmo padrão das outras acções de ecrã completo no painel)
   * e monta o shell de Presença pública — offline-aware, por secção.
   */

  function bindVitrineForm(mount, section) {
    if (section !== "vitrine" || !mount) return;
    var form = mount.querySelector("#bp-vitrine-form");
    if (!form) return;
    var status = mount.querySelector("#bp-vit-status");
    var errEl = mount.querySelector("#bp-vit-err");
    var dataApi = window.BPPublicoData;
    var online = true;
    try {
      if (typeof navigator !== "undefined" && navigator.onLine === false) online = false;
    } catch (e) {}

    function setErr(msg) {
      if (!errEl) return;
      if (!msg) {
        errEl.hidden = true;
        errEl.textContent = "";
        return;
      }
      errEl.hidden = false;
      errEl.textContent = msg;
    }

    function fill(view) {
      if (!view) return;
      var map = {
        "bp-vit-nome": view.nome,
        "bp-vit-resumo": view.resumo,
        "bp-vit-zona": view.zona,
        "bp-vit-cidade": view.cidade,
        "bp-vit-horario": view.horario,
        "bp-vit-telefone": view.telefone,
        "bp-vit-whatsapp": view.whatsapp,
        "bp-vit-foto": view.foto_url
      };
      Object.keys(map).forEach(function (id) {
        var el = mount.querySelector("#" + id);
        if (el) el.value = map[id] != null ? map[id] : "";
      });
      var pub = mount.querySelector("#bp-vit-pub");
      if (pub) pub.checked = view.publicado_publico !== false;
    }

    if (!online) {
      if (status) status.textContent = "Sem rede: não é possível carregar nem gravar a vitrine agora.";
      form.querySelectorAll("input,textarea,button").forEach(function (el) {
        el.disabled = true;
      });
      return;
    }

    if (status) status.textContent = "A carregar dados do salão…";
    if (!dataApi || typeof dataApi.loadVitrineGestao !== "function") {
      if (status) status.textContent = "Camada de dados indisponível.";
      return;
    }

    dataApi.loadVitrineGestao().then(function (view) {
      fill(view);
      if (status) status.textContent = "Fonte: public.saloes · o Explorar usa os mesmos campos.";
    }).catch(function (err) {
      setErr((err && err.message) || "Não foi possível carregar a vitrine.");
      if (status) status.textContent = "";
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      setErr("");
      var payload = {
        nome: (mount.querySelector("#bp-vit-nome") || {}).value,
        resumo: (mount.querySelector("#bp-vit-resumo") || {}).value,
        zona: (mount.querySelector("#bp-vit-zona") || {}).value,
        cidade: (mount.querySelector("#bp-vit-cidade") || {}).value,
        horario: (mount.querySelector("#bp-vit-horario") || {}).value,
        telefone: (mount.querySelector("#bp-vit-telefone") || {}).value,
        whatsapp: (mount.querySelector("#bp-vit-whatsapp") || {}).value,
        foto_url: (mount.querySelector("#bp-vit-foto") || {}).value,
        publicado_publico: !!(mount.querySelector("#bp-vit-pub") || {}).checked
      };
      var btn = mount.querySelector("#bp-vit-save");
      if (btn) btn.disabled = true;
      if (status) status.textContent = "A guardar…";
      dataApi.saveVitrineGestao(payload).then(function (res) {
        if (status) status.textContent = "Guardado. Catálogo público actualizado (cache limpa).";
        if (res && res.view) fill(res.view);
        if (typeof toast === "function") toast("Vitrine actualizada.", "success");
      }).catch(function (err) {
        setErr((err && err.message) || "Não foi possível guardar.");
        if (status) status.textContent = "";
        if (typeof toast === "function") toast("Erro ao guardar vitrine", "error");
      }).then(function () {
        if (btn) btn.disabled = false;
      });
    });
  }

  function openPresencaPublica(section) {
    section = section || "hub";
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem("bp_presenca_section", section);
        sessionStorage.setItem("bp_last_menu_action", "presenca:" + section);
      }
    } catch (e) { /* ignore quota */ }

    var tabOps = document.getElementById("tab-ops");
    var mount = document.getElementById("bp-ops-mount");
    var titleEl = document.getElementById("bp-ops-tab-title");
    var eyeEl = document.getElementById("bp-ops-tab-eyebrow");

    if (eyeEl) eyeEl.textContent = "Presença pública";
    if (titleEl) {
      var titles = {
        hub: "Perfil no BeautyPro",
        vitrine: "Dados da vitrine",
        posts: "Publicações",
        pedidos: "Pedidos e mensagens",
        preview: "Ver como o cliente"
      };
      titleEl.textContent = titles[section] || titles.hub;
    }

    /* Activar aba ops sem destruir outras abas */
    try {
      var panes = document.querySelectorAll(".tab-pane");
      for (var i = 0; i < panes.length; i++) panes[i].classList.remove("active");
      if (tabOps) {
        tabOps.classList.add("active");
        tabOps.hidden = false;
      }
      var navs = document.querySelectorAll(".nav-item[data-tab]");
      for (var j = 0; j < navs.length; j++) navs[j].classList.remove("active");
    } catch (e2) { /* layout minimal */ }

    if (!mount) {
      if (typeof toast === "function") toast("Área de presença indisponível neste ecrã.", "warning");
      return false;
    }

    var online = bpIsOnline();
    var offlineBanner = online
      ? ""
      : '<div class="bp-presenca-banner bp-presenca-banner--off" role="status">' +
        "Sem ligação. Pode rever o que já está neste dispositivo; publicar e sincronizar exigem rede." +
        "</div>";

    var bodyBySection = {
      hub:
        "<p class=\"bp-presenca-lead\">Isto é o que o cliente vê no Explorar e no Chat. Gerir vitrine, publicações e pedidos num só sítio.</p>" +
        "<ul class=\"bp-presenca-list\">" +
        "<li><strong>Vitrine</strong> — nome, zona, horário, foto</li>" +
        "<li><strong>Publicações</strong> — o que aparece no feed público</li>" +
        "<li><strong>Pedidos</strong> — contactos e pedidos do circuito cliente</li>" +
        "</ul>",
      vitrine:
        "<p class=\"bp-presenca-lead\">Mesma fonte que o Explorar: <code>public.saloes</code>.</p>" +
        "<form id=\"bp-vitrine-form\" class=\"bp-vitrine-form\" novalidate>" +
        "<label class=\"bp-vitrine-label\">Nome público<input name=\"nome\" id=\"bp-vit-nome\" class=\"input-field\" maxlength=\"120\" required autocomplete=\"organization\" /></label>" +
        "<label class=\"bp-vitrine-label\">Descrição<textarea name=\"resumo\" id=\"bp-vit-resumo\" class=\"input-field\" rows=\"3\" maxlength=\"500\"></textarea></label>" +
        "<label class=\"bp-vitrine-label\">Zona<input name=\"zona\" id=\"bp-vit-zona\" class=\"input-field\" maxlength=\"80\" /></label>" +
        "<label class=\"bp-vitrine-label\">Cidade<input name=\"cidade\" id=\"bp-vit-cidade\" class=\"input-field\" maxlength=\"80\" /></label>" +
        "<label class=\"bp-vitrine-label\">Horário<input name=\"horario\" id=\"bp-vit-horario\" class=\"input-field\" maxlength=\"200\" placeholder=\"Ex.: Seg–Sáb 09:00–19:00\" /></label>" +
        "<label class=\"bp-vitrine-label\">Telefone<input name=\"telefone\" id=\"bp-vit-telefone\" class=\"input-field\" maxlength=\"40\" /></label>" +
        "<label class=\"bp-vitrine-label\">WhatsApp<input name=\"whatsapp\" id=\"bp-vit-whatsapp\" class=\"input-field\" maxlength=\"40\" /></label>" +
        "<label class=\"bp-vitrine-label\">Foto (URL)<input name=\"foto_url\" id=\"bp-vit-foto\" class=\"input-field\" maxlength=\"2000\" /></label>" +
        "<label class=\"bp-vitrine-check\"><input type=\"checkbox\" name=\"publicado_publico\" id=\"bp-vit-pub\" /> Visível no Explorar (publicado)</label>" +
        "<p id=\"bp-vit-err\" class=\"bp-vitrine-err\" hidden></p>" +
        "<p id=\"bp-vit-status\" class=\"bp-presenca-muted\"></p>" +
        "<button type=\"submit\" class=\"bp-vitrine-save\" id=\"bp-vit-save\">Guardar vitrine</button>" +
        "</form>",
      posts:
        "<p class=\"bp-presenca-lead\">Publicações do salão no feed público.</p>" +
        "<p class=\"bp-presenca-muted\">Criar e editar posts: etapa seguinte. Offline: rascunhos locais, envio ao voltar a rede.</p>",
      pedidos:
        "<p class=\"bp-presenca-lead\">Pedidos e mensagens vindos do circuito público.</p>" +
        "<p class=\"bp-presenca-muted\">Lista e resposta: etapa seguinte. Offline: fila de leitura, envio quando houver rede.</p>",
      preview:
        "<p class=\"bp-presenca-lead\">Pré-visualização do perfil como o cliente o vê.</p>" +
        (online
          ? "<p class=\"bp-presenca-muted\">Abrirá o circuito público do seu salão quando a ligação de dados estiver concluída.</p>"
          : "<p class=\"bp-presenca-muted\">Pré-visualização online indisponível sem rede.</p>")
    };

    mount.innerHTML =
      '<div class="bp-presenca-shell" data-presenca-section="' +
      section +
      '" data-online="' +
      (online ? "1" : "0") +
      '">' +
      offlineBanner +
      '<div class="bp-presenca-card">' +
      (bodyBySection[section] || bodyBySection.hub) +
      "</div></div>";

    try {
      window.dispatchEvent(
        new CustomEvent("bp-presenca-open", { detail: { section: section, online: online } })
      );
    } catch (e3) { /* IE-safe skip */ }


    bindVitrineForm(mount, section);

return true;
  }

  function stripLegacy(dd) {
    // remove flat injections from feature modules (keep logout + our accordion)
    Array.prototype.slice.call(dd.querySelectorAll("[data-bp-menu], .bp-menu-section")).forEach(function (el) {
      if (el.closest && el.closest(".bp-acc-group")) return;
      if (el.classList && el.classList.contains("bp-acc-toggle")) return;
      if (el.classList && el.classList.contains("bp-acc-panel")) return;
      el.parentNode && el.parentNode.removeChild(el);
    });
  }

  function buildAccordion(dd) {
    if (dd.querySelector(".bp-acc-root")) return;

    stripLegacy(dd);

    var root = document.createElement("div");
    root.className = "bp-acc-root";

    GROUPS.forEach(function (g) {
      var group = document.createElement("div");
      group.className = "bp-acc-group" + (g.accent ? " bp-acc-group--accent" : "");
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", g.label);
      if (g.key === "presenca") group.setAttribute("data-bp-area", "presenca-publica");

      var toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "bp-acc-toggle" + (g.accent ? " bp-acc-toggle--accent" : "");
      toggle.setAttribute("data-bp-menu", g.key); // impede re-injecção dos módulos
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("data-acc-key", g.key);
      var groupUnlocked = g.key === "config" || g.key === "presenca";
      if (BP_MENU_AREAS_LOCKED && !groupUnlocked) {
        toggle.classList.add("bp-acc-locked");
        toggle.setAttribute("aria-disabled", "true");
        toggle.setAttribute("title", "Disponível em breve");
        toggle.innerHTML = "<span>" + g.label + "</span>" + lockSvg();
      } else {
        toggle.innerHTML = "<span>" + g.label + "</span>" + chevronSvg();
      }

      var panel = document.createElement("div");
      panel.className = "bp-acc-panel";
      panel.setAttribute("data-acc-panel", g.key);
      panel.hidden = true;

      g.items.forEach(function (it) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("data-bp-menu", g.key);
        btn.setAttribute("data-bp-action", it.action);
        var itemOpen = g.key === "config" || g.key === "presenca";
        if (BP_MENU_AREAS_LOCKED && !itemOpen) {
          btn.classList.add("bp-acc-item-locked");
          btn.setAttribute("aria-disabled", "true");
          btn.setAttribute("title", "Disponível em breve");
          btn.innerHTML = "<span>" + it.label + "</span>" + lockSvg();
        } else {
          btn.innerHTML = "<span>" + it.label + "</span>";
        }
        panel.appendChild(btn);
      });

      group.appendChild(toggle);
      group.appendChild(panel);
      root.appendChild(group);
    });

    var logout = dd.querySelector("#logout-btn");
    if (logout) dd.insertBefore(root, logout);
    else
dd.appendChild(root);

    // Acções dos itens (galeria, nps, etc.) — o acordeão só abria painéis
    root.addEventListener("click", function (e) {
      var actBtn = e.target.closest("[data-bp-action]");
      if (actBtn && root.contains(actBtn) && !actBtn.classList.contains("bp-acc-toggle")) {
        e.preventDefault();
        e.stopPropagation();
        var menuKey = actBtn.getAttribute("data-bp-menu") || "";
        var actName = actBtn.getAttribute("data-bp-action") || "";
        var isAlwaysOpen =
          menuKey === "config" ||
          menuKey === "presenca" ||
          actName === "acessos" ||
          (actName && actName.indexOf("presenca_") === 0);
        if ((BP_MENU_AREAS_LOCKED && !isAlwaysOpen) || actBtn.classList.contains("bp-acc-item-locked")) {
          if (typeof toast === "function") toast("Esta área está bloqueada por agora.", "info");
          return;
        }
        var a = actBtn.getAttribute("data-bp-action");
        var menu = actBtn.getAttribute("data-bp-menu") || "";
        try {
          var dd = document.getElementById("menu-dropdown");
          if (dd) dd.style.display = "none";
          function call() {
            var args = Array.prototype.slice.call(arguments);
            var fn = args.shift();
            if (typeof fn === "function") { fn.apply(null, args); return true; }
            return false;
          }
          var ok = false;
          if (a === "presenca_hub" || a === "presenca_vitrine" || a === "presenca_posts" || a === "presenca_pedidos" || a === "presenca_preview") {
            var sec = "hub";
            if (a === "presenca_vitrine") sec = "vitrine";
            else if (a === "presenca_posts") sec = "posts";
            else if (a === "presenca_pedidos") sec = "pedidos";
            else if (a === "presenca_preview") sec = "preview";
            ok = openPresencaPublica(sec);
          } else if (a === "acessos") {
            ok = call(window.bpOpenAcessosHub);
            if (!ok && typeof toast === "function") toast("Acessos indisponível neste momento.", "warning");
          } else if (a === "galeria") {
            ok = call(window.openGaleria) || call(window.BPMedia && BPMedia.openGaleria);
            if (!ok) {
              console.warn("[menu] openGaleria ausente — BPMedia?", !!window.BPMedia);
            }
          } else if (a === "stock" || a === "forn" || a === "nps" || a === "timeline" || a === "cal" || a === "pacotes") {
            /* E6 — ops diferido: load + abrir sem race */
            function _opsOpen() {
              if (a === "stock") return call(window.BPOps && BPOps.openStock);
              if (a === "forn") return call(window.BPOps && BPOps.openFornecedores);
              if (a === "nps") return call(window.BPOps && BPOps.openNps);
              if (a === "timeline") return call(window.BPOps && BPOps.openTimeline);
              if (a === "cal") return call(window.BPOps && BPOps.openCalendario);
              if (a === "pacotes") return call(window.BPOps && BPOps.openPacotes);
              return false;
            }
            if (window.BPOps) {
              ok = _opsOpen();
            } else if (typeof window.bpLoadDeferredOps === "function") {
              ok = true;
              if (typeof toast === "function") toast("A carregar Ops…", "info");
              window.bpLoadDeferredOps(function () {
                if (!_opsOpen() && typeof toast === "function") toast("Função indisponível neste momento", "warning");
              });
            } else {
              ok = false;
            }
          } else if (a === "ranking" || a === "horarios" || a === "chat") {
            /* E7 — equipa diferido: load + abrir sem race */
            function _eqOpen() {
              if (a === "ranking") return call(window.BPEquipa && BPEquipa.openRanking);
              if (a === "horarios") return call(window.BPEquipa && BPEquipa.openHorarios);
              if (a === "chat") return call(window.BPEquipa && BPEquipa.openChat);
              return false;
            }
            if (window.BPEquipa) {
              ok = _eqOpen();
            } else if (typeof window.bpLoadDeferredEquipa === "function") {
              ok = true;
              if (typeof toast === "function") toast("A carregar Equipa…", "info");
              window.bpLoadDeferredEquipa(function () {
                if (!_eqOpen() && typeof toast === "function") toast("Função indisponível neste momento", "warning");
              });
            } else {
              ok = false;
            }
          } else if (a === "fluxo" || a === "rentab" || a === "meta" || a === "despesas") {
            /* E8 — finance diferido */
            function _finOpen() {
              if (a === "fluxo") return call(window.BPFinance && (BPFinance.openModalFluxo || BPFinance.openFluxo));
              if (a === "rentab") return call(window.BPFinance && (BPFinance.openModalRentabilidade || BPFinance.openRentabilidade));
              if (a === "meta") return call(window.BPFinance && (BPFinance.openModalMetaSalao || BPFinance.openMeta));
              if (a === "despesas") return call(window.BPFinance && (BPFinance.openModalDespesaEnh || BPFinance.openDespesas));
              return false;
            }
            if (window.BPFinance) {
              ok = _finOpen();
            } else if (typeof window.bpLoadDeferredFinance === "function") {
              ok = true;
              if (typeof toast === "function") toast("A carregar Financeiro…", "info");
              window.bpLoadDeferredFinance(function () {
                if (!_finOpen() && typeof toast === "function") toast("Função indisponível neste momento", "warning");
              });
            } else {
              ok = false;
            }
          } else if (a === "fidelidade" || a === "indicacao" || a === "lembretes" || a === "push") {
            /* E5 — marketing diferido: load + abrir sem race */
            function _mktOpen() {
              if (a === "fidelidade") return call(window.BPMarketing && (BPMarketing.openModalFidelidade || BPMarketing.openFidelidade));
              if (a === "indicacao") return call(window.BPMarketing && (BPMarketing.openModalIndicacao || BPMarketing.openIndicacao));
              if (a === "lembretes") return call(window.BPMarketing && (BPMarketing.openModalLembretes || BPMarketing.openLembretes));
              if (a === "push") return call(window.BPMarketing && (BPMarketing.pedirPermissaoPush || BPMarketing.openPush));
              return false;
            }
            if (window.BPMarketing) {
              ok = _mktOpen();
            } else if (typeof window.bpLoadDeferredMarketing === "function") {
              ok = true;
              if (typeof toast === "function") toast("A carregar Marketing…", "info");
              window.bpLoadDeferredMarketing(function () {
                if (!_mktOpen() && typeof toast === "function") toast("Função indisponível neste momento", "warning");
              });
            } else {
              ok = false;
            }
          }
          else if (a === "dash" || a === "export" || a === "backup" || a === "audit" || a === "filiais" || a === "reagg") {
            /* E8 — gestão diferida */
            function _gesOpen() {
              if (a === "dash") return call(window.BPGestao && (BPGestao.openDashboard || BPGestao.dashboardExecutivo));
              if (a === "export") return call(window.BPGestao && (BPGestao.openExport || BPGestao.exportRelatorio));
              if (a === "backup") return call(window.BPGestao && (BPGestao.openBackup || BPGestao.downloadBackup));
              if (a === "audit") return call(window.BPGestao && (BPGestao.openAudit || BPGestao.loadAudit));
              if (a === "filiais") return call(window.BPGestao && (BPGestao.openFiliais || BPGestao.loadFiliais));
              if (a === "reagg") return call(window.BPGestao && BPGestao.openReagendar);
              return false;
            }
            if (window.BPGestao) {
              ok = _gesOpen();
            } else if (typeof window.bpLoadDeferredGestao === "function") {
              ok = true;
              if (typeof toast === "function") toast("A carregar Gestão…", "info");
              window.bpLoadDeferredGestao(function () {
                if (!_gesOpen() && typeof toast === "function") toast("Função indisponível neste momento", "warning");
              });
            } else {
              ok = false;
            }
          }
          if (!ok && typeof toast === "function") toast("Função indisponível neste momento", "warning");
        } catch (err) {
          console.error("[menu-accordion] action", a, err);
          if (typeof toast === "function") toast("Não foi possível abrir", "error");
        }
        return;
      }
    });

    // toggle acordeão — um aberto de cada vez
    root.addEventListener("click", function (e) {
      var tog = e.target.closest(".bp-acc-toggle");
      if (!tog || !root.contains(tog)) return;
      e.preventDefault();
      e.stopPropagation();
      var togKey = tog.getAttribute("data-acc-key") || "";
      if ((BP_MENU_AREAS_LOCKED && togKey !== "config" && togKey !== "presenca") || tog.classList.contains("bp-acc-locked")) {
        if (typeof toast === "function") toast("Esta área está bloqueada por agora.", "info");
        return;
      }
      var key = tog.getAttribute("data-acc-key");
      var open = tog.getAttribute("aria-expanded") === "true";
      root.querySelectorAll(".bp-acc-toggle").forEach(function (t) {
        t.setAttribute("aria-expanded", "false");
      });
      root.querySelectorAll(".bp-acc-panel").forEach(function (p) {
        p.classList.remove("open");
        p.hidden = true;
      });
      if (!open) {
        tog.setAttribute("aria-expanded", "true");
        var panel = root.querySelector('[data-acc-panel="' + key + '"]');
        if (panel) {
          panel.hidden = false;
          panel.classList.add("open");
        }
        // garantir que o item expandido fica visível no scroll
        try {
          tog.scrollIntoView({ block: "nearest", behavior: "smooth" });
        } catch (err) {}
      }
    });
  }

  function ensureScrollable(dd) {
    dd.style.maxHeight = "min(70vh, 420px)";
    dd.style.overflowX = "hidden";
    dd.style.overflowY = "auto";
    dd.style.webkitOverflowScrolling = "touch";
  }

  function mount() {
    var dd = document.getElementById("menu-dropdown");
    if (!dd) return;
    ensureScrollable(dd);
    // limpar legados que módulos possam ter injectado
    if (!dd.querySelector(".bp-acc-root")) {
      stripLegacy(dd);
      buildAccordion(dd);
    } else {
      // se módulos injectaram irmãos fora do acordeão, remover
      Array.prototype.slice.call(dd.children).forEach(function (ch) {
        if (ch.id === "logout-btn") return;
        if (ch.classList && ch.classList.contains("bp-acc-root")) return;
        if (ch.hasAttribute && ch.hasAttribute("data-bp-menu")) ch.remove();
        if (ch.classList && ch.classList.contains("bp-menu-section")) ch.remove();
      });
    }
  }

  function init() {
    try {
      mount();
      try {
        document.dispatchEvent(new CustomEvent("bp-menu-accordion-ready"));
      } catch (_) {}
    } catch (e) { console.warn("[menu-accordion]", e); }
  }

  try { window.bpOpenPresencaPublica = openPresencaPublica; } catch (e) {}

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(init, 200);
    });
  } else setTimeout(init, 200);
  // depois dos módulos de features (que injectam a ~100–5000ms)
  setTimeout(init, 600);
  setTimeout(init, 1800);
  setTimeout(init, 4500);
})();

