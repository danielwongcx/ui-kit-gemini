import {
  CARD_OPTICS,
  GLISSE_BEZEL_OPTICS,
  ensureGlassStyles,
  getGlassEngine,
  invalidateAllGlass,
  mountGlassActionButton,
  mountGlassBadge,
  mountGlassCard,
  mountGlassCheckbox,
  mountGlassLayer,
  mountGlassSlideToConfirm,
  mountGlassSlider,
  mountGlassSwitch,
  mountGlassTabs,
  setGlassTempo,
} from './liquid-glass/kit.js';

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

// 4-stop wave ramps [deep, vivid, light, pale] for sweepPage
const SWEEP_RAMPS = {
  atmospheric: ['#1e3a8a', '#7e22ce', '#c084fc', '#fce7f3'],
  'liquid-studio': ['#0b3fb8', '#0a6cff', '#5aa9ff', '#d6e9ff'],
  'mint-breeze': ['#0b523f', '#0e8f6e', '#3ed3a4', '#d5f8e5'],
  'ocean-depths': ['#041c33', '#0d7f7b', '#36d9c6', '#d7f9ee'],
  emerald: ['#064e3b', '#059669', '#34d399', '#d1fae5'],
  amber: ['#7c2d12', '#d97706', '#fbbf24', '#fef3c7'],
  glacier: ['#0c4a6e', '#0284c7', '#38bdf8', '#e0f2fe'],
  crimson: ['#881337', '#e11d48', '#fb7185', '#ffe4e6'],
};

const LIGHT_PALETTES = new Set(['mint-breeze', 'liquid-studio']);

const state = {
  paletteId: 'atmospheric',
  stageMode: 'palette',
  mirror: false,
};

function activeSweepColors() {
  return SWEEP_RAMPS[state.paletteId] || SWEEP_RAMPS['liquid-studio'];
}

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
  const root = document.documentElement;
  root.setAttribute('data-palette-switching', 'true');
  state.paletteId = validId;
  root.dataset.palette = validId;
  root.dataset.theme = LIGHT_PALETTES.has(validId) ? 'light' : 'dark';

  const select = document.getElementById('palette-select');
  if (select && select.value !== validId) {
    select.value = validId;
  }

  updateFavicon(PALETTE_STOPS[validId]);

  requestAnimationFrame(() => {
    root.removeAttribute('data-palette-switching');
    invalidateAllGlass();
  });

  if (persist) {
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, validId);
    } catch {
      // Ignore storage errors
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
    if (toggle.checked !== isEnabled) toggle.checked = isEnabled;
    if (!('switch' in HTMLInputElement.prototype)) {
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-checked', String(isEnabled));
    }
  }

  if (persist) {
    try {
      localStorage.setItem(MOVING_GRADIENT_STORAGE_KEY, String(isEnabled));
    } catch {
      // Ignore storage errors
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
    { threshold: [0] },
  );
  observer.observe(sentinel);
}

// ── Copy button & Invoker Commands + Popover polyfill ────────────────────────

const copyTimers = new WeakMap();
let lastCopyAnnouncement = '';

function reportCopy(button, ok) {
  const tip = button.nextElementSibling;
  if (!tip) return;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');

  let message = ok ? 'Copied' : 'Copy failed';
  if (message === lastCopyAnnouncement) message += '\u00A0';
  lastCopyAnnouncement = message;

  tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => {
    tip.textContent = message;
  });

  copyTimers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      tip.textContent = '';
    }, 2000),
  );
}

function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

async function copyTargetText(button, target) {
  const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else if (!legacyCopy(text)) {
      throw new Error('Copy unavailable');
    }
    reportCopy(button, true);
  } catch {
    reportCopy(button, legacyCopy(text));
  }
}

