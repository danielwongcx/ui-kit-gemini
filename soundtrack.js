import {
  MOODS,
  MOOD_ORDER,
  REEL_SEGMENTS,
  REEL_DURATION,
  SOUND_SPECS,
  SFX_ORDER,
  SoundtrackEngine,
  formatChordNotes,
  renderWavBlob,
} from './soundtrack-audio.js?v=20261216a';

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

const PALETTE_RAMPS = {
  atmospheric: ['#17204a', '#1f3c94', '#0b72d6', '#2ea6ff', '#a8dcff'],
  'liquid-studio': ['#1d1d1f', '#0f4aa8', '#3291ff', '#8ec5ff', '#f4f5f7'],
  'mint-breeze': ['#0a2d24', '#0e5a46', '#149a76', '#3ed3a4', '#b8f2d6'],
  'ocean-depths': ['#07233d', '#0b4b69', '#0d7f7b', '#36d9c6', '#c2faf2'],
  emerald: ['#092824', '#0f5c52', '#059669', '#22d3ee', '#b8f7ef'],
  amber: ['#321409', '#732b09', '#b45309', '#f59e0b', '#fde68a'],
  glacier: ['#0d1e42', '#173c8a', '#0284c7', '#38bdf8', '#bae6fd'],
  crimson: ['#360b24', '#6d1344', '#9f1239', '#ec4899', '#fbcfe8'],
};

const LIGHT_PALETTES = new Set(['mint-breeze', 'liquid-studio']);

const PRIORITIES = ['None', 'Low', 'Medium', 'High', 'Urgent'];

const TASKS_TEMPLATE = [
  { id: 'new', name: 'Add click sounds', when: 'Now' },
  { id: 'write', name: 'Write the post', when: '9:30' },
  { id: 'record', name: 'Record the demo', when: '11:00' },
  { id: 'mix', name: 'Mix the score', when: '14:00' },
];

const CHECK_SVG =
  '<svg viewBox="0 0 17 17" aria-hidden="true"><path d="M3.5 8.8 7 12.2 13.6 5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const SPEAKER_SVG =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="#fff"/><path d="M13 7a4 4 0 0 1 0 6M15.2 4.8a7 7 0 0 1 0 10.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>';

const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
].map((row) => row.map((v) => (v + 0.5) / 64));

const PERIOD = REEL_DURATION / Math.max(1, Math.floor(REEL_DURATION / 26.6));
const T = {
  newTask: 1.2,
  pop: 1.45,
  remind: 2.9,
  saveEmpty: 4.4,
  slideFrom: 6.0,
  slideTo: 7.3,
  save: 8.6,
  checkWrite: 10.4,
  dragFrom: 12.0,
  dragTo: 12.85,
  drop: 12.95,
  share: 14.6,
  copy: 16.3,
  done: 18.0,
  checkRecord: 19.6,
  rest: 22.2,
  fadeOut: PERIOD - 3.27,
  reset: PERIOD - 2.67,
  fadeIn: PERIOD - 2.07,
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const easeOut = (p) => 1 - (1 - p) ** 3;
const easeIn = (p) => p * p * p;
const back = (p, s = 1.7) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
const sine = (p) => -(Math.cos(Math.PI * p) - 1) / 2;
const press = (t, at, len = 0.16) => (t >= at && t < at + len ? Math.sin((Math.PI * (t - at)) / len) : 0);

function syncRangeVisual(input) {
  if (!input) return;
  input.style.setProperty('--attr-min', input.min || '0');
  input.style.setProperty('--attr-max', input.max || '100');
  input.style.setProperty('--control-value', input.value);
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

let activeRamp = PALETTE_RAMPS.atmospheric;

function applyPalette(paletteId, { persist = true } = {}) {
  const validId = Object.hasOwn(PALETTE_STOPS, paletteId) ? paletteId : 'atmospheric';
  if (persist) {
    document.documentElement.dataset.paletteSwitching = 'true';
  }
  document.documentElement.dataset.palette = validId;
  document.documentElement.dataset.theme = LIGHT_PALETTES.has(validId) ? 'light' : 'dark';
  activeRamp = PALETTE_RAMPS[validId] || PALETTE_RAMPS.atmospheric;

  const select = document.getElementById('palette-select');
  if (select && select.value !== validId) {
    select.value = validId;
  }

  updateFavicon(PALETTE_STOPS[validId]);

  if (persist) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        delete document.documentElement.dataset.paletteSwitching;
      });
    });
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

// Modern Web Guidance Copy Button with Invoker Commands + fallback
const copyTimers = new WeakMap();
let lastCopiedMessage = '';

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
    window.getSelection()?.removeAllRanges();
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

function reportCopyStatus(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let message = ok ? 'Copied' : 'Copy failed';
  if (message === lastCopiedMessage) message += '\u00A0';
  lastCopiedMessage = message;
  if (tip) tip.textContent = '';
  void button.offsetWidth;
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  requestAnimationFrame(() => {
    if (tip) tip.textContent = message;
  });
  copyTimers.set(
    button,
    setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      if (tip) tip.textContent = '';
    }, 2000),
  );
}

async function copyTargetElement(button, target) {
  if (!target) return;
  const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    reportCopyStatus(button, true);
  } catch {
    if (legacyCopy(text)) {
      reportCopyStatus(button, true);
    } else {
      reportCopyStatus(button, false);
    }
  }
}

function setupCopyHandlers() {
  document.addEventListener(
    'command',
    (event) => {
      if (event.command === '--copy') {
        copyTargetElement(event.source, event.target);
      }
    },
    true,
  );
  if (!('CommandEvent' in window)) {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button[command="--copy"]');
      if (!button) return;
      const target = document.getElementById(button.getAttribute('commandfor'));
      if (target) copyTargetElement(button, target);
    });
  }
}

function stamp(t) {
  const safe = Math.max(0, t);
  const mins = Math.floor(safe / 60);
  const secs = (safe % 60).toFixed(2).padStart(5, '0');
  return `${mins}:${secs}`;
}

