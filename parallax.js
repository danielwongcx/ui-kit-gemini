const PALETTE_STORAGE_KEY = 'ui-kit-gemini-palette';
const MOVING_GRADIENT_STORAGE_KEY = 'ui-kit-gemini-moving-gradient';

const PALETTE_STOPS = {
  atmospheric: ['#1E3A8A', '#7E22CE', '#DB2777'],
  'liquid-studio': ['#ECECEE', '#3291FF', '#1D1D1F'],
  'mint-breeze': ['#B8F2D6', '#3ED3A4', '#0E8F6E'],
  'ocean-depths': ['#062A4A', '#0D7F7B', '#36D9C6'],
  emerald: ['#0F766E', '#059669', '#0284C7'],
  amber: ['#B45309', '#C2410C', '#BE185D'],
  glacier: ['#0369A1', '#1D4ED8', '#4338CA'],
  crimson: ['#9F1239', '#7E22CE', '#3730A3'],
};

const LIGHT_PALETTES = new Set(['mint-breeze', 'liquid-studio']);

const state = {
  scale: 1,
};

function updateFavicon(stops) {
  const favicon = document.getElementById('page-favicon');
  if (!favicon || !stops || stops.length < 3) return;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="${stops[0]}"/>` +
    `<stop offset="50%" stop-color="${stops[1]}"/>` +
    `<stop offset="100%" stop-color="${stops[2]}"/>` +
    `</linearGradient></defs>` +
    `<rect width="32" height="32" rx="8" fill="url(#g)"/>` +
    `<circle cx="16" cy="16" r="7" fill="rgba(255,255,255,0.28)" stroke="#fff" stroke-width="1.5"/>` +
    `</svg>`;
  favicon.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(svg)}`);
}

function applyPalette(paletteId, { persist = true } = {}) {
  const validId = Object.hasOwn(PALETTE_STOPS, paletteId) ? paletteId : 'atmospheric';
  document.documentElement.dataset.palette = validId;
  document.documentElement.dataset.theme = LIGHT_PALETTES.has(validId) ? 'light' : 'dark';

  const select = document.getElementById('palette-select');
  if (select && select.value !== validId) {
    select.value = validId;
  }

  updateFavicon(PALETTE_STOPS[validId]);

  if (persist) {
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, validId);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
}

function setupPalettePicker() {
  const select = document.getElementById('palette-select');
  let initialPalette = 'atmospheric';

  try {
    const saved = localStorage.getItem(PALETTE_STORAGE_KEY);
    if (saved && Object.hasOwn(PALETTE_STOPS, saved)) {
      initialPalette = saved;
    }
  } catch {
    // Ignore storage read errors
  }

  applyPalette(initialPalette, { persist: false });

  if (select) {
    select.addEventListener('change', (event) => {
      applyPalette(event.target.value);
    });
  }
}

function applyMovingGradient(enabled, { persist = true } = {}) {
  const isEnabled = Boolean(enabled);
  document.documentElement.dataset.movingGradient = String(isEnabled);

  const toggle = document.getElementById('moving-gradient-toggle');
  if (toggle) {
    if (toggle.checked !== isEnabled) {
      toggle.checked = isEnabled;
    }
    if (!('switch' in HTMLInputElement.prototype)) {
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-checked', String(isEnabled));
    }
  }

  if (persist) {
    try {
      localStorage.setItem(MOVING_GRADIENT_STORAGE_KEY, String(isEnabled));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
}

function setupMovingGradientToggle() {
  const toggle = document.getElementById('moving-gradient-toggle');
  let initialEnabled = false;

  try {
    initialEnabled = localStorage.getItem(MOVING_GRADIENT_STORAGE_KEY) === 'true';
  } catch {
    // Ignore storage read errors
  }

  applyMovingGradient(initialEnabled, { persist: false });

  if (toggle) {
    toggle.addEventListener('change', (event) => {
      applyMovingGradient(event.target.checked);
    });
  }
}

function setupStickyHeaderFallback() {
  const shell = document.querySelector('.site-header-shell');
  const sentinel = document.querySelector('.header-sentinel');
  if (!shell || !sentinel) return;

  if (window.CSS?.supports?.('container-type: scroll-state')) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      shell.classList.toggle('is-stuck', !entry.isIntersecting);
    },
    { threshold: [0] }
  );
  observer.observe(sentinel);
}

function setupIntensityControls(onScaleChange) {
  const scaleReadout = document.getElementById('motion-scale-value');
  document.querySelectorAll('input[name="parallax-intensity"]').forEach((radio) => {
    radio.addEventListener('change', (event) => {
      if (!event.target.checked) return;
      state.scale = Number(event.target.value) || 1;
      document.documentElement.style.setProperty('--parallax-scale', String(state.scale));
      if (scaleReadout) {
        scaleReadout.textContent = `${state.scale.toFixed(1)}x`;
      }
      onScaleChange?.();
    });
  });
}

