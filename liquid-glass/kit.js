// Vanilla-DOM Liquid Glass adapter for ui-kit-gemini.
// Wraps the vendored WebGL2 modules from bilalgursen/liquid-glass (MIT)
// with zero framework or build-step dependencies.

import { drawAround, drawDom } from './dom-snapshot.js';
import {
  BUD,
  DESIGN_HEIGHT,
  PULL,
  SPRINGS,
  TEMPO_CSS,
  clamp,
  cohesionSoftness,
  getGlassEngine,
  glassTempo,
  lerp,
  mixRgb,
  onGlassTempo,
  rgbCss,
  setGlassTempo,
  smooth,
  stepSpring,
  surfaceColorOf,
  tempoOf,
} from './engine.js';
import { SWEEP, pullPage, sweepFrom, sweepPage, warmSweep } from './glass-sweep.js';
import { drawTrack, roundRect, scaleOptics } from './controls/glass/draw.js';
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring as stepControlSpring } from './controls/glass/physics.js';
import { getGlassRuntime } from './controls/glass/runtime.js';

export {
  SWEEP,
  getGlassEngine,
  glassTempo,
  onGlassTempo,
  pullPage,
  setGlassTempo,
  sweepFrom,
  sweepPage,
  tempoOf,
  warmSweep,
};

// ── Shared styles & global invalidation ──────────────────────────────────────

const STYLES_ID = 'liquid-glass-styles';

export const GLASS_CSS = `
${TEMPO_CSS}
:where([data-glass-host]){position:relative;isolation:isolate}
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
@keyframes glass-marquee{to{transform:translateX(-50%)}}
[data-glass-marquee]{animation:glass-marquee var(--glass-marquee-duration,5s) linear infinite}
@keyframes glass-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
[data-glass-in]{animation:glass-in var(--glass-swap-time,.38s) var(--glass-swap-ease,cubic-bezier(.2,.8,.2,1)) both}
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-fade{from{opacity:0}}
@media (prefers-reduced-motion:reduce){[data-glass-letter]{animation:glass-fade .15s ease-out both}}
@keyframes glass-draw{from{stroke-dashoffset:25}}
[data-glass-draw]{stroke-dasharray:25;animation:glass-draw .42s cubic-bezier(.65,0,.35,1) .12s both}
@keyframes glass-spin{to{transform:rotate(1turn)}}
[data-glass-spin]{animation:glass-spin .8s linear infinite}
[data-glass-ready] [data-glass-fallback]{visibility:hidden}
[data-glass-moving] [data-glass-highlight]{opacity:0!important}
[data-glass-moving] [data-glass-slide="disc"]{opacity:0!important}
`;

export function ensureGlassStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLES_ID)) return;
  const style = document.createElement('style');
  style.id = STYLES_ID;
  style.textContent = GLASS_CSS;
  document.head.appendChild(style);
}

const invalidators = new Set();
let paletteObserverInstalled = false;

export function invalidateAllGlass() {
  for (const fn of invalidators) {
    try {
      fn();
    } catch {
      // Ignore disposed handles
    }
  }
}

function ensureGlobalPaletteObserver() {
  if (paletteObserverInstalled || typeof document === 'undefined') return;
  paletteObserverInstalled = true;
  const trigger = () => invalidateAllGlass();
  new MutationObserver(trigger).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-palette', 'data-theme', 'data-moving-gradient', 'class'],
  });
  if (document.body) {
    new MutationObserver(trigger).observe(document.body, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-mood', 'data-stage-mode'],
      subtree: true,
    });
  }
  document.fonts?.addEventListener('loadingdone', trigger);
}

// ── Optical presets (from glass-card.tsx & glass-tuner.tsx) ──────────────────

export const CARD_OPTICS = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
};

export const CARD_DARK_OPTICS = {
  tintColor: '#282828',
  tint: 0.62,
  borderColor: '#ffffff',
  borderAlpha: 0.45,
  outlineColor: '#000000',
  outlineAlpha: 0.17,
};

export const CARD_SHADOW =
  '0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)';

export const GLISSE_BEZEL_OPTICS = {
  bendMode: 'bezel',
  refraction: 2,
  bendDepth: 0.41,
  dispersion: 0.6,
  saturation: 1.5,
  rimShine: 0.3,
  borderColor: '#000000',
  borderAlpha: 0.08,
  borderWidth: 0.5,
  light: 0,
  cursorLight: false,
  shadow: 0,
  dark: {
    tintColor: '#282828',
    tint: 0.62,
    borderColor: '#ffffff',
    borderAlpha: 0.08,
    rimShine: 0.13,
  },
};

// ── GlassLayer (vanilla port of glass-layer.tsx) ─────────────────────────────

const PRESS_SCALE = 1.08;
const HOVER_SCALE = 1.04;
const HOVER_GROW = 0.08;
const MAX_GROW_PX = 6;
const DROPLET_GAP = 0.25;
const PULSE = 0.16;
const NOD_AT = 0.15;
const PULSE_KICK = { x: 24, y: 20 };
const PULSE_BEND = { amount: 0.5, in: 30, out: 5, even: 4, back: 12 };
const SETTLE = { after: 120, apart: 50 };
const GROW = 24;
const GROW_WIDE = 128;

const lightOf = new WeakMap();
let settleFrom = 0;
let movedAt = 0;

export function lightGlass(host) {
  lightOf.get(host)?.();
}

export function whenSettled(hold, take) {
  const settle = () => {
    const wait = Math.max(settleFrom, movedAt + SETTLE.after) - performance.now();
    if (wait > 0) return hold(window.setTimeout(settle, wait));
    settleFrom = performance.now() + SETTLE.apart;
    hold(0);
    take();
  };
  hold(window.setTimeout(settle, SETTLE.after));
}

const followed = new WeakSet();
export function followGlass(root) {
  const engine = getGlassEngine();
  if (!engine || followed.has(root)) return;
  followed.add(root);
  const placed = new Map();
  let still = 0;
  engine.drive((dt) => {
    let moved = false;
    const hosts = root.querySelectorAll('[data-glass-host]');
    const list = root.matches('[data-glass-host]') ? [root, ...hosts] : [...hosts];
    for (const el of list) {
      const box = el.getBoundingClientRect();
      const at = `${box.left.toFixed(2)}|${box.top.toFixed(2)}|${box.width.toFixed(2)}|${box.height.toFixed(2)}`;
      if (at === placed.get(el)) continue;
      placed.set(el, at);
      el.dispatchEvent(new Event('glass-measure'));
      moved = true;
    }
    still = moved ? 0 : still + dt;
    if (still < 0.25 && root.isConnected) return true;
    followed.delete(root);
    return false;
  });
}

const NOOP_LAYER_HANDLE = {
  update() {},
  setDroplet() {},
  pulse() {},
  light() {},
  invalidate() {},
  destroy() {},
};