function setupPlatformCommands() {
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  document.addEventListener(
    'command',
    (event) => {
      if (event.command === '--copy' && event.target && event.source) {
        copyTargetText(event.source, event.target);
      }
    },
    true,
  );

  if (!('CommandEvent' in window) || !('commandForElement' in HTMLButtonElement.prototype)) {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button[command][commandfor]');
      if (!button) return;
      const command = button.getAttribute('command');
      const target = document.getElementById(button.getAttribute('commandfor'));
      if (!target) return;

      if (command === '--copy') {
        copyTargetText(button, target);
      } else if (command === 'show-modal' && target instanceof HTMLDialogElement && !target.open) {
        target.showModal();
      } else if (command === 'close' && target instanceof HTMLDialogElement && target.open) {
        target.close();
      } else if (command === 'toggle-popover') {
        target.togglePopover?.();
      } else if (command === 'show-popover') {
        target.showPopover?.();
      } else if (command === 'hide-popover') {
        target.hidePopover?.();
      }
    });
  }
}

// ── Studio controls & WebGL2 components ──────────────────────────────────────

function setStageMode(mode) {
  const main = document.getElementById('lg-studio-root');
  if (!main) return;
  const valid = mode === 'light' || mode === 'dark' ? mode : 'palette';
  state.stageMode = valid;
  main.dataset.stageMode = valid;

  if (valid === 'palette') {
    delete main.dataset.theme;
  } else {
    main.dataset.theme = valid;
  }

  const radio = document.querySelector(`input[name="stage-mode"][value="${valid}"]`);
  if (radio && !radio.checked) radio.checked = true;

  requestAnimationFrame(() => invalidateAllGlass());
}

function setupStudioToolbar() {
  document.querySelectorAll('input[name="stage-mode"]').forEach((radio) => {
    radio.addEventListener('change', (event) => {
      if (event.target.checked) setStageMode(event.target.value);
    });
  });

  document.querySelectorAll('input[name="glass-tempo"]').forEach((radio) => {
    radio.addEventListener('change', (event) => {
      if (event.target.checked) {
        setGlassTempo(event.target.value === 'quick' ? 'quick' : 'default');
      }
    });
  });
}

function initEngineStatus() {
  const pill = document.getElementById('lg-engine-status');
  if (!pill) return;
  const engine = getGlassEngine();
  if (engine) {
    pill.textContent = 'WebGL2 Active';
    delete pill.dataset.fallback;
  } else {
    pill.textContent = 'CSS Fallback';
    pill.dataset.fallback = 'true';
  }
}

function setupHeroSlide() {
  const host = document.getElementById('hero-slide-confirm');
  const statusEl = document.getElementById('hero-sweep-status');
  if (!host) return null;

  const modeOrder = ['palette', 'light', 'dark'];
  const modeLabel = { palette: 'Palette', light: 'Light Studio', dark: 'Dark Studio' };

  return mountGlassSlideToConfirm(host, {
    label: 'Slide to turn the page',
    pendingLabel: 'Sweeping',
    successLabel: 'Turned',
    resetAfter: 2100,
    mirror: state.mirror,
    sweep: {
      from: 'right',
      get colors() {
        return activeSweepColors();
      },
      change() {
        const idx = modeOrder.indexOf(state.stageMode);
        const nextMode = modeOrder[(idx + 1) % modeOrder.length];
        setStageMode(nextMode);
        if (statusEl) {
          statusEl.textContent = `Switched stage backdrop to ${modeLabel[nextMode]} behind the distortion wave`;
        }
      },
    },
    onConfirm() {
      return new Promise((resolve) => setTimeout(resolve, 420));
    },
  });
}

