/* ============================================================
   STUDIO-POLY3D.JS — OCTAEDRO 3D INTERACTIVO DE ACORDES DIATÓNICOS
   - Geometría: Octaedro regular (8 caras triangulares equiláteras)
   - Estilo Liquid Glass: caras obsidiana + doble borde luminoso +
     rayos de difracción en aristas + partículas ambientales
   - Interacción: arrastrar 3D con inercia, clic para escuchar,
     doble clic para añadir al secuenciador, giro automático suave
     hacia cualquier grado pulsado, pausa rAF cuando está oculto.
   ============================================================ */
(function () {
  "use strict";

  const VIEW_STORAGE_KEY = "compositor_chord_view_v1";

  // 6 vértices del octaedro regular
  const BASE_VERTS = [
    [0, 1, 0],   // 0: arriba
    [1, 0, 0],   // 1: derecha
    [0, 0, 1],   // 2: frente
    [-1, 0, 0],  // 3: izquierda
    [0, 0, -1],  // 4: atrás
    [0, -1, 0]   // 5: abajo
  ];

  // 8 caras triangulares con devanado consistente hacia afuera (CCW visto desde fuera)
  const FACES = [
    [0, 2, 1], // 0: frente-der arriba  -> I
    [0, 1, 4], // 1: atrás-der arriba   -> ii
    [0, 4, 3], // 2: atrás-izq arriba   -> iii
    [0, 3, 2], // 3: frente-izq arriba  -> IV
    [5, 1, 2], // 4: frente-der abajo   -> V
    [5, 4, 1], // 5: atrás-der abajo    -> vi
    [5, 3, 4], // 6: atrás-izq abajo    -> vii°
    [5, 2, 3]  // 7: frente-izq abajo   -> Cresta tónica
  ];

  // Ángulos (rotX, rotY) ideales para orientar cada cara al frente del espectador
  const FACE_TARGETS = [
    { rx: 0.42,  ry: -0.78 }, // 0
    { rx: 0.42,  ry: -2.35 }, // 1
    { rx: 0.42,  ry:  2.35 }, // 2
    { rx: 0.42,  ry:  0.78 }, // 3
    { rx: -0.42, ry: -0.78 }, // 4
    { rx: -0.42, ry: -2.35 }, // 5
    { rx: -0.42, ry:  2.35 }, // 6
    { rx: -0.42, ry:  0.78 }  // 7
  ];

  // Paleta armónica 1:1 con el Círculo de Quintas (Tónica, Mayores, Menores, Disminuido)
  const QUALITY_STYLE = {
    tonicMaj: {
      rgb: [2, 132, 199], // #0284c7 Tónica Mayor
      stroke: "#38e8ff",
      degColor: "#fbbf24",
      glow: "rgba(56, 232, 255, 0.65)",
      tint: "rgba(56, 232, 255, 0.18)",
      badge: "deg-maj",
      chipCls: "deg-tonic-maj"
    },
    tonicMin: {
      rgb: [109, 40, 217], // #6d28d9 Tónica Menor
      stroke: "#c4b5fd",
      degColor: "#fbbf24",
      glow: "rgba(167, 139, 250, 0.65)",
      tint: "rgba(167, 139, 250, 0.18)",
      badge: "deg-min",
      chipCls: "deg-tonic-min"
    },
    maj: {
      rgb: [12, 74, 110], // #0c4a6e Grados Mayores (IV, V, III, VI, VII)
      stroke: "#38bdf8",
      degColor: "#7dd3fc",
      glow: "rgba(56, 189, 248, 0.58)",
      tint: "rgba(56, 189, 248, 0.16)",
      badge: "deg-maj",
      chipCls: "deg-diatonic-maj"
    },
    min: {
      rgb: [76, 29, 149], // #4c1d95 Grados Menores (ii, iii, vi, iv, v)
      stroke: "#a78bfa",
      degColor: "#c4b5fd",
      glow: "rgba(167, 139, 250, 0.58)",
      tint: "rgba(167, 139, 250, 0.16)",
      badge: "deg-min",
      chipCls: "deg-diatonic-min"
    },
    dim: {
      rgb: [119, 0, 119], // #770077 Disminuido (vii° / ii°)
      stroke: "#e879f9",
      degColor: "#f0abfc",
      glow: "rgba(232, 121, 249, 0.62)",
      tint: "rgba(232, 121, 249, 0.18)",
      badge: "deg-dim",
      chipCls: "deg-diatonic-dim"
    },
    aug: {
      rgb: [146, 64, 14], // #92400e Aumentado / Cromático
      stroke: "#f59e0b",
      degColor: "#fcd34d",
      glow: "rgba(245, 158, 11, 0.60)",
      tint: "rgba(245, 158, 11, 0.16)",
      badge: "deg-maj",
      chipCls: "deg-chromatic"
    }
  };

  function resolveDegreeStyle(chord, isTonic) {
    const q = (chord && chord.quality) ? String(chord.quality) : "maj";
    if (q === "dim" || q === "m7b5" || q === "dim7") return QUALITY_STYLE.dim;
    if (q === "aug") return QUALITY_STYLE.aug;
    const isMin = q === "min" || q === "m7" || q === "m9" || q === "m6" || q === "m11" || q === "mMaj7";
    if (isTonic) return isMin ? QUALITY_STYLE.tonicMin : QUALITY_STYLE.tonicMaj;
    return isMin ? QUALITY_STYLE.min : QUALITY_STYLE.maj;
  }

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let isPolyVisible = true;
  let isInViewport = true;
  let cachedW = 380;
  let cachedH = 310;
  let cachedBgGrad = null;
  let cachedBgKey = "";
  let chords = [];
  let keyTitle = "Do mayor";

  // Estado de rotación 3D
  let rotX = 0.38;
  let rotY = -0.68;
  let velX = 0;
  let velY = 0;
  let targetRotX = null;
  let targetRotY = null;
  let isDragging = false;
  let pointerMoved = false;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let hoverFace = -1;
  let selectedFace = 0;
  let pulseFace = -1;
  let pulseAmt = 0;
  let autoSpin = true;
  let lastClickTime = 0;
  let lastClickFace = -1;

  // Geometría proyectada del último frame (para hit-testing exacto)
  let projectedFaces = [];

  // Partículas discretas de fondo (como las motas superiores de la referencia)
  const stars = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 73.13) % 100) / 100,
    y: ((i * 41.79) % 100) / 100,
    r: 0.7 + (i % 3) * 0.45,
    a: 0.14 + (i % 5) * 0.08,
    phase: i * 0.9
  }));

  function getFaceData(faceIdx) {
    if (faceIdx < chords.length) {
      const c = chords[faceIdx];
      return {
        isCrest: false,
        chord: c,
        deg: c.deg || String(faceIdx + 1),
        label: c.label || "",
        degName: c.degName || "",
        style: resolveDegreeStyle(c, faceIdx === 0)
      };
    }
    const tonic = chords[0] || { root: 0, quality: "maj", label: "Do", deg: "I", degName: "Tónica" };
    return {
      isCrest: true,
      chord: tonic,
      deg: "★",
      label: tonic.label,
      degName: keyTitle,
      style: resolveDegreeStyle(tonic, true)
    };
  }

  function rotatePoint(v, rx, ry) {
    const cosY = Math.cos(ry), sinY = Math.sin(ry);
    const x1 = v[0] * cosY + v[2] * sinY;
    const z1 = -v[0] * sinY + v[2] * cosY;
    const cosX = Math.cos(rx), sinX = Math.sin(rx);
    const y2 = v[1] * cosX - z1 * sinX;
    const z2 = v[1] * sinX + z1 * cosX;
    return [x1, y2, z2];
  }

  function pointInTri(px, py, a, b, c) {
    const v0x = c.x - a.x, v0y = c.y - a.y;
    const v1x = b.x - a.x, v1y = b.y - a.y;
    const v2x = px - a.x,  v2y = py - a.y;
    const dot00 = v0x * v0x + v0y * v0y;
    const dot01 = v0x * v1x + v0y * v1y;
    const dot02 = v0x * v2x + v0y * v2y;
    const dot11 = v1x * v1x + v1y * v1y;
    const dot12 = v1x * v2x + v1y * v2y;
    const denom = dot00 * dot11 - dot01 * dot01;
    if (Math.abs(denom) < 1e-6) return false;
    const inv = 1 / denom;
    const u = (dot11 * dot02 - dot01 * dot12) * inv;
    const v = (dot00 * dot12 - dot01 * dot02) * inv;
    return u >= 0 && v >= 0 && u + v <= 1;
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return false;
    const w = Math.round(canvas.clientWidth || (canvas.parentElement ? canvas.parentElement.clientWidth : 0));
    const h = Math.round(canvas.clientHeight || (canvas.parentElement ? canvas.parentElement.clientHeight : 0));
    if (w < 40 || h < 40) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    cachedW = w;
    cachedH = h;
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
      cachedBgGrad = null;
      cachedBgKey = "";
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function renderFrame(now) {
    if (!isPolyVisible || !isInViewport || document.hidden || !canvas || !ctx) {
      rafId = null;
      return;
    }

    // Garantizar tamaño y centrado exacto en móvil, notebook y desktop
    const cw = Math.round(canvas.clientWidth);
    const ch = Math.round(canvas.clientHeight);
    if (cw > 40 && ch > 40 && (cw !== cachedW || ch !== cachedH)) {
      resizeCanvas();
    }
    const w = cachedW;
    const h = cachedH;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const isLight = document.body.classList.contains("theme-light");

    // Actualizar física de rotación
    if (targetRotX !== null && targetRotY !== null) {
      const dX = targetRotX - rotX;
      let dY = ((targetRotY - rotY + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (dY < -Math.PI) dY += Math.PI * 2;
      rotX += dX * 0.14;
      rotY += dY * 0.14;
      if (Math.abs(dX) < 0.004 && Math.abs(dY) < 0.004) {
        rotX = targetRotX;
        rotY = targetRotY;
        targetRotX = null;
        targetRotY = null;
      }
    } else if (!isDragging) {
      rotX += velX;
      rotY += velY;
      velX *= 0.93;
      velY *= 0.93;
      if (autoSpin && hoverFace === -1 && Math.abs(velY) < 0.0012 && Math.abs(velX) < 0.0012) {
        rotY += 0.0024;
      }
    }
    rotX = Math.max(-1.38, Math.min(1.38, rotX));
    if (pulseAmt > 0.005) pulseAmt *= 0.91; else pulseAmt = 0;

    // Fondo cacheado (solo recalcula si cambia tamaño o tema)
    const bgKey = `${w}x${h}:${isLight ? 1 : 0}`;
    if (!cachedBgGrad || cachedBgKey !== bgKey) {
      cachedBgKey = bgKey;
      cachedBgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
      if (isLight) {
        cachedBgGrad.addColorStop(0, "rgba(224, 242, 254, 0.55)");
        cachedBgGrad.addColorStop(0.6, "rgba(241, 245, 252, 0.90)");
        cachedBgGrad.addColorStop(1, "rgba(226, 232, 240, 0.96)");
      } else {
        cachedBgGrad.addColorStop(0, "rgba(38, 44, 60, 0.38)");
        cachedBgGrad.addColorStop(0.55, "rgba(13, 15, 21, 0.92)");
        cachedBgGrad.addColorStop(1, "rgba(8, 10, 14, 0.98)");
      }
    }
    ctx.fillStyle = cachedBgGrad;
    ctx.fillRect(0, 0, w, h);

    // Partículas discretas flotantes
    const tSec = (now || 0) * 0.001;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const alpha = s.a * (0.6 + 0.4 * Math.sin(tSec * 1.4 + s.phase));
      ctx.fillStyle = isLight ? `rgba(14, 116, 144, ${alpha * 0.55})` : `rgba(215, 232, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Proyección 3D perspectiva centrada ópticamente (+25% tamaño, comp. barra superior)
    const cx = w * 0.5;
    const cy = h * 0.5 + 10;
    const scale = Math.min(w, Math.max(220, h - 42)) * 0.43;
    const camDist = 3.55;

    const rVerts = BASE_VERTS.map(v => rotatePoint(v, rotX, rotY));
    const pVerts = rVerts.map(v => {
      const f = camDist / (camDist - v[2]);
      return { x: cx + v[0] * scale * f, y: cy - v[1] * scale * f, z: v[2] };
    });

    // Construir lista de caras con normales 3D y orden Z
    const drawList = [];
    for (let fi = 0; fi < FACES.length; fi++) {
      const [i0, i1, i2] = FACES[fi];
      const v0 = rVerts[i0], v1 = rVerts[i1], v2 = rVerts[i2];
      // Normal en espacio cámara
      const ux = v1[0] - v0[0], uy = v1[1] - v0[1], uz = v1[2] - v0[2];
      const wx = v2[0] - v0[0], wy = v2[1] - v0[1], wz = v2[2] - v0[2];
      let nx = uy * wz - uz * wy;
      let ny = uz * wx - ux * wz;
      let nz = ux * wy - uy * wx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      // Vector hacia la cámara desde centro de cara
      const fcx = (v0[0] + v1[0] + v2[0]) / 3;
      const fcy = (v0[1] + v1[1] + v2[1]) / 3;
      const fcz = (v0[2] + v1[2] + v2[2]) / 3;
      const toCamX = -fcx, toCamY = -fcy, toCamZ = camDist - fcz;
      const tcLen = Math.hypot(toCamX, toCamY, toCamZ) || 1;
      const facing = (nx * toCamX + ny * toCamY + nz * toCamZ) / tcLen;

      const p0 = pVerts[i0], p1 = pVerts[i1], p2 = pVerts[i2];
      drawList.push({
        fi,
        pts: [p0, p1, p2],
        centroid: { x: (p0.x + p1.x + p2.x) / 3, y: (p0.y + p1.y + p2.y) / 3 },
        avgZ: fcz,
        facing,
        light: Math.max(0, nx * -0.35 + ny * 0.55 + nz * 0.75)
      });
    }

    drawList.sort((a, b) => a.avgZ - b.avgZ);

    // 1) Dibujar sutil estructura trasera (aristas ocultas muy tenues para sensación cristalina)
    ctx.save();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(148, 163, 184, 0.09)";
    for (const f of drawList) {
      if (f.facing > 0) continue;
      ctx.beginPath();
      ctx.moveTo(f.pts[0].x, f.pts[0].y);
      ctx.lineTo(f.pts[1].x, f.pts[1].y);
      ctx.lineTo(f.pts[2].x, f.pts[2].y);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    // 2) Caras frontales con doble marco luminoso limpio (sin líneas/espinas)
    const frontFaces = drawList.filter(f => f.facing > 0.02);
    projectedFaces = [];
    for (const f of frontFaces) {
      const data = getFaceData(f.fi);
      const isHover = f.fi === hoverFace;
      const isSel = f.fi === selectedFace;
      const isPulsing = f.fi === pulseFace && pulseAmt > 0.01;
      const [p0, p1, p2] = f.pts;

      // Relleno cristal obsidiana (o vidrio helado en modo claro)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();

      const [cr, cg, cb] = data.style.rgb || [12, 74, 110];
      const shade = 0.62 + f.light * 0.46;
      if (isLight) {
        const mix = 0.20 + f.light * 0.12;
        const r = Math.min(255, Math.round(240 * (1 - mix) + cr * mix));
        const g = Math.min(255, Math.round(245 * (1 - mix) + cg * mix));
        const b = Math.min(255, Math.round(252 * (1 - mix) + cb * mix));
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.56)`;
      } else {
        const r = Math.min(255, Math.round(cr * shade));
        const g = Math.min(255, Math.round(cg * shade));
        const b = Math.min(255, Math.round(cb * shade));
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${isSel || isHover ? 0.48 : 0.36})`;
      }
      ctx.fill();

      // Tinte luminoso sutil en cara hover / seleccionada / pulso clic
      if (isHover || isSel || isPulsing) {
        ctx.fillStyle = data.style.tint;
        ctx.fill();
      }
      if (isPulsing) {
        ctx.fillStyle = `rgba(255, 255, 255, ${pulseAmt * 0.24})`;
        ctx.fill();
      }

      // Arista exterior fina
      ctx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.16)" : "rgba(255, 255, 255, 0.10)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Triángulo interior luminoso (efecto bisel dorado/iridiscente de la imagen de referencia)
      const shrink = 0.095;
      const insetPts = f.pts.map(pt => ({
        x: pt.x + (f.centroid.x - pt.x) * shrink,
        y: pt.y + (f.centroid.y - pt.y) * shrink
      }));

      ctx.beginPath();
      ctx.moveTo(insetPts[0].x, insetPts[0].y);
      ctx.lineTo(insetPts[1].x, insetPts[1].y);
      ctx.lineTo(insetPts[2].x, insetPts[2].y);
      ctx.closePath();

      // Halo rápido por doble trazo (evita shadowBlur costoso en CPU)
      if (isSel || isHover) {
        ctx.strokeStyle = data.style.glow;
        ctx.lineWidth = isSel ? 5.5 : 4.2;
        ctx.globalAlpha = 0.28;
        ctx.stroke();
      }
      ctx.strokeStyle = data.style.stroke;
      ctx.lineWidth = isSel ? 2.1 : (isHover ? 1.85 : 1.25);
      ctx.globalAlpha = Math.min(1, 0.42 + f.facing * 0.62 + (isSel || isHover ? 0.25 : 0));
      ctx.stroke();
      ctx.restore();

      // Etiquetas centradas sobre la cara cuando tiene ángulo legible
      const visAlpha = Math.max(0, Math.min(1, (f.facing - 0.18) * 1.45));
      if (visAlpha > 0.05) {
        ctx.save();
        ctx.globalAlpha = visAlpha;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Grado romano arriba
        ctx.font = `700 ${Math.round(scale * 0.105)}px "Inter", system-ui, sans-serif`;
        ctx.fillStyle = data.style.degColor || data.style.stroke;
        ctx.fillText(data.deg, f.centroid.x, f.centroid.y - scale * 0.105);

        // Nombre del acorde en el centro
        ctx.font = `700 ${Math.round(scale * 0.145)}px "Inter", system-ui, sans-serif`;
        ctx.fillStyle = isLight ? "#0f172a" : "#f8fafc";
        ctx.fillText(data.label, f.centroid.x, f.centroid.y + scale * 0.035);

        // Función armónica sutil abajo si está bien de frente
        if (f.facing > 0.46 && data.degName) {
          ctx.font = `500 ${Math.round(scale * 0.072)}px "Inter", system-ui, sans-serif`;
          ctx.fillStyle = isLight ? "#475569" : "#94a3b8";
          const shortFn = data.degName.length > 14 ? data.degName.slice(0, 13) + "…" : data.degName;
          ctx.fillText(shortFn, f.centroid.x, f.centroid.y + scale * 0.165);
        }
        ctx.restore();
      }

      projectedFaces.push(f);
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (!rafId && isPolyVisible && isInViewport && !document.hidden && canvas) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function hitTestFace(clientX, clientY) {
    if (!canvas) return -1;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    // Revisar desde la cara más cercana a la cámara hacia atrás
    for (let i = projectedFaces.length - 1; i >= 0; i--) {
      const f = projectedFaces[i];
      if (pointInTri(px, py, f.pts[0], f.pts[1], f.pts[2])) {
        return f.fi;
      }
    }
    return -1;
  }

  function triggerPlayFace(faceIdx) {
    const data = getFaceData(faceIdx);
    pulseFace = faceIdx;
    pulseAmt = 1;
    if (data.chord && typeof window.playChordSound === "function") {
      window.playChordSound(data.chord.root, data.chord.quality);
    }
  }

  function triggerAddFace(faceIdx) {
    const data = getFaceData(faceIdx);
    if (!data.chord) return;
    pulseFace = faceIdx;
    pulseAmt = 1;
    if (window.StudioUI && typeof window.StudioUI.pushUndoSnapshot === "function") {
      window.StudioUI.pushUndoSnapshot();
    }
    if (typeof window.playChordSound === "function") {
      window.playChordSound(data.chord.root, data.chord.quality);
    }
    if (typeof window.addChordToActiveSection === "function") {
      window.addChordToActiveSection({ root: data.chord.root, quality: data.chord.quality, duration: 4 });
    }
  }

  function focusFace(faceIdx, shouldPlay) {
    selectedFace = faceIdx;
    const tgt = FACE_TARGETS[faceIdx] || FACE_TARGETS[0];
    targetRotX = tgt.rx;
    targetRotY = tgt.ry;
    velX = 0;
    velY = 0;
    updateHudAndChips();
    if (shouldPlay) triggerPlayFace(faceIdx);
  }

  function updateHudAndChips() {
    const data = getFaceData(selectedFace);
    const badgeEl = document.getElementById("polyHudDeg");
    const nameEl = document.getElementById("polyHudChord");
    const fnEl = document.getElementById("polyHudFn");
    if (badgeEl) {
      badgeEl.textContent = data.deg;
      badgeEl.className = `deg-badge ${data.style.badge}`;
    }
    if (nameEl) nameEl.textContent = data.label;
    if (fnEl) fnEl.textContent = data.degName;

    const chipsHost = document.getElementById("polyDegreeChips");
    if (chipsHost) {
      chipsHost.querySelectorAll("[data-poly-face]").forEach(btn => {
        btn.classList.toggle("active", Number(btn.dataset.polyFace) === selectedFace);
      });
    }
  }

  function rebuildDegreeChips() {
    const chipsHost = document.getElementById("polyDegreeChips");
    if (!chipsHost) return;
    chipsHost.innerHTML = "";
    chords.forEach((c, idx) => {
      if (idx > 6) return;
      const st = resolveDegreeStyle(c, idx === 0);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn poly-deg-chip " + st.chipCls + (idx === selectedFace ? " active" : "");
      btn.dataset.polyFace = String(idx);
      btn.title = `${c.degName}: ${c.label}`;
      btn.textContent = `${c.deg} · ${c.label}`;
      btn.addEventListener("click", () => focusFace(idx, true));
      btn.addEventListener("dblclick", () => triggerAddFace(idx));
      chipsHost.appendChild(btn);
    });
  }

  function setViewMode(mode, persist) {
    const is3d = mode !== "table";
    isPolyVisible = is3d;

    const polyStage = document.getElementById("poly3dStage");
    const tableWrap = document.getElementById("chordTableWrap");
    const btn3d = document.getElementById("btnViewPoly3d");
    const btnTbl = document.getElementById("btnViewChordTable");

    if (polyStage) polyStage.style.display = is3d ? "" : "none";
    if (tableWrap) tableWrap.style.display = is3d ? "none" : "";
    if (btn3d) {
      btn3d.classList.toggle("active", is3d);
      btn3d.setAttribute("aria-pressed", is3d ? "true" : "false");
    }
    if (btnTbl) {
      btnTbl.classList.toggle("active", !is3d);
      btnTbl.setAttribute("aria-pressed", !is3d ? "true" : "false");
    }

    if (persist) {
      try { localStorage.setItem(VIEW_STORAGE_KEY, is3d ? "3d" : "table"); } catch (_) {}
    }

    if (is3d) {
      requestAnimationFrame(() => {
        resizeCanvas();
        startLoop();
      });
    } else {
      stopLoop();
    }
  }

  function syncChords(tableChords, activeKeyTitle) {
    chords = Array.isArray(tableChords) ? tableChords.slice(0, 7) : [];
    if (activeKeyTitle) keyTitle = activeKeyTitle;
    if (selectedFace >= chords.length && chords.length > 0) selectedFace = 0;
    rebuildDegreeChips();
    updateHudAndChips();
  }

  function bindCanvasEvents() {
    if (!canvas) return;

    canvas.addEventListener("pointerdown", (e) => {
      isDragging = true;
      pointerMoved = false;
      targetRotX = null;
      targetRotY = null;
      downX = lastX = e.clientX;
      downY = lastY = e.clientY;
      velX = 0;
      velY = 0;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("is-dragging");
    });

    canvas.addEventListener("pointermove", (e) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) {
          pointerMoved = true;
        }
        rotY += dx * 0.0085;
        rotX += dy * 0.0085;
        velY = dx * 0.0055;
        velX = dy * 0.0055;
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        hoverFace = hitTestFace(e.clientX, e.clientY);
        canvas.style.cursor = hoverFace >= 0 ? "pointer" : "grab";
      }
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      canvas.classList.remove("is-dragging");
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}

      if (!pointerMoved) {
        const hit = hitTestFace(e.clientX, e.clientY);
        if (hit >= 0) {
          const now = performance.now();
          const isDbl = (hit === lastClickFace && now - lastClickTime < 360);
          lastClickFace = hit;
          lastClickTime = now;
          selectedFace = hit;
          updateHudAndChips();
          if (isDbl) {
            triggerAddFace(hit);
          } else {
            triggerPlayFace(hit);
          }
        }
      }
    };

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", () => {
      if (!isDragging) hoverFace = -1;
    });
  }

  function initPoly3d() {
    canvas = document.getElementById("chordPolyCanvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");

    resizeCanvas();
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => resizeCanvas()).observe(canvas);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }

    // Pausa automática fuera de pantalla o pestaña oculta (0% CPU al navegar abajo)
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver((entries) => {
        isInViewport = entries.some(e => e.isIntersecting);
        if (isInViewport && isPolyVisible) startLoop();
        else stopLoop();
      }, { threshold: 0.02 }).observe(canvas);
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopLoop();
      else if (isPolyVisible && isInViewport) startLoop();
    });

    bindCanvasEvents();

    document.getElementById("btnViewPoly3d")?.addEventListener("click", () => setViewMode("3d", true));
    document.getElementById("btnViewChordTable")?.addEventListener("click", () => setViewMode("table", true));

    document.getElementById("btnPolyPlay")?.addEventListener("click", () => triggerPlayFace(selectedFace));
    document.getElementById("btnPolyAdd")?.addEventListener("click", () => triggerAddFace(selectedFace));

    const btnSpin = document.getElementById("btnPolyAutoSpin");
    if (btnSpin) {
      btnSpin.addEventListener("click", () => {
        autoSpin = !autoSpin;
        btnSpin.classList.toggle("active", autoSpin);
      });
    }

    document.getElementById("btnPolyReset")?.addEventListener("click", () => {
      focusFace(0, false);
    });

    // Cargar modo guardado (por defecto: Poliedro 3D)
    let savedView = "3d";
    try {
      const stored = localStorage.getItem(VIEW_STORAGE_KEY);
      if (stored === "table" || stored === "3d") savedView = stored;
    } catch (_) {}

    // Sincronizar datos iniciales si ya existen
    if (window.StudioTheory && typeof window.StudioTheory.getModeDiatonicChords === "function") {
      const titleEl = document.getElementById("selectedKeyTitle");
      syncChords(window.StudioTheory.getModeDiatonicChords(), titleEl ? titleEl.textContent.replace(/^Tonalidad:\s*/i, "") : "Do mayor");
    }

    setViewMode(savedView, false);
  }

  window.StudioPoly3D = {
    initPoly3d,
    syncChords,
    setViewMode,
    focusFace
  };
})();

