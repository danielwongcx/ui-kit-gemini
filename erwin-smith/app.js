/**
 * 艾爾文·史密斯：獻出心臟
 * Deterministic, pure-function scroll-driven 4K multi-plane 2.5D parallax engine.
 * Supports ?p=<0..1>, ?screenshot=1, and ?reducedMotion=1 QA hooks.
 */
(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const IS_SCREENSHOT = params.get('screenshot') === '1';
  const PARAM_P = params.has('p') ? clamp01(Number(params.get('p'))) : null;
  const REDUCED_MOTION =
    params.get('reducedMotion') === '1' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COARSE_POINTER = window.matchMedia('(pointer: coarse)').matches;

  if (IS_SCREENSHOT) {
    document.body.classList.add('screenshot-mode');
  }

  // Timeline windows (sum spans 0.00 -> 1.00)
  // Five physical one-way transitions separating six complete scenes:
  //   T1 (0.14..0.20): Symmetrical parting fortress gates (S1 -> S2)
  //   T2 (0.34..0.40): Vertical giant tree trunk wipe, R->L (S2 -> S3)
  //   T3 (0.54..0.60): Horizontal iron-oak crossbeam wipe, B->T (S3 -> S4)
  //   T4 (0.74..0.80): Vertical gothic pillar wipe, L->R (S4 -> S5)
  //   T5 (0.89..0.94): Pure upward camera tilt across sky (S5 -> S6)
  const WIN = {
    t1: [0.14, 0.20],
    t2: [0.34, 0.40],
    t3: [0.54, 0.60],
    t4: [0.74, 0.80],
    t5: [0.89, 0.94],
  };

  // Solid opaque spine percentages verified by layer_pipeline.mjs inspect-alpha
  // (Updated after inspect-alpha output is inspected.)
  const WIPE_SPINES = {
    t2LeftPct: 36,
    t2RightPct: 64,
    t3TopPct: 34,
    t3BotPct: 66,
    t4LeftPct: 38,
    t4RightPct: 62,
  };

  // DOM References
  const loaderEl = document.getElementById('stage-loader');
  const headerEl = document.getElementById('corner-header');
  const progressFill = document.getElementById('progress-fill');
  const coverTitleLayer = document.getElementById('cover-title-layer');
  const coverSubtitleWrap = document.getElementById('cover-subtitle-wrap');
  const brandHomeBtn = document.getElementById('brand-home-btn');

  const sceneEls = {
    1: document.getElementById('scene-1'),
    2: document.getElementById('scene-2'),
    3: document.getElementById('scene-3'),
    4: document.getElementById('scene-4'),
    5: document.getElementById('scene-5'),
    6: document.getElementById('scene-6'),
  };

  const planes = {};
  document.querySelectorAll('[data-plane]').forEach((el) => {
    planes[el.getAttribute('data-plane')] = el;
  });

  const wipeEls = {
    t1: document.getElementById('wipe-t1'),
    t1L: document.getElementById('wipe-t1-left'),
    t1R: document.getElementById('wipe-t1-right'),
    t2: document.getElementById('wipe-t2'),
    t2Trunk: document.getElementById('wipe-t2-trunk'),
    t3: document.getElementById('wipe-t3'),
    t3Beam: document.getElementById('wipe-t3-beam'),
    t4: document.getElementById('wipe-t4'),
    t4Pillar: document.getElementById('wipe-t4-pillar'),
  };

  const copyEls = {
    2: document.getElementById('copy-2'),
    3: document.getElementById('copy-3'),
    4: document.getElementById('copy-4'),
    5: document.getElementById('copy-5'),
    6: document.getElementById('copy-6'),
  };

  // Pure math helpers
  function clamp01(v) {
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rangeT(p, a, b) {
    return clamp01((p - a) / (b - a));
  }

  function smoothstep(t) {
    const c = clamp01(t);
    return c * c * (3 - 2 * c);
  }

  function easeInOutCubic(t) {
    const c = clamp01(t);
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  }

  function setPlane(key, tx, ty, scale, blurPx = 0) {
    const el = planes[key];
    if (!el) return;
    el.style.transform = `translate3d(${tx.toFixed(3)}%, ${ty.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
    if (blurPx > 0.15 && !REDUCED_MOTION) {
      el.style.filter = `blur(${blurPx.toFixed(2)}px)`;
    } else {
      el.style.filter = 'none';
    }
  }

  /**
   * Compute a safe horizontal focal-point shift (in % of the shared 16:9 frame)
   * when viewing on portrait mobile screens so right-anchored hero art (lantern,
   * flare pistol, smoke plumes, cavalry, dawn ocean) stays framed below text
   * without ever exposing empty viewport edges.
   */
  function getPortraitPan(targetCenterNorm) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vh <= 0 || vw / vh >= 0.98) return 0;
    const frameW = Math.max(vw, vh * (16 / 9));
    // Shift needed so targetCenterNorm (0..1 across frame) lands near viewport center
    const desiredPx = (0.5 - targetCenterNorm) * frameW;
    // Maximum shift that keeps both edges of the 16:9 frame outside the viewport
    const maxPx = Math.max(0, (frameW - vw) * 0.5 - 8);
    const clampedPx = Math.max(-maxPx, Math.min(maxPx, desiredPx));
    return (clampedPx / frameW) * 100;
  }

  function isPortraitView() {
    return window.innerHeight > 0 && window.innerWidth / window.innerHeight < 0.98;
  }

  function setSceneState(idx, visible, { zIndex = 1, clipPath = 'none', tyPct = 0 } = {}) {
    const el = sceneEls[idx];
    if (!el) return;
    if (visible) {
      el.classList.add('is-active');
      el.style.zIndex = String(zIndex);
      el.style.clipPath = clipPath;
      el.style.transform = tyPct === 0 ? 'none' : `translate3d(0, ${tyPct.toFixed(3)}%, 0)`;
      el.style.willChange = REDUCED_MOTION ? 'auto' : 'transform, clip-path';
    } else {
      el.classList.remove('is-active');
      el.style.zIndex = '0';
      el.style.clipPath = 'none';
      el.style.transform = 'none';
      el.style.willChange = 'auto';
      // Clear inner filters/will-change when culled
      el.querySelectorAll('.plane').forEach((pl) => {
        pl.style.filter = 'none';
      });
    }
  }

  function hideWipe(el) {
    if (!el) return;
    el.classList.remove('is-active');
    el.style.willChange = 'auto';
  }

  function setCopyWindow(idx, p, fadeInStart, fullStart, fullEnd, fadeOutEnd, { persistEnd = false } = {}) {
    const el = copyEls[idx];
    if (!el) return;
    if (p < fadeInStart || (!persistEnd && p > fadeOutEnd)) {
      el.classList.remove('is-active');
      el.classList.add('is-hidden');
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
      return;
    }

    let op = 1;
    let yPx = 0;
    if (p < fullStart) {
      const t = smoothstep(rangeT(p, fadeInStart, fullStart));
      op = t;
      yPx = lerp(18, 0, t);
    } else if (!persistEnd && p > fullEnd) {
      const t = smoothstep(rangeT(p, fullEnd, fadeOutEnd));
      op = 1 - t;
      yPx = lerp(0, -14, t);
    }

    el.classList.add('is-active');
    el.classList.remove('is-hidden');
    el.style.opacity = op.toFixed(3);
    const ty = REDUCED_MOTION ? 0 : yPx;
    el.style.transform = `translateY(${ty.toFixed(2)}px)`;
  }

  // Pointer parallax state (subtle opposing drift on desktop fine pointers)
  let ptrTargetX = 0;
  let ptrTargetY = 0;
  let ptrX = 0;
  let ptrY = 0;
  let activeP = PARAM_P !== null ? PARAM_P : 0;

  if (!COARSE_POINTER && !REDUCED_MOTION && !IS_SCREENSHOT) {
    window.addEventListener(
      'pointermove',
      (e) => {
        ptrTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
        ptrTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
    window.addEventListener(
      'pointerleave',
      () => {
        ptrTargetX = 0;
        ptrTargetY = 0;
      },
      { passive: true }
    );
  }

  /**
   * Pure reversible render function of normalized scroll progress p in [0, 1].
   */
  function render(pRaw) {
    const p = clamp01(pRaw);
    const m = REDUCED_MOTION ? 0 : 1;
    const px = IS_SCREENSHOT || REDUCED_MOTION ? 0 : ptrX;
    const py = IS_SCREENSHOT || REDUCED_MOTION ? 0 : ptrY;

    // Bottom progress bar
    if (progressFill) {
      progressFill.style.transform = `scaleX(${p.toFixed(4)})`;
    }

    // Corner header: completely hidden at p = 0, revealed cleanly once scrolling begins
    const showHeader = p >= 0.042;
    if (headerEl) {
      if (showHeader) {
        headerEl.classList.add('is-visible');
        headerEl.removeAttribute('inert');
      } else {
        headerEl.classList.remove('is-visible');
        headerEl.setAttribute('inert', '');
      }
    }

    // Reset all scenes and wipes before enabling strictly active window
    for (let i = 1; i <= 6; i++) setSceneState(i, false);
    hideWipe(wipeEls.t1);
    hideWipe(wipeEls.t2);
    hideWipe(wipeEls.t3);
    hideWipe(wipeEls.t4);

    const portrait = isPortraitView();
    const pan2 = portrait ? getPortraitPan(0.76) : 0;
    const pan3 = portrait ? getPortraitPan(0.74) : 0;
    const pan4 = portrait ? getPortraitPan(0.67) : 0;
    const pan5 = portrait ? getPortraitPan(0.69) : 0;
    const pan6 = portrait ? getPortraitPan(0.63) : 0;

    // ------------------------------------------------------------------
    // S1 (0.00 -> 0.14) and T1 gates close/swap/open (0.14 -> 0.20)
    // ------------------------------------------------------------------
    const [t1a, t1b] = WIN.t1;
    const t1Mid = (t1a + t1b) * 0.5;
    if (p < t1Mid) {
      const s = rangeT(p, 0, t1a);
      setSceneState(1, true, { zIndex: 10 });
      setPlane('s1-scene', -px * 0.55 * m, (-0.5 - s * 1.4 - py * 0.45) * m, 1.1 + s * 0.04 * m);
      if (portrait) {
        setPlane('s1-mid', 0, (1.0 + s * 0.2) * m, 1.02 + s * 0.08 * m);
      } else {
        setPlane('s1-mid', px * 0.9 * m, (-s * 2.8 + py * 0.7) * m, 1.04 + s * 0.12 * m);
      }
      // Near cliff edges tuck slightly outward past borders & softly defocus on exit
      const exitBlur = s > 0.55 ? ((s - 0.55) / 0.45) * 3.5 : 0;
      setPlane('s1-near', -px * 1.35 * m, (-s * 1.8 - py * 0.6) * m, 1.04 + s * 0.18 * m, exitBlur);

      if (coverTitleLayer) {
        const titleFade = p <= 0.02 ? 1 : 1 - smoothstep(rangeT(p, 0.02, 0.12));
        coverTitleLayer.style.opacity = titleFade.toFixed(3);
        coverTitleLayer.style.transform = `translate3d(${(-px * 0.35 * m).toFixed(3)}%, ${(-s * 5.2 * m).toFixed(3)}%, 0)`;
      }
      if (coverSubtitleWrap) {
        const subFade = p <= 0.015 ? 1 : 1 - smoothstep(rangeT(p, 0.015, 0.095));
        coverSubtitleWrap.style.opacity = subFade.toFixed(3);
        coverSubtitleWrap.style.transform = `translate(-50%, ${(s * 26 * m).toFixed(2)}px)`;
      }
    }

    if (p >= t1a && p <= t1b) {
      wipeEls.t1.classList.add('is-active');
      wipeEls.t1.style.willChange = REDUCED_MOTION ? 'auto' : 'transform';
      const u = rangeT(p, t1a, t1b);
      let slidePct;
      if (u <= 0.5) {
        // Close doors inward (0% = shut tight at seam)
        slidePct = lerp(52, 0, easeInOutCubic(u / 0.5));
      } else {
        // Open doors outward revealing S2
        slidePct = lerp(0, 52, easeInOutCubic((u - 0.5) / 0.5));
      }
      wipeEls.t1L.style.transform = `translate3d(-${slidePct.toFixed(3)}%, 0, 0)`;
      wipeEls.t1R.style.transform = `translate3d(${slidePct.toFixed(3)}%, 0, 0)`;
    }

    // ------------------------------------------------------------------
    // S2 (0.17 -> 0.34) and T2 vertical tree trunk wipe (0.34 -> 0.40)
    // ------------------------------------------------------------------
    const [t2a, t2b] = WIN.t2;
    if (p >= t1Mid && p < t2b) {
      const s = rangeT(p, t1b, t2a);
      const pDrift = portrait ? 0.6 - s * 1.2 : 1.2 - s * 2.4;
      setSceneState(2, true, { zIndex: 12 });
      setPlane('s2-scene', pan2 + (pDrift - px * 0.55) * m, -py * 0.45 * m, 1.12 + s * 0.03 * m);
      setPlane('s2-mid', pan2 + ((portrait ? 0.8 - s * 1.6 : 1.2 - s * 2.8) + px * 0.8) * m, (0.8 - s * 1.6 + py * 0.5) * m, (portrait ? 1.0 : 1.04) + s * 0.05 * m);
      // Right-anchored curtain tucks outward cleanly (+tx) so glowing lantern & arched window shine through
      const nearBase = portrait ? 16.5 : 11.5;
      const nearTx = pan2 + Math.max(0, nearBase + s * 3.0) + Math.max(0, px * 1.15 * m);
      setPlane('s2-near', nearTx, -py * 0.5 * m, 1.06 + s * 0.08 * m);
    }

    // ------------------------------------------------------------------
    // S3 (0.34 -> 0.54) strictly clipped inside T2 tree trunk spine
    // ------------------------------------------------------------------
    const [t3a, t3b] = WIN.t3;
    if (p >= t2a && p < t3b) {
      const s = rangeT(p, t2b, t3a);
      let clip = 'none';
      if (p < t2b) {
        const u = easeInOutCubic(rangeT(p, t2a, t2b));
        wipeEls.t2.classList.add('is-active');
        // Trunk sweeps Right (+68%) -> Left (-68%)
        const txPct = lerp(68, -68, u);
        wipeEls.t2Trunk.style.transform = `translate3d(${txPct.toFixed(3)}%, 0, 0)`;
        const spineCenter = 50 + txPct;
        const leftBound = Math.max(0, Math.min(100, spineCenter));
        clip = `inset(0 0 0 ${leftBound.toFixed(3)}%)`;
      }
      const pDrift = portrait ? -0.6 + s * 1.2 : -1.2 + s * 2.4;
      setSceneState(3, true, { zIndex: 14, clipPath: clip });
      setPlane('s3-scene', pan3 + (pDrift - px * 0.5) * m, (-0.4 + s * 1.2 - py * 0.45) * m, 1.12 + s * 0.04 * m);
      setPlane('s3-mid', pan3 + ((portrait ? 0.6 - s * 1.2 : 1.2 - s * 2.4) + px * 0.85) * m, (1.0 - s * 2.0 + py * 0.6) * m, (portrait ? 0.98 : 1.05) + s * 0.07 * m);
      // Tuck right cliff well outward so crimson & emerald flare smoke plumes stay unobstructed
      const s3Base = portrait ? 18.0 : 12.0;
      const s3NearTx = pan3 + Math.max(0, s3Base + s * 2.5) + Math.max(0, px * 1.25 * m);
      setPlane('s3-near', s3NearTx, (1.4 - s * 2.4 - py * 0.5) * m, 1.06 + s * 0.08 * m, 1.1 * m);
    }

    // ------------------------------------------------------------------
    // S4 (0.54 -> 0.74) strictly clipped inside T3 horizontal crossbeam
    // ------------------------------------------------------------------
    const [t4a, t4b] = WIN.t4;
    if (p >= t3a && p < t4b) {
      const s = rangeT(p, t3b, t4a);
      let clip = 'none';
      if (p < t3b) {
        const u = easeInOutCubic(rangeT(p, t3a, t3b));
        wipeEls.t3.classList.add('is-active');
        // Beam sweeps Bottom (+70%) -> Top (-70%)
        const tyPct = lerp(70, -70, u);
        wipeEls.t3Beam.style.transform = `translate3d(0, ${tyPct.toFixed(3)}%, 0)`;
        const spineCenter = 50 + tyPct;
        const topBound = Math.max(0, Math.min(100, spineCenter));
        clip = `inset(${topBound.toFixed(3)}% 0 0 0)`;
      }
      const pDrift = portrait ? 0.5 - s * 1.0 : 1.0 - s * 2.0;
      setSceneState(4, true, { zIndex: 16, clipPath: clip });
      setPlane('s4-scene', pan4 + (pDrift - px * 0.5) * m, -py * 0.45 * m, 1.12 + s * 0.03 * m);
      const s4Base = portrait ? 16.0 : 8.5;
      const s4NearTx = pan4 + Math.max(0, s4Base + s * 3.0) + Math.max(0, px * 1.2 * m);
      setPlane('s4-near', s4NearTx, -py * 0.55 * m, 1.06 + s * 0.08 * m, 1.5 * m);
    }

    // ------------------------------------------------------------------
    // S5 (0.74 -> 0.94) strictly clipped inside T4 gothic pillar, tilts up in T5
    // ------------------------------------------------------------------
    const [t5a, t5b] = WIN.t5;
    if (p >= t4a && p < t5b) {
      const s = rangeT(p, t4b, t5a);
      let clip = 'none';
      let tyTilt = 0;
      if (p < t4b) {
        const u = easeInOutCubic(rangeT(p, t4a, t4b));
        wipeEls.t4.classList.add('is-active');
        // Pillar sweeps Left (-68%) -> Right (+68%)
        const txPct = lerp(-68, 68, u);
        wipeEls.t4Pillar.style.transform = `translate3d(${txPct.toFixed(3)}%, 0, 0)`;
        const spineCenter = 50 + txPct;
        const rightBound = Math.max(0, Math.min(100, 100 - spineCenter));
        clip = `inset(0 ${rightBound.toFixed(3)}% 0 0)`;
      } else if (p >= t5a) {
        const u = easeInOutCubic(rangeT(p, t5a, t5b));
        tyTilt = -u * 100;
      }
      const pDrift = portrait ? -0.5 + s * 1.0 : -1.0 + s * 2.0;
      setSceneState(5, true, { zIndex: 18, clipPath: clip, tyPct: tyTilt });
      setPlane('s5-scene', pan5 + (pDrift - px * 0.5) * m, (0.4 - s * 1.4 - py * 0.45) * m, 1.12 + s * 0.04 * m);
      setPlane('s5-mid', pan5 + ((portrait ? -0.6 + s * 1.2 : -1.2 + s * 2.6) + px * 0.9) * m, (portrait ? 2.2 - s * 1.4 : 0.8 - s * 1.8 + py * 0.5) * m, (portrait ? 0.96 : 1.04) + s * 0.08 * m);
      const s5Base = portrait ? 18.0 : 12.0;
      const s5NearTx = pan5 + Math.max(0, s5Base + s * 2.6) + Math.max(0, px * 1.25 * m);
      setPlane('s5-near', s5NearTx, -py * 0.55 * m, 1.06 + s * 0.09 * m, 1.3 * m);
    }

    // ------------------------------------------------------------------
    // S6 Finale (0.89 -> 1.00) pure upward camera tilt from below sky
    // ------------------------------------------------------------------
    if (p >= t5a) {
      const u = p < t5b ? easeInOutCubic(rangeT(p, t5a, t5b)) : 1;
      const s = rangeT(p, t5b, 1);
      const tyTilt = (1 - u) * 100;
      setSceneState(6, true, { zIndex: 20, tyPct: tyTilt });
      setPlane('s6-scene', pan6 - px * 0.45 * m, (0.6 - s * 1.2 - py * 0.4) * m, 1.12 + s * 0.03 * m);
      // Outer indigo cliff/pine edges scale wider so center ocean horizon & battlements stay pure
      const s6Scale = 1.16 + s * 0.08 * m;
      setPlane('s6-near', (portrait ? pan6 * 0.4 : 0) - px * 0.85 * m, (1.2 - s * 1.8 - py * 0.4) * m, s6Scale, 1.4 * m);
    }

    // ------------------------------------------------------------------
    // Chapter typography windows (cleanly separated from wipes)
    // ------------------------------------------------------------------
    setCopyWindow(2, p, 0.20, 0.23, 0.315, 0.34);
    setCopyWindow(3, p, 0.40, 0.43, 0.515, 0.54);
    setCopyWindow(4, p, 0.60, 0.63, 0.715, 0.74);
    setCopyWindow(5, p, 0.80, 0.822, 0.872, 0.892);
    setCopyWindow(6, p, 0.935, 0.958, 1.0, 1.0, { persistEnd: true });
  }

  // Smooth scroll listener + pointer lerp loop
  function getScrollP() {
    if (PARAM_P !== null) return PARAM_P;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp01(window.scrollY / maxScroll);
  }

  let rafId = null;
  function tick() {
    rafId = null;
    if (PARAM_P === null) {
      activeP = getScrollP();
    }
    const dx = ptrTargetX - ptrX;
    const dy = ptrTargetY - ptrY;
    ptrX += dx * 0.08;
    ptrY += dy * 0.08;
    render(activeP);
    if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function scheduleRender() {
    if (rafId === null) rafId = requestAnimationFrame(tick);
  }

  if (PARAM_P === null) {
    window.addEventListener('scroll', scheduleRender, { passive: true });
    window.addEventListener('resize', scheduleRender, { passive: true });
    if (!COARSE_POINTER && !REDUCED_MOTION) {
      window.addEventListener('pointermove', scheduleRender, { passive: true });
    }
  }

  // Jump helper
  function jumpToP(targetP) {
    const clamped = clamp01(targetP);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: clamped * maxScroll, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
  }

  if (brandHomeBtn) {
    brandHomeBtn.addEventListener('click', () => jumpToP(0));
  }

  document.querySelectorAll('[data-jump-p]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg && dlg.open) dlg.close();
      jumpToP(Number(btn.getAttribute('data-jump-p')));
    });
  });

  // Fallback for browsers without Invoker Commands (command / commandfor)
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.getAttribute('data-open-dialog'));
        if (dlg && !dlg.open) dlg.showModal();
      });
    });
  }

  // Fallback light-dismiss for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let pressedOutside = false;
      dlg.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dlg);
      });
      dlg.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dlg)) dlg.close();
      });
    });
  }

  // Reset stale returnValue after dialog closes
  document.querySelectorAll('dialog.story-dialog').forEach((dlg) => {
    dlg.addEventListener('close', () => {
      dlg.returnValue = '';
    });
  });

  // Oath Pledge Card interaction
  const oathForm = document.getElementById('oath-form');
  const recruitInput = document.getElementById('recruit-name');
  const oathResult = document.getElementById('oath-result');
  const oathCardText = document.getElementById('oath-card-text');
  const copyOathBtn = document.getElementById('copy-oath-btn');

  if (oathForm && recruitInput && oathResult && oathCardText) {
    oathForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = recruitInput.value.trim() || '無名士兵';
      const text = `${name} 在此立誓：承繼艾爾文·史密斯團長的意志，不懼恐懼，為牆外的真相與後來者的黎明，獻出心臟！`;
      oathCardText.textContent = text;
      oathResult.hidden = false;
      if (copyOathBtn) copyOathBtn.textContent = '複製誓詞';
    });
  }

  if (copyOathBtn && oathCardText) {
    copyOathBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(oathCardText.textContent || '');
        copyOathBtn.textContent = '已複製誓詞';
      } catch {
        copyOathBtn.textContent = '請手動選取複製';
      }
    });
  }

  // Initial Boot Gate: wait strictly on Beat-0 visible <img> complete + fonts
  function waitForImg(img) {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 10000);
    });
  }

  function warmDecodeOffscreen() {
    const imgs = document.querySelectorAll('img');
    imgs.forEach((img) => {
      if (img.closest('#scene-1')) return;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }

  async function boot() {
    render(activeP);

    if (IS_SCREENSHOT) {
      // Wait for all currently visible images at target p + fonts, then flag #screenshot-ready
      const visibleImgs = Array.from(document.querySelectorAll('img')).filter((img) => {
        const sc = img.closest('.scene, .wipe-layer');
        return !sc || sc.classList.contains('is-active');
      });
      await Promise.all(visibleImgs.map(waitForImg));
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready.catch(() => {});
      }
      render(activeP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
      return;
    }

    // Normal interactive load: gate strictly on Beat-0 images
    const beat0Imgs = Array.from(sceneEls[1].querySelectorAll('img'));
    await Promise.all(beat0Imgs.map(waitForImg));
    if (loaderEl) loaderEl.classList.add('is-ready');
    setTimeout(warmDecodeOffscreen, 250);
  }

  boot();
})();