function setupButtonsAndGroups() {
  const btnStatus = document.getElementById('button-press-status');
  const groupStatus = document.getElementById('group-status');

  document.querySelectorAll('[data-glass-btn]').forEach((btn) => {
    const material = btn.dataset.glassBtn === 'tinted' ? 'tinted' : 'clear';
    mountGlassLayer(btn, {
      material,
      tint: material === 'clear' ? 0.56 : 0.6,
      backdrop: '#buttons-stage',
      swell: true,
      pull: true,
    });
    btn.addEventListener('click', () => {
      if (btnStatus) {
        btnStatus.textContent = `Pressed "${btn.textContent.trim()}" (${material} WebGL2 glass)`;
      }
    });
  });

  const deployBtn = document.getElementById('deploy-action-btn');
  const resetBtn = document.getElementById('deploy-reset-btn');
  if (deployBtn) {
    const actionHandle = mountGlassActionButton(deployBtn, {
      label: 'Deploy to production',
      pendingLabel: 'Deploying',
      successLabel: 'Deployed',
      material: 'tinted',
      size: 'lg',
      backdrop: '#action-stage',
      sweep: {
        from: 'center',
        get colors() {
          return activeSweepColors();
        },
        change() {
          if (groupStatus) {
            groupStatus.textContent = 'Deployment finished · centered radial distortion wave completed';
          }
        },
      },
      onAction() {
        if (groupStatus) groupStatus.textContent = 'Merging droplet and running async deployment…';
        return new Promise((resolve) => setTimeout(resolve, 1100));
      },
    });
    resetBtn?.addEventListener('click', () => {
      actionHandle.reset();
      if (groupStatus) groupStatus.textContent = 'Reset droplet · ready for another deployment';
    });
  }

  const setupToolbarGroup = (el, material) => {
    if (!el) return;
    mountGlassLayer(el, {
      material,
      tint: 0.58,
      backdrop: '#action-stage',
      swell: true,
      pull: true,
    });
    const items = [...el.querySelectorAll('.lg-group-item')];
    items.forEach((item, idx) => {
      item.tabIndex = idx === 0 ? 0 : -1;
      item.addEventListener('click', () => {
        if (groupStatus) {
          groupStatus.textContent = `Selected "${item.dataset.action}" from ${material} shared glass group`;
        }
      });
      item.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const next = items[(idx + delta + items.length) % items.length];
        items.forEach((b) => (b.tabIndex = b === next ? 0 : -1));
        next.focus();
      });
    });
  };

  setupToolbarGroup(document.getElementById('group-clear'), 'clear');
  setupToolbarGroup(document.getElementById('group-tinted'), 'tinted');
}

function setupTabsAndBadges() {
  const tabsRoot = document.getElementById('lg-tabs');
  const figureEl = document.getElementById('tabs-distance-value');
  const captionEl = document.getElementById('tabs-distance-caption');
  const distances = { day: 8.4, week: 52.1, month: 214, year: 2480 };
  let displayed = distances.week;
  let animRaf = 0;

  const animateNumber = (target) => {
    cancelAnimationFrame(animRaf);
    const start = displayed;
    const t0 = performance.now();
    const duration = 360;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      displayed = start + (target - start) * eased;
      if (figureEl) {
        figureEl.textContent =
          target >= 100
            ? Math.round(displayed).toLocaleString('en-US')
            : displayed.toFixed(1);
      }
      if (p < 1) animRaf = requestAnimationFrame(step);
      else displayed = target;
    };
    animRaf = requestAnimationFrame(step);
  };

  if (tabsRoot) {
    mountGlassTabs(tabsRoot, {
      value: 'week',
      onValueChange(next) {
        const val = distances[next] ?? 52.1;
        animateNumber(val);
        if (captionEl) captionEl.textContent = `Distance this ${next}`;
      },
    });
  }

  document.querySelectorAll('[data-glass-badge]').forEach((badge) => {
    mountGlassBadge(badge, {
      text: badge.dataset.glassBadge || badge.textContent.trim(),
      backdrop: '#badges-stage',
      tint: 0.82,
    });
  });
}