export function mountGlassLayer(host, options = {}) {
  if (!host) return NOOP_LAYER_HANDLE;
  ensureGlassStyles();
  ensureGlobalPaletteObserver();

  const opts = {
    material: 'clear',
    droplet: 'none',
    tint: 0.6,
    blur: 0,
    backdrop: null,
    live: false,
    slack: 0,
    except: null,
    trigger: null,
    disabled: false,
    swell: true,
    pull: true,
    restHeight: undefined,
    optics: undefined,
    pulseHold: undefined,
    button: undefined,
    ...options,
  };

  if (opts.disabled) return NOOP_LAYER_HANDLE;
  const engine = getGlassEngine();
  if (!engine) return NOOP_LAYER_HANDLE;

  host.dataset.glassHost = '';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    zIndex: '-1',
    maxWidth: 'none',
    pointerEvents: 'none',
    width: '0px',
    height: '0px',
  });
  host.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return NOOP_LAYER_HANDLE;
  }

  let clear = opts.material === 'clear';
  const roomX = Math.max(0, typeof opts.slack === 'number' ? opts.slack : (opts.slack?.x ?? 0));
  const roomY = Math.max(0, typeof opts.slack === 'number' ? opts.slack : (opts.slack?.y ?? 0));
  const fixedWidth = typeof opts.slack === 'object' && !!opts.slack?.fixedWidth;

  let w = 0;
  let h = 0;
  let hasDroplet = false;
  let corner = null;
  let corners = null;
  let surface = [1, 1, 1];
  let color = [
    [1, 1, 1],
    [1, 1, 1],
  ];
  let border = null;
  let borderAlpha = 1;
  let outline = null;
  let darkGlass = false;
  let colorT = 1;
  let unpaintable = false;
  let sampled = false;
  let pressed = false;
  let hovered = false;
  let ready = false;

  const page = {
    canvas: document.createElement('canvas'),
    ctx: null,
    key: '',
    at: 0,
    stale: true,
    fill: '',
    size: '',
    lx: 0,
    ly: 0,
    sx: 0,
    sy: 0,
    pinned: [],
    painted: [],
    pins: [],
    rigid: false,
    ex: 0,
    ey: 0,
    a: 1,
    d: 1,
    e: 0,
    f: 0,
    box: { left: 0, top: 0, right: 0, bottom: 0 },
    read: '',
    scrolled: false,
    timer: 0,
    near: undefined,
  };

  const press = { x: 0, v: 0 };
  const growX = { x: 0, v: 0 };
  const growY = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };
  const drop = { x: 0, v: 0 };

  let buds = [];
  const rode = [];
  const ride = (i, dx, size, out) => {
    const key = `${dx.toFixed(1)}|${size.toFixed(3)}|${out.toFixed(3)}`;
    if (rode[i] === key) return;
    rode[i] = key;
    const style = buds[i].el.style;
    style.setProperty('--glass-drop-x', `${dx.toFixed(1)}px`);
    style.setProperty('--glass-drop-size', size.toFixed(3));
    style.setProperty('--glass-drop-out', out.toFixed(3));
  };

  let budPull = 0;
  let budRise = 0;
  let budSide = 0;
  let budClock = 0;
  const budSprings = [];
  let closing = 0;
  let settle = 0;
  let nod = 0;
  let nodDue = false;
  const playNod = () => {
    nodDue = false;
    if (hovered) {
      growX.v += PULSE_KICK.x;
      growY.v += PULSE_KICK.y;
    } else {
      nod = PULSE;
    }
  };
  let bend = 0;
  let bendFrom = 0;
  let bent = '';
  let unstretched = '';
  let unstretchedAt = '';

  const setBend = (next) => {
    if (bent === next) return;
    bent = next;
    if (next) host.style.setProperty('--glass-bend', next);
    else host.style.removeProperty('--glass-bend');
  };

  const maxScale = () => 1 + (2 * MAX_GROW_PX) / Math.max(w, 1);

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: false,
    button: opts.button ?? opts.swell,
    pull: opts.pull && opts.swell,
    grow: 1,
    step: (dt, still) => {
      if (still) {
        press.x = growX.x = growY.x = press.v = growX.v = growY.v = 0;
        drop.x = hasDroplet && opts.droplet === 'apart' ? 1 : 0;
        drop.v = 0;
        for (const b of budSprings) {
          b.x = drop.x;
          b.v = 0;
        }
        closing = drop.x ? 0 : 1;
        bendFrom = hovered ? 1 : 0;
        settle = nod = bend = 0;
        nodDue = false;
        setBend('');
        scale.x = 1;
        view.grow = 1;
        if (colorT !== 1) view.dirty = true;
        colorT = 1;
        return false;
      }
      const greeting = settle > 0;
      settle = Math.max(0, settle - dt);
      const nodding = nod > 0;
      nod = Math.max(0, nod - dt);
      const hov = hovered || greeting || nodding ? 1 : 0;
      const down = pressed || (opts.swell && view.held === true) || greeting;
      const target = down ? Math.min(PRESS_SCALE, maxScale()) : hov ? Math.min(HOVER_SCALE, maxScale()) : 1;
      const a = stepSpring(press, down ? 1 : 0, SPRINGS.press, dt);
      const b = stepSpring(growX, hov, SPRINGS.hoverX, dt);
      const c = stepSpring(growY, hov, SPRINGS.hoverY, dt);
      const d = stepSpring(scale, target, SPRINGS.press, dt);
      const apart = opts.droplet === 'apart' && view.visible && !pressed;
      const row = buds.length > 0;
      let e = hasDroplet
        ? stepSpring(
            drop,
            apart ? 1 : 0,
            row ? (apart ? SPRINGS.budBody : SPRINGS.budIn) : apart ? SPRINGS.dropletOut : SPRINGS.dropletIn,
            dt,
          )
        : false;
      budClock = row && apart ? budClock + dt : 0;
      for (let i = 0; i < buds.length; i++) {
        const out = apart && budClock >= BUD.wait + (i ? BUD.lead + (i - 1) * BUD.stagger : 0);
        if (stepSpring((budSprings[i] ??= { x: 0, v: 0 }), out ? 1 : 0, out ? SPRINGS.budOut : SPRINGS.budIn, dt) || (apart && !out)) {
          e = true;
        }
      }
      closing = clamp(closing + (apart ? -1 : 1) * dt * 12);
      if (nodDue && (apart || drop.x < NOD_AT)) playNod();
      bend = clamp(bend + ((greeting ? 1 : 0) - bend) * Math.min(1, dt * (greeting ? PULSE_BEND.in : PULSE_BEND.out)));
      if (!greeting && bend < 0.004) bend = 0;
      bendFrom = clamp(bendFrom + (hov - bendFrom) * Math.min(1, dt * (hov > bendFrom ? PULSE_BEND.even : PULSE_BEND.back)));
      const by = bend * PULSE_BEND.amount * 2 * HOVER_GROW;
      setBend(
        bend
          ? `${(1 + (by * (growX.x - bendFrom) * h) / Math.max(w, 1)).toFixed(4)} ${(1 + by * (growY.x - bendFrom)).toFixed(4)}`
          : '',
      );
      view.grow = scale.x;
      const fading = 1 - colorT > 0.004;
      colorT = fading ? colorT + (1 - colorT) * Math.min(1, dt * 14) : 1;
      return a || b || c || d || e || greeting || nodding || nodDue || bend > 0 || fading || (clear && opts.live && view.visible);
    },
    lens: (refresh) => {
      clear = opts.material === 'clear';
      view.button = opts.button ?? opts.swell;
      view.pull = opts.pull && opts.swell;

      if (refresh) {
        w = host.offsetWidth;
        h = host.offsetHeight;
        const style = getComputedStyle(host);
        const pxOf = (rounding) =>
          rounding.endsWith('%') ? (Math.min(w, h) * parseFloat(rounding)) / 100 : parseFloat(rounding) || 0;
        const px = pxOf(style.borderTopLeftRadius);
        corner = px >= Math.min(w, h) / 2 - 0.5 ? null : px;
        const four = [
          px,
          pxOf(style.borderTopRightRadius),
          pxOf(style.borderBottomRightRadius),
          pxOf(style.borderBottomLeftRadius),
        ];
        corners = corner !== null && four.some((r) => Math.abs(r - px) > 0.01) ? four : null;

        const had = hasDroplet;
        const marked =
          opts.droplet === 'none'
            ? []
            : [...host.children].filter((c) => c instanceof HTMLElement && c.hasAttribute('data-glass-drop'));
        hasDroplet = marked.length > 0;
        const lone = marked.length === 1 ? marked[0].dataset.glassDrop : '';
        const over = lone === 'above' || lone === 'beside';
        buds =
          marked.length > 1 || over
            ? marked
                .map((el) => ({
                  x: el.offsetLeft + host.clientLeft + el.offsetWidth / 2 - w / 2,
                  y: el.offsetTop + host.clientTop + el.offsetHeight / 2 - h / 2,
                  r: el.offsetWidth / 2,
                  el,
                }))
                .sort((a, b) => a.x - b.x)
                .slice(0, 4)
            : [];
        rode.length = 0;
        budPull =
          buds.length > 1
            ? Math.max(0, w / 2 - (buds[0].x - buds[0].r - Math.max(0, buds[1].x - buds[1].r - buds[0].x - buds[0].r)))
            : 0;
        budRise = lone === 'above' ? Math.max(0, -h / 2 - (buds[0].y - buds[0].r)) : 0;
        budSide =
          lone !== 'beside'
            ? 0
            : buds[0].x < 0
              ? -Math.max(0, -w / 2 - (buds[0].x - buds[0].r))
              : Math.max(0, buds[0].x + buds[0].r - w / 2);
        if (hasDroplet !== had) engine.wake();

        const s = engine.resolveColor(surfaceColorOf(host.parentElement));
        surface = [s[0], s[1], s[2]];
        if (clear) {
          unpaintable = false;
          const o = opts.optics;
          const luminance = 0.2126 * surface[0] + 0.7152 * surface[1] + 0.0722 * surface[2];
          const custom =
            o?.tintColor ||
            getComputedStyle(host).getPropertyValue('--glass-tint').trim() ||
            (luminance > 0.5 ? '' : (o?.dark?.tintColor ?? ''));
          const t = custom ? engine.resolveColor(custom) : null;
          const tc = t ? [t[0], t[1], t[2]] : luminance > 0.5 ? [1, 1, 1] : [0, 0, 0];
          const tone = 0.2126 * tc[0] + 0.7152 * tc[1] + 0.0722 * tc[2] > 0.5 ? 'light' : 'dark';
          if (host.dataset.glassTone !== tone) host.dataset.glassTone = tone;
          darkGlass = tone === 'dark';
          color = [tc, tc];
          const line = darkGlass ? { ...o, ...o?.dark } : o;
          const bc = line?.borderColor && (line.borderAlpha ?? 0) > 0 ? engine.resolveColor(line.borderColor) : null;
          border = bc ? [[bc[0], bc[1], bc[2]], [bc[0], bc[1], bc[2]]] : null;
          borderAlpha = bc ? clamp((line?.borderAlpha ?? 0) * bc[3]) : 1;
          const oc = (line?.outlineAlpha ?? 0) > 0 ? engine.resolveColor(line?.outlineColor || '#000000') : null;
          outline = oc ? { color: [oc[0], oc[1], oc[2]], alpha: clamp((line?.outlineAlpha ?? 0) * oc[3]) } : null;
          colorT = 1;
          sampled = true;
        } else {
          delete host.dataset.glassTone;
          const hadReady = 'glassReady' in host.dataset;
          const transition = host.style.transition;
          host.style.transition = 'none';
          if (hadReady) delete host.dataset.glassReady;
          const st = getComputedStyle(host);
          const fill = engine.resolveColor(st.backgroundColor);
          const bw = st.borderTopStyle === 'solid' ? parseFloat(st.borderTopWidth) || 0 : 0;
          const bc = engine.resolveColor(st.borderTopColor);
          const cannot =
            st.backgroundImage !== 'none' || (st.borderTopStyle !== 'solid' && st.borderTopStyle !== 'none');
          if (hadReady) {
            host.dataset.glassReady = '';
            void getComputedStyle(host).backgroundColor;
          }
          host.style.transition = transition;
          const next = mixRgb(surface, [fill[0], fill[1], fill[2]], fill[3]);
          const nextBorder = bw > 0 && bc[3] > 0.02 ? mixRgb(next, [bc[0], bc[1], bc[2]], bc[3]) : null;
          unpaintable = cannot || (fill[3] < 0.02 && !nextBorder);
          const now = sampled ? mixRgb(color[0], color[1], colorT) : next;
          const nowBorder = sampled && border ? mixRgb(border[0], border[1], colorT) : (nextBorder ?? next);
          const changed =
            sampled && (now.some((v, i) => Math.abs(v - next[i]) > 0.004) || !!border !== !!nextBorder);
          color = [now, next];
          border = nextBorder ? [nowBorder, nextBorder] : null;
          colorT = changed ? 0 : 1;
          sampled = true;
          if (changed) engine.wake();
        }
      }

      if (w < 2 || h < 2) return null;
      if (unpaintable) {
        if (ready) {
          ready = false;
          delete host.dataset.glassReady;
        }
        return null;
      }

      const p = clamp(press.x, -0.12, 1.15);
      const s = Math.max(0.5, scale.x);
      const k = lerp(1, Math.min(PRESS_SCALE, maxScale()), p) / s;
      const grow = (h * HOVER_GROW) / s;
      const row = buds.length > 0;
      const t = hasDroplet ? clamp(drop.x, 0, row ? 1.2 : 1.06) : 0;
      const pull = row ? budPull * t : h * (1 + DROPLET_GAP) * t;
      const rise = budRise * (1 - t);
      const aside = Math.abs(budSide) * (1 - t);
      const sideways = Math.sign(budSide);
      const sh = Math.max(1, opts.restHeight ?? h);
      const hy = (h / 2) * k + grow * growY.x;
      const dropX =
        (w / 2 - h / 2) * k + grow * lerp(growX.x - growY.x, growX.x * 0.5, smooth(0, 0.15, t));
      const swing = row ? Math.ceil((buds[buds.length - 1].x - (w / 2 - budPull)) * BUD.overshoot) + 2 : 0;
      const reach = Math.max((w / 2) * k + grow * growX.x, !row && t > 0.001 ? dropX + hy : 0);

      const px = view.pulled?.sx ?? 1;
      const py = view.pulled?.sy ?? 1;
      const most =
        px === 1 && py === 1 ? 0 : Math.max(w, h) <= PULL.smallUntil ? PULL.smallStretchMax : PULL.stretchMax;
      const melt = opts.swell ? Math.ceil(cohesionSoftness(h) / 4) + 3 : 0;
      const tuned = opts.optics;
      const cast = (tuned?.shadow ?? 1) > 0;
      const softly = (opts.swell ? 34 : 34 * 0.6) * Math.max(0.05, tuned?.shadowSoftness ?? 1) * 1.5;
      const below =
        ((opts.swell ? 22 : 22 * 0.5) * Math.max(0, tuned?.shadowOffset ?? 1) * 1.6 + softly) / DESIGN_HEIGHT;
      const beside = cast && (tuned?.shadowSoftness ?? 1) > 1 ? Math.ceil((sh * softly) / DESIGN_HEIGHT) + 8 : 0;
      const bevelWidth =
        tuned?.bendMode !== 'bezel'
          ? 0
          : tuned.bendDepth === undefined
            ? Math.min(0.3 * Math.min(w, h), 36)
            : (clamp(tuned.bendDepth) * Math.min(w, h)) / 2;
      const bezel =
        bevelWidth > 0
          ? {
              depth: bevelWidth,
              bend: (tuned?.refraction ?? 2) * 0.5 * bevelWidth,
              zoom: tuned?.zoom,
              split: 0.2 * Math.max(0, tuned?.dispersion ?? 0.6),
              shine: tuned?.rimShine,
            }
          : undefined;
      const outward = bezel && bezel.bend < 0 ? Math.ceil(-bezel.bend) + 2 : 0;
      const besideFor = (stretch) =>
        Math.max(
          8,
          Math.ceil(reach * (1 + stretch) - w / 2 + 2),
          melt,
          swing,
          beside,
          outward,
          budSide ? Math.ceil(Math.abs(budSide)) + 10 : 0,
        );
      const aboveFor = (stretch) =>
        Math.max(
          10,
          Math.ceil(hy * (1 + stretch) - h / 2 + 2),
          melt,
          Math.ceil(beside / 3),
          outward,
          budRise ? Math.ceil(budRise) + 10 : 0,
        );
      const padX = besideFor(most);
      const above = aboveFor(most);
      const padBottom = Math.max(
        !cast ? above : Math.round(sh * Math.max(0.8, below + 0.08) + 4) + (beside ? 8 : 0),
        outward,
      );
      const padTop =
        above + (roomX > 0 || roomY > 0 ? (GROW - ((Math.ceil(h) + above + padBottom) % GROW)) % GROW : 0);
      const pullRoom = most ? { x: padX - besideFor(0), top: above - aboveFor(0) } : undefined;
      const spare =
        roomX > 0 && !fixedWidth ? (GROW_WIDE - ((Math.ceil(w) + 2 * padX) % GROW_WIDE)) % GROW_WIDE : 0;

      const origin = `${padX + w / 2}px ${padTop + h / 2}px`;
      const undo = px === 1 && py === 1 ? '' : `${(1 / px).toFixed(6)} ${(1 / py).toFixed(6)}`;
      if (undo !== unstretched || (undo && origin !== unstretchedAt)) {
        canvas.style.transformOrigin = unstretchedAt = origin;
        canvas.style.scale = unstretched = undo;
      }

      const rect = host.getBoundingClientRect();
      const pc = clamp(press.x);
      const unit = sh / DESIGN_HEIGHT;
      const bevel = lerp(DESIGN_HEIGHT * 0.42, 62, pc);
      const radius = corner === null ? 999 : corner * (hy / (h / 2));
      const each = corners ? corners.map((r) => r * (hy / (h / 2))) : undefined;
      const { tint, blur, optics: o } = opts;
      const strength = Math.max(clamp(o?.light ?? 1, 0, 3), 1e-4);
      const bridge = h * 0.34 * py * smooth(0, 0.15, t) * (1 - smooth(0.8, 1, t));
      const dip = Math.hypot(hy * py, (pull * k * px) / 2) - hy * py;
      const droplets = !row
        ? undefined
        : buds.flatMap((b, i) => {
            const d = Math.min(budSprings[i]?.x ?? 0, 1 + BUD.overshoot);
            const size = lerp(BUD.seed, 1, smooth(0, Math.min(1, BUD.grown + i * BUD.grownStep), d));
            const x = lerp(lerp(buds[0].x, b.x, clamp(BUD.from)), b.x, d);
            ride(i, x - b.x, size, clamp(d));
            if (d <= 0.001) return [];
            const soft = sh * BUD.softness * smooth(0, 0.15, d) * (1 - smooth(0.8, 1, d));
            return [{ x, y: b.y + rise / 2, r: b.r * size, k: soft * (1 - 0.6 * closing) }];
          });

      return {
        left: -padX - host.clientLeft,
        top: -padTop - host.clientTop,
        width: w + 2 * padX + spare,
        height: h + padTop + padBottom,
        room: pullRoom,
        unit,
        cx: padX + w / 2,
        cy: padTop + h / 2 - rise / 2,
        hx: ((w / 2 - pull / 2) * k + grow * growX.x) * px + aside / 2,
        hy: hy * py + rise / 2,
        radius,
        corners: each,
        bodyX: (-pull / 2) * k * px + (sideways * aside) / 2,
        droplets,
        droplet:
          !row && t > 0.001
            ? {
                x: dropX * px,
                r: hy * py,
                k: lerp(bridge, Math.min(bridge, 4 * dip), closing),
              }
            : undefined,
        bevel: (corner === null ? bevel : Math.min(bevel, (radius / unit) * 1.2)) * Math.max(0.05, o?.bevel ?? 1),
        band: corner === null || hasDroplet ? undefined : bevel * 0.35 * Math.max(0.05, o?.bendDepth ?? 1),
        shadow: (0.12 * lerp(0.55, 1, pc) * Math.max(0, o?.shadow ?? 1)) / strength,
        shadowSoftness: 34 * lerp(0.6, 1, pc) * Math.max(0.05, o?.shadowSoftness ?? 1),
        shadowOffset: 22 * lerp(0.5, 1, pc) * Math.max(0, o?.shadowOffset ?? 1),
        shadowFlush: o?.shadowFlush,
        strength,
        tune: o && {
          rim: o.rim,
          rimWidth: o.rimWidth,
          fresnel: o.fresnel,
          inner: o.inner,
          reflection: o.reflection,
          caustic: o.caustic,
          mirror: o.mirror,
          bendCurve: o.bendCurve,
          bendDepth: o.bendDepth,
          saturation: o.saturation,
          frostEdge: o.frostEdge,
        },
        color: mixRgb(color[0], color[1], colorT),
        border: border ? mixRgb(border[0], border[1], colorT) : undefined,
        borderAlpha: clear ? borderAlpha : undefined,
        borderWidth: clear ? o?.borderWidth : undefined,
        outline: clear && outline ? { ...outline, width: Math.max(0, o?.outlineWidth ?? 1) } : undefined,
        surface,
        edgeClear: 0.2,
        cursorLight: o?.cursorLight ?? true,
        pointerLight: true,
        reflection: !clear
          ? undefined
          : {
              height: sh,
              live: opts.live,
              paint: (around, reach) => {
                const r = host.getBoundingClientRect();
                const box = {
                  left: r.left + (r.width - w) / 2 - padX,
                  top: r.top + (r.height - h) / 2 - padTop,
                  width: w + 2 * padX + spare,
                  height: h + padTop + padBottom,
                };
                drawAround(around, (opts.backdrop ? host.closest(opts.backdrop) : null) ?? document.body, box, reach, {
                  skip: (el) =>
                    el === host || el.hasAttribute('data-glass-skip') || (!!opts.except && el.matches(opts.except)),
                  onStale: dirty,
                });
              },
            },
        refraction: clear
          ? {
              paint: (back) => {
                back.translate(padX, padTop);
                const fill = rgbCss(surface);
                const recoloured = fill !== page.fill;
                page.fill = fill;
                back.fillStyle = fill;
                back.fillRect(-padX, -padTop, w + 2 * padX + spare, h + padTop + padBottom);
                const root = (opts.backdrop ? host.closest(opts.backdrop) : null) ?? document.body;
                const r = host.getBoundingClientRect();
                const lx = r.left + (r.width - w) / 2;
                const ly = r.top + (r.height - h) / 2;
                const target = back.canvas;
                const key = `${target.width}:${target.height}:${Math.round(lx * 2)}:${Math.round(ly * 2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`;
                const now = performance.now();
                if (!page.ctx) page.ctx = page.canvas.getContext('2d');
                const region = {
                  left: lx - padX,
                  top: ly - padTop,
                  right: lx + w + padX,
                  bottom: ly + h + padBottom,
                };
                const dx = lx - page.lx + scrollX - page.sx;
                const dy = ly - page.ly + scrollY - page.sy;
                const touching = page.pinned.filter((el) => {
                  const b = el.getBoundingClientRect();
                  return (
                    b.width > 0 &&
                    b.height > 0 &&
                    b.right > region.left &&
                    b.left < region.right &&
                    b.bottom > region.top &&
                    b.top < region.bottom
                  );
                });
                const still =
                  scrollX === page.sx && scrollY === page.sy
                    ? touching.every((el) => page.painted.includes(el))
                    : page.rigid &&
                      !touching.length &&
                      !page.pins.some(
                        (b) =>
                          b.right > dx - padX &&
                          b.left < dx + w + padX &&
                          b.bottom > dy - padTop &&
                          b.top < dy + h + padBottom,
                      );
                const rides =
                  !opts.live &&
                  still &&
                  page.size === `${target.width}:${target.height}` &&
                  Math.abs(dx) < 0.05 &&
                  Math.abs(dy) < 0.05;
                const at = back.getTransform();
                const moved = key !== page.key;
                const holds =
                  !opts.live &&
                  page.ex + page.ey > 0 &&
                  still &&
                  at.a === page.a &&
                  at.d === page.d &&
                  dx - padX > page.box.left - 0.05 &&
                  dy - padTop > page.box.top - 0.05 &&
                  dx + w + padX < page.box.right + 0.05 &&
                  dy + h + padBottom < page.box.bottom + 0.05;
                const byScroll = page.scrolled;
                page.scrolled = false;
                if (page.near !== view.near) {
                  page.near = view.near;
                  page.stale = true;
                }
                const aged = now - page.at > (opts.live ? 12 : 120);
                const carried = rides && byScroll;
                const again =
                  !!page.ctx && (page.stale || (holds ? recoloured : (moved && !rides) || (aged && !carried)));
                clearTimeout(page.timer);
                page.timer = 0;
                if (page.ctx && again) {
                  page.stale = false;
                  page.key = key;
                  page.at = now;
                  page.size = `${target.width}:${target.height}`;
                  page.lx = lx;
                  page.ly = ly;
                  page.sx = scrollX;
                  page.sy = scrollY;
                  const rx = opts.live ? 0 : roomX;
                  const ry = opts.live ? 0 : roomY;
                  const ex = Math.round(rx * at.a);
                  const ey = Math.round(ry * at.d);
                  page.ex = ex;
                  page.ey = ey;
                  page.a = at.a;
                  page.d = at.d;
                  page.e = at.e;
                  page.f = at.f;
                  page.box = {
                    left: -padX - rx,
                    top: -padTop - ry,
                    right: w + padX + rx,
                    bottom: h + padBottom + ry,
                  };
                  const reachRegion = {
                    left: region.left - rx,
                    top: region.top - ry,
                    right: region.right + rx,
                    bottom: region.bottom + ry,
                  };
                  if (page.canvas.width !== target.width + 2 * ex || page.canvas.height !== target.height + 2 * ey) {
                    page.canvas.width = target.width + 2 * ex;
                    page.canvas.height = target.height + 2 * ey;
                  }
                  const pc2 = page.ctx;
                  pc2.setTransform(1, 0, 0, 1, 0, 0);
                  pc2.clearRect(0, 0, page.canvas.width, page.canvas.height);
                  pc2.setTransform(at.a, at.b, at.c, at.d, at.e + ex, at.f + ey);
                  const found = { pinned: [], touched: false, loose: false };
                  drawDom(pc2, root, {
                    origin: { left: lx, top: ly },
                    region: reachRegion,
                    pinnedIn: region,
                    skip: (el) =>
                      el === host ||
                      el.hasAttribute('data-glass-skip') ||
                      !!view.near?.includes(el) ||
                      (!!opts.except && el.matches(opts.except)),
                    onStale: () => {
                      page.stale = true;
                      view.dirty = true;
                      engine.wake();
                    },
                    found,
                  });
                  page.pinned = found.pinned;
                  page.rigid = !found.loose;
                  page.painted = [];
                  page.pins = [];
                  for (const el of found.touched ? found.pinned : []) {
                    const b = el.getBoundingClientRect();
                    if (
                      !(
                        b.width > 0 &&
                        b.height > 0 &&
                        b.right > region.left &&
                        b.left < region.right &&
                        b.bottom > region.top &&
                        b.top < region.bottom
                      )
                    ) {
                      continue;
                    }
                    page.painted.push(el);
                    page.pins.push({ left: b.left - lx, top: b.top - ly, right: b.right - lx, bottom: b.bottom - ly });
                  }
                }
                back.save();
                back.setTransform(1, 0, 0, 1, 0, 0);
                const kept = holds && !again;
                const ox = kept ? -Math.round(page.ex + page.a * dx + page.e - at.e) : -page.ex;
                const oy = kept ? -Math.round(page.ey + page.d * dy + page.f - at.f) : -page.ey;
                back.drawImage(page.canvas, ox, oy);
                back.restore();
                if (kept ? !rides || (!byScroll && now - page.at > SETTLE.after) : carried && aged && !again) {
                  whenSettled(
                    (timer) => (page.timer = timer),
                    () => {
                      page.stale = true;
                      view.repaint = true;
                      engine.wake();
                    },
                  );
                }
                const read = `${target.width}:${target.height}:${ox}:${oy}`;
                const shifted = read !== page.read;
                page.read = read;
                if (kept && shifted) movedAt = now;
                return again || recoloured || shifted;
              },
              refract: lerp(44, 37, pc) * Math.max(0, o?.refraction ?? 1),
              magnify: Math.max(0, o?.magnify ?? 0),
              dispersion: Math.max(0, o?.dispersion ?? 0.12),
              blurCenter: Math.max(0, o?.clearBlur ?? 0.35),
              blurEdge: Math.max(0, o?.clearBlurEdge ?? 2.2),
              frost: clamp(darkGlass ? (o?.dark?.tint ?? tint) : tint),
              blur,
              blurMix: o?.frostMix,
              radial: o?.bendMode === 'radial' ? 0.065 * Math.max(0, o?.refraction ?? 1) : undefined,
              bezel,
            }
          : undefined,
        screenX: rect.left + rect.width / 2,
        screenY: rect.top + rect.height / 2,
        scale: rect.width / Math.max(w * px, 1e-3),
      };
    },
    drawn: () => {
      if (ready) return;
      ready = true;
      host.dataset.glassReady = '';
    },
    lost: () => {
      ready = false;
      delete host.dataset.glassReady;
      view.grow = 1;
    },
  };

  const isDisabled = () => host.matches(":disabled, [aria-disabled='true']");
  const dirty = () => {
    view.dirty = true;
    engine.wake();
  };
  const invalidate = () => {
    page.stale = true;
    view.dirty = true;
    engine.wake();
  };
  invalidators.add(invalidate);

  const triggerNod = () => {
    if (!opts.swell || isDisabled()) return;
    if (hasDroplet && opts.droplet === 'merged' && drop.x >= NOD_AT) nodDue = true;
    else playNod();
    dirty();
  };

  const pulse = (hold) => {
    if (!opts.swell || isDisabled()) return;
    if (hovered) {
      growX.v += PULSE_KICK.x;
      growY.v += PULSE_KICK.y;
    }
    settle = Math.max(0, hold ?? opts.pulseHold ?? PULSE);
    engine.light(view);
    dirty();
  };

  lightOf.set(host, () => {
    engine.light(view);
    dirty();
  });

  const onDown = () => {
    if (!opts.swell || isDisabled()) return;
    pressed = true;
    engine.wake();
  };
  const onUp = () => {
    pressed = false;
    engine.wake();
  };
  const onEnter = (e) => {
    if (!opts.swell || e.pointerType !== 'mouse' || isDisabled()) return;
    hovered = true;
    dirty();
  };
  const onLeave = () => {
    pressed = false;
    hovered = false;
    dirty();
  };

  const target = (opts.trigger ? host.closest(opts.trigger) : null) ?? host;
  if (target !== host) view.pressArea = target;
  target.addEventListener('pointerdown', onDown);
  target.addEventListener('pointerup', onUp);
  target.addEventListener('pointercancel', onUp);
  target.addEventListener('pointerenter', onEnter);
  target.addEventListener('pointerleave', onLeave);

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting;
    dirty();
  });
  io.observe(host);

  const ro = new ResizeObserver(dirty);
  ro.observe(host);
  host.addEventListener('glass-measure', dirty);

  const mo = new MutationObserver(dirty);
  mo.observe(host, {
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'disabled', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-expanded', 'data-state'],
  });

  const onScroll = (e) => {
    if (!clear) return;
    const box = e.target instanceof Element ? e.target : null;
    if (!box) page.scrolled = true;
    else if (box.contains(host)) page.stale = true;
    else {
      const a = box.getBoundingClientRect();
      const b = canvas.getBoundingClientRect();
      if (!(a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom)) return;
    }
    view.repaint = true;
    engine.wake();
  };
  addEventListener('scroll', onScroll, { passive: true, capture: true });
  engine.add(view);

  return {
    update(patch = {}) {
      const prevDroplet = opts.droplet;
      const needsSnapshot =
        ('material' in patch && patch.material !== opts.material) ||
        ('backdrop' in patch && patch.backdrop !== opts.backdrop) ||
        ('except' in patch && patch.except !== opts.except);
      Object.assign(opts, patch);
      if (patch.droplet && patch.droplet !== prevDroplet && prevDroplet !== 'none' && patch.droplet !== 'none') {
        triggerNod();
      }
      if (needsSnapshot) page.stale = true;
      dirty();
    },
    setDroplet(mode) {
      this.update({ droplet: mode });
    },
    pulse,
    light() {
      lightGlass(host);
    },
    invalidate,
    destroy() {
      invalidators.delete(invalidate);
      engine.remove(view);
      clearTimeout(page.timer);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener('glass-measure', dirty);
      mo.disconnect();
      removeEventListener('scroll', onScroll, { capture: true });
      target.removeEventListener('pointerdown', onDown);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
      target.removeEventListener('pointerenter', onEnter);
      target.removeEventListener('pointerleave', onLeave);
      delete host.dataset.glassReady;
      delete host.dataset.glassTone;
      host.style.removeProperty('--glass-bend');
      for (const b of buds) {
        for (const name of ['--glass-drop-x', '--glass-drop-size', '--glass-drop-out']) {
          b.el.style.removeProperty(name);
        }
      }
      canvas.remove();
      lightOf.delete(host);
    },
  };
}

