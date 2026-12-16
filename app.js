import { CARD_OPTICS, mountGlassLayer } from './liquid-glass/kit.js?v=20261216c';

const WEATHER_ICONS = {
  'partly-cloudy': `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/>
      <path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/>
      <path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>
    </svg>`,
  'clear-sky': `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/>
      <path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
    </svg>`,
  'mist-rain': `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
      <path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>
    </svg>`,
  'crisp-wind': `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
    </svg>`,
};

const CITIES = {
  sf: {
    id: 'sf',
    name: 'San Francisco',
    updated: 'Updated 14:20 local time',
    icon: 'partly-cloudy',
    tempC: 18,
    feelsLikeC: 17,
    highC: 20,
    lowC: 12,
    condition: 'Partly cloudy',
    humidity: 64,
    dewPointC: 11,
    windKmh: 19,
    windNote: 'West sea breeze',
    uv: 5,
    uvNote: 'Moderate exposure',
    visibilityKm: 16,
    visibilityNote: 'Clear coastal air',
    mood: 'dusk',
    hourly: [
      { time: '15:00', icon: 'partly-cloudy', tempC: 19 },
      { time: '16:00', icon: 'clear-sky', tempC: 20 },
      { time: '17:00', icon: 'partly-cloudy', tempC: 18 },
      { time: '18:00', icon: 'crisp-wind', tempC: 16 },
      { time: '19:00', icon: 'crisp-wind', tempC: 14 },
    ],
  },
  tokyo: {
    id: 'tokyo',
    name: 'Tokyo',
    updated: 'Updated 07:20 local time',
    icon: 'clear-sky',
    tempC: 23,
    feelsLikeC: 23,
    highC: 26,
    lowC: 17,
    condition: 'Clear sky',
    humidity: 52,
    dewPointC: 13,
    windKmh: 11,
    windNote: 'Light harbor drift',
    uv: 7,
    uvNote: 'High midday index',
    visibilityKm: 20,
    visibilityNote: 'Sharp horizon view',
    mood: 'rose',
    hourly: [
      { time: '08:00', icon: 'clear-sky', tempC: 23 },
      { time: '09:00', icon: 'clear-sky', tempC: 24 },
      { time: '10:00', icon: 'clear-sky', tempC: 25 },
      { time: '11:00', icon: 'partly-cloudy', tempC: 26 },
      { time: '12:00', icon: 'partly-cloudy', tempC: 25 },
    ],
  },
  reykjavik: {
    id: 'reykjavik',
    name: 'Reykjavik',
    updated: 'Updated 22:20 local time',
    icon: 'mist-rain',
    tempC: 7,
    feelsLikeC: 4,
    highC: 9,
    lowC: 3,
    condition: 'Light coastal mist',
    humidity: 81,
    dewPointC: 4,
    windKmh: 28,
    windNote: 'Brisk Atlantic gusts',
    uv: 1,
    uvNote: 'Low twilight UV',
    visibilityKm: 11,
    visibilityNote: 'Passing marine mist',
    mood: 'cobalt',
    hourly: [
      { time: '23:00', icon: 'mist-rain', tempC: 7 },
      { time: '00:00', icon: 'mist-rain', tempC: 6 },
      { time: '01:00', icon: 'crisp-wind', tempC: 5 },
      { time: '02:00', icon: 'crisp-wind', tempC: 4 },
      { time: '03:00', icon: 'partly-cloudy', tempC: 4 },
    ],
  },
  zurich: {
    id: 'zurich',
    name: 'Zurich',
    updated: 'Updated 23:20 local time',
    icon: 'crisp-wind',
    tempC: 13,
    feelsLikeC: 12,
    highC: 16,
    lowC: 8,
    condition: 'Alpine cloud cover',
    humidity: 68,
    dewPointC: 7,
    windKmh: 14,
    windNote: 'Gentle valley flow',
    uv: 2,
    uvNote: 'Low evening UV',
    visibilityKm: 18,
    visibilityNote: 'Calm lake visibility',
    mood: 'dusk',
    hourly: [
      { time: '00:00', icon: 'crisp-wind', tempC: 12 },
      { time: '01:00', icon: 'crisp-wind', tempC: 11 },
      { time: '02:00', icon: 'partly-cloudy', tempC: 10 },
      { time: '03:00', icon: 'partly-cloudy', tempC: 9 },
      { time: '04:00', icon: 'clear-sky', tempC: 8 },
    ],
  },
};