function setupControls(heroSlide) {
  const outVol = document.getElementById('out-volume');
  const outExp = document.getElementById('out-exposure');
  const outVib = document.getElementById('out-vibrance');

  const volSlider = mountGlassSlider(document.getElementById('ctrl-volume'), {
    label: 'Volume',
    value: 68,
    min: 0,
    max: 100,
    step: 1,
    color: '#3291ff',
    onChange(v) {
      if (outVol) outVol.textContent = `${v}%`;
    },
  });

  mountGlassSlider(document.getElementById('ctrl-exposure'), {
    label: 'Exposure',
    value: 18,
    min: -50,
    max: 50,
    step: 1,
    color: '#f59e0b',
    onChange(v) {
      if (outExp) outExp.textContent = v > 0 ? `+${v}` : String(v);
    },
  });

  mountGlassSlider(document.getElementById('ctrl-vibrance'), {
    label: 'Vibrance',
    value: 82,
    min: 0,
    max: 100,
    step: 1,
    color: '#10b981',
    onChange(v) {
      if (outVib) outVib.textContent = `${v}%`;
    },
  });

  mountGlassSwitch(document.getElementById('sw-spatial'), {
    checked: true,
    size: 'md',
    onChange(checked) {
      volSlider.setValue(checked ? 68 : 32);
      if (outVol) outVol.textContent = checked ? '68%' : '32%';
    },
  });

  mountGlassSwitch(document.getElementById('sw-haptic'), {
    checked: true,
    size: 'md',
    color: '#10b981',
  });

  mountGlassSwitch(document.getElementById('sw-mirror'), {
    checked: false,
    size: 'md',
    color: '#f59e0b',
    onChange(checked) {
      state.mirror = checked;
      heroSlide?.setMirror(checked);
    },
  });

  mountGlassCheckbox(document.getElementById('cb-refract'), {
    checked: true,
    size: 'md',
    shape: 'rounded',
  });

  mountGlassCheckbox(document.getElementById('cb-dispersion'), {
    checked: true,
    size: 'md',
    shape: 'rounded',
    color: '#8b5cf6',
  });

  mountGlassCheckbox(document.getElementById('cb-circle'), {
    checked: true,
    size: 'md',
    shape: 'circle',
    color: '#ec4899',
  });
}