// ── GlassCard (vanilla port of glass-card.tsx) ───────────────────────────────

export function mountGlassCard(host, options = {}) {
  if (!host) return NOOP_LAYER_HANDLE;
  ensureGlassStyles();

  let currentTint = options.tint;
  const blur = options.blur ?? 3;
  let currentOptics = options.optics;

  const mergeCardOptics = (o, t) => ({
    ...CARD_OPTICS,
    ...o,
    dark: {
      tintColor: CARD_DARK_OPTICS.tintColor,
      tint: t ?? CARD_DARK_OPTICS.tint,
      borderColor: o?.borderColor ?? CARD_DARK_OPTICS.borderColor,
      borderAlpha: o?.borderAlpha ?? CARD_DARK_OPTICS.borderAlpha,
      outlineColor: o?.outlineColor ?? CARD_DARK_OPTICS.outlineColor,
      outlineAlpha: o?.outlineAlpha ?? CARD_DARK_OPTICS.outlineAlpha,
      ...o?.dark,
    },
  });

  const shadowSpan = document.createElement('span');
  shadowSpan.setAttribute('aria-hidden', 'true');
  shadowSpan.dataset.glassSkip = '';
  Object.assign(shadowSpan.style, {
    position: 'absolute',
    inset: '0',
    borderRadius: 'inherit',
    pointerEvents: 'none',
    zIndex: '-2',
    boxShadow: CARD_SHADOW,
  });

  const layer = mountGlassLayer(host, {
    material: options.material ?? 'clear',
    tint: currentTint ?? 0.85,
    blur,
    live: options.live ?? false,
    backdrop: options.backdrop ?? null,
    slack: options.slack ?? 0,
    except: options.except ?? null,
    swell: false,
    pull: false,
    button: false,
    optics: mergeCardOptics(currentOptics, currentTint),
  });

  host.appendChild(shadowSpan);

  return {
    update(patch = {}) {
      if ('tint' in patch) currentTint = patch.tint;
      if ('optics' in patch) currentOptics = patch.optics;
      layer.update({
        ...patch,
        tint: currentTint ?? 0.85,
        optics: mergeCardOptics(currentOptics, currentTint),
      });
    },
    invalidate: () => layer.invalidate(),
    light: () => layer.light(),
    destroy() {
      layer.destroy();
      shadowSpan.remove();
    },
  };
}

// ── GlassTabs / GlassLens (vanilla port of glass-lens.tsx) ───────────────────

const OPTION_UNITS = 80;
const TAB_OPTICS = (OPTION_UNITS * 1.35) / 120;
const TRAVEL_W = 0.12;
const TRAVEL_H = 0.35;
const HOLD_MS = 100;
const GRACE_MS = 80;

function cornerOf(el, w, h) {
  const v = getComputedStyle(el).borderTopLeftRadius;
  return v.endsWith('%') ? (Math.min(w, h) * parseFloat(v)) / 100 : parseFloat(v) || 0;
}

const svgCache = new WeakMap();

function drawSvg(ctx, el, color, x, y, w, h, redraw) {
  let byColor = svgCache.get(el);
  if (!byColor) svgCache.set(el, (byColor = new Map()));
  let img = byColor.get(color);
  if (!img) {
    const clone = el.cloneNode(true);
    clone.removeAttribute('class');
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(w));
    clone.setAttribute('height', String(h));
    clone.style.color = color;
    img = new Image();
    img.onload = redraw;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
    byColor.set(color, img);
  }
  if (img.complete && img.naturalWidth) ctx.drawImage(img, x, y, w, h);
}

const visibleCss = (c) => !!c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c);

