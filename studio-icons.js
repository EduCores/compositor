/* ============================================================
   STUDIO-ICONS.JS — MOTOR DE ICONOS GOOGLE MATERIAL SYMBOLS
   Reemplaza todos los emojis e iconos Unicode de la UI por
   Google Material Symbols Rounded (https://fonts.google.com/icons)
   tanto en HTML estático como en actualizaciones dinámicas JS.
   ============================================================ */
(function () {
  "use strict";

  // Mapa verificado de iconos Unicode / Emoji -> Google Material Symbols Rounded
  const ICON_MAP = {
    "🤖": "smart_toy",
    "✨": "auto_awesome",
    "📊": "bar_chart",
    "🧠": "psychology",
    "📋": "content_paste",
    "⚙":  "settings",
    "⚙️": "settings",
    "🧩": "extension",
    "📥": "download",
    "💎": "deployed_code",
    "🎹": "piano",
    "🎼": "music_note",
    "🎵": "music_note",
    "🎶": "queue_music",
    "🎚":  "tune",
    "🎚️": "tune",
    "🎛":  "equalizer",
    "🎛️": "equalizer",
    "📄": "description",
    "📝": "edit_note",
    "✍":  "edit_note",
    "✍️": "edit_note",
    "🎯": "my_location",
    "🧪": "science",
    "☀":  "light_mode",
    "☀️": "light_mode",
    "☾":  "dark_mode",
    "🌙": "dark_mode",
    "🌐": "language",
    "📲": "install_desktop",
    "▶":  "play_arrow",
    "▶️": "play_arrow",
    "■":  "stop",
    "⏹":  "stop",
    "⏹️": "stop",
    "⏸":  "pause",
    "⏸️": "pause",
    "⏺":  "fiber_manual_record",
    "⏺️": "fiber_manual_record",
    "◀":  "chevron_left",
    "◀️": "chevron_left",
    "↻":  "refresh",
    "⟲":  "restart_alt",
    "🔄": "sync",
    "⇄":  "swap_horiz",
    "↔":  "swap_horiz",
    "⬇":  "download",
    "⬇️": "download",
    "⬆":  "upload",
    "⬆️": "upload",
    "🖨":  "print",
    "🖨️": "print",
    "🎤": "mic",
    "🎙":  "mic",
    "🎙️": "mic",
    "🔊": "volume_up",
    "🔇": "volume_off",
    "🗑":  "delete",
    "🗑️": "delete",
    "✓":  "check_circle",
    "✅": "check_circle",
    "✕":  "close",
    "✖":  "close",
    "⏳": "hourglass_top",
    "🎸": "graphic_eq",
    "🎷": "graphic_eq",
    "🥁": "album",
    "🌴": "sunny",
    "🪄": "auto_fix_high",
    "🪞": "flip",
    "🌉": "alt_route",
    "📈": "show_chart",
    "⭕": "donut_large",
    "🎬": "movie",
    "⛪": "church",
    "👂": "hearing",
    "⚡": "bolt",
    "🔥": "local_fire_department",
    "⚠":  "warning",
    "⚠️": "warning",
    "💡": "lightbulb",
    "🎧": "headphones",
    "📻": "radio",
    "📼": "album",
    "🌌": "nights_stay",
    "👾": "videogame_asset",
    "💾": "save",
    "📂": "folder_open",
    "🔗": "link",
    "↩":  "undo",
    "↪":  "redo"
  };

  // Ordenar por longitud descendente para capturar secuencias con \uFE0F antes que su base
  const KEYS_SORTED = Object.keys(ICON_MAP).sort((a, b) => b.length - a.length);
  const ESCAPED = KEYS_SORTED.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const ICON_RE = new RegExp(`(${ESCAPED.join("|")})`, "g");
  const STRIP_OPTION_RE = new RegExp(`(?:${ESCAPED.join("|")})\\s*`, "g");

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE", "PRE", "SVG", "NOSCRIPT"]);
  const SKIP_CONTAINER_SEL = "#melodyRollGrid, #bassRollGrid, #circleSvg, #sheetMusicHost, #scaleNeckHost, #bassNeckHost, #pianoKeys, #fretboardHost, #drumGridHost, #tensionCurveHost, #labTensionCurveHost, #eucWheelHost, #appAmbientBg";

  function shouldSkipMutationNode(node) {
    if (!node) return true;
    if (typeof SVGElement !== "undefined" && node instanceof SVGElement) return true;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return true;
    if (el.classList && (el.classList.contains("roll-cell") || el.classList.contains("drum-pad") || el.classList.contains("piano-key") || el.classList.contains("roll-marquee-box"))) {
      return true;
    }
    return !!(el.closest && el.closest(SKIP_CONTAINER_SEL));
  }

  let applying = false;
  let observer = null;
  let pendingNodes = new Set();
  let rafQueued = false;

  function createIconSpan(iconName) {
    const span = document.createElement("span");
    span.className = "material-symbols-rounded ms-icon";
    span.setAttribute("aria-hidden", "true");
    span.textContent = iconName;
    return span;
  }

  function processTextNode(textNode) {
    if (!textNode || !textNode.nodeValue) return;
    const parent = textNode.parentElement;
    if (!parent) return;
    const tag = parent.tagName;
    if (SKIP_TAGS.has(tag)) return;
    if (parent.classList.contains("material-symbols-rounded")) return;
    if (parent.closest && parent.closest("svg, script, style, textarea, code, pre")) return;

    const raw = textNode.nodeValue;

    // Dentro de <option> limpiar emojis para mantener combo boxes minimalistas
    if (tag === "OPTION") {
      if (ICON_RE.test(raw)) {
        ICON_RE.lastIndex = 0;
        const cleaned = raw.replace(STRIP_OPTION_RE, "").trimStart();
        if (cleaned !== raw) textNode.nodeValue = cleaned;
      }
      ICON_RE.lastIndex = 0;
      return;
    }

    if (!ICON_RE.test(raw)) {
      ICON_RE.lastIndex = 0;
      return;
    }
    ICON_RE.lastIndex = 0;

    const frag = document.createDocumentFragment();
    let lastIdx = 0;
    let match;
    while ((match = ICON_RE.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        frag.appendChild(document.createTextNode(raw.slice(lastIdx, match.index)));
      }
      const iconName = ICON_MAP[match[0]];
      if (iconName) {
        frag.appendChild(createIconSpan(iconName));
      } else {
        frag.appendChild(document.createTextNode(match[0]));
      }
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < raw.length) {
      frag.appendChild(document.createTextNode(raw.slice(lastIdx)));
    }
    parent.replaceChild(frag, textNode);
  }

  function iconizeSubtree(root) {
    if (!root || applying) return;
    applying = true;
    try {
      if (root.nodeType === 3) {
        processTextNode(root);
        return;
      }
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (SKIP_TAGS.has(p.tagName) || p.classList.contains("material-symbols-rounded")) {
            return NodeFilter.FILTER_REJECT;
          }
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const textNodes = [];
      let n;
      while ((n = walker.nextNode())) textNodes.push(n);
      for (let i = 0; i < textNodes.length; i++) {
        processTextNode(textNodes[i]);
      }
    } finally {
      applying = false;
    }
  }

  // Mejorar botones utilitarios puntuales con Material Symbols limpios
  function enhanceUtilityButtons() {
    const helpBtn = document.getElementById("btnHelpModal");
    if (helpBtn && !helpBtn.querySelector(".ms-icon")) {
      helpBtn.textContent = "";
      helpBtn.appendChild(createIconSpan("help"));
    }
    const pdfBtn = document.getElementById("btnPdf");
    if (pdfBtn && !pdfBtn.querySelector(".ms-icon")) {
      pdfBtn.prepend(createIconSpan("picture_as_pdf"));
    }
  }

  function startObserver() {
    if (observer || typeof MutationObserver === "undefined") return;
    observer = new MutationObserver((records) => {
      if (applying) return;
      for (let i = 0; i < records.length; i++) {
        const r = records[i];
        if (shouldSkipMutationNode(r.target)) continue;
        if (r.type === "characterData" && r.target) {
          pendingNodes.add(r.target);
        } else if (r.addedNodes && r.addedNodes.length) {
          for (let j = 0; j < r.addedNodes.length; j++) {
            const node = r.addedNodes[j];
            if (shouldSkipMutationNode(node)) continue;
            if (node.nodeType === 1 && !SKIP_TAGS.has(node.tagName) && !node.classList.contains("material-symbols-rounded")) {
              pendingNodes.add(node);
            } else if (node.nodeType === 3) {
              pendingNodes.add(node);
            }
          }
        }
      }
      if (!pendingNodes.size || rafQueued) return;
      rafQueued = true;
      requestAnimationFrame(() => {
        rafQueued = false;
        const batch = Array.from(pendingNodes);
        pendingNodes.clear();
        for (let i = 0; i < batch.length; i++) {
          if (batch[i] && batch[i].isConnected) {
            iconizeSubtree(batch[i]);
          }
        }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // Animador de 5 modos con reposo marcado entre transiciones (#appLogoSvg)
  function initLogoEqualizer() {
    const svg = document.getElementById("appLogoSvg");
    if (!svg || svg.dataset.eqBound === "1") return;
    svg.dataset.eqBound = "1";

    const MODES = [
      { cls: "eq-groove",    label: "Groove",  playMs: 2950 },
      { cls: "eq-wave",      label: "Onda",    playMs: 3050 },
      { cls: "eq-pulse",     label: "Drop",    playMs: 2900 },
      { cls: "eq-cascade",   label: "Cascada", playMs: 3200 },
      { cls: "eq-heartbeat", label: "Latido",  playMs: 2900 }
    ];
    const REST_MS = 4500; // Reposo prolongado entre cada animación alternada
    let idx = 0;
    let phaseTimer = null;

    function clearModes() {
      for (let i = 0; i < MODES.length; i++) {
        svg.classList.remove(MODES[i].cls);
      }
    }

    function clearTimer() {
      if (phaseTimer) {
        clearTimeout(phaseTimer);
        phaseTimer = null;
      }
    }

    function enterRest(nextIdx) {
      clearTimer();
      clearModes();
      svg.setAttribute(
        "title",
        `Compositor · En reposo (clic para animar: ${MODES[nextIdx].label})`
      );
      phaseTimer = setTimeout(() => {
        if (document.hidden) {
          enterRest(nextIdx);
          return;
        }
        playMode(nextIdx);
      }, REST_MS);
    }

    function playMode(targetIdx) {
      clearTimer();
      idx = ((targetIdx % MODES.length) + MODES.length) % MODES.length;
      clearModes();
      // Forzar reflow breve para reiniciar keyframes de forma limpia si se hace clic rápido
      void svg.getBoundingClientRect();
      svg.classList.add(MODES[idx].cls);
      svg.setAttribute(
        "title",
        `Compositor · Ecualizador: ${MODES[idx].label} (clic para cambiar)`
      );
      const nextIdx = (idx + 1) % MODES.length;
      phaseTimer = setTimeout(() => {
        enterRest(nextIdx);
      }, MODES[idx].playMs);
    }

    svg.addEventListener("click", () => {
      playMode(idx + 1);
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !phaseTimer) {
        enterRest(idx);
      }
    });

    // Arranca en Groove y luego alterna: Groove → reposo → Onda → reposo → Drop → reposo
    playMode(0);
  }

  // Sincronizar posición visual del riel oscuro/plateado en todos los faders (Ajustes, Euclidiano, Overdub)
  function initFaderSliders() {
    const syncRange = (el) => {
      const min = Number(el.min) || 0;
      const max = Number(el.max) || 100;
      const val = Number(el.value);
      const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 50;
      el.style.setProperty("--fader-pct", `${pct.toFixed(1)}%`);
    };
    const syncAll = () => {
      document.querySelectorAll('input[type="range"]').forEach((el) => {
        syncRange(el);
        if (el.dataset.faderBound !== "1") {
          el.dataset.faderBound = "1";
          el.addEventListener("input", () => syncRange(el));
          el.addEventListener("change", () => syncRange(el));
        }
      });
    };
    syncAll();
    document.querySelectorAll("[data-euc-preset]").forEach((btn) => {
      btn.addEventListener("click", () => requestAnimationFrame(syncAll));
    });
  }

  function initIcons() {
    enhanceUtilityButtons();
    initLogoEqualizer();
    initFaderSliders();
    iconizeSubtree(document.body);
    startObserver();
  }

  window.StudioIcons = {
    initIcons,
    iconizeSubtree,
    createIconSpan,
    ICON_MAP
  };
})();