function setupWidgetsAndTuner() {
  document.querySelectorAll('[data-widget-card]').forEach((card) => {
    const isLive = card.dataset.widgetCard === 'live';
    mountGlassCard(card, {
      backdrop: '#widgets-stage',
      live: isLive,
    });
  });

  const tunerCardEl = document.getElementById('tuner-card');
  const tunerCardTitle = document.getElementById('tuner-card-title');
  const tunerLensEl = document.getElementById('tuner-lens');
  const tunerStageEl = document.getElementById('tuner-stage');
  const codeEl = document.getElementById('tuner-code');

  const PRESETS = {
    card: {
      name: 'Card (Radial)',
      bendMode: 'radial',
      refraction: 1.0,
      blur: 3,
      tint: 0.62,
      dispersion: 0.12,
      saturation: 1.5,
      rim: 1.0,
    },
    edge: {
      name: 'Button (Edge)',
      bendMode: 'edge',
      refraction: 1.15,
      blur: 0,
      tint: 0.36,
      dispersion: 0.24,
      saturation: 1.25,
      rim: 1.35,
    },
    glisse: {
      name: 'Glisse Bezel',
      bendMode: 'bezel',
      refraction: 2.0,
      blur: 6,
      tint: 0.6,
      dispersion: 0.6,
      saturation: 1.5,
      rim: 1.0,
    },
    clear: {
      name: 'Crystal Clear',
      bendMode: 'bezel',
      refraction: 2.35,
      blur: 0,
      tint: 0.12,
      dispersion: 0.52,
      saturation: 1.35,
      rim: 1.2,
    },
  };

  const tunerState = { ...PRESETS.card };

  const cardHandle = mountGlassCard(tunerCardEl, {
    backdrop: '#tuner-stage',
    tint: tunerState.tint,
    blur: tunerState.blur,
    optics: {
      ...CARD_OPTICS,
      bendMode: tunerState.bendMode,
      refraction: tunerState.refraction,
      dispersion: tunerState.dispersion,
      saturation: tunerState.saturation,
      rim: tunerState.rim,
    },
  });

  if (tunerLensEl && tunerStageEl) {
    mountGlassLayer(tunerLensEl, {
      material: 'clear',
      backdrop: '#tuner-stage',
      slack: { x: 260, y: 160 },
      swell: false,
      pull: false,
      button: false,
      tint: 0.08,
      blur: 0,
      optics: {
        ...GLISSE_BEZEL_OPTICS,
        bendMode: 'bezel',
        bendDepth: 0.88,
        refraction: 2.15,
        zoom: 1.24,
        dispersion: 0.55,
        saturation: 1.4,
        borderColor: '#ffffff',
        borderAlpha: 0.42,
        borderWidth: 1,
        rimShine: 0.35,
        dark: {
          tintColor: '#282828',
          tint: 0.1,
          borderColor: '#ffffff',
          borderAlpha: 0.32,
          rimShine: 0.22,
        },
      },
    });

    let drag = null;
    let lx = 26;
    let ly = 26;
    const placeLens = (x, y) => {
      const maxX = Math.max(0, tunerStageEl.clientWidth - tunerLensEl.offsetWidth - 8);
      const maxY = Math.max(0, tunerStageEl.clientHeight - tunerLensEl.offsetHeight - 8);
      lx = Math.max(8, Math.min(maxX, x));
      ly = Math.max(8, Math.min(maxY, y));
      tunerLensEl.style.left = `${lx}px`;
      tunerLensEl.style.top = `${ly}px`;
      tunerLensEl.dispatchEvent(new Event('glass-measure'));
    };

    tunerLensEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      try {
        tunerLensEl.setPointerCapture(e.pointerId);
      } catch {}
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, origX: lx, origY: ly };
    });
    tunerLensEl.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      placeLens(drag.origX + (e.clientX - drag.startX), drag.origY + (e.clientY - drag.startY));
    });
    const endDrag = (e) => {
      if (drag && e.pointerId === drag.id) drag = null;
    };
    tunerLensEl.addEventListener('pointerup', endDrag);
    tunerLensEl.addEventListener('pointercancel', endDrag);
    tunerLensEl.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 24 : 10;
      if (e.key === 'ArrowRight') placeLens(lx + step, ly);
      else if (e.key === 'ArrowLeft') placeLens(lx - step, ly);
      else if (e.key === 'ArrowDown') placeLens(lx, ly + step);
      else if (e.key === 'ArrowUp') placeLens(lx, ly - step);
      else return;
      e.preventDefault();
    });
  }

  const bendSelect = document.getElementById('opt-bend-mode');
  const rangeRefraction = document.getElementById('opt-refraction');
  const rangeBlur = document.getElementById('opt-blur');
  const rangeTint = document.getElementById('opt-tint');
  const rangeDispersion = document.getElementById('opt-dispersion');
  const rangeSaturation = document.getElementById('opt-saturation');
  const rangeRim = document.getElementById('opt-rim');

  const outRefraction = document.getElementById('out-opt-refraction');
  const outBlur = document.getElementById('out-opt-blur');
  const outTint = document.getElementById('out-opt-tint');
  const outDispersion = document.getElementById('out-opt-dispersion');
  const outSaturation = document.getElementById('out-opt-saturation');
  const outRim = document.getElementById('out-opt-rim');

  const syncTuner = (labelOverride) => {
    if (bendSelect) bendSelect.value = tunerState.bendMode;
    if (rangeRefraction) rangeRefraction.value = String(tunerState.refraction);
    if (rangeBlur) rangeBlur.value = String(tunerState.blur);
    if (rangeTint) rangeTint.value = String(tunerState.tint);
    if (rangeDispersion) rangeDispersion.value = String(tunerState.dispersion);
    if (rangeSaturation) rangeSaturation.value = String(tunerState.saturation);
    if (rangeRim) rangeRim.value = String(tunerState.rim);

    if (outRefraction) outRefraction.textContent = tunerState.refraction.toFixed(2);
    if (outBlur) outBlur.textContent = `${tunerState.blur}px`;
    if (outTint) outTint.textContent = `${Math.round(tunerState.tint * 100)}%`;
    if (outDispersion) outDispersion.textContent = tunerState.dispersion.toFixed(2);
    if (outSaturation) outSaturation.textContent = tunerState.saturation.toFixed(2);
    if (outRim) outRim.textContent = tunerState.rim.toFixed(2);

    if (tunerCardTitle) tunerCardTitle.textContent = labelOverride || `Custom (${tunerState.bendMode})`;

    const isBezel = tunerState.bendMode === 'bezel';
    const isEdge = tunerState.bendMode === 'edge';
    cardHandle.update({
      tint: tunerState.tint,
      blur: tunerState.blur,
      optics: {
        ...CARD_OPTICS,
        bendMode: tunerState.bendMode,
        bendDepth: isBezel ? 0.41 : isEdge ? 1 : 0.7,
        refraction: tunerState.refraction,
        dispersion: tunerState.dispersion,
        saturation: tunerState.saturation,
        rim: tunerState.rim,
        light: isEdge ? 0.8 : 0,
        rimShine: isBezel ? 0.3 : 0,
        borderAlpha: isBezel ? 0.08 : 0,
        borderWidth: isBezel ? 0.5 : 0.95,
      },
    });

    if (codeEl) {
      codeEl.textContent = `bendMode: '${tunerState.bendMode}', refraction: ${tunerState.refraction.toFixed(2)}, blur: ${tunerState.blur}, tint: ${tunerState.tint.toFixed(2)}, dispersion: ${tunerState.dispersion.toFixed(2)}, saturation: ${tunerState.saturation.toFixed(2)}`;
    }
  };

  const presetBtns = [...document.querySelectorAll('.lg-preset-btn')];
  const applyPreset = (key) => {
    const p = PRESETS[key];
    if (!p) return;
    Object.assign(tunerState, p);
    presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === key));
    syncTuner(p.name);
  };

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
  });

  const markCustom = () => presetBtns.forEach((b) => b.classList.remove('is-active'));

  bendSelect?.addEventListener('change', () => {
    tunerState.bendMode = bendSelect.value;
    markCustom();
    syncTuner();
  });
  rangeRefraction?.addEventListener('input', () => {
    tunerState.refraction = Number(rangeRefraction.value);
    markCustom();
    syncTuner();
  });
  rangeBlur?.addEventListener('input', () => {
    tunerState.blur = Number(rangeBlur.value);
    markCustom();
    syncTuner();
  });
  rangeTint?.addEventListener('input', () => {
    tunerState.tint = Number(rangeTint.value);
    markCustom();
    syncTuner();
  });
  rangeDispersion?.addEventListener('input', () => {
    tunerState.dispersion = Number(rangeDispersion.value);
    markCustom();
    syncTuner();
  });
  rangeSaturation?.addEventListener('input', () => {
    tunerState.saturation = Number(rangeSaturation.value);
    markCustom();
    syncTuner();
  });
  rangeRim?.addEventListener('input', () => {
    tunerState.rim = Number(rangeRim.value);
    markCustom();
    syncTuner();
  });

  syncTuner(PRESETS.card.name);
  return { applyPreset };
}