function paintOptions(back, front, root, selectedColor, through, redraw) {
  const o = root.getBoundingClientRect();
  let lang;
  try {
    lang = Intl.getCanonicalLocales(document.documentElement.lang)[0];
  } catch {
    lang = undefined;
  }
  const walk = (el) => {
    if (el instanceof HTMLCanvasElement || el.hasAttribute('data-glass-highlight')) return;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    const x = r.left - o.left;
    const y = r.top - o.top;
    if (el instanceof SVGSVGElement) {
      if (r.width < 1 || r.height < 1) return;
      drawSvg(back, el, through(st.color), x, y, r.width, r.height, redraw);
      drawSvg(front, el, selectedColor, x, y, r.width, r.height, redraw);
      return;
    }
    if (st.display !== 'contents' && r.width > 1 && r.height > 1) {
      const radius = Math.min(parseFloat(st.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
      if (visibleCss(st.backgroundColor)) {
        back.beginPath();
        back.roundRect(x, y, r.width, r.height, radius);
        back.fillStyle = st.backgroundColor;
        back.fill();
      }
      const bw = parseFloat(st.borderTopWidth) || 0;
      if (bw > 0 && st.borderTopStyle !== 'none' && visibleCss(st.borderTopColor)) {
        back.beginPath();
        back.roundRect(x + bw / 2, y + bw / 2, r.width - bw, r.height - bw, Math.max(0, radius - bw / 2));
        back.lineWidth = bw;
        back.strokeStyle = st.borderTopColor;
        back.stroke();
      }
    }
    for (const n of el.childNodes) {
      if (n instanceof Element) walk(n);
      else if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) {
        const range = document.createRange();
        range.selectNodeContents(n);
        const m = range.getBoundingClientRect();
        if (m.width < 1) continue;
        const raw = n.textContent.trim();
        const text =
          st.textTransform === 'uppercase'
            ? raw.toLocaleUpperCase(lang)
            : st.textTransform === 'lowercase'
              ? raw.toLocaleLowerCase(lang)
              : raw;
        for (const [ctx, color] of [
          [back, through(st.color)],
          [front, selectedColor],
        ]) {
          ctx.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
          ctx.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
          const mt = ctx.measureText(text);
          ctx.fillStyle = color;
          ctx.fillText(
            text,
            m.left - o.left,
            m.top - o.top + (m.height - mt.fontBoundingBoxAscent - mt.fontBoundingBoxDescent) / 2 + mt.fontBoundingBoxAscent,
          );
        }
      }
    }
  };
  walk(root);
}

export function mountGlassTabs(root, options = {}) {
  if (!root) return { setValue() {}, invalidate() {}, destroy() {} };
  ensureGlassStyles();
  ensureGlobalPaletteObserver();

  const itemSelector = '[role="radio"], [role="tab"]';
  const getItems = () => [...root.querySelectorAll(itemSelector)];
  const getItemValue = (el) => el.dataset.value ?? el.getAttribute('value') ?? '';
  const orientation = options.orientation;
  const onValueChange = options.onValueChange;

  root.dataset.glassHost = '';
  const items = getItems();
  for (const el of items) {
    if (!el.querySelector('[data-glass-highlight], .lg-tab-hl')) {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      span.className = 'lg-tab-hl';
      el.prepend(span);
    }
  }

  let currentValue =
    options.value ??
    getItemValue(items.find((el) => el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-selected') === 'true') || items[0] || document.createElement('div'));

  const applySelectionDom = (val) => {
    currentValue = val;
    for (const el of getItems()) {
      const selected = getItemValue(el) === val;
      const role = el.getAttribute('role');
      if (role === 'tab') el.setAttribute('aria-selected', selected ? 'true' : 'false');
      else el.setAttribute('aria-checked', selected ? 'true' : 'false');
      el.tabIndex = selected ? 0 : -1;
      const hl = el.querySelector('.lg-tab-hl, [data-glass-highlight]');
      if (hl) {
        if (selected) hl.setAttribute('data-glass-highlight', '');
        else hl.removeAttribute('data-glass-highlight');
      }
    }
  };
  applySelectionDom(currentValue);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    zIndex: '30',
    maxWidth: 'none',
    pointerEvents: 'none',
    width: '0px',
    height: '0px',
  });
  root.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const engine = getGlassEngine();

  if (!ctx || !engine) {
    canvas.remove();
    const clickOnly = (e) => {
      const el = e.target instanceof Element ? e.target.closest(itemSelector) : null;
      if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;
      const next = getItemValue(el);
      if (next && next !== currentValue) {
        applySelectionDom(next);
        onValueChange?.(next);
      }
    };
    root.addEventListener('click', clickOnly);
    return {
      setValue(val) {
        applySelectionDom(val);
      },
      invalidate() {},
      destroy() {
        root.removeEventListener('click', clickOnly);
      },
    };
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let target = null;
  let active = false;
  let vertical = false;
  let pressed = false;
  let finger = -1;
  let byKey = false;
  let dragX = null;
  let dragY = null;
  let apart = false;
  let leaving = false;
  let holdTimer = 0;
  let graceTimer = 0;
  let fade = null;
  let color = [0, 0, 0];
  let surface = [1, 1, 1];
  let selectedColor = 'white';
  let track = [1, 1, 1];

  const luminance = (c) => {
    const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const reads = (css) => {
    const c = engine.resolveColor(css);
    const a = luminance([0, 1, 2].map((i) => lerp(track[i], c[i], c[3])));
    const b = luminance(track);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  const through = (own) => (reads(selectedColor) >= reads(own) ? selectedColor : own);

  const mx = { x: 0, v: 0 };
  const my = { x: 0, v: 0 };
  const mw = { x: 0, v: 0 };
  const mh = { x: 0, v: 0 };
  const mr = { x: 0, v: 0 };
  const press = { x: 0, v: 0 };
  const bud = { x: 1, v: 0 };

  const place = (b) => {
    mx.x = b.x;
    my.x = b.y;
    mw.x = b.w;
    mh.x = b.h;
    mr.x = b.r ?? Math.min(b.w, b.h) / 2;
    mx.v = my.v = mw.v = mh.v = mr.v = 0;
  };

  const tabBoxes = () => {
    const a = root.getBoundingClientRect();
    return getItems().map((el) => {
      const b = el.getBoundingClientRect();
      return { el, x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: b.width, h: b.height };
    });
  };
  const isColumn = (list) =>
    list.length >= 2 &&
    Math.min(...list.map((o) => o.x + o.w / 2)) > Math.max(...list.map((o) => o.x - o.w / 2)) &&
    Math.max(...list.map((o) => o.y)) - Math.min(...list.map((o) => o.y)) > 0.5;

  const syncOrientation = () => {
    if (orientation === 'vertical' || orientation === 'horizontal') vertical = orientation === 'vertical';
    else {
      const attr = root.getAttribute('aria-orientation') ?? root.getAttribute('data-orientation');
      vertical = attr === 'vertical' || attr === 'horizontal' ? attr === 'vertical' : isColumn(tabBoxes());
    }
    root.style.touchAction = vertical ? 'pan-x' : 'pan-y';
  };

  const clampGoal = (x, y, all, near, r) => {
    if (vertical) {
      const ys = all.map((o) => o.y);
      return { x: near.x, y: clamp(y, Math.min(...ys), Math.max(...ys)), w: near.w, h: near.h, r };
    }
    const xs = all.map((o) => o.x);
    return { x: clamp(x, Math.min(...xs), Math.max(...xs)), y: near.y, w: near.w, h: near.h, r };
  };

  const nearest = (x, y, list = tabBoxes()) => {
    const col = vertical && isColumn(list);
    let best = null;
    let d = Infinity;
    for (const o of list) {
      const dd = vertical
        ? Math.abs(o.y - y) + (col ? 0 : Math.max(0, Math.abs(o.x - x) - o.w / 2) * 4)
        : Math.abs(o.x - x) + Math.abs(o.y - y) * 4;
      if (dd < d) {
        d = dd;
        best = o;
      }
    }
    return best;
  };

  const stop = () => {
    active = false;
    press.x = press.v = 0;
    apart = leaving = false;
    bud.x = 1;
    bud.v = 0;
    fade?.cancel();
    fade = null;
    if (target) place(target);
    delete root.dataset.glassMoving;
    delete root.dataset.glassTraveling;
    view.dirty = true;
    setTimeout(() => {
      const el = root.querySelector('[data-glass-highlight]')?.parentElement;
      if (!active && el) selectedColor = getComputedStyle(el).color;
    }, 400);
  };

  let wasTraveling = false;
  const start = () => {
    if (active || !target) return;
    place(target);
    active = true;
  };

  const view = {
    canvas,
    ctx,
    dirty: false,
    visible: false,
    step: (dt, still) => {
      if (!active || !target) return false;
      if (still) {
        stop();
        return false;
      }
      let goal = target;
      const dragging = dragX !== null || dragY !== null;
      if (dragging) {
        const all = tabBoxes();
        const px = dragX ?? mx.x;
        const py = dragY ?? my.x;
        const near = nearest(px, py, all);
        if (near && all.length) goal = clampGoal(px, py, all, near, target.r);
      } else if (apart) {
        goal = { x: mx.x, y: my.x, w: mw.x, h: mh.x, r: target.r };
      }
      const spring = dragging ? SPRINGS.drag : SPRINGS.slide;
      const a = stepSpring(mx, goal.x, spring, dt);
      const b = stepSpring(my, goal.y, spring, dt);
      const c = stepSpring(mw, goal.w, spring, dt);
      const d = stepSpring(mh, goal.h, spring, dt);
      const f = goal.r !== null && stepSpring(mr, goal.r, spring, dt);
      const traveling = !dragging && Math.hypot(mx.x - goal.x, my.x - goal.y) > (vertical ? target.h : target.w) * 0.06;
      if (wasTraveling && !traveling && !pressed && !apart && !leaving) engine.light(view, { brief: true });
      wasTraveling = traveling;
      const open = pressed || traveling || apart;
      if (!open || leaving) delete root.dataset.glassTraveling;
      else if ('glassMoving' in root.dataset) root.dataset.glassTraveling = '';
      const e = stepSpring(press, open ? 1 : 0, SPRINGS.press, dt);
      const g = stepSpring(bud, leaving ? 0 : 1, SPRINGS.press, dt);
      if (leaving && bud.x < 0.02) {
        stop();
        return false;
      }
      const moving = a || b || c || d || e || f || g;
      if (!moving && !pressed && !apart && !engine.lit(view)) stop();
      return moving;
    },
    lens: () => {
      if (!active || !target) return null;
      const s = clamp(bud.x, 0, 1.15);
      if (s < 0.02) return null;
      const p = clamp(press.x, -0.12, 1.15);
      const pc = clamp(press.x);
      const frost = 1 - pc;
      const padX = 16;
      const tall = Math.max(target.h, mh.x);
      const padTop = Math.round(tall * 0.3 + 6);
      const padBottom = Math.round(tall * 1.1 + 8);
      const box = root.getBoundingClientRect();
      const unit = (mh.x / OPTION_UNITS) * s;
      const swell = 1 + TRAVEL_H * p;
      const hx = (mw.x / 2) * (1 + TRAVEL_W * p) * s;
      const hy = (mh.x / 2) * swell * s;
      const bevel = lerp(OPTION_UNITS * 0.42, 62 * TAB_OPTICS, pc);
      const pill = target.r === null;
      const radius = pill ? 999 : Math.min(mr.x * swell * s, hx, hy);
      return {
        left: -padX,
        top: -padTop,
        width: root.offsetWidth + 2 * padX,
        height: root.offsetHeight + padTop + padBottom,
        unit,
        cx: padX + mx.x,
        cy: padTop + my.x,
        hx,
        hy,
        radius,
        bodyX: 0,
        bevel: pill ? bevel : Math.min(bevel, (radius / unit) * 1.2),
        band: pill ? undefined : bevel * 0.35,
        shadow: 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * TAB_OPTICS * lerp(0.6, 1, pc),
        shadowOffset: 22 * TAB_OPTICS * lerp(0.5, 1, pc),
        strength: pc,
        color,
        surface,
        edgeClear: 0,
        refraction: {
          paint: (back, front) => {
            back.translate(padX, padTop);
            front.translate(padX, padTop);
            paintOptions(back, front, root, selectedColor, through, () => {
              view.dirty = true;
              engine.wake();
            });
          },
          refract: lerp(6, 37, pc) * TAB_OPTICS * lerp(0.06, 1, pc),
          magnify: 0.12 * pc,
          dispersion: 0.12 * pc,
          blurCenter: lerp(0.35, 4, frost),
          blurEdge: lerp(2.2, 4, frost),
          frost,
        },
        cursorLight: true,
        pointerLight: true,
        reflection: {
          height: tall,
          paint: (around, reach) => {
            drawAround(
              around,
              document.body,
              {
                left: box.left - padX,
                top: box.top - padTop,
                width: root.offsetWidth + 2 * padX,
                height: root.offsetHeight + padTop + padBottom,
              },
              reach,
              {
                skip: (el) => el === canvas || el.hasAttribute('data-glass-skip'),
                onStale: () => {
                  view.dirty = true;
                  engine.wake();
                },
              },
            );
          },
        },
        screenX: box.left + mx.x,
        screenY: box.top + my.x,
      };
    },
    drawn: () => {
      if (!active || 'glassMoving' in root.dataset) return;
      root.dataset.glassMoving = '';
      root.dataset.glassTraveling = '';
    },
    lost: () => {
      clearTimeout(holdTimer);
      clearTimeout(graceTimer);
      pressed = false;
      finger = -1;
      dragX = dragY = null;
      stop();
    },
  };

  const measure = () => {
    const hl = root.querySelector('[data-glass-highlight]');
    const el = hl?.parentElement;
    if (!hl || !el) return null;
    const a = root.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) return null;
    const c = engine.resolveColor(getComputedStyle(hl).backgroundColor);
    color = [c[0], c[1], c[2]];
    const s = engine.resolveColor(surfaceColorOf(root.parentElement));
    surface = [s[0], s[1], s[2]];
    const t = engine.resolveColor(getComputedStyle(root).backgroundColor);
    track = [lerp(s[0], t[0], t[3]), lerp(s[1], t[1], t[3]), lerp(s[2], t[2], t[3])];
    const st = getComputedStyle(el);
    if (!active) selectedColor = st.color;
    let r = cornerOf(hl, b.width, b.height);
    if (st.overflowX !== 'visible' || st.overflowY !== 'visible') r = Math.max(r, cornerOf(el, b.width, b.height));
    const w = b.width;
    const h = b.height;
    return {
      x: b.left - a.left + w / 2,
      y: b.top - a.top + h / 2,
      w,
      h,
      r: r >= Math.min(w, h) / 2 - 0.5 ? null : r,
    };
  };

  const sync = (slide) => {
    const keepColor = selectedColor;
    const old = target;
    const next = measure();
    const same =
      !!next &&
      !!old &&
      Math.abs(next.x - old.x) < 0.5 &&
      Math.abs(next.y - old.y) < 0.5 &&
      Math.abs(next.w - old.w) < 0.5 &&
      Math.abs(next.h - old.h) < 0.5 &&
      next.r === old.r;
    if (same) return;
    if (apart) {
      apart = leaving = false;
      clearTimeout(graceTimer);
      fade?.cancel();
      fade = null;
    }
    if (!slide || byKey || !next || !old || !view.visible || reduced.matches) {
      target = next;
      if (active && !pressed) stop();
      return;
    }
    selectedColor = keepColor;
    start();
    target = next;
    engine.wake();
  };

  const selectValue = (val, slide = true) => {
    if (!val || val === currentValue) return;
    applySelectionDom(val);
    onValueChange?.(val);
    sync(slide);
  };

  const invalidate = () => {
    if (!active) {
      const m = measure();
      if (m) target = m;
    }
    view.dirty = true;
    engine.wake();
  };
  invalidators.add(invalidate);

  let downX = 0;
  let downY = 0;
  let moved = false;
  const localX = (e) => e.clientX - root.getBoundingClientRect().left;
  const localY = (e) => e.clientY - root.getBoundingClientRect().top;

  const appear = () => {
    holdTimer = 0;
    if (!pressed || active || !target || !view.visible) return;
    const all = tabBoxes();
    if (!all.length) return;
    const x = dragX ?? downX;
    const y = dragY ?? downY;
    const near = nearest(x, y, all);
    if (!near) return;
    place(clampGoal(x, y, all, near, target.r));
    bud.x = bud.v = 0;
    press.x = 1;
    press.v = 0;
    apart = active = true;
    dragX = x;
    dragY = y;
    const hl = root.querySelector('[data-glass-highlight]');
    fade =
      hl?.animate([{ opacity: getComputedStyle(hl).opacity }, { opacity: 0 }], {
        duration: 140,
        easing: 'ease-out',
        fill: 'both',
      }) ?? null;
    engine.wake();
  };

  const leave = () => {
    graceTimer = 0;
    if (!apart || pressed) return;
    leaving = true;
    fade?.reverse();
    engine.wake();
  };

  const onMove = (e) => {
    if (e.pointerId !== finger) return;
    const x = localX(e);
    const y = localY(e);
    if (!moved && Math.abs(vertical ? y - downY : x - downX) < 4) return;
    moved = true;
    if (vertical) dragY = y;
    else dragX = x;
    if (holdTimer) {
      clearTimeout(holdTimer);
      appear();
    }
    engine.wake();
  };

  const onUp = (e) => {
    if (e.pointerId !== finger) return;
    finger = -1;
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    clearTimeout(holdTimer);
    holdTimer = 0;
    pressed = false;
    if (moved && (dragX !== null || dragY !== null) && e.type === 'pointerup') {
      const near = nearest(dragX ?? mx.x, dragY ?? my.x);
      if (near && !near.el.querySelector('[data-glass-highlight]')) {
        selectValue(getItemValue(near.el), true);
      } else {
        apart = false;
      }
    }
    if (apart) {
      if (e.type === 'pointercancel') leave();
      else graceTimer = window.setTimeout(leave, GRACE_MS);
    }
    dragX = dragY = null;
    engine.wake();
  };

  const onDown = (e) => {
    byKey = false;
    if (e.button !== 0 || finger !== -1 || reduced.matches || !target || !view.visible) return;
    const option = e.target instanceof Element ? e.target.closest(itemSelector) : null;
    if (!option || option.matches(':disabled, [aria-disabled="true"]')) return;
    clearTimeout(holdTimer);
    clearTimeout(graceTimer);
    if (leaving) stop();
    syncOrientation();
    pressed = true;
    finger = e.pointerId;
    moved = false;
    downX = localX(e);
    downY = localY(e);
    const other =
      !active &&
      !option.querySelector('[data-glass-highlight]') &&
      !option.matches(':disabled, [aria-disabled="true"], [data-disabled]');
    if (other) holdTimer = window.setTimeout(appear, HOLD_MS);
    else start();
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    engine.wake();
  };

  const onClick = (e) => {
    const option = e.target instanceof Element ? e.target.closest(itemSelector) : null;
    if (!option || option.matches(':disabled, [aria-disabled="true"]')) return;
    selectValue(getItemValue(option), true);
  };

  const onKeyDown = (e) => {
    byKey = true;
    const all = getItems().filter((el) => !el.matches(':disabled, [aria-disabled="true"]'));
    if (!all.length) return;
    const idx = all.findIndex((el) => getItemValue(el) === currentValue);
    let nextIdx = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % all.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + all.length) % all.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = all.length - 1;
    if (nextIdx === -1) return;
    e.preventDefault();
    all[nextIdx].focus();
    selectValue(getItemValue(all[nextIdx]), false);
  };

  const onDragStart = (e) => {
    if (finger !== -1) e.preventDefault();
  };

  root.addEventListener('pointerdown', onDown);
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('dragstart', onDragStart);

  const prevTouchAction = root.style.touchAction;
  syncOrientation();
  sync(false);

  const mo = new MutationObserver(() => syncOrientation());
  mo.observe(root, { attributes: true, attributeFilter: ['aria-orientation', 'data-orientation'] });
  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting;
  });
  io.observe(root);
  const ro = new ResizeObserver(() => {
    syncOrientation();
    if (!active) sync(false);
  });
  ro.observe(root);
  engine.add(view);

  return {
    setValue(val, slide = true) {
      selectValue(val, slide);
    },
    invalidate,
    destroy() {
      invalidators.delete(invalidate);
      engine.remove(view);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('dragstart', onDragStart);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      clearTimeout(holdTimer);
      clearTimeout(graceTimer);
      fade?.cancel();
      root.style.touchAction = prevTouchAction;
      delete root.dataset.glassMoving;
      delete root.dataset.glassTraveling;
      canvas.remove();
    },
  };
}

// ── GlassBadge (vanilla port of glass-badge.tsx) ─────────────────────────────

const BADGE_HOVER_SPEED = 3.5;
const BADGE_HOVER_ACCEL = 1.6;

