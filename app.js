/* ==========================================================================
   Drone Light Show Studio — Core Simulation & Character Extraction Engine
   ========================================================================== */

(() => {
  "use strict";

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const previewCanvas = document.getElementById("previewCanvas");
  const pctx = previewCanvas.getContext("2d");

  const studioDrawer = document.getElementById("studioDrawer");
  const collapseDrawerBtn = document.getElementById("collapseDrawerBtn");
  const collapseIcon = document.getElementById("collapseIcon");
  const dropOverlay = document.getElementById("dropOverlay");
  const noticeBanner = document.getElementById("noticeBanner");

  const imgInput = document.getElementById("imgInput");
  const resetSubjectBtn = document.getElementById("resetSubjectBtn");
  const subjectLabel = document.getElementById("subjectLabel");
  const textInput = document.getElementById("textInput");
  const applyTextBtn = document.getElementById("applyTextBtn");

  const bgCutoutSlider = document.getElementById("bgCutoutSlider");
  const bgCutoutValue = document.getElementById("bgCutoutValue");
  const edgeBoostSlider = document.getElementById("edgeBoostSlider");
  const edgeBoostValue = document.getElementById("edgeBoostValue");
  const contrastSlider = document.getElementById("contrastSlider");
  const contrastValue = document.getElementById("contrastValue");

  const colorModeGroup = document.getElementById("colorModeGroup");
  const densityGroup = document.getElementById("densityGroup");
  const droneCountMeta = document.getElementById("droneCountMeta");
  const targetPointsMeta = document.getElementById("targetPointsMeta");

  const showTextToggle = document.getElementById("showTextToggle");
  const fireworksToggle = document.getElementById("fireworksToggle");
  const auraToggle = document.getElementById("auraToggle");

  const phaseChips = Array.from(document.querySelectorAll(".phase-chip"));
  const speedCycleBtn = document.getElementById("speedCycleBtn");
  const speedGroup = document.getElementById("speedGroup");
  const speedMeta = document.getElementById("speedMeta");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const playPauseIcon = document.getElementById("playPauseIcon");
  const replayTopBtn = document.getElementById("replayTopBtn");
  const hideUiBtn = document.getElementById("hideUiBtn");
  const restoreUiBtn = document.getElementById("restoreUiBtn");
  const focusCharBtn = document.getElementById("focusCharBtn");
  const resetCamBtn = document.getElementById("resetCamBtn");
  const exportPngBtn = document.getElementById("exportPngBtn");

  const telDrones = document.getElementById("telDrones");
  const telPhase = document.getElementById("telPhase");
  const telFps = document.getElementById("telFps");

  // --------------------------------------------------------------------------
  // Application State
  // --------------------------------------------------------------------------
  const PHASE_NAMES = {
    launch: "Takeoff",
    sphere: "3D Sphere",
    portrait: "Character",
  };

  const SPEED_PRESETS = [
    { value: 0.45, chip: "0.5×", label: "0.5× Slow" },
    { value: 1, chip: "1×", label: "1.0× Normal" },
    { value: 1.65, chip: "1.7×", label: "1.7× Fast" },
    { value: 2.6, chip: "2.6×", label: "2.6× Turbo" },
  ];

  const state = {
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    droneCount: 4500,
    animSpeed: 1,
    colorMode: "true", // 'true' | 'amber' | 'cyan' | 'white'
    bgCutout: 45,
    edgeBoost: 72,
    contrast: 65,
    showText: true,
    showFireworks: true,
    showAura: true,
    phase: "launch", // 'launch' | 'sphere' | 'portrait'
    phaseElapsed: 0,
    simTime: 0,
    transitionElapsed: 0,
    isPaused: false,
    uiHidden: false,
    drawerCollapsed: false,
    currentImage: null,
    currentObjectUrl: null,
    sphereAngle: 0,
    camYaw: 0,
    camPitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    camZoom: 1,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartYaw: 0,
    dragStartPitch: 0,
    lastFrameTime: performance.now(),
    fpsSamples: [],
    fpsLastUpdate: performance.now(),
  };

  let drones = [];
  let imageTargets = [];
  let fireworks = [];
  let buildings = [];
  let stars = [];

  // --------------------------------------------------------------------------
  // Utility Helpers
  // --------------------------------------------------------------------------
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function showNotice(message) {
    noticeBanner.textContent = message;
    noticeBanner.classList.add("is-visible");
  }

  function clearNotice() {
    noticeBanner.textContent = "";
    noticeBanner.classList.remove("is-visible");
  }

  function resizeCanvas() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    buildStars();
    buildCity();

    // Recompute current formation targets so resizing preserves clean framing
    if (state.phase === "portrait") {
      assignPortraitTargets(false);
    }
  }

  // --------------------------------------------------------------------------
  // Atmospheric Night Sky, Stars & Subtle Horizon Skyline
  // --------------------------------------------------------------------------
  function buildStars() {
    const count = Math.min(140, Math.floor((state.width * state.height) / 11000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height * 0.78,
      r: 0.45 + Math.random() * 1.1,
      baseAlpha: 0.08 + Math.random() * 0.22,
      speed: 0.8 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function buildCity() {
    buildings = [];
    const W = state.width;
    const H = state.height;
    let x = 0;
    while (x < W) {
      const bw = 28 + Math.random() * 48;
      // Keep skyline compact and low so the character owns the sky
      const bh = 28 + Math.random() * 58;
      const windows = [];
      for (let wy = H - bh + 10; wy < H - 10; wy += 13) {
        for (let wx = x + 7; wx < x + bw - 8; wx += 11) {
          if (Math.random() > 0.68) {
            windows.push({
              x: wx,
              y: wy,
              color:
                Math.random() > 0.35
                  ? "rgba(255, 200, 125, 0.24)"
                  : "rgba(120, 185, 255, 0.2)",
            });
          }
        }
      }
      buildings.push({ x, w: bw, h: bh, windows });
      x += bw - 2;
    }
  }

  function getFormationAnchor() {
    const W = state.width;
    const H = state.height;
    // On mid-width screens with the drawer open, nudge slightly right to avoid overlap
    const drawerClearOffset =
      !state.uiHidden && !state.drawerCollapsed && W >= 720 && W < 1180 ? 96 : 0;
    const hasText = state.showText && textInput.value.trim().length > 0;
    return {
      cx: W * 0.5 + drawerClearOffset,
      cy: H * (hasText ? 0.39 : 0.44),
    };
  }

  // --------------------------------------------------------------------------
  // Default High-Clarity Character Portrait Generator
  // --------------------------------------------------------------------------
  function drawDefaultCharacter(octx, size) {
    octx.clearRect(0, 0, size, size);
    const cx = size / 2;

    // Jacket / Shoulders (kept above y=206 so text below has clean breathing room)
    const coatGrad = octx.createLinearGradient(cx - 72, 152, cx + 72, 206);
    coatGrad.addColorStop(0, "#24355a");
    coatGrad.addColorStop(0.5, "#334b7a");
    coatGrad.addColorStop(1, "#182440");
    octx.fillStyle = coatGrad;
    octx.beginPath();
    octx.moveTo(cx - 74, 206);
    octx.quadraticCurveTo(cx - 70, 162, cx - 28, 154);
    octx.lineTo(cx + 28, 154);
    octx.quadraticCurveTo(cx + 70, 162, cx + 74, 206);
    octx.closePath();
    octx.fill();

    // Crisp jacket outer contour & illuminated collar
    octx.strokeStyle = "#76e8ee";
    octx.lineWidth = 2.6;
    octx.stroke();

    octx.strokeStyle = "#5ce1e6";
    octx.lineWidth = 2.8;
    octx.beginPath();
    octx.moveTo(cx - 28, 155);
    octx.lineTo(cx - 10, 192);
    octx.lineTo(cx, 178);
    octx.lineTo(cx + 10, 192);
    octx.lineTo(cx + 28, 155);
    octx.stroke();

    // Back hair volume
    const hairGrad = octx.createLinearGradient(cx, 22, cx, 165);
    hairGrad.addColorStop(0, "#ffab73");
    hairGrad.addColorStop(0.6, "#d96c52");
    hairGrad.addColorStop(1, "#7a3046");
    octx.fillStyle = hairGrad;
    octx.beginPath();
    octx.ellipse(cx, 88, 52, 60, 0, 0, Math.PI * 2);
    octx.fill();

    // Neck
    octx.fillStyle = "#eac0a5";
    octx.fillRect(cx - 12, 134, 24, 24);

    // Face contour
    const faceGrad = octx.createLinearGradient(cx, 54, cx, 144);
    faceGrad.addColorStop(0, "#ffd9c2");
    faceGrad.addColorStop(1, "#ebb08c");
    octx.fillStyle = faceGrad;
    octx.beginPath();
    octx.moveTo(cx - 34, 86);
    octx.quadraticCurveTo(cx - 34, 128, cx, 142);
    octx.quadraticCurveTo(cx + 34, 128, cx + 34, 86);
    octx.quadraticCurveTo(cx + 34, 52, cx, 52);
    octx.quadraticCurveTo(cx - 34, 52, cx - 34, 86);
    octx.closePath();
    octx.fill();

    // Crisp jawline rim outline
    octx.strokeStyle = "#fff4eb";
    octx.lineWidth = 2.2;
    octx.stroke();

    // High-contrast expressive eyes (clear dark negative space + bright iris ring)
    [-13.5, 13.5].forEach((dx) => {
      // Eyebrow (dark cut for contrast)
      octx.strokeStyle = "#180b12";
      octx.lineWidth = 3;
      octx.beginPath();
      octx.moveTo(cx + dx - 8, 84);
      octx.quadraticCurveTo(cx + dx, 79, cx + dx + 8, 84);
      octx.stroke();

      // Dark eye socket for crisp separation
      octx.fillStyle = "#080b14";
      octx.beginPath();
      octx.ellipse(cx + dx, 97, 7.2, 7.6, 0, 0, Math.PI * 2);
      octx.fill();

      // Glowing cyan iris ring
      octx.strokeStyle = "#7cf2ff";
      octx.lineWidth = 2;
      octx.beginPath();
      octx.arc(cx + dx, 97, 4.2, 0, Math.PI * 2);
      octx.stroke();

      // Pure white eye catchlight
      octx.fillStyle = "#ffffff";
      octx.beginPath();
      octx.arc(cx + dx - 1.8, 95, 1.8, 0, Math.PI * 2);
      octx.fill();
    });

    // Subtle nose & clear smile
    octx.strokeStyle = "#4d231f";
    octx.lineWidth = 2;
    octx.beginPath();
    octx.moveTo(cx, 104);
    octx.lineTo(cx - 1.5, 113);
    octx.stroke();

    octx.strokeStyle = "#3a1419";
    octx.lineWidth = 2.5;
    octx.beginPath();
    octx.arc(cx, 120, 8.5, 0.18 * Math.PI, 0.82 * Math.PI);
    octx.stroke();

    // Front hair bangs & bright crown highlight
    octx.fillStyle = "#ff9d5c";
    octx.beginPath();
    octx.moveTo(cx - 42, 82);
    octx.quadraticCurveTo(cx - 30, 34, cx, 34);
    octx.quadraticCurveTo(cx + 32, 34, cx + 44, 84);
    octx.quadraticCurveTo(cx + 18, 56, cx + 4, 74);
    octx.quadraticCurveTo(cx - 10, 56, cx - 42, 82);
    octx.closePath();
    octx.fill();

    octx.strokeStyle = "#ffe2c7";
    octx.lineWidth = 2.2;
    octx.beginPath();
    octx.arc(cx, 80, 49, 1.12 * Math.PI, 1.88 * Math.PI);
    octx.stroke();
  }

  // --------------------------------------------------------------------------
  // Advanced Character Extraction Engine (Subject Isolation + Sobel Edges)
  // --------------------------------------------------------------------------
  function applyPalette(r, g, b, lum, isEdge) {
    const mode = state.colorMode;
    if (mode === "true") {
      // Lift shadow details slightly so dark hair/eyes remain legible in night sky
      const boost = isEdge ? 1.18 : 1.04;
      const floor = isEdge ? 42 : 24;
      return [
        clamp(Math.round(r * boost + floor * (1 - lum)), 0, 255),
        clamp(Math.round(g * boost + floor * (1 - lum)), 0, 255),
        clamp(Math.round(b * boost + (floor + 10) * (1 - lum)), 0, 255),
      ];
    }
    if (mode === "amber") {
      const t = clamp(lum * 1.15 + (isEdge ? 0.18 : 0), 0.18, 1);
      return [
        Math.round(lerp(185, 255, t)),
        Math.round(lerp(95, 222, t)),
        Math.round(lerp(45, 170, t)),
      ];
    }
    if (mode === "cyan") {
      const t = clamp(lum * 1.15 + (isEdge ? 0.18 : 0), 0.18, 1);
      return [
        Math.round(lerp(40, 215, t)),
        Math.round(lerp(150, 248, t)),
        Math.round(lerp(205, 255, t)),
      ];
    }
    // 'white'
    const t = clamp(lum * 1.12 + (isEdge ? 0.2 : 0), 0.25, 1);
    return [
      Math.round(lerp(150, 255, t)),
      Math.round(lerp(170, 255, t)),
      Math.round(lerp(205, 255, t)),
    ];
  }

  function extractTargetsFromSource(img = null) {
    const S = 240;
    const off = document.createElement("canvas");
    off.width = S;
    off.height = S;
    const octx = off.getContext("2d", { willReadFrequently: true });

    if (img) {
      octx.clearRect(0, 0, S, S);
      const scale = Math.min(S / img.width, S / img.height);
      const iw = img.width * scale;
      const ih = img.height * scale;
      octx.drawImage(img, (S - iw) / 2, (S - ih) / 2, iw, ih);
    } else {
      drawDefaultCharacter(octx, S);
    }

    const imgData = octx.getImageData(0, 0, S, S).data;
    const totalPx = S * S;

    // 1. Estimate perimeter background color & alpha transparency
    let borderSumR = 0;
    let borderSumG = 0;
    let borderSumB = 0;
    let borderOpaqueCount = 0;
    let borderTransparentCount = 0;
    let borderTotal = 0;

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        if (x < 4 || x >= S - 4 || y < 4 || y >= S - 4) {
          const idx = (y * S + x) * 4;
          const a = imgData[idx + 3];
          borderTotal++;
          if (a < 64) {
            borderTransparentCount++;
          } else {
            borderSumR += imgData[idx];
            borderSumG += imgData[idx + 1];
            borderSumB += imgData[idx + 2];
            borderOpaqueCount++;
          }
        }
      }
    }

    const hasAlphaCutout = borderTransparentCount / Math.max(1, borderTotal) > 0.08;
    const bgR = borderOpaqueCount > 0 ? borderSumR / borderOpaqueCount : 0;
    const bgG = borderOpaqueCount > 0 ? borderSumG / borderOpaqueCount : 0;
    const bgB = borderOpaqueCount > 0 ? borderSumB / borderOpaqueCount : 0;

    // 2. Compute Foreground Mask & Luminance Map
    const fgMask = new Float32Array(totalPx);
    const lumMap = new Float32Array(totalPx);
    const hist = new Uint32Array(256);
    let fgCount = 0;

    const cutoutStrength = state.bgCutout / 100;
    const halfS = S / 2;

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const p = y * S + x;
        const idx = p * 4;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];
        const a = imgData[idx + 3] / 255;

        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lumMap[p] = lum;

        let mask = a;
        if (!hasAlphaCutout && cutoutStrength > 0.01 && a > 0.05) {
          const colorDist = Math.hypot(r - bgR, g - bgG, b - bgB) / 441.67;
          const radial = Math.hypot((x - halfS) / halfS, (y - halfS) / halfS);
          const radialBias = Math.max(0, radial - 0.55) * 0.07 * cutoutStrength;
          const cutoff = cutoutStrength * 0.42;
          const low = cutoff * 0.45;
          const span = Math.max(0.06, cutoff * 0.65);
          const d = colorDist - radialBias;
          mask = a * clamp((d - low) / span, 0, 1);
        }

        fgMask[p] = mask;
        if (mask > 0.18) {
          hist[clamp(Math.round(lum * 255), 0, 255)]++;
          fgCount++;
        }
      }
    }

    // 3. Contrast Stretch (2nd - 98th percentile of foreground luminance)
    let pLow = 0;
    let pHigh = 1;
    if (fgCount > 40) {
      let acc = 0;
      const lowTarget = fgCount * 0.02;
      const highTarget = fgCount * 0.98;
      let foundLow = false;
      for (let i = 0; i < 256; i++) {
        acc += hist[i];
        if (!foundLow && acc >= lowTarget) {
          pLow = i / 255;
          foundLow = true;
        }
        if (acc >= highTarget) {
          pHigh = i / 255;
          break;
        }
      }
    }
    const lumSpan = Math.max(0.12, pHigh - pLow);
    const contrastMix = state.contrast / 100;

    const enhancedLum = new Float32Array(totalPx);
    for (let p = 0; p < totalPx; p++) {
      const stretched = clamp((lumMap[p] - pLow) / lumSpan, 0, 1);
      // Mild gamma lift for dark details
      const gammaLifted = Math.pow(stretched, 0.82);
      enhancedLum[p] = lerp(lumMap[p], gammaLifted, contrastMix);
    }

    // 4. 3x3 Sobel Edge Detection (combining luminance edges + silhouette mask edges)
    const edgeMap = new Float32Array(totalPx);
    for (let y = 1; y < S - 1; y++) {
      for (let x = 1; x < S - 1; x++) {
        const p = y * S + x;
        if (fgMask[p] < 0.08) continue;

        const tl = enhancedLum[p - S - 1] * fgMask[p - S - 1];
        const tc = enhancedLum[p - S] * fgMask[p - S];
        const tr = enhancedLum[p - S + 1] * fgMask[p - S + 1];
        const ml = enhancedLum[p - 1] * fgMask[p - 1];
        const mr = enhancedLum[p + 1] * fgMask[p + 1];
        const bl = enhancedLum[p + S - 1] * fgMask[p + S - 1];
        const bc = enhancedLum[p + S] * fgMask[p + S];
        const br = enhancedLum[p + S + 1] * fgMask[p + S + 1];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const lumEdge = Math.hypot(gx, gy);

        // Alpha/foreground boundary edge
        const mGx =
          -fgMask[p - S - 1] +
          fgMask[p - S + 1] -
          2 * fgMask[p - 1] +
          2 * fgMask[p + 1] -
          fgMask[p + S - 1] +
          fgMask[p + S + 1];
        const mGy =
          -fgMask[p - S - 1] -
          2 * fgMask[p - S] -
          fgMask[p - S + 1] +
          fgMask[p + S - 1] +
          2 * fgMask[p + S] +
          fgMask[p + S + 1];
        const maskEdge = Math.hypot(mGx, mGy);

        edgeMap[p] = clamp(Math.max(lumEdge * 0.85, maskEdge * 0.95), 0, 2);
      }
    }

    // 5. Dedicated High-Res Text Sampling (Crisp & Never Starved)
    const label = state.showText ? textInput.value.trim().toUpperCase() : "";
    const textPoints = [];
    if (label.length > 0) {
      const tw = 340;
      const th = 72;
      const tCanvas = document.createElement("canvas");
      tCanvas.width = tw;
      tCanvas.height = th;
      const tctx = tCanvas.getContext("2d", { willReadFrequently: true });
      tctx.clearRect(0, 0, tw, th);
      tctx.fillStyle = "#ffffff";
      // Auto-fit font size for longer names
      const fontSize = label.length > 11 ? 30 : label.length > 7 ? 38 : 44;
      tctx.font = `700 ${fontSize}px "Outfit", system-ui, sans-serif`;
      tctx.textAlign = "center";
      tctx.textBaseline = "middle";
      tctx.fillText(label, tw / 2, th / 2);

      const tData = tctx.getImageData(0, 0, tw, th).data;
      const rawTextPts = [];
      for (let y = 0; y < th; y += 2) {
        for (let x = 0; x < tw; x += 2) {
          const a = tData[(y * tw + x) * 4 + 3];
          if (a > 105) {
            rawTextPts.push({
              nx: (x - tw / 2) / (S * 0.5),
              ny: 1.08 + (y - th / 2) / (S * 0.5),
              nz: 0.06,
              b: a / 255,
            });
          }
        }
      }

      const maxTextBudget = Math.round(state.droneCount * 0.2);
      const stepStride =
        rawTextPts.length > maxTextBudget ? rawTextPts.length / maxTextBudget : 1;
      for (let i = 0; i < rawTextPts.length && textPoints.length < maxTextBudget; i += stepStride) {
        const pt = rawTextPts[Math.floor(i)];
        const [r, g, b] = applyPalette(255, 224, 185, 0.95, true);
        textPoints.push({
          nx: pt.nx,
          ny: pt.ny,
          nz: pt.nz,
          r,
          g,
          b,
          brightness: 0.92,
          isEdge: true,
          isText: true,
        });
      }
    }

    // 6. Two-Tier Character Allocation
    const charBudget = Math.max(200, state.droneCount - textPoints.length);
    const edgeStrengthNorm = state.edgeBoost / 100;
    const edgeBudget = Math.round(charBudget * (0.22 + edgeStrengthNorm * 0.36));

    // Tier 1: Strongest Contours & Facial Details with Cell Spacing
    const edgeCandidates = [];
    for (let y = 1; y < S - 1; y++) {
      for (let x = 1; x < S - 1; x++) {
        const p = y * S + x;
        if (fgMask[p] > 0.2 && edgeMap[p] > 0.22) {
          edgeCandidates.push({ x, y, p, score: edgeMap[p] * (0.6 + fgMask[p] * 0.4) });
        }
      }
    }
    edgeCandidates.sort((a, b) => b.score - a.score);

    const cellSize = 2;
    const gridCols = Math.ceil(S / cellSize);
    const occupied = new Uint8Array(gridCols * gridCols);
    const charPoints = [];

    for (let i = 0; i < edgeCandidates.length && charPoints.length < edgeBudget; i++) {
      const c = edgeCandidates[i];
      const cellIdx = Math.floor(c.y / cellSize) * gridCols + Math.floor(c.x / cellSize);
      if (occupied[cellIdx]) continue;
      occupied[cellIdx] = 1;

      const idx = c.p * 4;
      const lum = enhancedLum[c.p];
      const [r, g, b] = applyPalette(
        imgData[idx],
        imgData[idx + 1],
        imgData[idx + 2],
        lum,
        true
      );
      charPoints.push({
        nx: (c.x - halfS) / halfS,
        ny: (c.y - halfS) / halfS,
        nz: 0.08 + lum * 0.1,
        r,
        g,
        b,
        brightness: clamp(0.65 + lum * 0.35, 0.55, 1),
        isEdge: true,
        isText: false,
      });
    }

    // Tier 2: Stratified Interior Tonal & Color Fill (preserves dark negative space)
    const fillBudget = charBudget - charPoints.length;
    const fillCandidates = [];
    const fillStep = 2;
    for (let y = 0; y < S; y += fillStep) {
      for (let x = 0; x < S; x += fillStep) {
        const p = y * S + x;
        const mask = fgMask[p];
        if (mask < 0.18) continue;
        const cellIdx = Math.floor(y / cellSize) * gridCols + Math.floor(x / cellSize);
        if (occupied[cellIdx]) continue;

        const lum = enhancedLum[p];
        // Leave very dark facial voids (pupils, eyebrows, deep shadow lines) dark for sharpness
        if (lum < 0.08) continue;
        const weight = mask * (0.14 + Math.pow(lum, 1.15) * 0.86);
        fillCandidates.push({ x, y, p, lum, weight });
      }
    }

    // Importance-shuffled selection so tonal density looks natural & even
    if (fillCandidates.length > 0) {
      // Deterministic-feeling weighted score sort
      fillCandidates.forEach((c) => {
        c.randScore = Math.random() * 0.45 + c.weight * 0.55;
      });
      fillCandidates.sort((a, b) => b.randScore - a.randScore);

      const takeCount = Math.min(fillBudget, fillCandidates.length);
      for (let i = 0; i < takeCount; i++) {
        const c = fillCandidates[i];
        const idx = c.p * 4;
        const [r, g, b] = applyPalette(
          imgData[idx],
          imgData[idx + 1],
          imgData[idx + 2],
          c.lum,
          false
        );
        charPoints.push({
          nx: (c.x - halfS) / halfS + (Math.random() - 0.5) * 0.008,
          ny: (c.y - halfS) / halfS + (Math.random() - 0.5) * 0.008,
          nz: (c.lum - 0.45) * 0.14,
          r,
          g,
          b,
          brightness: clamp(0.35 + c.lum * 0.6, 0.3, 0.95),
          isEdge: false,
          isText: false,
        });
      }
    }

    // If image was very sparse (e.g. thin line art), top up along existing points smoothly
    const baseCount = charPoints.length;
    if (baseCount > 0 && charPoints.length < charBudget) {
      let k = 0;
      while (charPoints.length < charBudget) {
        const src = charPoints[k % baseCount];
        charPoints.push({
          ...src,
          nx: src.nx + (Math.random() - 0.5) * 0.012,
          ny: src.ny + (Math.random() - 0.5) * 0.012,
        });
        k++;
      }
    }

    // Combine character + crisp text and shuffle drone assignment order
    const combined = [...charPoints, ...textPoints];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }

    imageTargets = combined;
    targetPointsMeta.textContent = `${imageTargets.length.toLocaleString()} pts`;
    renderExtractionPreview(charPoints, textPoints);
  }

  function renderExtractionPreview(charPoints, textPoints) {
    const pw = previewCanvas.width;
    const ph = previewCanvas.height;
    pctx.fillStyle = "#040712";
    pctx.fillRect(0, 0, pw, ph);

    const cx = pw / 2;
    const cy = textPoints.length > 0 ? ph * 0.43 : ph * 0.5;
    const scale = textPoints.length > 0 ? pw * 0.36 : pw * 0.42;

    for (let i = 0; i < charPoints.length; i++) {
      const pt = charPoints[i];
      pctx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${pt.isEdge ? 0.95 : 0.72})`;
      pctx.fillRect(cx + pt.nx * scale, cy + pt.ny * scale, pt.isEdge ? 1.5 : 1.2, pt.isEdge ? 1.5 : 1.2);
    }

    for (let i = 0; i < textPoints.length; i++) {
      const pt = textPoints[i];
      pctx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, 0.95)`;
      pctx.fillRect(cx + pt.nx * scale, cy + pt.ny * scale, 1.3, 1.3);
    }
  }

  // --------------------------------------------------------------------------
  // Drone Particle Class
  // --------------------------------------------------------------------------
  class Drone {
    constructor(index, total) {
      this.index = index;
      // Spawn cleanly on an ordered launchpad grid along the horizon
      const cols = Math.ceil(Math.sqrt(total * 2.2));
      const col = index % cols;
      const row = Math.floor(index / cols);
      const u = (col + (Math.random() - 0.5) * 0.45) / cols;
      this.x = state.width * (0.12 + clamp(u, 0, 1) * 0.76);
      this.y = state.height - 6 + (row % 5) * 4 + Math.random() * 14;
      this.prevX = this.x;
      this.prevY = this.y;
      this.vx = 0;
      this.vy = 0;
      this.tx = this.x;
      this.ty = this.y;

      this.r = 255;
      this.g = 195;
      this.b = 140;
      this.tr = 255;
      this.tg = 195;
      this.tb = 140;

      this.size = 1.4;
      this.tSize = 1.4;
      this.alpha = 0;
      this.tAlpha = 0.85;
      this.isEdge = false;
      this.isText = false;

      this.phaseOffset = Math.random() * Math.PI * 2;
      this.ease = 0.065 + Math.random() * 0.035;
      this.curlSign = index % 2 === 0 ? 1 : -1;
      this.curlStrength = 0;
      this.waveDelay = Math.abs(u - 0.5) * 0.75 + Math.random() * 0.14;
      this.locked = false;
      this.lockFlash = 0;

      // 3D Fibonacci sphere coordinates
      const phi = Math.acos(1 - (2 * (index + 0.5)) / total);
      const theta = Math.PI * (1 + Math.sqrt(5)) * index;
      this.sx = Math.cos(theta) * Math.sin(phi);
      this.sy = Math.sin(theta) * Math.sin(phi);
      this.sz = Math.cos(phi);
      this.sTheta = theta;

      // Character target in normalized 3D space
      this.cnx = 0;
      this.cny = 0;
      this.cnz = 0;
    }

    update(simTime, dt, hoverAmp, speedScale, transitionElapsed) {
      this.prevX = this.x;
      this.prevY = this.y;

      // Wait for staggered wave delay during choreography transitions
      if (transitionElapsed < this.waveDelay) {
        const hx = Math.sin(simTime * 2.2 + this.phaseOffset) * hoverAmp * 0.4;
        const hy = Math.cos(simTime * 2.5 + this.phaseOffset) * hoverAmp * 0.4;
        this.x += hx * dt * 6;
        this.y += hy * dt * 6;
        this.vx = this.x - this.prevX;
        this.vy = this.y - this.prevY;
        return;
      }

      const hx = Math.sin(simTime * 2.2 + this.phaseOffset) * hoverAmp;
      const hy = Math.cos(simTime * 2.5 + this.phaseOffset) * hoverAmp;

      const dx = this.tx + hx - this.x;
      const dy = this.ty + hy - this.y;
      const dist = Math.hypot(dx, dy);

      // Frame-rate independent exponential flight damping scaled by user speed
      const stepFactor = 1 - Math.pow(1 - this.ease, dt * 60 * speedScale);
      const colorFactor = 1 - Math.pow(1 - 0.09, dt * 60 * speedScale);

      // Add smooth tangential arc curl while flying long distances
      let curlX = 0;
      let curlY = 0;
      if (this.curlStrength > 0.01 && dist > 6) {
        const invDist = 1 / dist;
        const perpX = -dy * invDist * this.curlSign;
        const perpY = dx * invDist * this.curlSign;
        const arcAmount = Math.min(dist * 0.18, 22) * this.curlStrength * stepFactor;
        curlX = perpX * arcAmount;
        curlY = perpY * arcAmount;
        this.curlStrength *= Math.pow(0.96, dt * 60 * speedScale);
      }

      this.x += dx * stepFactor + curlX;
      this.y += dy * stepFactor + curlY;
      this.vx = this.x - this.prevX;
      this.vy = this.y - this.prevY;

      // Trigger brief crisp arrival shimmer when locking into portrait target
      if (state.phase === "portrait" && !this.locked && dist < 3.2) {
        this.locked = true;
        this.lockFlash = 1;
      }
      if (this.lockFlash > 0) {
        this.lockFlash = Math.max(0, this.lockFlash - dt * 2.6 * speedScale);
      }

      this.r += (this.tr - this.r) * colorFactor;
      this.g += (this.tg - this.g) * colorFactor;
      this.b += (this.tb - this.b) * colorFactor;
      this.size += (this.tSize - this.size) * colorFactor;
      this.alpha += (this.tAlpha - this.alpha) * colorFactor;
    }
  }

  // --------------------------------------------------------------------------
  // Formation & Show Control
  // --------------------------------------------------------------------------
  function assignPortraitTargets(resetWave = true) {
    if (imageTargets.length === 0) return;

    const { cx, cy } = getFormationAnchor();
    const minDim = Math.min(state.width, state.height);
    const hasText = state.showText && textInput.value.trim().length > 0;
    const scale = minDim * (hasText ? 0.275 : 0.32) * state.camZoom;

    const cosY = Math.cos(state.camYaw);
    const sinY = Math.sin(state.camYaw);
    const cosP = Math.cos(state.camPitch);
    const sinP = Math.sin(state.camPitch);

    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      const tgt = imageTargets[i % imageTargets.length];
      d.cnx = tgt.nx;
      d.cny = tgt.ny;
      d.cnz = tgt.nz;

      // Apply subtle 3D orbit rotation
      const rx = d.cnx * cosY - d.cnz * sinY;
      const rz1 = d.cnx * sinY + d.cnz * cosY;
      const ry = d.cny * cosP - rz1 * sinP;
      const rz = d.cny * sinP + rz1 * cosP;
      const persp = 3.6 / (3.6 + rz);

      d.tx = cx + rx * scale * persp;
      d.ty = cy + ry * scale * persp;
      d.tr = tgt.r;
      d.tg = tgt.g;
      d.tb = tgt.b;
      d.isEdge = tgt.isEdge;
      d.isText = tgt.isText;
      const zoomClamp = Math.min(1.3, state.camZoom);
      d.tSize = tgt.isText
        ? 1.05 * zoomClamp
        : (tgt.isEdge ? 1.18 : 0.78 + tgt.brightness * 0.45) * zoomClamp;
      d.tAlpha = tgt.isText ? 0.96 : tgt.isEdge ? 0.95 : 0.36 + tgt.brightness * 0.52;

      if (resetWave) {
        d.ease = 0.08 + Math.random() * 0.04;
        d.curlStrength = 0.75;
        d.locked = false;
        d.lockFlash = 0;
        // Contour/edge drones lead slightly ahead of interior fill
        const radial = Math.hypot(tgt.nx, tgt.ny);
        d.waveDelay = (tgt.isEdge ? 0.02 : 0.14) + clamp(radial * 0.18, 0, 0.34);
      }
    }
  }

  function setPhase(newPhase) {
    state.phase = newPhase;
    state.transitionElapsed = 0;
    updatePhaseUI();

    const { cx, cy } = getFormationAnchor();
    if (newPhase === "launch") {
      state.phaseElapsed = 0;
      drones.forEach((d, idx) => {
        const u = idx / Math.max(1, drones.length);
        const spiralAngle = u * Math.PI * 10;
        const spiralR = Math.min(260, state.width * 0.28) * (0.25 + 0.75 * Math.sqrt(u));
        d.tx = cx + Math.cos(spiralAngle) * spiralR;
        d.ty = cy + Math.sin(spiralAngle) * spiralR * 0.48 - 18;
        d.tr = 255;
        d.tg = 178;
        d.tb = 112;
        d.tSize = 1.65;
        d.tAlpha = 0.9;
        d.isEdge = false;
        d.isText = false;
        d.curlStrength = 0.95;
        d.locked = false;
        d.lockFlash = 0;
        d.waveDelay = Math.abs(d.x - cx) / Math.max(1, state.width * 0.5) * 0.52;
      });
    } else if (newPhase === "sphere") {
      state.phaseElapsed = 2.05;
      drones.forEach((d) => {
        d.isEdge = false;
        d.isText = false;
        d.curlStrength = 0.65;
        d.locked = false;
        d.lockFlash = 0;
        d.waveDelay = ((d.sy + 1) * 0.5) * 0.25;
      });
    } else if (newPhase === "portrait") {
      state.phaseElapsed = 5.4;
      assignPortraitTargets(true);
    }
  }

  function updatePhaseUI() {
    phaseChips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.phase === state.phase);
    });
    telPhase.textContent = PHASE_NAMES[state.phase] || state.phase;
  }

  function initSwarm(startPhase = "launch") {
    drones = Array.from({ length: state.droneCount }, (_, i) => new Drone(i, state.droneCount));
    droneCountMeta.textContent = state.droneCount.toLocaleString();
    telDrones.textContent = state.droneCount.toLocaleString();
    setPhase(startPhase);
  }

  // --------------------------------------------------------------------------
  // Confined Flank Fireworks (Never Obstruct Central Character)
  // --------------------------------------------------------------------------
  function spawnFirework() {
    const W = state.width;
    const H = state.height;
    const onLeft = Math.random() < 0.5;
    const fx = onLeft ? W * (0.06 + Math.random() * 0.1) : W * (0.84 + Math.random() * 0.1);
    const fy = H * (0.14 + Math.random() * 0.34);
    const hue = 18 + Math.random() * 40;
    const sparks = [];
    const count = 36;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 0.8 + Math.random() * 2.1;
      sparks.push({
        x: fx,
        y: fy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.9,
        hue,
      });
    }
    fireworks.push(sparks);
  }

  // --------------------------------------------------------------------------
  // Main Render Loop
  // --------------------------------------------------------------------------
  function animate(now) {
    const dt = Math.min(0.05, (now - state.lastFrameTime) / 1000);
    state.lastFrameTime = now;

    // FPS telemetry
    if (dt > 0) {
      state.fpsSamples.push(1 / dt);
      if (state.fpsSamples.length > 24) state.fpsSamples.shift();
      if (now - state.fpsLastUpdate > 350) {
        const avgFps =
          state.fpsSamples.reduce((sum, v) => sum + v, 0) / state.fpsSamples.length;
        telFps.textContent = Math.round(avgFps);
        state.fpsLastUpdate = now;
      }
    }

    const W = state.width;
    const H = state.height;
    const simDt = dt * state.animSpeed;

    if (!state.isPaused) {
      state.simTime += simDt;
      state.phaseElapsed += simDt;
      state.transitionElapsed += simDt;

      // Auto-advance phases smoothly
      if (state.phase === "launch" && state.phaseElapsed > 2.05) {
        setPhase("sphere");
      } else if (state.phase === "sphere" && state.phaseElapsed > 5.4) {
        setPhase("portrait");
      }

      // Smoothly damp camera when not dragging
      if (!state.isDragging) {
        const damp = Math.pow(0.96, dt * 60);
        state.targetYaw *= damp;
        state.targetPitch *= damp;
      }
      const camFactor = 1 - Math.pow(1 - 0.12, dt * 60);
      state.camYaw += (state.targetYaw - state.camYaw) * camFactor;
      state.camPitch += (state.targetPitch - state.camPitch) * camFactor;

      if (state.phase === "sphere") {
        state.sphereAngle += simDt * 1.08;
        const { cx, cy } = getFormationAnchor();
        const breathe = 1 + 0.035 * Math.sin(state.simTime * 2.1);
        const radius = Math.min(W, H) * 0.225 * state.camZoom * breathe;
        const angleY = state.sphereAngle + state.camYaw;
        const tiltX = 0.2 + state.camPitch;
        const cosA = Math.cos(angleY);
        const sinA = Math.sin(angleY);
        const cosP = Math.cos(tiltX);
        const sinP = Math.sin(tiltX);

        for (let i = 0; i < drones.length; i++) {
          const d = drones[i];
          const rx = d.sx * cosA - d.sz * sinA;
          const rz1 = d.sx * sinA + d.sz * cosA;
          const ry = d.sy * cosP - rz1 * sinP;
          const rz = d.sy * sinP + rz1 * cosP;
          const scale = 3.3 / (3.3 + rz);

          // Meridian luminous wave sweeping across the 3D globe
          const meridianWave = 0.5 + 0.5 * Math.sin(d.sTheta * 2 - state.simTime * 3.2);
          d.tx = cx + rx * radius * scale;
          d.ty = cy + ry * radius * scale;
          d.tSize = Math.max(0.85, (1.65 + meridianWave * 0.35) * scale);
          d.tAlpha = clamp((1.22 - rz) * (0.48 + meridianWave * 0.2), 0.18, 0.98);

          const latMix = (d.sy + 1) * 0.5;
          d.tr = Math.round(lerp(255, 92, latMix) + meridianWave * 24);
          d.tg = Math.round(lerp(165, 225, latMix) + meridianWave * 18);
          d.tb = Math.round(lerp(110, 235, latMix) + meridianWave * 20);
        }
      } else if (state.phase === "portrait") {
        assignPortraitTargets(false);
      }
    }

    // Crisp sky clearing during portrait lock so facial features never blur
    const clearAlpha = state.phase === "portrait" ? 0.78 : 0.3;
    ctx.fillStyle = `rgba(3, 5, 12, ${clearAlpha})`;
    ctx.fillRect(0, 0, W, H);

    // Subtle Character Stage Spotlight Aura + Takeoff Horizon Launch Glow
    const { cx, cy } = getFormationAnchor();
    if (state.showAura) {
      const auraRadius = Math.min(W, H) * 0.44;
      const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, auraRadius);
      aura.addColorStop(0, "rgba(24, 46, 86, 0.24)");
      aura.addColorStop(0.55, "rgba(10, 18, 38, 0.1)");
      aura.addColorStop(1, "rgba(3, 5, 12, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H);
    }

    if (state.phase === "launch") {
      const launchGlowAlpha = clamp(1 - state.transitionElapsed / 2.0, 0, 1) * 0.26;
      if (launchGlowAlpha > 0.01) {
        const hGlow = ctx.createLinearGradient(0, H - 140, 0, H);
        hGlow.addColorStop(0, "rgba(255, 157, 92, 0)");
        hGlow.addColorStop(1, `rgba(255, 157, 92, ${launchGlowAlpha})`);
        ctx.fillStyle = hGlow;
        ctx.fillRect(0, H - 140, W, 140);
      }
    }

    // Distant Subtle Stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle =
        s.baseAlpha * (0.65 + 0.35 * Math.sin(state.simTime * 1.5 * s.speed + s.phase));
      ctx.fillStyle = `rgba(210, 225, 255, ${twinkle})`;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    // Flank Fireworks
    if (state.showFireworks) {
      if (!state.isPaused && Math.random() < 0.018 * state.animSpeed) spawnFirework();
      for (let f = fireworks.length - 1; f >= 0; f--) {
        const group = fireworks[f];
        let alive = false;
        for (let sIdx = 0; sIdx < group.length; sIdx++) {
          const s = group[sIdx];
          if (!state.isPaused) {
            const fwStep = dt * 60 * state.animSpeed;
            s.x += s.vx * fwStep;
            s.y += s.vy * fwStep;
            s.vy += 0.028 * fwStep;
            s.life -= 0.017 * fwStep;
          }
          if (s.life > 0) {
            alive = true;
            ctx.fillStyle = `hsla(${s.hue}, 100%, 66%, ${s.life * 0.65})`;
            ctx.fillRect(s.x, s.y, 1.8, 1.8);
          }
        }
        if (!alive) fireworks.splice(f, 1);
      }
    }

    // Update Drones — tighten hover amplitude in portrait lock for razor-sharp faces
    const baseHover = state.phase === "portrait" ? 0.14 : 1.25;
    for (let i = 0; i < drones.length; i++) {
      if (!state.isPaused) {
        const d = drones[i];
        d.update(
          state.simTime,
          dt,
          d.isText ? 0.07 : baseHover,
          state.animSpeed,
          state.transitionElapsed
        );
      }
    }

    // Pass 1: Velocity Flight Streaks (only visible while moving fast, zero blur when settled)
    if (state.phase !== "portrait" || state.transitionElapsed < 1.6) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < drones.length; i++) {
        const d = drones[i];
        const speedPx = Math.hypot(d.vx, d.vy);
        if (speedPx < 1.8 || d.alpha < 0.08) continue;
        const streakAlpha = clamp((speedPx - 1.8) / 14, 0, 0.34) * d.alpha;
        ctx.strokeStyle = `rgba(${Math.round(d.r)}, ${Math.round(d.g)}, ${Math.round(d.b)}, ${streakAlpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x - d.vx * 1.7, d.y - d.vy * 1.7);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Living diagonal light sweep across settled portrait
    const sweepPos = ((state.simTime * 0.42) % 3.2) - 1.6;

    // Pass 2: Soft Additive LED Glow on Key Contour Drones + Arrival Lock Flash
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      if (d.alpha < 0.05) continue;
      const hasFlash = d.lockFlash > 0.02;
      if (!hasFlash && (d.isText || (!d.isEdge && i % 3 !== 0))) continue;

      const glowRadius = d.size * (hasFlash ? 2.8 + d.lockFlash * 1.4 : d.isEdge ? 2.1 : 1.8);
      const glowAlpha = hasFlash
        ? d.alpha * (0.1 + d.lockFlash * 0.28)
        : d.alpha * (d.isEdge ? 0.085 : 0.05);
      ctx.fillStyle = `rgba(${Math.round(d.r)}, ${Math.round(d.g)}, ${Math.round(d.b)}, ${glowAlpha})`;
      ctx.fillRect(d.x - glowRadius, d.y - glowRadius, glowRadius * 2, glowRadius * 2);
    }
    ctx.restore();

    // Pass 3: Crisp Drone LED Cores + Subtle Living Shimmer
    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      if (d.alpha < 0.03) continue;

      let shimmerBoost = 0;
      if (state.phase === "portrait" && d.isEdge && !d.isText) {
        const diag = d.cnx * 0.8 + d.cny * 0.6;
        const waveDist = Math.abs(diag - sweepPos);
        if (waveDist < 0.24) {
          shimmerBoost = (1 - waveDist / 0.24) * 28;
        }
      }

      const r = clamp(Math.round(d.r + d.lockFlash * 55 + shimmerBoost), 0, 255);
      const g = clamp(Math.round(d.g + d.lockFlash * 55 + shimmerBoost), 0, 255);
      const b = clamp(Math.round(d.b + d.lockFlash * 55 + shimmerBoost), 0, 255);
      const a = clamp(d.alpha + d.lockFlash * 0.25, 0, 1);

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
      const drawSize = d.size + d.lockFlash * 0.45;
      if (drawSize <= 1.25) {
        const s = drawSize * 1.8;
        ctx.fillRect(d.x - drawSize, d.y - drawSize, s, s);
      } else {
        ctx.beginPath();
        ctx.arc(d.x, d.y, drawSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Low-Profile Horizon City Skyline
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      ctx.fillStyle = "#060913";
      ctx.fillRect(b.x, H - b.h, b.w, b.h);
      for (let w = 0; w < b.windows.length; w++) {
        const win = b.windows[w];
        ctx.fillStyle = win.color;
        ctx.fillRect(win.x, win.y, 3, 5);
      }
    }

    requestAnimationFrame(animate);
  }

  // --------------------------------------------------------------------------
  // Image Loading & Validation
  // --------------------------------------------------------------------------
  function loadImageFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showNotice("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }
    clearNotice();

    if (state.currentObjectUrl) {
      URL.revokeObjectURL(state.currentObjectUrl);
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      state.currentObjectUrl = url;
      state.currentImage = img;
      subjectLabel.textContent = file.name;
      extractTargetsFromSource(img);
      // Jump straight to character focus so user immediately sees their upload clearly
      setPhase("portrait");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showNotice("Could not decode that image. Try another PNG or JPG photo.");
    };
    img.src = url;
  }

  // --------------------------------------------------------------------------
  // Event Listeners
  // --------------------------------------------------------------------------
  imgInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) loadImageFile(file);
    imgInput.value = "";
  });

  resetSubjectBtn.addEventListener("click", () => {
    clearNotice();
    if (state.currentObjectUrl) {
      URL.revokeObjectURL(state.currentObjectUrl);
      state.currentObjectUrl = null;
    }
    state.currentImage = null;
    subjectLabel.textContent = "Default Portrait";
    extractTargetsFromSource(null);
    if (state.phase === "portrait") assignPortraitTargets(true);
  });

  // Drag & Drop anywhere on window
  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay.classList.add("is-active");
  });
  window.addEventListener("dragover", (e) => {
    e.preventDefault();
  });
  window.addEventListener("dragleave", (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.remove("is-active");
  });
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.remove("is-active");
    const file = e.dataTransfer?.files?.[0];
    if (file) loadImageFile(file);
  });

  // Display Text
  const refreshExtraction = () => {
    extractTargetsFromSource(state.currentImage);
    if (state.phase === "portrait") assignPortraitTargets(false);
  };

  applyTextBtn.addEventListener("click", refreshExtraction);
  textInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      refreshExtraction();
    }
  });

  // Sliders (live preview + formation update)
  bgCutoutSlider.addEventListener("input", () => {
    state.bgCutout = Number(bgCutoutSlider.value);
    bgCutoutValue.textContent = `${state.bgCutout}%`;
    refreshExtraction();
  });

  edgeBoostSlider.addEventListener("input", () => {
    state.edgeBoost = Number(edgeBoostSlider.value);
    edgeBoostValue.textContent = `${state.edgeBoost}%`;
    refreshExtraction();
  });

  contrastSlider.addEventListener("input", () => {
    state.contrast = Number(contrastSlider.value);
    contrastValue.textContent = `${state.contrast}%`;
    refreshExtraction();
  });

  // Color Mode Segmented Control
  colorModeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    state.colorMode = btn.dataset.mode;
    colorModeGroup.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });
    refreshExtraction();
  });

  // Drone Density Segmented Control
  densityGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    const count = Number(btn.dataset.count);
    if (!count || count === state.droneCount) return;
    state.droneCount = count;
    densityGroup.querySelectorAll(".seg-btn").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });
    extractTargetsFromSource(state.currentImage);
    initSwarm(state.phase);
  });

  // Animation Speed Controls
  function setAnimSpeed(value) {
    const preset =
      SPEED_PRESETS.reduce((best, p) =>
        Math.abs(p.value - value) < Math.abs(best.value - value) ? p : best
      ) || SPEED_PRESETS[1];
    state.animSpeed = preset.value;
    speedCycleBtn.textContent = preset.chip;
    speedMeta.textContent = preset.label;
    speedGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.speed) === preset.value);
    });
  }

  speedGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    const speedVal = Number(btn.dataset.speed);
    if (speedVal) setAnimSpeed(speedVal);
  });

  speedCycleBtn.addEventListener("click", () => {
    const idx = SPEED_PRESETS.findIndex((p) => p.value === state.animSpeed);
    const next = SPEED_PRESETS[(idx + 1) % SPEED_PRESETS.length];
    setAnimSpeed(next.value);
  });

  // Toggles
  showTextToggle.addEventListener("change", () => {
    state.showText = showTextToggle.checked;
    refreshExtraction();
  });

  fireworksToggle.addEventListener("change", () => {
    state.showFireworks = fireworksToggle.checked;
    if (!state.showFireworks) fireworks = [];
  });

  auraToggle.addEventListener("change", () => {
    state.showAura = auraToggle.checked;
  });

  // Phase & Transport Controls
  phaseChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      setPhase(chip.dataset.phase);
    });
  });

  focusCharBtn.addEventListener("click", () => {
    setPhase("portrait");
  });

  function togglePause() {
    state.isPaused = !state.isPaused;
    playPauseBtn.classList.toggle("is-highlighted", state.isPaused);
    playPauseIcon.innerHTML = state.isPaused
      ? '<polygon points="6 4 20 12 6 20 6 4"></polygon>'
      : '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
  }

  playPauseBtn.addEventListener("click", togglePause);

  replayTopBtn.addEventListener("click", () => {
    if (state.isPaused) togglePause();
    initSwarm("launch");
  });

  function toggleUI() {
    state.uiHidden = !state.uiHidden;
    document.body.classList.toggle("ui-hidden", state.uiHidden);
  }

  hideUiBtn.addEventListener("click", toggleUI);
  restoreUiBtn.addEventListener("click", toggleUI);

  collapseDrawerBtn.addEventListener("click", () => {
    state.drawerCollapsed = !state.drawerCollapsed;
    studioDrawer.classList.toggle("is-collapsed", state.drawerCollapsed);
    collapseDrawerBtn.setAttribute("aria-expanded", String(!state.drawerCollapsed));
    collapseIcon.innerHTML = state.drawerCollapsed
      ? '<path d="m6 9 6 6 6-6"></path>'
      : '<path d="m18 15-6-6-6 6"></path>';
  });

  resetCamBtn.addEventListener("click", () => {
    state.targetYaw = 0;
    state.targetPitch = 0;
    state.camZoom = 1;
  });

  exportPngBtn.addEventListener("click", () => {
    const link = document.createElement("a");
    const slug = (textInput.value.trim() || "drone-show")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    link.download = `${slug}-character-show.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  });

  // Interactive 3D Pointer Orbit & Zoom on Canvas
  canvas.addEventListener("pointerdown", (e) => {
    state.isDragging = true;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    state.dragStartYaw = state.targetYaw;
    state.dragStartPitch = state.targetPitch;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state.isDragging) return;
    const dx = e.clientX - state.dragStartX;
    const dy = e.clientY - state.dragStartY;
    const maxAngle = state.phase === "portrait" ? 0.55 : Math.PI;
    state.targetYaw = clamp(state.dragStartYaw + dx * 0.0045, -maxAngle, maxAngle);
    state.targetPitch = clamp(state.dragStartPitch + dy * 0.004, -0.45, 0.45);
  });

  const endDrag = (e) => {
    if (!state.isDragging) return;
    state.isDragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      state.camZoom = clamp(state.camZoom - e.deltaY * 0.0008, 0.72, 1.55);
    },
    { passive: false }
  );

  // Global Keyboard Shortcuts (Ignored while typing in inputs)
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    const key = e.key.toLowerCase();
    if (key === "h") {
      toggleUI();
    } else if (e.code === "Space") {
      e.preventDefault();
      togglePause();
    } else if (key === "r") {
      if (state.isPaused) togglePause();
      initSwarm("launch");
    } else if (key === "1") {
      setPhase("launch");
    } else if (key === "2") {
      setPhase("sphere");
    } else if (key === "3") {
      setPhase("portrait");
    } else if (e.key === "[") {
      const idx = SPEED_PRESETS.findIndex((p) => p.value === state.animSpeed);
      if (idx > 0) setAnimSpeed(SPEED_PRESETS[idx - 1].value);
    } else if (e.key === "]") {
      const idx = SPEED_PRESETS.findIndex((p) => p.value === state.animSpeed);
      if (idx < SPEED_PRESETS.length - 1) setAnimSpeed(SPEED_PRESETS[idx + 1].value);
    }
  });

  window.addEventListener("resize", resizeCanvas);

  // --------------------------------------------------------------------------
  // Bootstrap
  // --------------------------------------------------------------------------
  resizeCanvas();
  extractTargetsFromSource(null);
  initSwarm("launch");
  requestAnimationFrame(animate);
})();