function setupOverlaysAndToasts(tunerApi) {
  const overlayStatus = document.getElementById('overlay-status');
  const dialog = document.getElementById('lg-alert-dialog');
  const dialogSurface = document.getElementById('lg-dialog-surface');
  const dialogConfirm = document.getElementById('lg-dialog-confirm-btn');
  const popover = document.getElementById('lg-quick-popover');
  const popoverSurface = document.getElementById('lg-popover-surface');
  const popoverGlisseBtn = document.getElementById('popover-apply-glisse');

  if (dialog && dialogSurface) {
    const dialogLayer = mountGlassLayer(dialogSurface, {
      material: 'clear',
      blur: 14,
      tint: 0.72,
      swell: false,
      pull: false,
      button: false,
      optics: { ...CARD_OPTICS, dispersion: 0.16, refraction: 1.2 },
    });

    new MutationObserver(() => {
      if (dialog.open) {
        requestAnimationFrame(() => dialogLayer.invalidate());
      }
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });

    dialogConfirm?.addEventListener('click', () => {
      tunerApi?.applyPreset('card');
      dialog.close();
      if (overlayStatus) overlayStatus.textContent = 'Optics Tuner reset to Card (Radial) preset';
    });
  }

  if (popover && popoverSurface) {
    const popLayer = mountGlassLayer(popoverSurface, {
      material: 'clear',
      blur: 10,
      tint: 0.74,
      swell: false,
      pull: false,
      button: false,
      optics: { ...CARD_OPTICS, dispersion: 0.14 },
    });
    popover.addEventListener('toggle', (event) => {
      if (event.newState === 'open') {
        requestAnimationFrame(() => popLayer.invalidate());
      }
    });
    popoverGlisseBtn?.addEventListener('click', () => {
      tunerApi?.applyPreset('glisse');
      popover.hidePopover?.();
      if (overlayStatus) overlayStatus.textContent = 'Applied Glisse Bezel preset from GlassPopover';
    });
  }

  document.querySelectorAll('.lg-accordion-item').forEach((details) => {
    const layer = mountGlassLayer(details, {
      material: 'clear',
      blur: 6,
      tint: 0.58,
      slack: { y: 140 },
      swell: false,
      pull: false,
      button: false,
      optics: { ...CARD_OPTICS, borderAlpha: 0.12 },
    });
    details.addEventListener('toggle', () => {
      details.dispatchEvent(new Event('glass-measure'));
      layer.invalidate();
    });
  });

  const toaster = document.getElementById('lg-toaster');
  const TOAST_MESSAGES = {
    success: { title: 'Optics compiled', desc: 'Shared WebGL2 shader frame ready in 1.2 ms' },
    info: { title: 'Refraction snapshot', desc: 'DOM subtree cached with mipmap blur levels' },
    warning: { title: 'High dispersion', desc: 'RGB channel split exceeds 0.50 on bezel rim' },
    undo: { title: 'Preset updated', desc: 'Switched surface to Crystal Clear', undo: true },
  };

  const spawnToast = (kind) => {
    if (!toaster) return;
    const spec = TOAST_MESSAGES[kind] || TOAST_MESSAGES.info;
    const toastEl = document.createElement('div');
    toastEl.className = 'lg-toast';
    toastEl.innerHTML = `
      <div class="lg-toast-body">
        <p class="lg-toast-title">${spec.title}</p>
        <p class="lg-toast-desc">${spec.desc}</p>
      </div>
      <div class="lg-toast-actions">
        ${spec.undo ? '<button type="button" class="lg-toast-btn" data-toast-undo>Undo</button>' : ''}
        <button type="button" class="lg-toast-btn" data-toast-close aria-label="Dismiss notification">Close</button>
      </div>
    `;
    toaster.prepend(toastEl);

    const toastLayer = mountGlassLayer(toastEl, {
      material: 'clear',
      blur: 10,
      tint: 0.72,
      swell: false,
      pull: false,
      button: false,
      optics: { ...CARD_OPTICS, dispersion: 0.14 },
    });

    const dismiss = () => {
      clearTimeout(timer);
      toastLayer.destroy();
      toastEl.remove();
    };
    const timer = window.setTimeout(dismiss, 4500);

    toastEl.querySelector('[data-toast-close]')?.addEventListener('click', dismiss);
    toastEl.querySelector('[data-toast-undo]')?.addEventListener('click', () => {
      tunerApi?.applyPreset('card');
      if (overlayStatus) overlayStatus.textContent = 'Undid toast action · restored Card (Radial)';
      dismiss();
    });

    while (toaster.children.length > 3) {
      toaster.lastElementChild?.querySelector('[data-toast-close]')?.click();
    }
  };

  document.querySelectorAll('[data-toast-kind]').forEach((btn) => {
    btn.addEventListener('click', () => spawnToast(btn.dataset.toastKind));
  });
}

ensureGlassStyles();
setupPalettePicker();
setupMovingGradientToggle();
setupStickyHeaderFallback();
setupPlatformCommands();
setupStudioToolbar();
initEngineStatus();
const heroSlide = setupHeroSlide();
setupButtonsAndGroups();
setupTabsAndBadges();
setupControls(heroSlide);
const tunerApi = setupWidgetsAndTuner();
setupOverlaysAndToasts(tunerApi);