export function mountGlassBadge(host, options = {}) {
  if (!host) return { setText() {}, invalidate() {}, destroy() {} };
  ensureGlassStyles();
  ensureGlobalPaletteObserver();

  let labelText = (options.text ?? host.textContent ?? 'New').trim() || 'New';
  const dotColor = options.dotColor;
  const speed = options.speed ?? 0.4;
  const tint = options.tint ?? 0.82;

  host.dataset.glassHost = '';
  host.innerHTML = `
    <span class="sr-only">${escapeHtml(labelText)}</span>
    <span aria-hidden="true" data-glass-fallback="" class="lg-badge-fallback">
      <span data-glass-marquee="" class="lg-badge-marquee">
        <span>${escapeHtml(labelText)} · ${escapeHtml(labelText)} ·&nbsp;</span>
        <span>${escapeHtml(labelText)} · ${escapeHtml(labelText)} ·&nbsp;</span>
      </span>
    </span>
  `;

  const srEl = host.querySelector('.sr-only');
  const fallbackEl = host.querySelector('[data-glass-fallback]');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    maxWidth: 'none',
    pointerEvents: 'none',
    width: '0px',
    height: '0px',
  });
  host.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const engine = getGlassEngine();

  if (!ctx || !engine) {
    canvas.remove();
    return { setText() {}, invalidate() {}, destroy() {} };
  }

  let w = 0;
  let h = 0;
  let surface = [1, 1, 1];
  let paint = '#3291ff';
  let ink = '#ffffff';
  let dot = '#ffffff';
  let font = '600 12px sans-serif';
  let offset = 0;
  let still = false;
  let rate = 1;
  let hovered = false;
  const snap = { canvas: document.createElement('canvas'), small: document.createElement('canvas'), stale: true, at: 0 };

  const measure = () => {
    w = host.offsetWidth;
    h = host.offsetHeight;
    const s = engine.resolveColor(surfaceColorOf(host.parentElement));
    surface = [s[0], s[1], s[2]];
    const had = 'glassReady' in host.dataset;
    if (had) delete host.dataset.glassReady;
    const st = getComputedStyle(host);
    const p = engine.resolveColor(st.backgroundColor);
    if (had) host.dataset.glassReady = '';
    paint = rgbCss([p[0], p[1], p[2]]);
    ink = st.color;
    dot = dotColor ?? st.color;
    font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    snap.stale = true;
  };

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: false,
    step: (dt, reduced) => {
      still = reduced;
      if (reduced || !view.visible) return false;
      rate += ((hovered ? BADGE_HOVER_SPEED : 1) - rate) * Math.min(1, dt * BADGE_HOVER_ACCEL);
      offset += dt * speed * rate;
      return true;
    },
    lens: (refresh) => {
      if (refresh || !w) measure();
      if (w < 2 || h < 2) return null;
      const padX = 6;
      const padTop = 8;
      const padBottom = Math.round(h * 0.9 + 6);
      const box = host.getBoundingClientRect();
      return {
        left: -padX,
        top: -padTop,
        width: w + 2 * padX,
        height: h + padTop + padBottom,
        unit: h / OPTION_UNITS,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx: w / 2,
        hy: h / 2,
        radius: 999,
        bodyX: 0,
        bevel: OPTION_UNITS * 0.42,
        shadow: 0.1,
        shadowSoftness: 30 * TAB_OPTICS,
        shadowOffset: 12 * TAB_OPTICS,
        strength: 1,
        color: surface,
        surface,
        edgeClear: 0,
        refraction: {
          paint: (back) => {
            const dpr = back.getTransform().a;
            back.translate(padX, padTop);
            const now = performance.now();
            const W = back.canvas.width;
            const H = back.canvas.height;
            if (snap.stale || now - snap.at > 500) {
              snap.stale = false;
              snap.at = now;
              const sw = Math.max(1, Math.round(W / 4));
              const sh = Math.max(1, Math.round(H / 4));
              snap.small.width = sw;
              snap.small.height = sh;
              const sc = snap.small.getContext('2d');
              if (sc) {
                sc.setTransform(dpr / 4, 0, 0, dpr / 4, (padX * dpr) / 4, (padTop * dpr) / 4);
                sc.fillStyle = rgbCss(surface);
                sc.fillRect(-padX, -padTop, W, H);
                const root = (options.backdrop ? host.closest(options.backdrop) : null) ?? host.offsetParent ?? document.body;
                drawDom(sc, root, {
                  origin: { left: box.left, top: box.top },
                  region: {
                    left: box.left - padX,
                    top: box.top - padTop,
                    right: box.right + padX,
                    bottom: box.bottom + padBottom,
                  },
                  skip: (el) => el === host,
                  onStale: () => {
                    snap.stale = true;
                    view.dirty = true;
                    engine.wake();
                  },
                });
              }
            }
            back.save();
            back.setTransform(1, 0, 0, 1, 0, 0);
            back.imageSmoothingQuality = 'high';
            back.drawImage(snap.small, 0, 0, W, H);
            back.restore();
            back.globalAlpha = tint;
            back.fillStyle = paint;
            back.fillRect(-padX, -padTop, w + 2 * padX, h + padTop + padBottom);
            back.globalAlpha = 1;
            back.font = font;
            back.textBaseline = 'middle';
            back.fillStyle = ink;
            const mid = h / 2 + 0.5;
            if (still) {
              back.textAlign = 'center';
              back.fillText(labelText, w / 2, mid);
              return;
            }
            const tw = back.measureText(labelText).width + 12;
            back.textAlign = 'left';
            for (let x = -((offset % 1) * tw) - tw; x < w + tw; x += tw) {
              back.fillStyle = ink;
              back.fillText(labelText, x + 6, mid);
              back.fillStyle = dot;
              back.fillRect(x - 2, h / 2 - 1.5, 4, 4);
            }
          },
          refract: 22 * TAB_OPTICS,
          magnify: 0.1,
          dispersion: 0.12,
          blurCenter: 0,
          blurEdge: 2.2,
          frost: 0,
        },
        cursorLight: true,
        pointerLight: true,
        reflection:
          tint > 0.6
            ? undefined
            : {
                height: h,
                paint: (around, reach) => {
                  drawAround(
                    around,
                    document.body,
                    { left: box.left - padX, top: box.top - padTop, width: w + 2 * padX, height: h + padTop + padBottom },
                    reach,
                    {
                      skip: (el) => el === host || el.hasAttribute('data-glass-skip'),
                      onStale: dirty,
                    },
                  );
                },
              },
        screenX: box.left + w / 2,
        screenY: box.top + h / 2,
      };
    },
    drawn: () => {
      host.dataset.glassReady = '';
    },
    lost: () => {
      delete host.dataset.glassReady;
    },
  };

  const dirty = () => {
    view.dirty = true;
    engine.wake();
  };
  const invalidate = () => {
    snap.stale = true;
    view.dirty = true;
    engine.wake();
  };
  invalidators.add(invalidate);

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting;
    dirty();
  });
  io.observe(host);

  const ro = new ResizeObserver(dirty);
  ro.observe(host);
  const parent = host.offsetParent;
  if (parent) ro.observe(parent);

  const enter = (e) => {
    if (e.pointerType === 'mouse') hovered = true;
  };
  const leave = () => {
    hovered = false;
  };
  parent?.addEventListener('pointerenter', enter);
  parent?.addEventListener('pointerleave', leave);
  engine.add(view);

  return {
    setText(nextText) {
      labelText = String(nextText);
      if (srEl) srEl.textContent = labelText;
      if (fallbackEl) {
        const m = fallbackEl.querySelector('[data-glass-marquee]');
        if (m) m.innerHTML = `<span>${escapeHtml(labelText)} · ${escapeHtml(labelText)} ·&nbsp;</span><span>${escapeHtml(labelText)} · ${escapeHtml(labelText)} ·&nbsp;</span>`;
      }
      dirty();
    },
    invalidate,
    destroy() {
      invalidators.delete(invalidate);
      engine.remove(view);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      io.disconnect();
      ro.disconnect();
      parent?.removeEventListener('pointerenter', enter);
      parent?.removeEventListener('pointerleave', leave);
      delete host.dataset.glassReady;
      canvas.remove();
    },
  };
}

// ── GlassActionButton (vanilla port of glass-action-button.tsx) ──────────────

const ACTION_SIZES = {
  sm: { apart: 52, merged: 30, cap: 32 },
  md: { apart: 65, merged: 36, cap: 40 },
  lg: { apart: 78, merged: 42, cap: 48 },
};
const MERGED_SHIFT = 3;
const LETTER = { duration: 0.25, gap: 0.01 };
const SUCCESS_WAIT = 0.6;
const CHECK_DRAW_TIME = 0.54;
const ARROW_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;
const SPINNER_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-glass-spin="" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.22-8.56"/></svg>`;
const CHECK_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path data-glass-draw="" d="M4.5 12.75L10.5 18.75L19.5 5.25"/></svg>`;

export function mountGlassActionButton(button, options = {}) {
  if (!button) return { reset() {}, invalidate() {}, destroy() {} };
  ensureGlassStyles();

  const size = options.size ?? 'lg';
  const s = ACTION_SIZES[size] ?? ACTION_SIZES.lg;
  const material = options.material ?? 'tinted';
  const tint = options.tint ?? 0.6;
  const idleLabel = options.label ?? button.textContent.trim() ?? 'Run';
  const pendingLabel = options.pendingLabel ?? 'Working';
  const successLabel = options.successLabel ?? 'Done';
  const errorLabel = options.errorLabel ?? 'Try again';
  const idleIcon = options.icon ?? ARROW_SVG;
  const resetAfter = options.resetAfter ?? 0;

  let state = 'idle';
  let failed = false;
  let touched = false;
  let runId = 0;
  let resetTimer = 0;

  button.dataset.glassHost = '';
  button.dataset.glassTempo = 'quick';
  button.dataset.state = 'idle';
  button.style.paddingRight = `${s.merged}px`;

  const fadeMask = (to) => `linear-gradient(${to},transparent,#000 8px,#000 calc(100% - 8px),transparent)`;
  const labelMask = `${fadeMask('to right')},${fadeMask('to bottom')}`;

  button.innerHTML = `
    <span aria-hidden="true" class="lg-action-label-box" style="-webkit-mask-image:${labelMask};mask-image:${labelMask};-webkit-mask-composite:source-in;mask-composite:intersect;scale:var(--glass-bend,1);">
      <span class="lg-action-sizer" aria-hidden="true"></span>
      <span class="lg-action-text"></span>
    </span>
    <span aria-hidden="true" class="lg-action-spacer" style="width:${s.apart - s.merged}px"></span>
    <span aria-hidden="true" data-glass-fallback="" class="lg-action-divider" style="right:${s.cap}px"></span>
    <span aria-hidden="true" data-glass-drop="" class="lg-action-drop" style="scale:var(--glass-bend,1)">
      <span class="lg-action-icon">${idleIcon}</span>
    </span>
    <span class="sr-only">${escapeHtml(idleLabel)}</span>
    <span role="status" class="sr-only"></span>
  `;

  const labelBox = button.querySelector('.lg-action-label-box');
  const sizerEl = button.querySelector('.lg-action-sizer');
  const textEl = button.querySelector('.lg-action-text');
  const spacerEl = button.querySelector('.lg-action-spacer');
  const dividerEl = button.querySelector('.lg-action-divider');
  const dropEl = button.querySelector('[data-glass-drop]');
  const iconWrap = button.querySelector('.lg-action-icon');
  const srStatus = button.querySelector('[role="status"]');

  const renderState = () => {
    const label =
      state === 'pending'
        ? pendingLabel
        : state === 'success'
          ? successLabel
          : failed
            ? errorLabel
            : idleLabel;

    button.dataset.state = state;
    button.setAttribute('aria-busy', state === 'pending' ? 'true' : 'false');
    if (state !== 'idle') button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');

    sizerEl.textContent = label;
    const measuredW = Math.ceil(sizerEl.getBoundingClientRect().width);
    if (measuredW > 0) labelBox.style.width = `${measuredW}px`;

    if (touched) {
      textEl.innerHTML = Array.from(
        label,
        (ch, i) => `<span data-glass-letter="" style="--glass-c:${i}">${ch === ' ' ? '&nbsp;' : escapeHtml(ch)}</span>`,
      ).join('');
    } else {
      textEl.textContent = label;
    }

    spacerEl.style.width = `${state === 'idle' ? s.apart - s.merged : 0}px`;
    if (dividerEl) dividerEl.style.display = state === 'idle' ? '' : 'none';
    dropEl.style.translate = state === 'idle' ? '' : `${-MERGED_SHIFT}px`;

    const iconHtml = state === 'pending' ? SPINNER_SVG : state === 'success' ? CHECK_SVG : idleIcon;
    iconWrap.innerHTML = touched ? `<span data-glass-in="" style="display:flex">${iconHtml}</span>` : iconHtml;

    srStatus.textContent =
      state === 'pending' ? pendingLabel : state === 'success' ? successLabel : failed ? errorLabel : '';
  };

  const layer = mountGlassLayer(button, {
    material,
    tint,
    droplet: 'apart',
    backdrop: options.backdrop ?? null,
    swell: true,
    pull: options.pull ?? true,
  });

  renderState();
  const ro = new ResizeObserver(() => {
    const measuredW = Math.ceil(sizerEl.getBoundingClientRect().width);
    if (measuredW > 0) labelBox.style.width = `${measuredW}px`;
  });
  ro.observe(sizerEl);

  const reset = () => {
    clearTimeout(resetTimer);
    runId++;
    state = 'idle';
    failed = false;
    layer.setDroplet('apart');
    renderState();
  };

  const handleClick = () => {
    if (state !== 'idle' || button.disabled) return;
    clearTimeout(resetTimer);
    const id = ++runId;
    const isCurrent = () => button.isConnected && id === runId;

    touched = true;
    failed = false;
    state = 'pending';
    layer.setDroplet('merged');
    renderState();

    const work = new Promise((resolve) => resolve(options.onAction?.()));
    const land = () => {
      if (!isCurrent()) return;
      state = 'success';
      renderState();
      const entrance = LETTER.duration + LETTER.gap * Math.max(0, Array.from(successLabel).length - 1);
      const pulseHold = Math.max(entrance, CHECK_DRAW_TIME) + SUCCESS_WAIT;
      layer.pulse(pulseHold);
      if (resetAfter > 0) {
        resetTimer = window.setTimeout(() => {
          if (isCurrent()) reset();
        }, resetAfter);
      }
    };
    const fail = (err) => {
      if (isCurrent()) {
        state = 'idle';
        failed = true;
        layer.setDroplet('apart');
        renderState();
      }
      options.onActionError?.(err);
    };

    const turn = options.sweep === true ? {} : options.sweep || null;
    if (!turn) {
      work.then(land, fail);
      return;
    }

    const change = () => {
      if (!isCurrent()) return;
      land();
      return turn.change?.();
    };
    const from = sweepFrom(button, turn.from ?? 'center');
    if (material === 'clear') from.under = null;
    if (sweepPage({ ...from, colors: turn.colors, tune: turn.tune, work, change })) {
      work.catch(fail);
    } else {
      work.then(change, fail);
    }
  };

  button.addEventListener('click', handleClick);

  return {
    reset,
    invalidate: () => layer.invalidate(),
    destroy() {
      clearTimeout(resetTimer);
      ro.disconnect();
      button.removeEventListener('click', handleClick);
      layer.destroy();
    },
  };
}

// ── GlassSlideToConfirm (vanilla port of glass-slide-to-confirm.tsx) ─────────

const SLIDE_FLICK = { speed: 0.6, from: 0.5, window: 80 };
const SLIDE_SWELL = 0.12;
const STRETCH_W = 0.2;
const STRETCH_H = 0.12;
const TAIL = { omega: 17, zeta: 0.8 };
const NECK_SLOPE = 0.2;
const NECK_PINCH = 0.74;
const BULGE = 0.043;
const BULGE_REACH = 1.35;
const BULGE_SPEED = 0.8;
const MEMBRANE = { omega: 24, zeta: 0.32 };
const RUBBER_TRACK = 0.78;
const OVERFLOW = 16;
const WALL_GIVE = 0.75;
const SQUASH_RATE = 1.15;
const SQUASH = 0.2;
const SQUASH_TALL = 0.6;
const FILL_BULGE = 0.8;
const FILL_SHOWN = 6;
const REST_CLIP = 'inset(8px 0 round 999px)';
const HOLD_SECONDS = 0.9;
const HINT_EVERY = 4200;
const SHIMMER = { seconds: 2, spread: 2, reach: 75 };
const SPIN_AT = 0.6;
const SPIN = { omega: 18, zeta: 1 };
const DISSOLVE = { omega: 40, zeta: 1 };
const MORPH = { omega: 20, zeta: 1 };
const SWAP = { omega: 30, zeta: 1 };
const SWAP_SCALE = 0.25;
const SWAP_BLUR = 4;
const REFORM = 0.75;
const REOPEN = 0.09;
const POP = 0.12;
const POP_KICK_X = 29;
const POP_KICK_Y = 18.7;
const DRAWN = 0.99;
const DRAW = { omega: 13.4, zeta: 1 };
const HOME = { omega: 22, zeta: 0.75 };

const CHEVRON = [9.5, 5.5, 16, 12, 9.5, 18.5];
const CHECK_PTS = [4.5, 12.75, 10.5, 18.75, 19.5, 5.25];
const markPath = (k) => {
  const p = CHEVRON.map((from, i) => +lerp(from, CHECK_PTS[i], k).toFixed(2));
  return `M${p[0]} ${p[1]}L${p[2]} ${p[3]}L${p[4]} ${p[5]}`;
};