function initDemoStudio() {
  const engine = new SoundtrackEngine();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const btnPlay = document.getElementById('btn-play-toggle');
  const playLabel = document.getElementById('play-toggle-label');
  const masterVol = document.getElementById('master-volume');
  const modeAuto = document.getElementById('mode-auto');
  const modeInteractive = document.getElementById('mode-interactive');
  const scopeReel = document.getElementById('scope-reel');
  const scopeMood = document.getElementById('scope-mood');

  const sceneFrame = document.getElementById('scene-frame');
  const vizCanvas = document.getElementById('viz-canvas');
  const vctx = vizCanvas.getContext('2d');
  const demoWindow = document.getElementById('demo-window');
  const demoContent = document.getElementById('demo-content');
  const demoList = document.getElementById('demo-list');
  const demoBtnNew = document.getElementById('demo-btn-new');
  const demoRemind = document.getElementById('demo-remind');
  const demoPriority = document.getElementById('demo-priority');
  const demoSliderWrap = document.getElementById('demo-slider-wrap');
  const demoSteps = [...document.querySelectorAll('.demo-steps i')];
  const prioLabel = document.getElementById('prio-label');
  const demoBtnShare = document.getElementById('demo-btn-share');
  const demoBtnSave = document.getElementById('demo-btn-save');
  const demoHint = document.getElementById('demo-hint');
  const demoDim = document.getElementById('demo-dim');
  const demoSheet = document.getElementById('demo-sheet');
  const demoBtnCopy = document.getElementById('demo-btn-copy');
  const demoBtnDone = document.getElementById('demo-btn-done');
  const soundChipsEl = document.getElementById('sound-chips');
  const demoPointer = document.getElementById('demo-pointer');

  const moodReadout = document.getElementById('mood-readout');
  const beatDots = [...document.querySelectorAll('#beat-dots i')];
  const chordGrid = document.getElementById('chord-grid');
  const soundLogEl = document.getElementById('sound-log');
  const cueCounterEl = document.getElementById('cue-counter');
  const foleyGrid = document.getElementById('foley-grid');
  const cuesJsonEl = document.getElementById('cues-json-output');
  const btnLoadDemoCues = document.getElementById('btn-load-demo-cues');
  const btnClearCues = document.getElementById('btn-clear-cues');
  const wavLengthEl = document.getElementById('wav-length');
  const wavLoopEl = document.getElementById('wav-loop');
  const btnExportWav = document.getElementById('btn-export-wav');
  const wavStatusEl = document.getElementById('wav-status');
  const moodsTableBody = document.getElementById('moods-table-body');

  // Ensure switch polyfill attributes when native switch is absent
  [demoRemind, wavLoopEl].forEach((el) => {
    if (el && !('switch' in HTMLInputElement.prototype)) {
      el.setAttribute('role', 'switch');
      el.setAttribute('aria-checked', String(el.checked));
    }
  });

  // Build chord grid
  const chordCells = [];
  for (let i = 0; i < 4; i += 1) {
    const cell = document.createElement('div');
    cell.className = 'chord-cell';
    cell.innerHTML = '<span class="chord-name"></span><span class="chord-notes"></span><span class="chord-progress"></span>';
    chordGrid.append(cell);
    chordCells.push({
      el: cell,
      nameEl: cell.children[0],
      notesEl: cell.children[1],
      barEl: cell.children[2],
    });
  }

  // Build task rows
  const rows = TASKS_TEMPLATE.map((t) => {
    const el = document.createElement('div');
    el.className = 'demo-row';
    el.setAttribute('role', 'listitem');
    el.innerHTML =
      `<button type="button" class="demo-check" aria-pressed="false" aria-label="Toggle task: ${t.name}">` +
      `<span class="demo-check-fill"></span>${CHECK_SVG}</button>` +
      `<span class="demo-row-name">${t.name}<s aria-hidden="true"></s></span>` +
      `<span class="demo-row-when">${t.when}</span>` +
      `<button type="button" class="demo-row-grip" aria-label="Move task to top: ${t.name}">⋮⋮</button>`;
    demoList.append(el);
    return {
      ...t,
      el,
      checkBtn: el.querySelector('.demo-check'),
      fill: el.querySelector('.demo-check-fill'),
      tick: el.querySelector('.demo-check svg'),
      nameEl: el.querySelector('.demo-row-name'),
      strike: el.querySelector('.demo-row-name s'),
      gripBtn: el.querySelector('.demo-row-grip'),
    };
  });

  // Build Foley soundboard
  const foleyButtons = new Map();
  for (const kind of SFX_ORDER) {
    const spec = SOUND_SPECS[kind];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'foley-tile';
    btn.dataset.sfx = kind;
    btn.innerHTML =
      `<span class="foley-name">${spec.label}</span>` +
      `<span class="foley-role">${spec.use}</span>` +
      `<span class="foley-spec">${spec.desc}</span>`;
    foleyGrid.append(btn);
    foleyButtons.set(kind, btn);
  }

  // Populate moods table
  for (const moodId of MOOD_ORDER) {
    const m = MOODS[moodId];
    const tr = document.createElement('tr');
    const barLabel = m.bars > 1 ? ' (2 bars each)' : '';
    const patternDesc = m.drums === 'none' ? 'No drums, sparse plucks' : `${m.drums} drums, ${m.bass} bass`;
    tr.innerHTML =
      `<th scope="row">${m.name}</th>` +
      `<td>${m.bpm} BPM</td>` +
      `<td>${m.key}</td>` +
      `<td>${m.chords.join(' → ')}${barLabel}</td>` +
      `<td>${patternDesc}</td>`;
    moodsTableBody.append(tr);
  }

  // Geometry measurement inside #scene-frame
  let frameW = 560;
  let frameH = 556;
  let rowStepPx = 56;
  let rowHeightPx = 50;
  let P = null;
  let autoSchedule = { events: [], moves: [], presses: [] };

  const knobAt = (t) => 3 * sine(prog(t, T.slideFrom + 0.12, T.slideTo));

  function computeTickTimes() {
    const out = [];
    let last = 0;
    for (let t = T.slideFrom; t <= T.slideTo + 0.05; t += 0.001) {
      const step = Math.round(knobAt(t));
      if (step !== last) {
        out.push(+t.toFixed(3));
        last = step;
      }
    }
    return out;
  }
  const TICK_TIMES = computeTickTimes();

  function dragY(t) {
    return lerp(3 * rowStepPx, 0, easeInOut(prog(t, T.dragFrom + 0.15, T.dragTo)));
  }

  function autoRowTop(id, t) {
    const liveT = t >= T.reset ? 0 : t;
    const base = { new: 0, write: 1, record: 2, mix: 3 }[id];
    if (liveT < T.pop) {
      if (id === 'new') return 0;
      return (base - 1) * rowStepPx;
    }
    if (liveT < T.dragFrom) {
      if (id === 'new') return 0;
      return lerp((base - 1) * rowStepPx, base * rowStepPx, easeOut(prog(liveT, T.newTask + 0.1, T.pop + 0.15)));
    }
    if (id === 'mix') return dragY(liveT);
    const c = dragY(liveT) + rowHeightPx / 2;
    const mid = base * rowStepPx + rowHeightPx / 2;
    const s = sine(prog(c, mid + rowHeightPx * 0.55, mid - rowHeightPx * 0.42));
    return lerp(base * rowStepPx, (base + 1) * rowStepPx, liveT >= T.dragTo ? 1 : s);
  }

  function measureTargets() {
    const fRect = sceneFrame.getBoundingClientRect();
    frameW = Math.max(240, fRect.width);
    frameH = Math.max(240, fRect.height);

    const computedRow = parseFloat(getComputedStyle(demoWindow).getPropertyValue('--app-row-step'));
    const computedH = parseFloat(getComputedStyle(demoWindow).getPropertyValue('--app-row-h'));
    if (Number.isFinite(computedRow) && computedRow > 0) rowStepPx = computedRow;
    if (Number.isFinite(computedH) && computedH > 0) rowHeightPx = computedH;

    const at = (el, fx = 0.52, fy = 0.55) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - fRect.left + r.width * fx,
        y: r.top - fRect.top + r.height * fy,
      };
    };

    const prevTransition = demoSheet.style.transition;
    const prevTransform = demoSheet.style.transform;
    demoSheet.style.transition = 'none';
    demoSheet.style.transform = 'translateY(0)';
    const copyPt = at(demoBtnCopy, 0.5, 0.55);
    const donePt = at(demoBtnDone, 0.5, 0.55);
    demoSheet.style.transform = prevTransform;
    demoSheet.style.transition = prevTransition;

    const listRect = demoList.getBoundingClientRect();
    const sliderRect = demoSliderWrap.getBoundingClientRect();
    const rowCheckX = listRect.left - fRect.left + 24;
    const rowDragX = listRect.left - fRect.left + listRect.width * 0.62;
    const listTopY = listRect.top - fRect.top;

    P = {
      rest: { x: frameW - 36, y: frameH - 36 },
      newTask: at(demoBtnNew, 0.5, 0.55),
      toggle: at(demoRemind, 0.4, 0.55),
      save: at(demoBtnSave, 0.5, 0.55),
      share: at(demoBtnShare, 0.5, 0.55),
      copy: copyPt,
      done: donePt,
      sliderX: sliderRect.left - fRect.left + 9,
      sliderW: Math.max(40, sliderRect.width - 18),
      sliderY: sliderRect.top - fRect.top + sliderRect.height / 2,
      rowCheck: (idx) => ({ x: rowCheckX, y: listTopY + idx * rowStepPx + rowHeightPx / 2 }),
      rowPop: { x: listRect.left - fRect.left + listRect.width * 0.45, y: listTopY + rowHeightPx * 0.7 },
      rowGrab: (yOffset) => ({ x: rowDragX, y: listTopY + yOffset + rowHeightPx / 2 }),
    };

    rebuildAutoSchedule();
  }

  function rebuildAutoSchedule() {
    if (!P) return;
    const events = [];
    const moves = [];
    const presses = [];
    let cursor = { ...P.rest };

    const addEvent = (t, type, pt) => events.push({ t, type, x: pt.x, y: pt.y });
    const goTo = (t, to, lead = 0.62) => {
      moves.push({ t0: t - lead, t1: t - 0.06, from: { ...cursor }, to: { ...to } });
      cursor = { ...to };
    };
    const click = (t, to, type, len = 0.16) => {
      goTo(t, to);
      presses.push([t, t + len]);
      addEvent(t, type, to);
    };

    click(T.newTask, P.newTask, 'click');
    addEvent(T.pop, 'pop', P.rowPop);
    click(T.remind, P.toggle, 'toggle');
    click(T.saveEmpty, P.save, 'error');

    const knobPt = (t) => ({ x: P.sliderX + (knobAt(t) / 4) * P.sliderW, y: P.sliderY });
    goTo(T.slideFrom, knobPt(T.slideFrom));
    presses.push([T.slideFrom, T.slideTo + 0.08]);
    moves.push({ t0: T.slideFrom, t1: T.slideTo, path: knobPt });
    for (const tickT of TICK_TIMES) {
      addEvent(tickT, 'tick', knobPt(tickT));
    }
    cursor = knobPt(T.slideTo);

    click(T.save, P.save, 'click');
    click(T.checkWrite, P.rowCheck(1), 'tap');

    const grabPt = (t) => P.rowGrab(dragY(t));
    goTo(T.dragFrom, grabPt(T.dragFrom));
    presses.push([T.dragFrom, T.drop]);
    moves.push({ t0: T.dragFrom, t1: T.dragTo, path: grabPt });
    addEvent(T.drop, 'thud', grabPt(T.dragTo));
    cursor = grabPt(T.dragTo);

    click(T.share, P.share, 'swoosh-up');
    click(T.copy, P.copy, 'chime');
    click(T.done, P.done, 'whoosh');
    click(T.checkRecord, P.rowCheck(3), 'tap');
    goTo(T.rest + 0.8, P.rest, 0.8);

    events.sort((a, b) => a.t - b.t);
    autoSchedule = { events, moves, presses };
  }

  function buildDemoCuesList(fullReel = true) {
    const out = [];
    const limit = fullReel ? REEL_DURATION - 1e-6 : PERIOD - 1e-6;
    const baseEvents = autoSchedule.events.length
      ? autoSchedule.events
      : [
          { t: T.newTask, type: 'click', x: frameW * 0.78, y: frameH * 0.2 },
          { t: T.pop, type: 'pop', x: frameW * 0.45, y: frameH * 0.3 },
          { t: T.remind, type: 'toggle', x: frameW * 0.78, y: frameH * 0.65 },
          { t: T.saveEmpty, type: 'error', x: frameW * 0.78, y: frameH * 0.82 },
        ];
    for (let k = 0; k * PERIOD < limit; k += 1) {
      for (const e of baseEvents) {
        const pan = clamp(((e.x - frameW / 2) / (frameW / 2)) * 0.55, -0.6, 0.6);
        out.push({
          t: +(e.t + k * PERIOD).toFixed(3),
          type: e.type,
          pan: +pan.toFixed(2),
        });
      }
    }
    return out;
  }

  // State management
  let appMode = 'auto'; // 'auto' | 'interactive'
  let songTime = 0;
  let lastFrameNow = performance.now();
  let prevAutoRunTime = -1;
  let interactiveStartTime = null;
  let recordedCues = [];
  let cuesViewMode = 'auto'; // 'auto' | 'interactive' | 'custom'
  let recentLogs = [];
  const activeRipples = [];
  const activeChips = [];

  const interactiveState = {
    hasNewTask: false,
    popPulseAt: -10,
    order: ['write', 'record', 'mix'],
    checked: new Set(),
    remind: false,
    priority: 0,
    sheetOpen: false,
    copiedAt: -10,
    errorAt: -10,
    savedAt: -10,
    draggingId: null,
    dragStartY: 0,
    dragCurrentY: 0,
    dragTargetIdx: 0,
  };

  function renderCuesOutput() {
    let list;
    if (appMode === 'interactive' && cuesViewMode === 'interactive') {
      list = recordedCues;
    } else if (cuesViewMode === 'custom') {
      list = recordedCues;
    } else {
      list = buildDemoCuesList(true);
    }
    cuesJsonEl.textContent = JSON.stringify(list, null, 2);
    cueCounterEl.textContent = `${list.length} ${list.length === 1 ? 'cue' : 'cues'}`;
  }

  function pushSoundEffectEvent(type, { x = frameW / 2, y = frameH / 2, timestamp = 0, playAudio = true, recordCue = false } = {}) {
    const pan = clamp(((x - frameW / 2) / (frameW / 2)) * 0.55, -0.6, 0.6);
    if (playAudio) {
      engine.triggerSfx(type, { pan });
    }
    const now = performance.now();
    activeRipples.push({ bornAt: now, x, y });
    if (activeRipples.length > 14) activeRipples.shift();

    activeChips.push({ bornAt: now, x, y, type });
    if (activeChips.length > 8) activeChips.shift();

    recentLogs.unshift({
      t: timestamp,
      type,
      desc: SOUND_SPECS[type]?.desc || type,
    });
    if (recentLogs.length > 4) recentLogs.length = 4;
    renderSoundLog();

    if (recordCue) {
      if (interactiveStartTime === null) {
        interactiveStartTime = now;
      }
      const relTime = +((now - interactiveStartTime) / 1000).toFixed(3);
      recordedCues.push({ t: relTime, type, pan: +pan.toFixed(2) });
      cuesViewMode = 'interactive';
      renderCuesOutput();
    }
  }

  function renderSoundLog() {
    soundLogEl.innerHTML = '';
    if (!recentLogs.length) {
      const li = document.createElement('li');
      li.className = 'sound-log-item';
      li.innerHTML =
        `<span class="sound-log-time">0:00.00</span>` +
        `<span class="sound-log-desc">Press Play or click any task control</span>` +
        `<span class="sound-log-type">ready</span>`;
      soundLogEl.append(li);
      return;
    }
    for (const item of recentLogs) {
      const li = document.createElement('li');
      li.className = 'sound-log-item';
      li.innerHTML =
        `<time class="sound-log-time">${stamp(item.t)}</time>` +
        `<span class="sound-log-desc">${item.desc}</span>` +
        `<span class="sound-log-type">${item.type}</span>`;
      soundLogEl.append(li);
    }
  }

  function getPointForElement(el) {
    const fRect = sceneFrame.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return {
      x: r.left - fRect.left + r.width / 2,
      y: r.top - fRect.top + r.height / 2,
    };
  }

  function setAppMode(nextMode) {
    if (appMode === nextMode) return;
    appMode = nextMode;
    if (modeAuto) modeAuto.checked = appMode === 'auto';
    if (modeInteractive) modeInteractive.checked = appMode === 'interactive';

    if (appMode === 'interactive') {
      demoPointer.style.opacity = '0';
      demoContent.style.opacity = '1';
      if (!interactiveState.order.includes('new') && !interactiveState.hasNewTask) {
        interactiveState.order = ['write', 'record', 'mix'];
      }
      interactiveStartTime = interactiveStartTime ?? performance.now();
      cuesViewMode = 'interactive';
      renderCuesOutput();
    } else {
      demoPointer.style.opacity = '1';
      prevAutoRunTime = -1;
      cuesViewMode = 'auto';
      renderCuesOutput();
    }
  }

  function ensureInteractiveOnGesture() {
    if (appMode !== 'interactive') {
      interactiveState.hasNewTask = false;
      interactiveState.order = ['write', 'record', 'mix'];
      interactiveState.checked.clear();
      interactiveState.remind = false;
      interactiveState.priority = 0;
      interactiveState.sheetOpen = false;
      interactiveState.errorAt = -10;
      interactiveState.savedAt = -10;
      interactiveState.copiedAt = -10;
      setAppMode('interactive');
    }
  }

  function renderInteractiveApp() {
    const nowSec = performance.now() / 1000;
    const isRowVisible = (id) => (id === 'new' ? interactiveState.hasNewTask : true);

    for (const row of rows) {
      if (!isRowVisible(row.id)) {
        row.el.style.opacity = '0';
        row.el.style.pointerEvents = 'none';
        row.el.style.transform = 'translateY(0) scale(0.85)';
        continue;
      }
      row.el.style.pointerEvents = 'auto';
      const idx = interactiveState.order.indexOf(row.id);
      let y = idx * rowStepPx;
      let scale = 1;
      let shadow = 'none';
      let z = 1;

      if (row.id === 'new') {
        const popAge = nowSec - interactiveState.popPulseAt;
        if (popAge >= 0 && popAge < 0.45) {
          const p = popAge / 0.45;
          scale = lerp(0.74, 1, back(p, 2.0));
        }
      }
      if (interactiveState.draggingId === row.id) {
        y = clamp(interactiveState.dragCurrentY, 0, (interactiveState.order.length - 1) * rowStepPx);
        scale = 1.03;
        shadow = '0 14px 32px rgba(20, 22, 27, 0.2), 0 0 0 1px rgba(20, 22, 27, 0.08)';
        z = 3;
      }

      row.el.style.zIndex = String(z);
      row.el.style.opacity = '1';
      row.el.style.transform = `translateY(${y}px) scale(${scale})`;
      row.el.style.boxShadow = shadow;

      const done = interactiveState.checked.has(row.id);
      row.checkBtn.setAttribute('aria-pressed', String(done));
      row.fill.style.transform = `scale(${done ? 1 : 0})`;
      row.tick.style.opacity = done ? '1' : '0';
      row.strike.style.width = done ? '100%' : '0%';
      row.nameEl.style.color = done ? 'rgba(20, 22, 27, 0.42)' : '';
    }

    demoRemind.checked = interactiveState.remind;
    if (!('switch' in HTMLInputElement.prototype)) {
      demoRemind.setAttribute('aria-checked', String(interactiveState.remind));
    }

    demoPriority.value = String(interactiveState.priority);
    demoPriority.setAttribute('aria-valuetext', PRIORITIES[interactiveState.priority]);
    syncRangeVisual(demoPriority);
    prioLabel.textContent = PRIORITIES[interactiveState.priority];
    demoSteps.forEach((dot, i) => dot.classList.toggle('active', i <= interactiveState.priority));

    const errAge = nowSec - interactiveState.errorAt;
    const savedAge = nowSec - interactiveState.savedAt;
    const warn = errAge >= 0 && errAge < 1.4 ? 1 - prog(errAge, 0.6, 1.4) : 0;
    demoSliderWrap.style.boxShadow = warn > 0 ? `0 0 0 ${3 * warn}px rgba(220, 38, 38, ${warn})` : 'none';
    const shake = errAge >= 0 && errAge < 0.6 ? 7 * Math.sin(errAge * Math.PI * 2 * 9) * Math.exp(-errAge * 6) : 0;
    demoBtnSave.style.transform = `translateX(${shake}px)`;

    if (errAge >= 0 && errAge < 2.2) {
      demoHint.className = 'demo-hint err';
      demoHint.textContent = 'Choose a priority first';
      demoHint.style.opacity = '1';
    } else if (savedAge >= 0 && savedAge < 2.0) {
      demoHint.className = 'demo-hint ok';
      demoHint.textContent = '✓ Saved';
      demoHint.style.opacity = '1';
    } else {
      demoHint.style.opacity = '0';
    }

    demoSheet.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
    demoDim.style.transition = 'opacity 200ms cubic-bezier(0.22, 1, 0.36, 1)';
    demoSheet.style.transform = interactiveState.sheetOpen ? 'translateY(0)' : 'translateY(110%)';
    demoSheet.setAttribute('aria-hidden', String(!interactiveState.sheetOpen));
    demoDim.style.opacity = interactiveState.sheetOpen ? '1' : '0';
    demoDim.style.pointerEvents = interactiveState.sheetOpen ? 'auto' : 'none';
    const copied = nowSec - interactiveState.copiedAt < 2.2;
    demoBtnCopy.textContent = copied ? 'Copied ✓' : 'Copy link';
  }

  function pointerAt(t) {
    if (!P) return { x: 0, y: 0, down: false };
    let at = { ...P.rest };
    for (const m of autoSchedule.moves) {
      if (t < m.t0) break;
      if (m.path) {
        at = m.path(clamp(t, m.t0, m.t1));
      } else {
        const p = easeInOut(prog(t, m.t0, m.t1));
        at = { x: lerp(m.from.x, m.to.x, p), y: lerp(m.from.y, m.to.y, p) };
      }
    }
    const down = autoSchedule.presses.some(([a, b]) => t >= a && t < b);
    return { ...at, down };
  }

  function renderAutoApp(song) {
    const t = song % PERIOD;
    const live = t < T.reset ? t : -1;

    if (prevAutoRunTime >= 0) {
      const wrapped = t < prevAutoRunTime;
      for (const e of autoSchedule.events) {
        const hit = wrapped ? e.t > prevAutoRunTime || e.t <= t : e.t > prevAutoRunTime && e.t <= t;
        if (hit) {
          const offset = Math.floor(song / PERIOD) * PERIOD;
          pushSoundEffectEvent(e.type, {
            x: e.x,
            y: e.y,
            timestamp: e.t + offset,
            playAudio: engine.isPlaying,
            recordCue: false,
          });
        }
      }
    }
    prevAutoRunTime = t;

    demoContent.style.opacity = String(
      t < T.fadeOut ? 1 : t < T.reset ? 1 - easeIn(prog(t, T.fadeOut, T.reset)) : easeOut(prog(t, T.reset, T.fadeIn)),
    );

    for (const row of rows) {
      let y = autoRowTop(row.id, t);
      let scale = 1;
      let opacity = 1;
      let shadow = 'none';
      if (row.id === 'new') {
        if (live < T.pop) {
          opacity = 0;
        } else {
          const p = prog(live, T.pop, T.pop + 0.45);
          scale = lerp(0.65, 1, back(p, 2.1));
          opacity = easeOut(prog(live, T.pop, T.pop + 0.12));
        }
      }
      if (row.id === 'mix' && live >= T.dragFrom) {
        const lift =
          live < T.drop
            ? easeOut(prog(live, T.dragFrom, T.dragFrom + 0.15))
            : 1 - easeOut(prog(live, T.drop, T.drop + 0.22));
        scale = 1 + 0.03 * lift;
        row.el.style.zIndex = '2';
        if (lift > 0.01) {
          shadow = `0 ${12 * lift}px ${28 * lift}px rgba(20, 22, 27, ${0.18 * lift}), 0 0 0 1px rgba(20, 22, 27, ${0.06 * lift})`;
        }
      } else {
        row.el.style.zIndex = '1';
      }

      row.el.style.pointerEvents = 'auto';
      row.el.style.transform = `translateY(${y}px) scale(${scale})`;
      row.el.style.opacity = String(opacity);
      row.el.style.boxShadow = shadow;

      const doneAt = row.id === 'write' ? T.checkWrite : row.id === 'record' ? T.checkRecord : Infinity;
      const d = live >= doneAt ? prog(live, doneAt, doneAt + 0.28) : 0;
      row.checkBtn.setAttribute('aria-pressed', String(d > 0.2));
      row.fill.style.transform = `scale(${d ? back(clamp(d * 1.4), 2) : 0})`;
      row.tick.style.opacity = String(clamp(d * 2 - 0.4));
      row.strike.style.width = `${easeOut(prog(d, 0.2, 1)) * 100}%`;
      row.nameEl.style.color = d ? `rgba(20, 22, 27, ${lerp(1, 0.4, d)})` : '';
    }

    const remindOn = live >= T.remind;
    if (demoRemind.checked !== remindOn) {
      demoRemind.checked = remindOn;
      if (!('switch' in HTMLInputElement.prototype)) {
        demoRemind.setAttribute('aria-checked', String(remindOn));
      }
    }

    const k = live >= T.slideFrom ? knobAt(live) : 0;
    const roundedK = Math.round(k);
    demoPriority.value = String(roundedK);
    demoPriority.style.setProperty('--attr-min', '0');
    demoPriority.style.setProperty('--attr-max', '4');
    demoPriority.style.setProperty('--control-value', k.toFixed(3));
    demoPriority.setAttribute('aria-valuetext', PRIORITIES[roundedK]);
    prioLabel.textContent = PRIORITIES[roundedK];
    demoSteps.forEach((dot, i) => dot.classList.toggle('active', i <= k + 0.02));

    const warn = live >= T.saveEmpty ? 1 - prog(live, T.saveEmpty + 0.6, T.saveEmpty + 1.4) : 0;
    demoSliderWrap.style.boxShadow = warn > 0 ? `0 0 0 ${3 * warn}px rgba(220, 38, 38, ${warn})` : 'none';

    demoBtnNew.style.transform = `scale(${1 - 0.05 * press(live, T.newTask)})`;
    demoBtnShare.style.transform = `scale(${1 - 0.05 * press(live, T.share)})`;
    const se = live - T.saveEmpty;
    const shake = se >= 0 && se < 0.6 ? 7 * Math.sin(se * Math.PI * 2 * 9) * Math.exp(-se * 6) : 0;
    demoBtnSave.style.transform = `translateX(${shake}px) scale(${1 - 0.05 * press(live, T.save)})`;

    if (live >= T.saveEmpty && live < T.slideFrom + 0.4) {
      demoHint.className = 'demo-hint err';
      demoHint.textContent = 'Choose a priority first';
      demoHint.style.opacity = String(
        prog(live, T.saveEmpty + 0.04, T.saveEmpty + 0.18) * (1 - prog(live, T.slideFrom + 0.1, T.slideFrom + 0.4)),
      );
    } else if (live >= T.save && live < T.save + 1.8) {
      demoHint.className = 'demo-hint ok';
      demoHint.textContent = '✓ Saved';
      demoHint.style.opacity = String(
        prog(live, T.save + 0.04, T.save + 0.18) * (1 - prog(live, T.save + 1.5, T.save + 1.8)),
      );
    } else {
      demoHint.style.opacity = '0';
    }

    let sheetOpenAmt = 0;
    if (live >= T.share && live < T.done) {
      sheetOpenAmt = back(prog(live, T.share + 0.04, T.share + 0.5), 0.9);
    } else if (live >= T.done) {
      sheetOpenAmt = 1 - easeIn(prog(live, T.done + 0.03, T.done + 0.36));
    }
    demoSheet.style.transition = 'none';
    demoDim.style.transition = 'none';
    demoSheet.style.transform = `translateY(${(1 - sheetOpenAmt) * 110}%)`;
    demoSheet.setAttribute('aria-hidden', String(sheetOpenAmt < 0.1));
    demoDim.style.opacity = String(clamp(sheetOpenAmt));
    demoDim.style.pointerEvents = 'none';
    const copied = live >= T.copy + 0.03;
    demoBtnCopy.textContent = copied ? 'Copied ✓' : 'Copy link';
    demoBtnCopy.style.transform = `scale(${1 - 0.05 * press(live, T.copy)})`;
    demoBtnDone.style.transform = `scale(${1 - 0.04 * press(live, T.done)})`;

    const ptr = pointerAt(t);
    demoPointer.style.opacity = '1';
    demoPointer.style.transform = `translate(${ptr.x}px, ${ptr.y}px)`;
    demoPointer.firstElementChild.style.transform = `scale(${ptr.down ? 0.86 : 1})`;
  }

  // Rising sound chips
  const chipNodes = [];
  function renderSoundChips() {
    const now = performance.now();
    for (let i = activeChips.length - 1; i >= 0; i -= 1) {
      if (now - activeChips[i].bornAt > 950) {
        activeChips.splice(i, 1);
      }
    }
    for (let i = 0; i < activeChips.length; i += 1) {
      const c = activeChips[i];
      if (!chipNodes[i]) {
        const el = document.createElement('div');
        el.className = 'sound-chip';
        soundChipsEl.append(el);
        chipNodes[i] = el;
      }
      const el = chipNodes[i];
      const age = (now - c.bornAt) / 1000;
      const clampedX = clamp(c.x + 14, 10, frameW - 130);
      const clampedY = clamp(c.y - 38 - 28 * easeOut(clamp(age / 0.95)), 12, frameH - 36);
      el.innerHTML = `${SPEAKER_SVG}${c.type}`;
      el.style.display = 'inline-flex';
      el.style.left = `${clampedX}px`;
      el.style.top = `${clampedY}px`;
      el.style.opacity = String(prog(age, 0, 0.08) * (1 - prog(age, 0.58, 0.95)));
      el.style.transform = `scale(${lerp(0.85, 1, back(prog(age, 0, 0.25)))})`;
    }
    for (let i = activeChips.length; i < chipNodes.length; i += 1) {
      chipNodes[i].style.display = 'none';
    }
  }

  // Bayer ordered-dither visualizer
  function drawViz(clock) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(frameW * dpr);
    const targetH = Math.round(frameH * dpr);
    if (vizCanvas.width !== targetW || vizCanvas.height !== targetH) {
      vizCanvas.width = targetW;
      vizCanvas.height = targetH;
    }
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vctx.clearRect(0, 0, frameW, frameH);

    const cell = frameW < 520 ? 8 : 6;
    const cols = Math.ceil(frameW / cell);
    const rowsCount = Math.ceil(frameH / cell);
    const { bands, level } = engine.getSpectrum(clock);
    const nb = bands.length;
    const halfW = frameW / 2;

    const colBottom = new Float32Array(cols);
    const colTop = new Float32Array(cols);
    for (let c = 0; c < cols; c += 1) {
      const x = (c + 0.5) * cell;
      const u = (Math.min(x, frameW - x) / halfW) * (nb - 1);
      const idx = Math.floor(u);
      const frac = u - idx;
      const v = lerp(bands[idx], bands[Math.min(nb - 1, idx + 1)], frac);
      colBottom[c] = 16 + frameH * 0.42 * v ** 1.35;
      colTop[c] = 10 + frameH * 0.2 * v ** 1.5;
    }

    const t = clock.songTime;
    const glows = [
      { x: frameW * 0.16 + 44 * Math.sin(t * 0.31), y: frameH * 0.18 + 34 * Math.cos(t * 0.27), r: Math.min(frameW, frameH) * 0.32, a: 0.06 + 0.24 * level },
      { x: frameW * 0.86 + 38 * Math.cos(t * 0.23), y: frameH * 0.84 + 34 * Math.sin(t * 0.29), r: Math.min(frameW, frameH) * 0.34, a: 0.06 + 0.24 * level },
    ];

    const now = performance.now();
    for (let i = activeRipples.length - 1; i >= 0; i -= 1) {
      if (now - activeRipples[i].bornAt > 1500) activeRipples.splice(i, 1);
    }
    const ripples = activeRipples.map((rp) => {
      const age = (now - rp.bornAt) / 1000;
      const maxR = Math.hypot(frameW, frameH) * 0.65;
      return { x: rp.x, y: rp.y, r: 24 + maxR * easeOut(age / 1.5), k: 0.58 * (1 - age / 1.5) };
    });

    const L = activeRamp.length;
    const paths = activeRamp.map(() => new Path2D());
    const dotSize = Math.max(1.5, cell - 1.5);

    for (let r = 0; r < rowsCount; r += 1) {
      const y = (r + 0.5) * cell;
      const fromBottom = frameH - y;
      const brow = BAYER[r % 8];
      for (let c = 0; c < cols; c += 1) {
        const x = (c + 0.5) * cell;
        let intensity = 0.02;

        const hb = colBottom[c];
        if (fromBottom < hb) intensity += 0.08 + 0.5 * (fromBottom / hb) ** 2.6;
        if (Math.abs(fromBottom - hb) < 5) intensity += 0.52;

        const ht = colTop[c];
        if (y < ht) intensity += 0.06 + 0.45 * (y / ht) ** 2.6;
        if (Math.abs(y - ht) < 5) intensity += 0.42;

        for (let g = 0; g < glows.length; g += 1) {
          const gl = glows[g];
          const dx = x - gl.x;
          const dy = y - gl.y;
          const maxD = gl.r * 3.1;
          if (Math.abs(dx) < maxD && Math.abs(dy) < maxD) {
            intensity += gl.a * Math.exp(-(dx * dx + dy * dy) / (2 * gl.r * gl.r));
          }
        }

        for (let p = 0; p < ripples.length; p += 1) {
          const rp = ripples[p];
          const dx = x - rp.x;
          const dy = y - rp.y;
          const bound = rp.r + 75;
          if (Math.abs(dx) < bound && Math.abs(dy) < bound) {
            const d = Math.hypot(dx, dy) - rp.r;
            if (d > -70 && d < 70) {
              intensity += rp.k * Math.exp(-((d / 16) ** 2));
            }
          }
        }

        const q = Math.min(L, Math.floor(clamp(intensity) * L + brow[c % 8]));
        if (q > 0) {
          paths[q - 1].rect(c * cell + 0.75, r * cell + 0.75, dotSize, dotSize);
        }
      }
    }

    for (let i = 0; i < L; i += 1) {
      vctx.fillStyle = activeRamp[i];
      vctx.fill(paths[i]);
    }
  }

  // Telemetry panel updates
  let lastMoodUpdated = '';
  function updateTelemetry(clock) {
    const seg = clock.segment;
    const m = MOODS[seg.mood];
    moodReadout.textContent = `${seg.name} · ${seg.key} · ${seg.bpm} BPM`;

    if (lastMoodUpdated !== seg.mood) {
      lastMoodUpdated = seg.mood;
      MOOD_ORDER.forEach((id) => {
        const input = document.getElementById(`mood-${id}`);
        const label = input?.nextElementSibling;
        if (engine.scope === 'reel' && input) {
          input.checked = id === seg.mood;
        }
        if (label) {
          label.classList.toggle('is-playing', id === seg.mood);
        }
      });
    }

    for (let i = 0; i < 4; i += 1) {
      const cell = chordCells[i];
      const active = clock.chordIndex === i;
      cell.nameEl.textContent = seg.chords[i] || '';
      cell.notesEl.textContent = m?.prog[i] ? formatChordNotes(m.prog[i]) : '';
      cell.el.classList.toggle('is-active', active);
      cell.barEl.style.width = active ? `${clock.chordProgress * 100}%` : '0%';
    }

    const glow = Math.exp(-clock.beatPhase * 4.2);
    const activeBeat = clock.beatIndex % 4;
    beatDots.forEach((dot, i) => {
      const g = i === activeBeat ? glow : 0;
      dot.style.background = g > 0.08 ? 'var(--primary)' : 'var(--hairline)';
      dot.style.opacity = String(0.38 + 0.62 * g);
      dot.style.transform = `scale(${1 + 0.35 * g})`;
    });
  }

  // Controls wiring
  function updatePlayButtonUI() {
    btnPlay.setAttribute('aria-pressed', String(engine.isPlaying));
    playLabel.textContent = engine.isPlaying ? 'Pause' : 'Play with sound';
  }

  function startAudio() {
    engine.start(songTime);
    updatePlayButtonUI();
  }

  function toggleAudio() {
    if (engine.isPlaying) {
      songTime = engine.getSongTime();
      engine.stop();
    } else {
      startAudio();
    }
    updatePlayButtonUI();
  }

  btnPlay.addEventListener('click', toggleAudio);

  syncRangeVisual(masterVol);
  masterVol.addEventListener('input', () => {
    syncRangeVisual(masterVol);
    const val = Number(masterVol.value);
    masterVol.setAttribute('aria-valuetext', `${val}%`);
    engine.setVolume(val / 100);
  });

  modeAuto.addEventListener('change', () => {
    if (modeAuto.checked) setAppMode('auto');
  });
  modeInteractive.addEventListener('change', () => {
    if (modeInteractive.checked) setAppMode('interactive');
  });

  scopeReel.addEventListener('change', () => {
    if (!scopeReel.checked) return;
    engine.setScope('reel', engine.selectedMood);
    lastMoodUpdated = '';
    if (!engine.isPlaying) {
      const seg = REEL_SEGMENTS.find((s) => s.mood === engine.selectedMood) || REEL_SEGMENTS[0];
      songTime = seg.start;
    }
  });

  scopeMood.addEventListener('change', () => {
    if (!scopeMood.checked) return;
    const currentMood = engine.getClock(songTime).segment.mood;
    engine.setScope('mood', currentMood);
    lastMoodUpdated = '';
    if (!engine.isPlaying) {
      songTime = 0;
    }
  });

  document.querySelectorAll('input[name="score-mood"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const moodId = radio.value;
      scopeMood.checked = true;
      engine.setScope('mood', moodId);
      lastMoodUpdated = '';
      if (!engine.isPlaying) {
        songTime = 0;
        startAudio();
      }
    });
  });

  document.querySelectorAll('input[name="drum-pattern"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      engine.setDrumOverride(radio.value);
    });
  });

  // Interactive Task App Controls
  demoBtnNew.addEventListener('click', () => {
    ensureInteractiveOnGesture();
    const pt = getPointForElement(demoBtnNew);
    pushSoundEffectEvent('click', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });

    if (!interactiveState.hasNewTask) {
      interactiveState.hasNewTask = true;
      if (!interactiveState.order.includes('new')) {
        interactiveState.order.unshift('new');
      }
    }
    interactiveState.popPulseAt = performance.now() / 1000;
    setTimeout(() => {
      const popPt = P?.rowPop || { x: frameW * 0.45, y: frameH * 0.3 };
      pushSoundEffectEvent('pop', { x: popPt.x, y: popPt.y, playAudio: true, recordCue: true });
    }, 240);
  });

  rows.forEach((row) => {
    row.checkBtn.addEventListener('click', () => {
      ensureInteractiveOnGesture();
      if (interactiveState.checked.has(row.id)) {
        interactiveState.checked.delete(row.id);
      } else {
        interactiveState.checked.add(row.id);
      }
      const pt = getPointForElement(row.checkBtn);
      pushSoundEffectEvent('tap', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
    });

    row.gripBtn.addEventListener('click', () => {
      if (interactiveState.draggingId) return;
      ensureInteractiveOnGesture();
      const idx = interactiveState.order.indexOf(row.id);
      if (idx > 0) {
        interactiveState.order.splice(idx, 1);
        interactiveState.order.unshift(row.id);
      } else if (interactiveState.order.length > 1) {
        interactiveState.order.shift();
        interactiveState.order.push(row.id);
      }
      const pt = getPointForElement(row.gripBtn);
      pushSoundEffectEvent('thud', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
    });

    row.gripBtn.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      ensureInteractiveOnGesture();
      const idx = interactiveState.order.indexOf(row.id);
      if (idx < 0) return;
      interactiveState.draggingId = row.id;
      interactiveState.dragStartY = event.clientY;
      interactiveState.dragCurrentY = idx * rowStepPx;
      interactiveState.dragTargetIdx = idx;
      let moved = false;

      const onMove = (moveEvt) => {
        const delta = moveEvt.clientY - interactiveState.dragStartY;
        if (Math.abs(delta) > 4) moved = true;
        const nextY = clamp(idx * rowStepPx + delta, 0, (interactiveState.order.length - 1) * rowStepPx);
        interactiveState.dragCurrentY = nextY;
        const targetIdx = clamp(Math.round(nextY / rowStepPx), 0, interactiveState.order.length - 1);
        if (targetIdx !== interactiveState.dragTargetIdx) {
          const fromIdx = interactiveState.order.indexOf(row.id);
          interactiveState.order.splice(fromIdx, 1);
          interactiveState.order.splice(targetIdx, 0, row.id);
          interactiveState.dragTargetIdx = targetIdx;
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        interactiveState.draggingId = null;
        if (moved) {
          const pt = getPointForElement(row.gripBtn);
          pushSoundEffectEvent('thud', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  });

  demoRemind.addEventListener('change', () => {
    ensureInteractiveOnGesture();
    interactiveState.remind = demoRemind.checked;
    if (!('switch' in HTMLInputElement.prototype)) {
      demoRemind.setAttribute('aria-checked', String(demoRemind.checked));
    }
    const pt = getPointForElement(demoRemind);
    pushSoundEffectEvent('toggle', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
  });

  let lastSliderStep = 0;
  demoPriority.addEventListener('input', () => {
    ensureInteractiveOnGesture();
    const step = Number(demoPriority.value);
    interactiveState.priority = step;
    syncRangeVisual(demoPriority);
    if (step !== lastSliderStep) {
      lastSliderStep = step;
      const fRect = sceneFrame.getBoundingClientRect();
      const sRect = demoSliderWrap.getBoundingClientRect();
      const px = sRect.left - fRect.left + 9 + (step / 4) * Math.max(40, sRect.width - 18);
      const py = sRect.top - fRect.top + sRect.height / 2;
      pushSoundEffectEvent('tick', { x: px, y: py, playAudio: true, recordCue: true });
    }
  });

  demoBtnSave.addEventListener('click', () => {
    ensureInteractiveOnGesture();
    const pt = getPointForElement(demoBtnSave);
    if (interactiveState.priority === 0) {
      interactiveState.errorAt = performance.now() / 1000;
      interactiveState.savedAt = -10;
      pushSoundEffectEvent('error', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
    } else {
      interactiveState.savedAt = performance.now() / 1000;
      interactiveState.errorAt = -10;
      pushSoundEffectEvent('click', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
    }
  });

  demoBtnShare.addEventListener('click', () => {
    ensureInteractiveOnGesture();
    interactiveState.sheetOpen = true;
    const pt = getPointForElement(demoBtnShare);
    pushSoundEffectEvent('swoosh-up', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
  });

  demoBtnCopy.addEventListener('click', () => {
    ensureInteractiveOnGesture();
    interactiveState.copiedAt = performance.now() / 1000;
    const pt = getPointForElement(demoBtnCopy);
    pushSoundEffectEvent('chime', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
    navigator.clipboard?.writeText('https://tasks.app/t/add-click-sounds').catch(() => {});
  });

  const closeInteractiveSheet = () => {
    ensureInteractiveOnGesture();
    interactiveState.sheetOpen = false;
    const pt = getPointForElement(demoBtnDone);
    pushSoundEffectEvent('whoosh', { x: pt.x, y: pt.y, playAudio: true, recordCue: true });
  };
  demoBtnDone.addEventListener('click', closeInteractiveSheet);
  demoDim.addEventListener('click', closeInteractiveSheet);

  // Foley Soundboard Triggers
  foleyGrid.addEventListener('click', (event) => {
    const btn = event.target.closest('.foley-tile[data-sfx]');
    if (!btn) return;
    const kind = btn.dataset.sfx;
    const pan = ((SFX_ORDER.indexOf(kind) % 5) - 2) * 0.22;
    engine.triggerSfx(kind, { pan });
    btn.classList.add('is-triggered');
    setTimeout(() => btn.classList.remove('is-triggered'), 240);

    const clock = engine.getClock(songTime);
    pushSoundEffectEvent(kind, {
      x: frameW * (0.25 + ((SFX_ORDER.indexOf(kind) % 5) / 5) * 0.5),
      y: frameH * 0.5,
      timestamp: clock.songTime,
      playAudio: false,
      recordCue: appMode === 'interactive',
    });
  });

  // Cues actions
  btnLoadDemoCues.addEventListener('click', () => {
    cuesViewMode = 'auto';
    renderCuesOutput();
  });

  btnClearCues.addEventListener('click', () => {
    recordedCues = [];
    interactiveStartTime = null;
    cuesViewMode = 'custom';
    renderCuesOutput();
  });

  // WAV Renderer
  let isRenderingWav = false;
  btnExportWav.addEventListener('click', async () => {
    if (isRenderingWav) return;
    isRenderingWav = true;
    const clock = engine.getClock(songTime);
    const moodId = engine.scope === 'mood' ? engine.selectedMood : clock.segment.mood;
    const m = MOODS[moodId];
    const barSec = (4 * 60) / m.bpm;
    const lenChoice = wavLengthEl.value;
    const seconds = lenChoice === 'bars4' ? barSec * 4 : lenChoice === 'bars8' ? barSec * 8 : PERIOD;
    const loop = wavLoopEl.checked;
    const rawCues = cuesViewMode === 'auto' ? buildDemoCuesList(false) : recordedCues;
    const boundedCues = rawCues.filter((c) => c.t >= 0 && c.t < seconds);

    wavStatusEl.textContent = `Rendering ${m.name} (${seconds.toFixed(1)}s) at 48 kHz...`;
    try {
      const blob = await renderWavBlob({
        mood: moodId,
        seconds,
        cues: boundedCues,
        loop,
        drums: engine.drumOverride,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soundtrack-${moodId}.wav`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      wavStatusEl.textContent = `Downloaded soundtrack-${moodId}.wav (${Math.round(blob.size / 1024)} KB)`;
    } catch (err) {
      wavStatusEl.textContent = `Export failed: ${err.message}`;
    } finally {
      isRenderingWav = false;
    }
  });

  // ResizeObserver + Main Animation Loop
  const resizeObserver = new ResizeObserver(() => {
    measureTargets();
  });
  resizeObserver.observe(sceneFrame);

  measureTargets();
  renderSoundLog();
  renderCuesOutput();

  let lastReducedDraw = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) {
      lastFrameNow = now;
      return;
    }

    const dt = Math.min(0.1, (now - lastFrameNow) / 1000);
    lastFrameNow = now;

    if (engine.isPlaying) {
      songTime = engine.getSongTime();
    } else {
      songTime += dt;
    }

    const clock = engine.getClock(songTime);
    updateTelemetry(clock);

    if (appMode === 'auto') {
      renderAutoApp(songTime);
    } else {
      renderInteractiveApp();
    }
    renderSoundChips();

    if (!reducedMotionQuery.matches || now - lastReducedDraw > 160) {
      drawViz(clock);
      lastReducedDraw = now;
    }
  }

  requestAnimationFrame(tick);
}

setupPalettePicker();
setupMovingGradientToggle();
setupStickyHeaderFallback();
setupCopyHandlers();
initDemoStudio();