const STATIONS = [
  { id: 'sf', name: 'San Francisco', condition: 'Partly cloudy', tempC: 18 },
  { id: 'tokyo', name: 'Tokyo', condition: 'Clear sky', tempC: 23 },
  { id: 'reykjavik', name: 'Reykjavik', condition: 'Light coastal mist', tempC: 7 },
  { id: 'zurich', name: 'Zurich', condition: 'Alpine cloud cover', tempC: 13 },
  { id: 'vancouver', name: 'Vancouver', condition: 'Crisp harbor breeze', tempC: 15 },
];

const PALETTE_STORAGE_KEY = 'ui-kit-gemini-palette';

const PALETTES = {
  atmospheric: {
    id: 'atmospheric',
    name: 'Atmospheric',
    faviconStops: ['#1E3A8A', '#7E22CE', '#DB2777'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#0b1326' },
      { id: 'surface-container', name: 'surface-container', hex: '#171f33' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#31394d' },
      { id: 'on-surface', name: 'on-surface', hex: '#dae2fd' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#c4c7c8' },
      { id: 'primary', name: 'primary', hex: '#ffffff' },
      { id: 'secondary', name: 'secondary', hex: '#adc9eb' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#304b68' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#ffd8e7' },
      { id: 'error', name: 'error', hex: '#ffb4ab' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#1E3A8A' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#DB2777' },
    ],
  },
  'liquid-studio': {
    id: 'liquid-studio',
    name: 'Liquid Studio',
    faviconStops: ['#ECECEE', '#3291FF', '#1D1D1F'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#F4F5F7' },
      { id: 'surface-container', name: 'surface-container', hex: '#F0F1F4' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#FFFFFF' },
      { id: 'on-surface', name: 'on-surface', hex: '#1D1D1F' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#55555E' },
      { id: 'primary', name: 'primary', hex: '#0B0B0C' },
      { id: 'secondary', name: 'secondary', hex: '#1B6FE5' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#DBEAFE' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#E0E7FF' },
      { id: 'error', name: 'error', hex: '#B4234A' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#3291FF' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#60A5FA' },
    ],
  },
  'mint-breeze': {
    id: 'mint-breeze',
    name: 'Mint Breeze',
    faviconStops: ['#B8F2D6', '#3ED3A4', '#0E8F6E'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#E8FFF1' },
      { id: 'surface-container', name: 'surface-container', hex: '#D5F8E5' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#9DE8C8' },
      { id: 'on-surface', name: 'on-surface', hex: '#0B3A2F' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#195647' },
      { id: 'primary', name: 'primary', hex: '#062C23' },
      { id: 'secondary', name: 'secondary', hex: '#0E6E56' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#B8F2D6' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#C6F5DE' },
      { id: 'error', name: 'error', hex: '#93000A' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#3ED3A4' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#0E8F6E' },
    ],
  },
  'ocean-depths': {
    id: 'ocean-depths',
    name: 'Ocean Depths',
    faviconStops: ['#062A4A', '#0D7F7B', '#36D9C6'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#062A4A' },
      { id: 'surface-container', name: 'surface-container', hex: '#0B4666' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#0D7F7B' },
      { id: 'on-surface', name: 'on-surface', hex: '#D7F9EE' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#A8DED4' },
      { id: 'primary', name: 'primary', hex: '#FFFFFF' },
      { id: 'secondary', name: 'secondary', hex: '#36D9C6' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#0D5C66' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#041C33' },
      { id: 'error', name: 'error', hex: '#FFB4AB' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#36D9C6' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#062A4A' },
    ],
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    faviconStops: ['#0F766E', '#059669', '#0284C7'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#061816' },
      { id: 'surface-container', name: 'surface-container', hex: '#0f2c27' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#214a43' },
      { id: 'on-surface', name: 'on-surface', hex: '#d6f5ee' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#b7d8d0' },
      { id: 'primary', name: 'primary', hex: '#ffffff' },
      { id: 'secondary', name: 'secondary', hex: '#7ce6d2' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#154e46' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#c7f9cc' },
      { id: 'error', name: 'error', hex: '#ffb4ab' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#0F766E' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#0284C7' },
    ],
  },
  amber: {
    id: 'amber',
    name: 'Solar Amber',
    faviconStops: ['#B45309', '#C2410C', '#BE185D'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#1a100b' },
      { id: 'surface-container', name: 'surface-container', hex: '#2e1d15' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#4d3326' },
      { id: 'on-surface', name: 'on-surface', hex: '#fde8d7' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#dfc0aa' },
      { id: 'primary', name: 'primary', hex: '#ffffff' },
      { id: 'secondary', name: 'secondary', hex: '#f6c28b' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#5c3318' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#ffd6e0' },
      { id: 'error', name: 'error', hex: '#ffb4ab' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#B45309' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#BE185D' },
    ],
  },
  glacier: {
    id: 'glacier',
    name: 'Glacier',
    faviconStops: ['#0369A1', '#1D4ED8', '#4338CA'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#071321' },
      { id: 'surface-container', name: 'surface-container', hex: '#12263f' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#243f60' },
      { id: 'on-surface', name: 'on-surface', hex: '#dceeff' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#b6d1ea' },
      { id: 'primary', name: 'primary', hex: '#ffffff' },
      { id: 'secondary', name: 'secondary', hex: '#93d5ff' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#1b446c' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#d8e2ff' },
      { id: 'error', name: 'error', hex: '#ffb4ab' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#0369A1' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#4338CA' },
    ],
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Dusk',
    faviconStops: ['#9F1239', '#7E22CE', '#3730A3'],
    swatches: [
      { id: 'surface', name: 'surface', hex: '#180b16' },
      { id: 'surface-container', name: 'surface-container', hex: '#2d1629' },
      { id: 'surface-bright', name: 'surface-bright', hex: '#492643' },
      { id: 'on-surface', name: 'on-surface', hex: '#f7dcf0' },
      { id: 'on-surface-variant', name: 'on-surface-variant', hex: '#d9b8d0' },
      { id: 'primary', name: 'primary', hex: '#ffffff' },
      { id: 'secondary', name: 'secondary', hex: '#f3a8cc' },
      { id: 'secondary-container', name: 'secondary-container', hex: '#5c1e44' },
      { id: 'tertiary-container', name: 'tertiary-container', hex: '#e9d5ff' },
      { id: 'error', name: 'error', hex: '#ffb4ab' },
      { id: 'canvas-primary', name: 'canvas-primary', hex: '#9F1239' },
      { id: 'canvas-accent', name: 'canvas-accent', hex: '#3730A3' },
    ],
  },
};

const MOODS = [
  { key: 'dusk', label: 'Aurora dusk' },
  { key: 'cobalt', label: 'Deep cobalt' },
  { key: 'rose', label: 'Rose horizon' },
];

const state = {
  cityId: 'sf',
  stationId: 'sf',
  unit: 'C',
  paletteId: 'atmospheric',
  moodIndex: 0,
  blurPx: 20,
  alphaPct: 10,
  surfaceMode: 'atmospheric',
};

function formatTemp(celsius) {
  const value = state.unit === 'F' ? Math.round((celsius * 9) / 5 + 32) : celsius;
  return `${value}°`;
}

function formatWind(kmh) {
  if (state.unit === 'F') {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${kmh} km/h`;
}

function formatDistance(km) {
  if (state.unit === 'F') {
    return `${Math.round(km * 0.621371)} mi`;
  }
  return `${km} km`;
}

function renderWeather() {
  const city = CITIES[state.cityId];
  const panel = document.getElementById('weather-panel');
  const tabs = document.querySelectorAll('.city-tab');

  tabs.forEach((tab) => {
    const selected = tab.dataset.city === state.cityId;
    tab.setAttribute('aria-selected', String(selected));
    tab.setAttribute('tabindex', selected ? '0' : '-1');
    if (selected) {
      panel.setAttribute('aria-labelledby', tab.id);
    }
  });

  document.getElementById('weather-city').textContent = city.name;
  document.getElementById('weather-time').textContent = city.updated;
  document.getElementById('weather-hero-icon').innerHTML = WEATHER_ICONS[city.icon];
  document.getElementById('weather-temp').textContent = formatTemp(city.tempC);
  document.getElementById('weather-condition').textContent = city.condition;
  document.getElementById('weather-range').textContent =
    `Feels like ${formatTemp(city.feelsLikeC)} · High ${formatTemp(city.highC)} · Low ${formatTemp(city.lowC)}`;

  document.getElementById('metric-humidity').textContent = `${city.humidity}%`;
  document.getElementById('metric-humidity-note').textContent = `Dew point ${formatTemp(city.dewPointC)}`;
  document.getElementById('metric-wind').textContent = formatWind(city.windKmh);
  document.getElementById('metric-wind-note').textContent = city.windNote;
  document.getElementById('metric-uv').textContent = String(city.uv);
  document.getElementById('metric-uv-note').textContent = city.uvNote;
  document.getElementById('metric-visibility').textContent = formatDistance(city.visibilityKm);
  document.getElementById('metric-visibility-note').textContent = city.visibilityNote;

  const hourlyRoot = document.getElementById('weather-hourly');
  hourlyRoot.replaceChildren();
  city.hourly.forEach((slot) => {
    const item = document.createElement('div');
    item.className = 'hourly-slot';

    const timeEl = document.createElement('span');
    timeEl.className = 'hourly-time';
    timeEl.textContent = slot.time;

    const iconWrap = document.createElement('span');
    iconWrap.className = 'hourly-icon';
    iconWrap.innerHTML = WEATHER_ICONS[slot.icon];

    const tempEl = document.createElement('span');
    tempEl.className = 'hourly-temp';
    tempEl.textContent = formatTemp(slot.tempC);

    item.append(timeEl, iconWrap, tempEl);
    hourlyRoot.append(item);
  });
}

function setMood(moodKey) {
  const index = MOODS.findIndex((m) => m.key === moodKey);
  state.moodIndex = index >= 0 ? index : 0;
  const activeMood = MOODS[state.moodIndex];
  document.body.dataset.mood = activeMood.key;
  document.getElementById('mood-status').textContent = `Active atmosphere: ${activeMood.label}`;
}

function setupTabs() {
  const tablist = document.querySelector('.city-tablist');
  const tabs = Array.from(tablist.querySelectorAll('.city-tab'));

  function selectTab(tab) {
    state.cityId = tab.dataset.city;
    state.stationId = tab.dataset.city;
    setMood(CITIES[state.cityId].mood);
    renderWeather();
    renderStationList(document.getElementById('station-filter').value);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      tabs[nextIndex].focus();
      selectTab(tabs[nextIndex]);
    });
  });

  document.querySelectorAll('input[name="temp-unit"]').forEach((radio) => {
    radio.addEventListener('change', (event) => {
      if (!event.target.checked) return;
      state.unit = event.target.value;
      renderWeather();
      renderStationList(document.getElementById('station-filter').value);
    });
  });
}

let liquidLabHandle = null;

function liquidTintFromSlider(alphaPct) {
  return Math.min(0.88, Math.max(0.1, Number((alphaPct / 34).toFixed(2))));
}

function syncLiquidLabLayer(enable) {
  const stage = document.getElementById('surface-specimen-stage');
  const specimen = document.getElementById('surface-specimen');
  if (!stage || !specimen) return;

  stage.dataset.surfaceMode = enable ? 'liquid' : 'atmospheric';

  if (!enable) {
    liquidLabHandle?.destroy();
    liquidLabHandle = null;
    return;
  }

  const blur = Math.round(state.blurPx * 0.5);
  const tint = liquidTintFromSlider(state.alphaPct);

  if (liquidLabHandle) {
    liquidLabHandle.update({ blur, tint });
    return;
  }

  liquidLabHandle = mountGlassLayer(specimen, {
    material: 'clear',
    backdrop: '#surface-specimen-stage',
    tint,
    blur,
    swell: true,
    pull: true,
    optics: {
      ...CARD_OPTICS,
      dispersion: 0.18,
      refraction: 1.25,
      rim: 0.9,
    },
  });
}

function updateGlassLab({ syncPreset = true } = {}) {
  const rootStyle = document.documentElement.style;
  const alphaDecimal = (state.alphaPct / 100).toFixed(2);
  rootStyle.setProperty('--lab-blur', `${state.blurPx}px`);
  rootStyle.setProperty('--lab-alpha', alphaDecimal);

  document.getElementById('blur-range').value = String(state.blurPx);
  document.getElementById('alpha-range').value = String(state.alphaPct);
  document.getElementById('blur-output').textContent = `${state.blurPx}px`;
  document.getElementById('alpha-output').textContent = `${state.alphaPct}%`;

  const stdRadio = document.getElementById('preset-standard');
  const elevRadio = document.getElementById('preset-elevated');
  const liquidRadio = document.getElementById('preset-liquid');
  const copyEl = document.getElementById('lab-specimen-copy');

  if (state.surfaceMode === 'liquid') {
    const frost = Math.round(state.blurPx * 0.5);
    const tint = liquidTintFromSlider(state.alphaPct);
    document.getElementById('lab-level-title').textContent = 'Liquid Glass WebGL2';
    document.getElementById('lab-level-spec').textContent = `${frost}px frost · ${Math.round(tint * 100)}% tint`;
    document.getElementById('glass-css-code').textContent =
      `mountGlassLayer(el, { material: 'clear', blur: ${frost}, tint: ${tint.toFixed(2)}, bendMode: 'radial' });`;
    if (copyEl) {
      copyEl.textContent =
        'WebGL2 refractive bevels bend underlying geometry and disperse RGB light at the rim with spring pull physics.';
    }
    if (syncPreset && liquidRadio) liquidRadio.checked = true;
    syncLiquidLabLayer(true);
    return;
  }

  syncLiquidLabLayer(false);
  document.getElementById('lab-level-spec').textContent = `${state.blurPx}px blur · ${state.alphaPct}% white`;
  document.getElementById('glass-css-code').textContent =
    `backdrop-filter: blur(${state.blurPx}px); background: rgba(255, 255, 255, ${alphaDecimal});`;
  if (copyEl) {
    copyEl.textContent =
      'Refraction border and top-left specular edge highlight stay crisp over shifting ambient gradients.';
  }

  let title = 'Custom glass';
  if (state.blurPx === 20 && state.alphaPct === 10) {
    title = 'Level 2 standard';
    if (syncPreset) stdRadio.checked = true;
  } else if (state.blurPx === 40 && state.alphaPct === 20) {
    title = 'Level 3 elevated';
    if (syncPreset) elevRadio.checked = true;
  } else if (syncPreset) {
    stdRadio.checked = false;
    elevRadio.checked = false;
    if (liquidRadio) liquidRadio.checked = false;
  }

  document.getElementById('lab-level-title').textContent = title;
}

function setupGlassLab() {
  const blurInput = document.getElementById('blur-range');
  const alphaInput = document.getElementById('alpha-range');

  blurInput.addEventListener('input', () => {
    state.blurPx = Number(blurInput.value);
    updateGlassLab();
  });

  alphaInput.addEventListener('input', () => {
    state.alphaPct = Number(alphaInput.value);
    updateGlassLab();
  });

  document.querySelectorAll('input[name="glass-preset"]').forEach((radio) => {
    radio.addEventListener('change', (event) => {
      if (!event.target.checked) return;
      if (event.target.value === 'liquid') {
        state.surfaceMode = 'liquid';
        state.blurPx = 6;
        state.alphaPct = 18;
      } else if (event.target.value === 'standard') {
        state.surfaceMode = 'atmospheric';
        state.blurPx = 20;
        state.alphaPct = 10;
      } else {
        state.surfaceMode = 'atmospheric';
        state.blurPx = 40;
        state.alphaPct = 20;
      }
      updateGlassLab({ syncPreset: false });
    });
  });

  updateGlassLab();
}

function renderStationList(query = '') {
  const normalized = query.trim().toLowerCase();
  const listEl = document.getElementById('station-list');
  const statusEl = document.getElementById('station-status');
  const matches = STATIONS.filter(
    (s) =>
      s.name.toLowerCase().includes(normalized) ||
      s.condition.toLowerCase().includes(normalized)
  );

  listEl.replaceChildren();

  matches.forEach((station) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'list-item-interactive';
    button.setAttribute('aria-current', String(station.id === state.stationId));

    const nameSpan = document.createElement('span');
    nameSpan.className = 'station-name';
    nameSpan.textContent = station.name;

    const detailSpan = document.createElement('span');
    detailSpan.className = 'station-detail';
    detailSpan.textContent = `${station.condition} · ${formatTemp(station.tempC)}`;

    button.append(nameSpan, detailSpan);
    button.addEventListener('click', () => {
      state.stationId = station.id;
      if (CITIES[station.id]) {
        state.cityId = station.id;
        setMood(CITIES[station.id].mood);
        renderWeather();
        statusEl.textContent = `Preview updated to ${station.name}`;
      } else {
        statusEl.textContent = `Selected ${station.name}: ${station.condition}, ${formatTemp(station.tempC)}`;
      }
      renderStationList(document.getElementById('station-filter').value);
    });

    li.append(button);
    listEl.append(li);
  });

  if (matches.length === 0) {
    statusEl.textContent = `No stations match "${query.trim()}"`;
  } else if (normalized) {
    statusEl.textContent = `Showing ${matches.length} of ${STATIONS.length} stations`;
  } else {
    statusEl.textContent = `Showing ${STATIONS.length} stations`;
  }
}

function setupStationFilter() {
  const filterInput = document.getElementById('station-filter');
  filterInput.addEventListener('input', () => {
    renderStationList(filterInput.value);
  });
  renderStationList('');
}

function setupMoodButton() {
  document.getElementById('cycle-mood-btn').addEventListener('click', () => {
    state.moodIndex = (state.moodIndex + 1) % MOODS.length;
    setMood(MOODS[state.moodIndex].key);
  });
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

function renderSwatches() {
  const grid = document.getElementById('swatch-grid');
  grid.replaceChildren();
  const palette = PALETTES[state.paletteId] || PALETTES.atmospheric;

  palette.swatches.forEach((swatch) => {
    const card = document.createElement('article');
    card.className = 'glass-card glass-standard swatch-card';

    const preview = document.createElement('div');
    preview.className = 'swatch-preview';
    preview.style.backgroundColor = swatch.hex;

    const footer = document.createElement('div');
    footer.className = 'swatch-footer';

    const info = document.createElement('div');
    info.className = 'swatch-info';

    const name = document.createElement('span');
    name.className = 'swatch-name';
    name.textContent = swatch.name;

    const hex = document.createElement('code');
    hex.className = 'swatch-hex';
    hex.id = `tok-${swatch.id}`;
    hex.textContent = swatch.hex;

    info.append(name, hex);

    const copyWrap = document.createElement('span');
    copyWrap.className = 'copy';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-button';
    btn.setAttribute('command', '--copy');
    btn.setAttribute('commandfor', hex.id);
    btn.setAttribute('aria-label', `Copy ${swatch.name} hex`);
    btn.innerHTML = `
      <svg class="icon-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
      </svg>
      <svg class="icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 6 9 17l-5-5"/>
      </svg>`;

    const tip = document.createElement('span');
    tip.className = 'copy-tip';
    tip.setAttribute('role', 'status');

    copyWrap.append(btn, tip);
    footer.append(info, copyWrap);
    card.append(preview, footer);
    grid.append(card);
  });
}

function applyPalette(paletteId, { persist = true } = {}) {
  const validId = Object.hasOwn(PALETTES, paletteId) ? paletteId : 'atmospheric';
  const palette = PALETTES[validId];
  state.paletteId = validId;
  document.documentElement.dataset.palette = validId;
  document.documentElement.dataset.theme =
    validId === 'mint-breeze' || validId === 'liquid-studio' ? 'light' : 'dark';

  const select = document.getElementById('palette-select');
  if (select && select.value !== validId) {
    select.value = validId;
  }

  updateFavicon(palette.faviconStops);
  renderSwatches();
  requestAnimationFrame(() => liquidLabHandle?.invalidate());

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
    if (saved && Object.hasOwn(PALETTES, saved)) {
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

/* Copy button + Invoker Commands + legacy clipboard fallback */
const copyTimers = new WeakMap();
let lastCopyAnnouncement = '';

function reportCopy(button, ok) {
  const tip = button.nextElementSibling;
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
    }, 2000)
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
    if (legacyCopy(text)) {
      reportCopy(button, true);
    } else {
      reportCopy(button, false);
    }
  }
}

/* Top-layer dialog animation & light-dismiss fallbacks */
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

async function closeTopLayer(dialog) {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function setupCommandsAndDialog() {
  const dialog = document.getElementById('glass-modal');

  document.addEventListener(
    'command',
    (event) => {
      if (event.command === '--copy' && event.target && event.source) {
        copyTargetText(event.source, event.target);
        return;
      }
      if (event.command === 'close' && event.target === dialog && !supportsTopLayerExit()) {
        event.preventDefault();
        closeTopLayer(dialog);
      }
    },
    true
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
      } else if (command === 'close' && target instanceof HTMLDialogElement) {
        closeTopLayer(target);
      }
    });
  }

  dialog.addEventListener('cancel', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeTopLayer(dialog);
    }
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        closeTopLayer(dialog);
      }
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

const MOVING_GRADIENT_STORAGE_KEY = 'ui-kit-gemini-moving-gradient';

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

renderWeather();
setupPalettePicker();
setupMovingGradientToggle();
setupTabs();
setupGlassLab();
setupStationFilter();
setupMoodButton();
setupCommandsAndDialog();
setupStickyHeaderFallback();