export function mountGlassSlideToConfirm(root, options = {}) {
  if (!root) return { reset() {}, setDisabled() {}, invalidate() {}, destroy() {} };
  ensureGlassStyles();
  ensureGlobalPaletteObserver();

  const live = {
    label: options.label ?? root.dataset.label ?? 'Slide to confirm',
    pendingLabel: options.pendingLabel ?? 'Working',
    successLabel: options.successLabel ?? 'Confirmed',
    errorLabel: options.errorLabel ?? 'Try again',
    threshold: options.threshold ?? 0.9,
    resetAfter: options.resetAfter ?? 0,
    hint: options.hint ?? true,
    shimmer: options.shimmer ?? true,
    fill: options.fill ?? true,
    mirror: options.mirror ?? false,
    disabled: options.disabled ?? false,
    fillClass: options.fillClass ?? 'lg-slide-fill-blue',
    sweep: options.sweep ?? null,
    onConfirm: options.onConfirm,
    onConfirmError: options.onConfirmError,
    state: 'idle',
  };

  let failed = false;
  let resetTimer = 0;
  let lastStatus = '';

  const maskCss = (letters) => {
    const m = `linear-gradient(90deg,#0000,#000,#0000) center / ${2 * SHIMMER.spread * letters}px 100% no-repeat`;
    return `mask:${m};-webkit-mask:${m};`;
  };

  root.setAttribute('role', 'slider');
  root.tabIndex = live.disabled ? -1 : 0;
  root.setAttribute('aria-label', live.label);
  root.setAttribute('aria-valuemin', '0');
  root.setAttribute('aria-valuemax', '100');
  root.setAttribute('aria-valuenow', '0');
  root.setAttribute('aria-busy', 'false');
  root.dataset.glassHost = '';
  root.dataset.state = 'idle';

  const currentText = () => (failed ? live.errorLabel : live.label);
  const renderText = () => {
    const text = currentText();
    const shimmers = live.shimmer && !failed && !live.disabled;
    const labelEl = root.querySelector('[data-glass-slide="label"]');
    const copyEl = root.querySelector('[data-glass-slide="copy"]');
    if (labelEl) {
      labelEl.classList.toggle('is-error', failed);
      labelEl.innerHTML = shimmers
        ? `<span class="lg-slide-shimmer-wrap"><span class="lg-slide-dim">${escapeHtml(text)}</span><span data-glass-slide="band" class="lg-slide-band" style="${maskCss(text.length)}"><span class="lg-slide-lit">${escapeHtml(text)}</span></span></span>`
        : escapeHtml(text);
    }
    if (copyEl) copyEl.textContent = text;
  };

  root.innerHTML = `
    <span aria-hidden="true" data-glass-slide="track" class="lg-slide-track">
      <span data-glass-slide="bed" class="lg-slide-bed" style="clip-path:${REST_CLIP}"></span>
      <span data-glass-slide="done" class="lg-slide-done ${live.fillClass}"></span>
      <span data-glass-slide="status" class="lg-slide-status"><span></span></span>
    </span>
    <span aria-hidden="true" data-glass-slide="label" class="lg-slide-label"></span>
    <span aria-hidden="true" data-glass-slide="fill" class="lg-slide-fill ${live.fillClass}" style="clip-path:${REST_CLIP}">
      <span data-glass-slide="copy" class="lg-slide-copy"></span>
    </span>
    <span aria-hidden="true" data-glass-slide="thumb" class="lg-slide-thumb">
      <span data-glass-slide="disc" class="lg-slide-disc"></span>
      <span data-glass-slide="mark" class="lg-slide-mark">
        <span data-glass-slide="glyph" class="lg-slide-glyph">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path data-glass-slide="ink" d="${markPath(0)}"/></svg>
        </span>
      </span>
      <span data-glass-slide="spinner" class="lg-slide-stacked">${SPINNER_SVG}</span>
      <span data-glass-slide="check" class="lg-slide-stacked lg-slide-check">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="${markPath(1)}"/></svg>
      </span>
    </span>
    <span role="status" class="sr-only"></span>
  `;

  renderText();

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    zIndex: '30',
    maxWidth: 'none',
    pointerEvents: 'none',
    width: '0px',
    height: '0px',
  });
  root.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const part = (name) => root.querySelector(`[data-glass-slide="${name}"]`);
  const track = part('track');
  const bed = part('bed');
  const label = part('label');
  const fillEl = part('fill');
  const copy = part('copy');
  const status = part('status');
  const thumb = part('thumb');
  const disc = part('disc');
  const done = part('done');
  const mark = part('mark');
  const glyph = part('glyph');
  const spinner = part('spinner');
  const check = part('check');
  const srStatus = root.querySelector('[role="status"]');
  const ink = mark.querySelector('[data-glass-slide="ink"]');
  const checkPath = check.querySelector('path');

  let engine = getGlassEngine();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let W = 0;
  let h = 0;
  let d = 0;
  let pad = 0;
  let travel = 1;
  let color = [1, 1, 1];
  let fillColor = [0.2, 0.57, 1];
  let surface = [1, 1, 1];
  let input = 'none';
  let locked = false;
  let arrived = false;
  let reopening = false;
  let dragGoal = 0;
  let grab = 0;
  let finger = -1;
  let trail = [];
  let hold = 0;
  let keyValue = 0;
  let nudged = false;
  let lensOn = false;
  let valueNow = '0';

  const x = { x: 0, v: 0 };
  const tail = { x: 0, v: 0 };
  let stretchX = 1;
  let stretchY = 1;
  let shown = 0;
  const swell = { x: 0, v: 0 };
  let margin = 8;
  let rim = 8;
  let shaped = false;
  let fillVeil = '';
  let homing = false;
  let bulged = false;
  const press = { x: 0, v: 0 };
  const collapse = { x: 0, v: 0 };
  const spin = { x: 0, v: 0 };
  const dissolve = { x: 0, v: 0 };
  const morph = { x: 0, v: 0 };
  const swap = { x: 0, v: 0 };
  const popX = { x: 0, v: 0 };
  const popY = { x: 0, v: 0 };
  let greeted = false;
  let marks = '';
  let faded = false;
  let shimmering = false;
  let bands = [];

  const syncShimmer = () => {
    const band = part('band');
    const lit = band?.firstElementChild;
    const shimmers = live.shimmer && !failed && !live.disabled;
    const on = !!band && !!lit && shimmers && view.visible && !faded && !reduced.matches;
    if (on === shimmering) return;
    shimmering = on;
    bands.forEach((one) => one.cancel());
    bands = [];
    if (!on || !band || !lit) return;
    const to = `translateX(${SHIMMER.reach}%)`;
    const from = `translateX(${-SHIMMER.reach}%)`;
    const timing = { duration: SHIMMER.seconds * 1000, iterations: Infinity };
    bands = [band.animate({ transform: [from, to] }, timing), lit.animate({ transform: [to, from] }, timing)];
  };

  let scratch = null;
  let litPicture = null;
  let litKey = '';
  const forgetLit = () => {
    litKey = '';
  };

  const paintBand = (back, origin) => {
    const band = shimmering ? part('band') : null;
    const lit = band?.firstElementChild;
    if (!band || !lit) return;
    const at = lit.getBoundingClientRect();
    const lane = band.getBoundingClientRect();
    const wide = Math.ceil(at.width);
    const tall = Math.ceil(at.height);
    const pen = (scratch ??= document.createElement('canvas')).getContext('2d');
    const inkCtx = (litPicture ??= document.createElement('canvas')).getContext('2d');
    if (!pen || !inkCtx || !wide || !tall) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    scratch.width = Math.ceil(wide * dpr);
    scratch.height = Math.ceil(tall * dpr);
    const look = getComputedStyle(lit);
    const key = `${wide}|${tall}|${dpr}|${lit.textContent}|${look.color}|${look.font}|${look.letterSpacing}|${look.textTransform}|${look.direction}|${document.documentElement.lang}`;
    if (key !== litKey) {
      litKey = key;
      litPicture.width = scratch.width;
      litPicture.height = scratch.height;
      inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawDom(inkCtx, lit, { origin: at });
    }
    pen.drawImage(litPicture, 0, 0);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mid = lane.left + lane.width / 2 - at.left;
    const half = SHIMMER.spread * (lit.textContent ?? '').length;
    const light = pen.createLinearGradient(mid - half, 0, mid + half, 0);
    light.addColorStop(0, 'rgba(0,0,0,0)');
    light.addColorStop(0.5, '#000');
    light.addColorStop(1, 'rgba(0,0,0,0)');
    pen.globalCompositeOperation = 'destination-in';
    pen.fillStyle = light;
    pen.fillRect(0, 0, wide, tall);
    back.save();
    if (fillVeil !== 'hidden') {
      const ahead = fillEl.getBoundingClientRect().right - origin.left;
      back.beginPath();
      back.rect(ahead, -1e4, 2e4, 2e4);
      back.clip();
    }
    back.globalAlpha = Number(label.style.opacity || 1);
    back.drawImage(scratch, at.left - origin.left, at.top - origin.top, wide, tall);
    back.restore();
  };

  const setSlideState = (nextState) => {
    live.state = nextState;
    root.dataset.state = nextState;
    root.setAttribute('aria-busy', nextState === 'pending' ? 'true' : 'false');
    if (live.disabled || nextState !== 'idle') root.setAttribute('aria-disabled', 'true');
    else root.removeAttribute('aria-disabled');

    const statusText =
      nextState === 'pending' ? live.pendingLabel : nextState === 'success' ? live.successLabel : '';
    if (statusText) {
      lastStatus = statusText;
      const span = status.firstElementChild;
      if (span) {
        span.textContent = lastStatus;
        span.setAttribute('data-glass-in', '');
      }
    }
    if (srStatus) srStatus.textContent = statusText || (failed ? live.errorLabel : '');

    if (nextState === 'success' && live.resetAfter > 0) {
      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => toIdle(false), live.resetAfter);
    }
    syncShimmer();
    wake();
  };

  const toIdle = (hasFailed) => {
    clearTimeout(resetTimer);
    failed = hasFailed;
    renderText();
    setSlideState('idle');
    if (locked) {
      arrived = false;
      reopening = true;
      input = 'none';
      wake();
    }
  };

  const runAction = async () => {
    if (live.state !== 'idle' || live.disabled) return;
    clearTimeout(resetTimer);
    failed = false;
    renderText();
    setSlideState('pending');

    const execute = async () => {
      try {
        await live.onConfirm?.();
        return true;
      } catch (err) {
        toIdle(true);
        live.onConfirmError?.(err);
        return false;
      }
    };

    const turn = live.sweep === true ? {} : live.sweep || null;
    if (!turn) {
      const ok = await execute();
      if (ok) setSlideState('success');
      return;
    }

    const work = new Promise((resolve) => resolve(live.onConfirm?.()));
    const from = sweepFrom(root, turn.from ?? 'right');
    const change = () => {
      setSlideState('success');
      return turn.change?.();
    };
    if (sweepPage({ ...from, colors: turn.colors, tune: turn.tune, work, change })) {
      work.catch((err) => {
        toIdle(true);
        live.onConfirmError?.(err);
      });
    } else {
      work.then(change, (err) => {
        toIdle(true);
        live.onConfirmError?.(err);
      });
    }
  };

  const measure = () => {
    W = root.offsetWidth;
    h = root.offsetHeight;
    d = thumb.offsetWidth;
    pad = (h - d) / 2;
    travel = Math.max(1, W - h);
    margin = Math.max(0, -bed.offsetTop);
    rim = Math.max(0, pad - fillEl.offsetTop);
    root.style.setProperty('--glass-slide-ink', getComputedStyle(fillEl).color);
    copy.style.width = `${W - h}px`;
    if (arrived && input === 'none') x.x = tail.x = travel;
    if (engine) {
      const c = engine.resolveColor(getComputedStyle(disc).backgroundColor);
      color = [c[0], c[1], c[2]];
      const f = engine.resolveColor(getComputedStyle(done).backgroundColor);
      fillColor = [f[0], f[1], f[2]];
      const pg = engine.resolveColor(surfaceColorOf(root.parentElement));
      surface = [pg[0], pg[1], pg[2]];
    }
  };

  const write = () => {
    const p = clamp(x.x / travel);
    const c = clamp(collapse.x);
    const off = c * travel;
    const r = d / 2;
    const push = input === 'drag' ? 0 : Math.max(0, -x.x);
    const squash = Math.min(SQUASH, (SQUASH_RATE * push) / d);
    const at = Math.max(x.x, -(pad + r * squash));
    shown = at;
    const back = Math.min(0, shown + r * squash);
    const tailAt = Math.max(0, tail.x - off - back);
    const headAt = Math.max(0, shown - off - back);
    const gap = headAt - tailAt;
    const shift = 12 * p;
    const speed = clamp(Math.abs(x.v) / (22 * d));
    const lead = Math.min(OVERFLOW, WALL_GIVE * Math.min(pad, Math.max(0, -at)));
    const stretch = Math.min(OVERFLOW, RUBBER_TRACK * Math.max(0, at - travel));
    stretchX = (1 + STRETCH_W * speed) * (1 - squash) * (1 + POP * popX.x);
    stretchY = (1 - STRETCH_H * speed) * (1 + SQUASH_TALL * squash) * (1 + POP * popY.x);
    disc.style.scale =
      Math.abs(stretchX - 1) > 0.004 || Math.abs(stretchY - 1) > 0.004
        ? `${stretchX.toFixed(3)} ${stretchY.toFixed(3)}`
        : '';
    const fade = String(+((1 - 0.7 * p) * (1 - smooth(0, 1 / 3, c))).toFixed(3));
    const amp = Math.max(0, swell.x) * BULGE * h * (1 + BULGE_SPEED * speed);
    const reach = (BULGE_REACH * d) / 2;
    thumb.style.translate = `${shown.toFixed(2)}px`;
    track.style.left = `${(off - lead).toFixed(2)}px`;
    track.style.right = `${(-stretch).toFixed(2)}px`;
    fillEl.style.translate = `${(off + back).toFixed(2)}px`;
    fillEl.style.width = `${(Math.max(tailAt, headAt) + d).toFixed(2)}px`;

    const lift = amp * FILL_BULGE;
    if (gap > 0.5 || lift > 0.02) {
      const a = tailAt + r;
      const b = headAt + r;
      const rise = (pos) => lift * Math.exp(-(((pos - b) / reach) ** 2));
      const steps = Math.max(1, Math.round((a - r) / 6));
      let upper = '';
      let lower = '';
      for (let i = 0; i <= steps; i++) {
        const pos = r + ((a - r) * i) / steps;
        const up = rise(pos);
        upper += `L${pos.toFixed(1)} ${(rim - up).toFixed(2)}`;
        lower = `L${pos.toFixed(1)} ${(rim + d + up).toFixed(2)}${lower}`;
      }
      let end = a;
      let over = '';
      let under = '';
      if (gap > 0.5) {
        const waist = Math.min(NECK_SLOPE * gap, NECK_PINCH * r);
        const mid = (a + gap / 2).toFixed(1);
        const top = (rim + waist).toFixed(2);
        const low = (rim + d - waist).toFixed(2);
        over = `C${mid} ${top} ${mid} ${top} ${b.toFixed(1)} ${(rim - rise(b)).toFixed(2)}`;
        under = `C${mid} ${low} ${mid} ${low} ${a.toFixed(1)} ${(rim + d + rise(a)).toFixed(2)}`;
        end = b;
      }
      const first = rise(r);
      const last = rise(end);
      const cap = (by) => `A${r} ${(r + by).toFixed(2)} 0 0 1 `;
      fillEl.style.clipPath = `path('M${r} ${(rim - first).toFixed(2)}${upper}${over}${cap(last)}${end.toFixed(1)} ${(rim + d + last).toFixed(2)}${under}${lower}${cap(first)}${r} ${(rim - first).toFixed(2)}Z')`;
      shaped = true;
    } else if (shaped) {
      fillEl.style.clipPath = REST_CLIP;
      shaped = false;
    }

    const out = Math.max(tailAt, headAt) - 0.5;
    const show = live.fill ? lerp(lensOn ? clamp(press.x) : 0, 1, clamp(out / FILL_SHOWN)) : 0;
    const veil = show < 0.01 ? 'hidden' : show > 0.99 ? '' : String(+show.toFixed(3));
    if (veil !== fillVeil) {
      fillVeil = veil;
      fillEl.style.visibility = veil === 'hidden' ? 'hidden' : '';
      fillEl.style.opacity = veil === 'hidden' ? '' : veil;
    }

    const width = W - off + lead + stretch;
    if (amp > 0.02 && width - h > 1) {
      const R = h / 2;
      const centre = pad + shown + d / 2 - off + lead;
      const rise = (pos) => amp * Math.exp(-(((pos - centre) / reach) ** 2));
      const steps = Math.max(2, Math.round((width - h) / 6));
      let upper = '';
      let lower = '';
      for (let i = 0; i <= steps; i++) {
        const pos = R + ((width - h) * i) / steps;
        const up = rise(pos);
        upper += `L${pos.toFixed(1)} ${(margin - up).toFixed(2)}`;
        lower = `L${pos.toFixed(1)} ${(margin + h + up).toFixed(2)}${lower}`;
      }
      const start = rise(R);
      const end = rise(width - R);
      const cap = (by) => `A${R} ${(R + by).toFixed(2)} 0 0 1 `;
      bed.style.clipPath = `path('M${R} ${(margin - start).toFixed(2)}${upper}${cap(end)}${(width - R).toFixed(1)} ${(margin + h + end).toFixed(2)}${lower}${cap(start)}${R} ${(margin - start).toFixed(2)}Z')`;
      bulged = true;
    } else if (bulged) {
      bed.style.clipPath = REST_CLIP;
      bulged = false;
    }

    label.style.translate = `${shift.toFixed(2)}px`;
    label.style.opacity = fade;
    faded = +fade < 0.01;
    copy.style.translate = `${(shift - off - back).toFixed(2)}px`;
    copy.style.opacity = fade;
    status.style.opacity = String(+smooth(0.5, 1, c).toFixed(3));

    const s = +clamp(spin.x).toFixed(3);
    const u = +clamp(dissolve.x).toFixed(3);
    const k = +clamp(morph.x).toFixed(3);
    const v = +clamp(swap.x).toFixed(3);
    const next = `${s} ${u} ${k} ${v} ${lensOn}`;
    if (next !== marks) {
      marks = next;
      done.style.opacity = lensOn ? '0' : String(+Math.sqrt(u).toFixed(3));
      bed.style.opacity = u > 0 ? String(+(1 - u).toFixed(3)) : '';
      disc.style.opacity = u > 0 && !lensOn ? String(+(1 - u).toFixed(3)) : '';
      mark.style.opacity = String(+((1 - s) * (1 - v)).toFixed(3));
      spinner.style.opacity = String(s);
      check.style.opacity = String(+((1 - s) * v).toFixed(3));
      if (ink && checkPath) {
        const dPath = markPath(k);
        ink.setAttribute('d', dPath);
        checkPath.setAttribute('d', dPath);
      } else if (glyph) {
        const leave = v > 0 && v < 1;
        glyph.style.scale = leave ? String(+lerp(1, SWAP_SCALE, v).toFixed(3)) : '';
        glyph.style.filter = leave ? `blur(${+(SWAP_BLUR * v).toFixed(2)}px)` : '';
        check.style.scale = leave ? String(+lerp(SWAP_SCALE, 1, v).toFixed(3)) : '';
        check.style.filter = leave ? `blur(${+(SWAP_BLUR * (1 - v)).toFixed(2)}px)` : '';
      }
    }
    const now = String(Math.round(p * 100));
    if (now !== valueNow) root.setAttribute('aria-valuenow', (valueNow = now));
  };

  const stopLens = () => {
    if (!lensOn) return;
    lensOn = false;
    press.x = press.v = 0;
    delete root.dataset.glassMoving;
    delete root.dataset.glassTraveling;
    view.dirty = true;
  };
  const startLens = () => {
    if (lensOn || !engine || !view.visible || reduced.matches) return;
    measure();
    lensOn = true;
  };
  const commit = () => {
    locked = true;
    input = 'none';
    root.style.cursor = '';
  };

  let early = null;
  let active = false;
  const tick = (dt, still) => {
    early = active && lensOn ? root.getBoundingClientRect() : null;
    active = step(dt, still);
    return active;
  };

  const step = (dt, still) => {
    let goal = locked ? travel : 0;
    if (input === 'drag') {
      goal = dragGoal < 0 ? (pad * dragGoal) / (d / 2 - dragGoal) : Math.min(dragGoal, travel);
    } else if (input === 'keys') {
      goal = keyValue * travel;
    } else if (input === 'hold') {
      hold = still ? 1 : Math.min(1, hold + dt / HOLD_SECONDS);
      goal = hold * travel;
      if (hold >= 1) commit();
    }
    let moving = false;
    if (still) {
      x.x = tail.x = goal;
      x.v = tail.v = swell.x = swell.v = 0;
      stopLens();
    } else {
      const following = input === 'drag' || input === 'hold';
      if (input !== 'none') homing = false;
      const a = stepSpring(x, goal, following ? SPRINGS.drag : homing ? HOME : SPRINGS.slide, dt);
      if (!a) homing = false;
      const open = lensOn && (following || Math.abs(x.x - goal) > d * 0.06);
      const b = lensOn && stepSpring(press, open ? 1 : 0, SPRINGS.press, dt);
      if (lensOn) {
        const landing = locked && input === 'none' && !live.fill && press.x > 0.5;
        if (!open && !landing) delete root.dataset.glassTraveling;
        else if ('glassMoving' in root.dataset) root.dataset.glassTraveling = '';
      }
      const c = stepSpring(tail, x.x, TAIL, dt);
      const e = stepSpring(swell, following ? 1 : 0, MEMBRANE, dt);
      moving = a || b || c || e;
    }

    if (locked && !arrived && !reopening && Math.abs(x.x - travel) <= d * 0.06) {
      arrived = true;
      nudged = true;
      runAction();
    }
    const target = arrived ? 1 : 0;
    let closing = false;
    if (still) {
      collapse.x = target;
      collapse.v = 0;
    } else {
      closing = stepSpring(collapse, target, DRAW, dt);
    }

    let freed = false;
    if (reopening && collapse.x <= REOPEN) {
      reopening = locked = false;
      freed = homing = true;
    }
    const now = live.state;
    const confirmed = now === 'success' && input === 'none' && collapse.x > DRAWN;
    if (confirmed && !greeted && !still) {
      popX.v += POP_KICK_X;
      popY.v += POP_KICK_Y;
      engine?.light(view, { on: disc, press: true, brief: true });
    }
    greeted = confirmed;
    const spinGoal = now === 'pending' && collapse.x > SPIN_AT ? 1 : 0;
    const dissolveGoal = confirmed || (now !== 'success' && dissolve.x > 0.5 && collapse.x > REFORM) ? 1 : 0;
    const morphGoal = confirmed ? 1 : 0;
    let marking = false;
    if (still) {
      spin.x = spinGoal;
      dissolve.x = swap.x = dissolveGoal;
      morph.x = morphGoal;
      popX.x = popY.x = 0;
      spin.v = dissolve.v = morph.v = swap.v = popX.v = popY.v = 0;
    } else {
      const a = stepSpring(spin, spinGoal, spinGoal ? SPIN : DISSOLVE, dt);
      const b = stepSpring(dissolve, dissolveGoal, DISSOLVE, dt);
      const c = stepSpring(morph, morphGoal, MORPH, dt);
      const e = stepSpring(swap, dissolveGoal, ink ? DISSOLVE : SWAP, dt);
      const f = stepSpring(popX, 0, SPRINGS.hoverX, dt);
      const g = stepSpring(popY, 0, SPRINGS.hoverY, dt);
      marking = a || b || c || e || f || g;
    }
    write();
    syncShimmer();
    const glinting = shimmering && lensOn && press.x > 0.05;
    return moving || closing || marking || freed || glinting || (input === 'hold' && !still);
  };

  let raf = 0;
  let last = 0;
  const loop = (now) => {
    raf = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    if (tick(dt, reduced.matches)) raf = requestAnimationFrame(loop);
    else last = 0;
  };
  const wake = () => {
    if (engine) engine.wake();
    else if (!raf) raf = requestAnimationFrame(loop);
  };

  const view = {
    canvas,
    ctx,
    dirty: false,
    visible: false,
    step: tick,
    lens: (refresh) => {
      if (!lensOn || !engine) return null;
      if (refresh) {
        measure();
        forgetLit();
      }
      const p = clamp(press.x, -0.12, 1.15);
      const pc = clamp(press.x);
      const frost = 1 - pc;
      const spill = live.state !== 'idle' ? 72 : 0;
      const padX = Math.round(d * 0.75 + 12) + OVERFLOW + spill;
      const padTop = Math.round(d * 0.3 + 6) + spill;
      const padBottom = Math.round(d * 1.1 + 8) + spill;
      const box = early ?? root.getBoundingClientRect();
      early = null;
      const cx = pad + shown + d / 2;
      const gl = engine;
      return {
        left: -padX,
        top: -padTop,
        width: W + 2 * padX,
        height: h + padTop + padBottom,
        unit: d / OPTION_UNITS,
        cx: padX + cx,
        cy: padTop + h / 2,
        hx: (d / 2) * (1 + SLIDE_SWELL * p) * stretchX,
        hy: (d / 2) * (1 + SLIDE_SWELL * p) * stretchY,
        radius: 999,
        bodyX: 0,
        bevel: lerp(OPTION_UNITS * 0.42, 62 * TAB_OPTICS, pc),
        shadow: 0.12 * lerp(0.55, 1, pc),
        shadowSoftness: 34 * TAB_OPTICS * lerp(0.6, 1, pc),
        shadowOffset: 22 * TAB_OPTICS * lerp(0.5, 1, pc),
        strength: 1,
        color: mixRgb(color, fillColor, clamp(dissolve.x)),
        surface,
        edgeClear: 0,
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            drawDom(back, root, {
              origin: box,
              skip: (el) => el === canvas || el === thumb || el.dataset?.glassSlide === 'band',
              onStale: () => {
                view.dirty = true;
                gl.wake();
              },
            });
            paintBand(back, box);
          },
          refract: lerp(6, 37, pc) * TAB_OPTICS * lerp(0.06, 1, pc),
          magnify: 0.12 * pc,
          dispersion: 0.12 * pc,
          blurCenter: lerp(0.35, 4, frost),
          blurEdge: lerp(2.2, 4, frost),
          frost,
          part: true,
        },
        cursorLight: true,
        pointerLight: true,
        reflection: live.mirror
          ? {
              height: d,
              paint: (around, reach) => {
                drawAround(
                  around,
                  document.body,
                  { left: box.left - padX, top: box.top - padTop, width: W + 2 * padX, height: h + padTop + padBottom },
                  reach,
                  {
                    skip: (el) => el === canvas || el === thumb || el.hasAttribute('data-glass-skip'),
                    onStale: () => {
                      view.dirty = true;
                      gl.wake();
                    },
                  },
                );
              },
            }
          : undefined,
        screenX: box.left + cx,
        screenY: box.top + h / 2,
      };
    },
    drawn: () => {
      if (!lensOn || 'glassMoving' in root.dataset) return;
      root.dataset.glassMoving = '';
      if (input !== 'none' || press.x > 0.05) root.dataset.glassTraveling = '';
    },
    lost: () => {
      engine = null;
      stopLens();
      wake();
    },
  };

  const usable = () => !locked && !live.disabled && live.state === 'idle';
  const localX = (e) => e.clientX - root.getBoundingClientRect().left;

  const onMove = (e) => {
    if (input !== 'drag' || e.pointerId !== finger) return;
    dragGoal = localX(e) - grab;
    const t = e.timeStamp;
    trail.push({ x: dragGoal, t });
    while (trail.length > 2 && t - trail[0].t > SLIDE_FLICK.window) trail.shift();
    if (dragGoal >= travel) commit();
    wake();
  };

  const onUp = (e) => {
    if (input !== 'drag' || e.pointerId !== finger) return;
    finger = -1;
    root.style.cursor = '';
    const way = clamp(dragGoal, 0, travel) / travel;
    const first = trail[0];
    const speed =
      first && e.timeStamp - first.t > 0 && e.timeStamp - first.t <= SLIDE_FLICK.window * 2
        ? (dragGoal - first.x) / (e.timeStamp - first.t)
        : 0;
    trail = [];
    if (e.type === 'pointerup' && (way >= live.threshold || (way >= SLIDE_FLICK.from && speed >= SLIDE_FLICK.speed))) {
      commit();
    } else {
      input = 'none';
    }
    wake();
  };

  const onDown = (e) => {
    if (e.button !== 0 || input === 'drag' || !usable()) return;
    const at = localX(e);
    const left = pad + x.x;
    if (at < left - 10 || at > left + d + 10) return;
    nudged = true;
    input = 'drag';
    finger = e.pointerId;
    grab = at - x.x;
    dragGoal = x.x;
    trail = [{ x: x.x, t: e.timeStamp }];
    try {
      root.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    root.style.cursor = 'grabbing';
    startLens();
    wake();
  };

  const onKeyDown = (e) => {
    if (!usable()) return;
    const k = e.key;
    const stepSize =
      k === 'ArrowRight' || k === 'ArrowUp'
        ? 0.1
        : k === 'ArrowLeft' || k === 'ArrowDown'
          ? -0.1
          : k === 'PageUp'
            ? 0.25
            : k === 'PageDown'
              ? -0.25
              : 0;
    const holds = k === ' ' || k === 'Enter';
    if (!stepSize && !holds && k !== 'Home' && k !== 'End') return;
    e.preventDefault();
    if (input === 'drag' || (holds && e.repeat)) return;
    nudged = true;
    if (holds) {
      input = 'hold';
      hold = clamp(x.x / travel);
    } else {
      keyValue = k === 'Home' ? 0 : k === 'End' ? 1 : clamp((input === 'keys' ? keyValue : 0) + stepSize);
      input = 'keys';
      if (keyValue >= 0.999) commit();
      else if (keyValue <= 0.001) input = 'none';
    }
    startLens();
    wake();
  };

  const letGo = () => {
    if (input !== 'hold' && input !== 'keys') return;
    input = 'none';
    wake();
  };
  const onKeyUp = (e) => {
    if (input === 'hold' && (e.key === ' ' || e.key === 'Enter')) letGo();
  };

  const invalidate = () => {
    forgetLit();
    measure();
    view.dirty = true;
    wake();
  };
  invalidators.add(invalidate);

  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('keyup', onKeyUp);
  root.addEventListener('blur', letGo);

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting;
    if (view.visible) {
      startLens();
      view.dirty = true;
      wake();
    }
    syncShimmer();
  });
  io.observe(root);

  const ro = new ResizeObserver(() => {
    measure();
    write();
    if (lensOn) view.dirty = true;
    wake();
  });
  ro.observe(root);

  const nudge = setInterval(() => {
    if (nudged || !live.hint || !usable() || input !== 'none' || !view.visible || reduced.matches || document.hidden) {
      return;
    }
    x.v = 8 * d;
    wake();
  }, HINT_EVERY);

  measure();
  write();
  engine?.add(view);
  const stopPull = live.sweep ? pullPage(root, live.sweep?.from ?? 'right') : null;

  return {
    reset() {
      toIdle(false);
    },
    setMirror(v) {
      live.mirror = !!v;
      view.dirty = true;
      wake();
    },
    setDisabled(v) {
      live.disabled = !!v;
      root.tabIndex = live.disabled ? -1 : 0;
      if (live.disabled) root.dataset.disabled = '';
      else delete root.dataset.disabled;
      if (live.disabled && !arrived && !reopening) {
        finger = -1;
        trail = [];
        root.style.cursor = '';
        input = 'none';
        locked = false;
      }
      renderText();
      syncShimmer();
      wake();
    },
    invalidate,
    destroy() {
      invalidators.delete(invalidate);
      stopPull?.();
      clearTimeout(resetTimer);
      clearInterval(nudge);
      cancelAnimationFrame(raf);
      engine?.remove(view);
      bands.forEach((one) => one.cancel());
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      io.disconnect();
      ro.disconnect();
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('keyup', onKeyUp);
      root.removeEventListener('blur', letGo);
      root.style.cursor = '';
      delete root.dataset.glassMoving;
      delete root.dataset.glassTraveling;
      root.style.removeProperty('--glass-slide-ink');
      canvas.remove();
    },
  };
}