function setupScrollTelemetryAndFallback() {
  const depthReadout = document.getElementById('scroll-depth-value');
  const driverReadout = document.getElementById('timeline-driver-value');
  const progressBar = document.getElementById('scroll-progress');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const supportsViewTimeline =
    window.CSS?.supports?.('(animation-timeline: view()) and (animation-range: entry)') ?? false;
  const supportsScrollTimeline = window.CSS?.supports?.('animation-timeline', 'scroll()') ?? false;

  const useFallbackMotion = !supportsViewTimeline && !reducedMotion.matches;
  const useFallbackProgress = !supportsScrollTimeline && !reducedMotion.matches;

  if (driverReadout) {
    if (reducedMotion.matches) {
      driverReadout.textContent = 'Reduced motion';
    } else if (supportsViewTimeline) {
      driverReadout.textContent = 'CSS view-timeline';
    } else {
      driverReadout.textContent = 'IntersectionObserver fallback';
    }
  }

  const horizonStage = document.getElementById('horizon');
  const horizonLayers = Array.from(document.querySelectorAll('#horizon .p-layer'));
  const horizonTravels = {
    'layer-sky': -30,
    'layer-far': -70,
    'layer-title': 80,
    'layer-mid': -130,
    'layer-near': -200,
  };

  const depthStage = document.querySelector('.depth-stage');
  const depthCards = Array.from(document.querySelectorAll('.depth-card'));
  const ribbonStage = document.querySelector('.ribbon-stage');
  const ribbonLeft = document.querySelector('.ribbon-track-left');
  const ribbonRight = document.querySelector('.ribbon-track-right');

  const activeStages = new Set();
  if (useFallbackMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            activeStages.add(entry.target);
          } else {
            activeStages.delete(entry.target);
          }
        });
      },
      { threshold: 0 }
    );
    [horizonStage, depthStage, ribbonStage].forEach((el) => {
      if (el) observer.observe(el);
    });
  }

  let rafPending = false;

  function stageProgress(el) {
    const rect = el.getBoundingClientRect();
    const total = rect.height + window.innerHeight;
    if (total <= 0) return 0;
    return Math.min(1, Math.max(0, (window.innerHeight - rect.top) / total));
  }

  function updateOnScroll() {
    rafPending = false;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const docRatio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;

    if (depthReadout) {
      depthReadout.textContent = `${Math.round(docRatio * 100)}%`;
    }

    if (useFallbackProgress && progressBar) {
      progressBar.style.transform = `scaleX(${docRatio})`;
    }

    if (!useFallbackMotion) return;

    if (horizonStage && activeStages.has(horizonStage)) {
      const rect = horizonStage.getBoundingClientRect();
      const exitProgress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      horizonLayers.forEach((layer) => {
        const key = Array.from(layer.classList).find((cls) => cls in horizonTravels);
        const travel = key ? horizonTravels[key] : 0;
        layer.style.transform = `translate3d(0, ${travel * state.scale * exitProgress}px, 0)`;
      });
    }

    if (depthStage && activeStages.has(depthStage)) {
      const p = stageProgress(depthStage);
      const desktop = window.innerWidth > 900;
      depthCards.forEach((card) => {
        if (!desktop) {
          card.style.transform = '';
          return;
        }
        const speed = card.dataset.speed;
        const range = speed === 'slow' ? [-36, 36] : speed === 'fast' ? [72, -72] : [0, 0];
        const y = (range[0] + (range[1] - range[0]) * p) * state.scale;
        card.style.transform = `translate3d(0, ${y}px, 0)`;
      });
    }

    if (ribbonStage && activeStages.has(ribbonStage)) {
      const p = stageProgress(ribbonStage);
      const maxPct = window.innerWidth <= 900 ? 3 : 6;
      const shift = (-maxPct + maxPct * 2 * p) * state.scale;
      if (ribbonLeft) ribbonLeft.style.transform = `translate3d(${shift}%, 0, 0)`;
      if (ribbonRight) ribbonRight.style.transform = `translate3d(${-shift}%, 0, 0)`;
    }
  }

  function scheduleUpdate() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(updateOnScroll);
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  updateOnScroll();

  return scheduleUpdate;
}

function setupPointerParallax() {
  const stage = document.getElementById('horizon');
  if (!stage) return;

  const finePointer = window.matchMedia('(pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!finePointer.matches || reducedMotion.matches) return;

  const layers = Array.from(stage.querySelectorAll('.p-layer'));
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let rafId = 0;

  function tick() {
    currentX += (targetX - currentX) * 0.12;
    currentY += (targetY - currentY) * 0.12;

    layers.forEach((layer) => {
      const inner = layer.querySelector('.p-layer-inner');
      if (!inner) return;
      const depth = Number(layer.dataset.depth) || 0;
      const px = currentX * 14 * depth * state.scale;
      const py = currentY * 9 * depth * state.scale;
      inner.style.setProperty('--px', `${px.toFixed(2)}px`);
      inner.style.setProperty('--py', `${py.toFixed(2)}px`);
    });

    if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function ensureTick() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  stage.addEventListener('pointermove', (event) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    ensureTick();
  });

  stage.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
    ensureTick();
  });
}

setupPalettePicker();
setupMovingGradientToggle();
setupStickyHeaderFallback();
const scheduleMotionUpdate = setupScrollTelemetryAndFallback();
setupIntensityControls(scheduleMotionUpdate);
setupPointerParallax();