// ── Tactile Controls (RangeSlider, Switch, Checkbox) ─────────────────────────

function snapValue(raw, min, max, step) {
  const clamped = Math.min(max, Math.max(min, raw));
  const snapped = min + Math.round((clamped - min) / step) * step;
  const decimals = (String(step).split('.')[1] || '').length;
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
}

const SLIDER_TRACK = 32;
const SLIDER_LENS = { w: 245, h: 120 };
const SLIDER_REST = { w: 132, h: 68 };
const SLIDER_PRESS_LEAD = 22;
const SLIDER_MARGIN = { x: 80, top: 80, bottom: 220 };
const SLIDER_HEIGHTS = { sm: 8, md: 12, lg: 18, xl: 26 };

export function mountGlassSlider(host, options = {}) {
  if (!host) return { setValue() {}, getValue: () => 0, invalidate() {}, destroy() {} };

  const min = options.min ?? 0;
  const max = options.max ?? 100;
  const step = options.step ?? 1;
  const size = options.size ?? 'md';
  const color = options.color;
  const restFrost = options.restFrost ?? 1;
  const lensScale = Math.min(1, Math.max(SLIDER_REST.h / SLIDER_LENS.h, options.lensScale ?? 1)) || 1;
  const refraction = options.refraction ?? 37;
  const dispersion = options.dispersion ?? 0.12;
  const rimIntensity = options.rimIntensity ?? 0.55;
  const magnification = options.magnification ?? 0;

  let current = snapValue(options.value ?? 50, min, max, step);
  const fractionOf = (v) => (max > min ? saturate((v - min) / (max - min)) : 0);

  const unit = (SLIDER_HEIGHTS[size] ?? SLIDER_HEIGHTS.md) / SLIDER_TRACK;
  const areaH = SLIDER_REST.h * unit + 8;

  host.classList.add('lg-ctrl-slider-track');
  host.setAttribute('role', 'slider');
  host.tabIndex = 0;
  if (options.label) host.setAttribute('aria-label', options.label);
  host.setAttribute('aria-valuemin', String(min));
  host.setAttribute('aria-valuemax', String(max));
  host.setAttribute('aria-valuenow', String(current));
  host.style.height = `${areaH}px`;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'absolute';
  canvas.style.pointerEvents = 'none';
  host.prepend(canvas);

  let areaW = Math.max(120, host.clientWidth || 240);
  let length = Math.max(areaW / unit, 1);

  const sim = {
    value: { x: fractionOf(current), v: 0 },
    press: { x: 0, v: 0 },
    stretch: 0,
    pressed: false,
  };
  let drag = null;

  const full = { ...sliderOptics, refraction, dispersion, rimIntensity, magnification };
  const optics = lensScale === 1 ? full : scaleOptics(full, lensScale);
  const held = lensScale === 1 ? SLIDER_LENS : { w: SLIDER_LENS.w * lensScale, h: SLIDER_LENS.h * lensScale };

  const glassCenter = () => {
    const lens = pressedLens(sim.press.x, SLIDER_REST, held, restFrost, optics);
    const pc = saturate(sim.press.x);
    const inset = lens.hx * (1 - 0.44 * pc);
    return { lens, x: Math.min(length - inset, Math.max(inset, sim.value.x * length - SLIDER_PRESS_LEAD * lensScale * pc)) };
  };

  const layoutCanvas = () => {
    areaW = Math.max(120, host.clientWidth || 240);
    length = Math.max(areaW / unit, 1);
    const w = areaW + SLIDER_MARGIN.x * 2 * unit;
    const h = (SLIDER_MARGIN.top + SLIDER_MARGIN.bottom) * unit;
    canvas.style.left = `${-SLIDER_MARGIN.x * unit}px`;
    canvas.style.top = `${areaH / 2 - SLIDER_MARGIN.top * unit}px`;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    return { w, h };
  };
  layoutCanvas();

  let viewHandle = null;
  let disposed = false;

  getGlassRuntime()
    .then((runtime) => {
      if (disposed) return;
      viewHandle = runtime.createView(canvas, () => {
        const { w, h } = layoutCanvas();
        return {
          width: w,
          height: h,
          unit,
          cursorLight: true,
          step(dt, reduced) {
            const target = fractionOf(current);
            const pressTarget = sim.pressed ? 1 : 0;
            if (reduced) {
              sim.value = { x: target, v: 0 };
              sim.press = { x: pressTarget, v: 0 };
              sim.stretch = 0;
              return false;
            }
            const moving = stepControlSpring(sim.value, target, 30, 1, dt);
            const speed = sim.value.v * length;
            const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * 3));
            sim.stretch += (stretch - sim.stretch) * Math.min(1, dt * 18);
            const pressing = stepControlSpring(sim.press, pressTarget, PRESS.omega, PRESS.zeta, dt);
            return moving || pressing || Math.abs(sim.stretch) > 1e-4;
          },
          draw(bg, _fg, tokens) {
            drawTrack(bg, {
              x: SLIDER_MARGIN.x * unit,
              y: SLIDER_MARGIN.top * unit,
              length: areaW,
              height: SLIDER_TRACK * unit,
              fillEnd: (SLIDER_MARGIN.x + sim.value.x * length) * unit,
              track: tokens.track,
              accent: color ?? tokens.accent,
            });
            const { lens, x } = glassCenter();
            return {
              ...lens,
              x: SLIDER_MARGIN.x + x,
              y: SLIDER_MARGIN.top,
              stretchX: 1 + Math.abs(sim.stretch),
              stretchY: 1 - Math.abs(sim.stretch) * 0.45,
              shiftX: sim.stretch * -60,
              frostCenter: '#ffffff',
              frostEdge: '#e9ebef',
            };
          },
        };
      });
    })
    .catch(() => {
      host.classList.add('is-fallback');
    });

  const setValue = (next, notify = true) => {
    const snapped = snapValue(next, min, max, step);
    if (snapped === current) return;
    current = snapped;
    host.setAttribute('aria-valuenow', String(current));
    viewHandle?.invalidate();
    if (notify) options.onChange?.(current);
  };

  const setFraction = (f) => setValue(min + saturate(f) * (max - min), true);
  const localX = (e) => e.clientX - host.getBoundingClientRect().left;

  const onDown = (e) => {
    if (e.button !== 0 || drag) return;
    try {
      host.setPointerCapture(e.pointerId);
    } catch {}
    sim.pressed = true;
    const x = localX(e);
    const { lens, x: gx } = glassCenter();
    let start = fractionOf(current);
    if (Math.abs(x / unit - gx) > lens.hx + 8) {
      start = x / areaW;
      setFraction(start);
    }
    drag = { id: e.pointerId, startX: x, startFraction: start, before: current, moved: false };
    viewHandle?.invalidate();
    e.preventDefault();
  };

  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = localX(e) - drag.startX;
    if (Math.abs(dx) > 3) drag.moved = true;
    setFraction(drag.startFraction + dx / areaW);
  };

  const onUp = (e) => {
    if (drag && e.pointerId !== drag.id) return;
    if (drag && e.type === 'pointercancel' && !drag.moved) setValue(drag.before, true);
    drag = null;
    sim.pressed = false;
    viewHandle?.invalidate();
  };

  const onKeyDown = (e) => {
    const large = (max - min) / 10;
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - step;
    else if (e.key === 'PageUp') next = current + large;
    else if (e.key === 'PageDown') next = current - large;
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next === null) return;
    e.preventDefault();
    setValue(next, true);
  };

  const ro = new ResizeObserver(() => {
    layoutCanvas();
    viewHandle?.invalidate();
  });
  ro.observe(host);

  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onUp);
  host.addEventListener('keydown', onKeyDown);

  const invalidate = () => viewHandle?.invalidate();
  invalidators.add(invalidate);

  return {
    setValue(v) {
      setValue(v, false);
    },
    getValue: () => current,
    invalidate,
    destroy() {
      disposed = true;
      invalidators.delete(invalidate);
      ro.disconnect();
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
      host.removeEventListener('keydown', onKeyDown);
      viewHandle?.dispose();
      canvas.remove();
    },
  };
}

const SW_TRACK = { w: 137, h: 60 };
const SW_KNOB = { w: 81, h: 51 };
const SW_PAD = (SW_TRACK.h - SW_KNOB.h) / 2;
const SW_MARGIN = { x: 60, top: 50, bottom: 130 };
const SW_HEIGHTS = { sm: 22, md: 28, lg: 36 };
const SW_FLICK = { speed: 0.11, window: 80 };

export function mountGlassSwitch(button, options = {}) {
  if (!button) return { setChecked() {}, getChecked: () => false, invalidate() {}, destroy() {} };

  let on = !!options.checked;
  const size = options.size ?? 'md';
  const color = options.color;
  const lensScale = options.lensScale ?? 1.55;
  const refraction = options.refraction ?? 26;
  const knobBounce = options.knobBounce ?? 0.3;

  const unit = (SW_HEIGHTS[size] ?? SW_HEIGHTS.md) / SW_TRACK.h;
  const w = SW_TRACK.w * unit;
  const h = SW_TRACK.h * unit;
  const travel = SW_TRACK.w - SW_KNOB.w - SW_PAD * 2;

  button.setAttribute('role', 'switch');
  button.setAttribute('aria-checked', on ? 'true' : 'false');
  button.style.width = `${w}px`;
  button.style.height = `${h}px`;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    pointerEvents: 'none',
    left: `${-SW_MARGIN.x * unit}px`,
    top: `${-SW_MARGIN.top * unit}px`,
    width: `${(SW_TRACK.w + SW_MARGIN.x * 2) * unit}px`,
    height: `${(SW_TRACK.h + SW_MARGIN.top + SW_MARGIN.bottom) * unit}px`,
  });
  button.prepend(canvas);

  const sim = {
    pos: { x: on ? 1 : 0, v: 0 },
    press: { x: 0, v: 0 },
    pressed: false,
    dragPos: null,
  };
  let drag = null;
  let viewHandle = null;
  let disposed = false;

  getGlassRuntime()
    .then((runtime) => {
      if (disposed) return;
      viewHandle = runtime.createView(canvas, () => ({
        width: (SW_TRACK.w + SW_MARGIN.x * 2) * unit,
        height: (SW_TRACK.h + SW_MARGIN.top + SW_MARGIN.bottom) * unit,
        unit,
        cursorLight: true,
        step(dt, reduced) {
          const target = sim.dragPos ?? (on ? 1 : 0);
          if (reduced) {
            sim.pos = { x: target, v: 0 };
            sim.press = { x: sim.pressed ? 1 : 0, v: 0 };
            return false;
          }
          const travelling = sim.dragPos === null && Math.abs(sim.pos.x - target) > 0.08;
          const a =
            sim.dragPos !== null
              ? stepControlSpring(sim.pos, target, 40, 1, dt)
              : stepControlSpring(sim.pos, target, 15, 1 - knobBounce, dt);
          const b = stepControlSpring(sim.press, sim.pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
          return a || b;
        },
        draw(bg, _fg, tokens) {
          drawTrack(bg, {
            x: SW_MARGIN.x * unit,
            y: (SW_MARGIN.top + SW_TRACK.h / 2) * unit,
            length: w,
            height: h,
            fillEnd: (SW_MARGIN.x + SW_TRACK.w) * unit,
            track: tokens.track,
            accent: color ?? tokens.accent,
            fillOpacity: saturate(sim.pos.x),
          });
          const k = (SW_KNOB.h * lensScale) / 120;
          const o = { ...scaleOptics(sliderOptics, k), refraction, cornerRadius: 999 };
          const lens = pressedLens(sim.press.x, SW_KNOB, { w: SW_KNOB.w * lensScale, h: SW_KNOB.h * lensScale }, 1, o);
          return {
            ...lens,
            x: SW_MARGIN.x + SW_PAD + SW_KNOB.w / 2 + sim.pos.x * travel,
            y: SW_MARGIN.top + SW_TRACK.h / 2,
            stretchX: 1,
            stretchY: 1,
            shiftX: 0,
            frostCenter: '#ffffff',
            frostEdge: '#e9ebef',
          };
        },
      }));
    })
    .catch(() => {
      button.classList.add('is-fallback');
    });

  const setChecked = (next, notify = true) => {
    const val = !!next;
    if (val === on) return;
    on = val;
    button.setAttribute('aria-checked', on ? 'true' : 'false');
    viewHandle?.invalidate();
    if (notify) options.onChange?.(on);
  };

  let pointerHandled = false;
  const localX = (e) => e.clientX - button.getBoundingClientRect().left;

  const onDown = (e) => {
    if (button.disabled || e.button !== 0 || drag) return;
    try {
      button.setPointerCapture(e.pointerId);
    } catch {}
    sim.pressed = true;
    drag = { id: e.pointerId, startX: localX(e), startPos: on ? 1 : 0, moved: false, trail: [{ x: localX(e), t: e.timeStamp }] };
    viewHandle?.invalidate();
  };

  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.trail.push({ x: localX(e), t: e.timeStamp });
    while (drag.trail.length > 2 && e.timeStamp - drag.trail[0].t > SW_FLICK.window) drag.trail.shift();
    const dx = localX(e) - drag.startX;
    if (!drag.moved && Math.abs(dx) < 3) return;
    drag.moved = true;
    sim.dragPos = saturate(drag.startPos + dx / (travel * unit));
    viewHandle?.invalidate();
  };

  const onUp = (e) => {
    if (drag && e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    sim.pressed = false;
    if (!d) return;
    if (e.type === 'pointercancel') {
      sim.dragPos = null;
      viewHandle?.invalidate();
      return;
    }
    const first = d.trail[0];
    const span = e.timeStamp - first.t;
    const speed = span > 0 && span <= SW_FLICK.window * 2 ? (localX(e) - first.x) / span : 0;
    const next = !d.moved ? !on : Math.abs(speed) >= SW_FLICK.speed ? speed > 0 : (sim.dragPos ?? 0) > 0.5;
    sim.dragPos = null;
    pointerHandled = true;
    setChecked(next, true);
  };

  const onClick = () => {
    if (pointerHandled) {
      pointerHandled = false;
      return;
    }
    if (button.disabled) return;
    setChecked(!on, true);
  };

  button.addEventListener('pointerdown', onDown);
  button.addEventListener('pointermove', onMove);
  button.addEventListener('pointerup', onUp);
  button.addEventListener('pointercancel', onUp);
  button.addEventListener('click', onClick);

  const invalidate = () => viewHandle?.invalidate();
  invalidators.add(invalidate);

  return {
    setChecked(v) {
      setChecked(v, false);
    },
    getChecked: () => on,
    invalidate,
    destroy() {
      disposed = true;
      invalidators.delete(invalidate);
      button.removeEventListener('pointerdown', onDown);
      button.removeEventListener('pointermove', onMove);
      button.removeEventListener('pointerup', onUp);
      button.removeEventListener('pointercancel', onUp);
      button.removeEventListener('click', onClick);
      viewHandle?.dispose();
      canvas.remove();
    },
  };
}

const CB_SIZES = { sm: 18, md: 22, lg: 28 };
const CB_BOX = 100;
const CB_MARGIN = { x: 40, top: 40, bottom: 120 };
const CB_CAP = 1.2;
const CB_REST_BEND = 0.55;

export function mountGlassCheckbox(button, options = {}) {
  if (!button) return { setChecked() {}, getChecked: () => false, invalidate() {}, destroy() {} };

  let on = options.checked ?? true;
  const size = options.size ?? 'md';
  const shape = options.shape ?? 'rounded';
  const color = options.color;
  const swell = options.swell ?? 1.18;
  const box = CB_SIZES[size] ?? CB_SIZES.md;
  const radius = shape === 'circle' ? CB_BOX / 2 : 30;
  const unit = box / CB_BOX;

  button.setAttribute('role', 'checkbox');
  button.setAttribute('aria-checked', on ? 'true' : 'false');
  button.style.width = `${box}px`;
  button.style.height = `${box}px`;
  button.style.borderRadius = `${shape === 'circle' ? box / 2 : box * 0.3}px`;

  const sizePx = { width: (CB_BOX + CB_MARGIN.x * 2) * unit, height: (CB_BOX + CB_MARGIN.top + CB_MARGIN.bottom) * unit };
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    pointerEvents: 'none',
    left: `${-CB_MARGIN.x * unit}px`,
    top: `${-CB_MARGIN.top * unit}px`,
    width: `${sizePx.width}px`,
    height: `${sizePx.height}px`,
  });
  button.prepend(canvas);

  const sim = { fill: { x: on ? 1 : 0, v: 0 }, press: { x: 0, v: 0 }, pressed: false };
  let viewHandle = null;
  let disposed = false;

  getGlassRuntime()
    .then((runtime) => {
      if (disposed) return;
      viewHandle = runtime.createView(canvas, () => ({
        ...sizePx,
        unit,
        cursorLight: true,
        step(dt, reduced) {
          if (reduced) {
            sim.fill = { x: on ? 1 : 0, v: 0 };
            sim.press = { x: sim.pressed ? 1 : 0, v: 0 };
            return false;
          }
          const a = stepControlSpring(sim.fill, on ? 1 : 0, 18, 1, dt);
          const b = stepControlSpring(sim.press, sim.pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
          return a || b;
        },
        draw(bg, _fg, tokens) {
          const x = CB_MARGIN.x * unit;
          const y = CB_MARGIN.top * unit;
          const r = (radius / CB_BOX) * box;
          roundRect(bg, x, y, box, box, r);
          bg.fillStyle = tokens.well;
          bg.fill();
          const p = saturate(sim.fill.x);
          if (p > 0) {
            bg.save();
            bg.globalAlpha = p;
            roundRect(bg, x, y, box, box, r);
            bg.fillStyle = color ?? tokens.accent;
            bg.fill();
            if (p > 0.02) {
              const cx = x + box / 2;
              const cy = y + box / 2;
              const pts = [
                [-0.27, 0.02],
                [-0.08, 0.2],
                [0.29, -0.2],
              ].map(([px, py]) => [cx + px * box, cy + py * box]);
              const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
              const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
              bg.strokeStyle = '#ffffff';
              bg.lineWidth = box * 0.13;
              bg.lineCap = 'round';
              bg.lineJoin = 'round';
              bg.setLineDash([l1 + l2, l1 + l2]);
              bg.lineDashOffset = (l1 + l2) * (1 - p);
              bg.beginPath();
              bg.moveTo(pts[0][0], pts[0][1]);
              bg.lineTo(pts[1][0], pts[1][1]);
              bg.lineTo(pts[2][0], pts[2][1]);
              bg.stroke();
            }
            bg.restore();
          }
          const scaled = scaleOptics(sliderOptics, (CB_BOX * CB_CAP * swell) / 120);
          const o = {
            ...scaled,
            restRefraction: scaled.refraction * CB_REST_BEND,
            cornerRadius: radius * CB_CAP * swell,
          };
          const lens = pressedLens(sim.press.x, { w: CB_BOX * CB_CAP, h: CB_BOX * CB_CAP }, { w: CB_BOX * CB_CAP * swell, h: CB_BOX * CB_CAP * swell }, 0, o);
          lens.radius = radius * (lens.hy / (CB_BOX / 2));
          return { ...lens, x: CB_MARGIN.x + CB_BOX / 2, y: CB_MARGIN.top + CB_BOX / 2, stretchX: 1, stretchY: 1, shiftX: 0 };
        },
      }));
    })
    .catch(() => {
      button.classList.add('is-fallback');
    });

  const setChecked = (next, notify = true) => {
    const val = !!next;
    if (val === on) return;
    on = val;
    button.setAttribute('aria-checked', on ? 'true' : 'false');
    viewHandle?.invalidate();
    if (notify) options.onChange?.(on);
  };

  const onDown = () => {
    if (button.disabled) return;
    sim.pressed = true;
    viewHandle?.invalidate();
  };
  const onUp = () => {
    sim.pressed = false;
    viewHandle?.invalidate();
  };
  const onClick = () => {
    if (button.disabled) return;
    setChecked(!on, true);
  };

  button.addEventListener('pointerdown', onDown);
  button.addEventListener('pointerup', onUp);
  button.addEventListener('pointerleave', onUp);
  button.addEventListener('pointercancel', onUp);
  button.addEventListener('click', onClick);

  const invalidate = () => viewHandle?.invalidate();
  invalidators.add(invalidate);

  return {
    setChecked(v) {
      setChecked(v, false);
    },
    getChecked: () => on,
    invalidate,
    destroy() {
      disposed = true;
      invalidators.delete(invalidate);
      button.removeEventListener('pointerdown', onDown);
      button.removeEventListener('pointerup', onUp);
      button.removeEventListener('pointerleave', onUp);
      button.removeEventListener('pointercancel', onUp);
      button.removeEventListener('click', onClick);
      viewHandle?.dispose();
      canvas.remove();
    },
  };
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
