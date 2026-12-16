export const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function midiToFreq(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}

export function formatChordNotes(notes) {
  return notes.map((n) => NOTE_NAMES[n % 12]).join(' ');
}

export const MOOD_ORDER = ['soft', 'dream', 'bright', 'warm', 'night', 'drive', 'ambient'];

export const MOODS = {
  soft: {
    name: 'Soft',
    bpm: 72,
    key: 'A minor',
    chords: ['Am7', 'Fmaj7', 'Cadd9', 'G6'],
    prog: [
      [57, 60, 64, 67],
      [53, 57, 60, 64],
      [48, 55, 62, 64],
      [55, 59, 62, 64],
    ],
    bars: 1,
    drums: 'soft',
    arp: 'steady',
    arpRate: 2,
    bass: 'offbeat',
    tone: 0.8,
    hats: 0.9,
    width: 0.5,
    lp: 10000,
    presence: 0,
    pump: 0.5,
    reverb: 1.8,
    wet: 0.14,
    padAttack: 0.35,
    padRelease: 0.8,
    padSend: 0.45,
  },
  dream: {
    name: 'Dream',
    bpm: 84,
    key: 'C major',
    chords: ['Cmaj9', 'Am9', 'Fmaj9', 'G6/9'],
    prog: [
      [48, 55, 59, 62, 64],
      [45, 52, 55, 59, 60],
      [41, 48, 52, 55, 57],
      [43, 50, 52, 57, 59],
    ],
    bars: 2,
    drums: 'soft',
    arp: 'steady',
    arpRate: 2,
    arpPattern: [0, 2, 4, 1, 3, 2, 4, 3],
    bass: 'twice',
    tone: 0.8,
    hats: 0.75,
    width: 1.4,
    lp: 10000,
    presence: 0,
    pump: 0.5,
    reverb: 1.8,
    wet: 0.16,
    padAttack: 0.8,
    padRelease: 1.4,
    padSend: 0.5,
  },
  bright: {
    name: 'Bright',
    bpm: 96,
    key: 'D major',
    chords: ['Dmaj7', 'Bm7', 'Gmaj7', 'A7'],
    prog: [
      [50, 54, 57, 61],
      [47, 50, 54, 57],
      [43, 50, 54, 59],
      [45, 52, 55, 61],
    ],
    bars: 1,
    drums: 'soft',
    arp: 'steady',
    arpRate: 4,
    bass: 'offbeat',
    tone: 1.2,
    hats: 1.1,
    width: 0.6,
    lp: 10500,
    presence: 2,
    pump: 0.5,
    reverb: 1.8,
    wet: 0.14,
    padAttack: 0.35,
    padRelease: 0.8,
    padSend: 0.45,
  },
  warm: {
    name: 'Warm',
    bpm: 112,
    key: 'C major',
    chords: ['Cmaj7', 'Am7', 'Fmaj7', 'G'],
    prog: [
      [48, 55, 59, 64],
      [57, 60, 64, 67],
      [53, 57, 60, 64],
      [55, 59, 62, 67],
    ],
    bars: 1,
    drums: 'soft',
    arp: 'steady',
    arpRate: 4,
    bass: 'offbeat',
    tone: 0.8,
    hats: 0.65,
    width: 1.0,
    lp: 10000,
    presence: 4.5,
    pump: 0.5,
    reverb: 1.8,
    wet: 0.14,
    padAttack: 0.35,
    padRelease: 0.8,
    padSend: 0.45,
  },
  night: {
    name: 'Night',
    bpm: 100,
    key: 'D minor',
    chords: ['Dm7', 'Bbmaj7', 'Gm7', 'Am7'],
    prog: [
      [50, 53, 57, 60],
      [46, 50, 53, 57],
      [43, 50, 53, 58],
      [45, 52, 55, 60],
    ],
    bars: 1,
    drums: 'half',
    arp: 'steady',
    arpRate: 2,
    bass: 'offbeat',
    tone: 0.2,
    hats: 0.65,
    width: 1.6,
    lp: 7000,
    presence: 2.5,
    pump: 0.5,
    reverb: 1.8,
    wet: 0.16,
    padAttack: 0.4,
    padRelease: 0.9,
    padSend: 0.48,
  },
  drive: {
    name: 'Drive',
    bpm: 120,
    key: 'A minor',
    chords: ['Am(add9)', 'Fmaj7', 'C', 'G'],
    prog: [
      [57, 60, 64, 71],
      [53, 57, 60, 64],
      [48, 55, 60, 64],
      [55, 59, 62, 67],
    ],
    bars: 1,
    drums: 'full',
    arp: 'steady',
    arpRate: 4,
    bass: 'rolling',
    openHats: true,
    riser: true,
    sections: true,
    tone: 0.3,
    hats: 0.95,
    width: 1.1,
    lp: 12000,
    presence: 4,
    pump: 0.62,
    reverb: 1.8,
    wet: 0.14,
    padAttack: 0.3,
    padRelease: 0.7,
    padSend: 0.4,
  },
  ambient: {
    name: 'Ambient',
    bpm: 66,
    key: 'D minor',
    chords: ['Dm9', 'Bbmaj7', 'Fmaj7', 'Csus2'],
    prog: [
      [50, 53, 57, 60, 64],
      [46, 53, 57, 62],
      [53, 57, 60, 64],
      [48, 55, 60, 62],
    ],
    bars: 2,
    drums: 'none',
    arp: 'sparse',
    arpRate: 2,
    bass: 'sustain',
    tone: 0.2,
    hats: 0,
    width: 2.0,
    lp: 9500,
    presence: 5,
    pump: 0.0,
    reverb: 3.5,
    wet: 0.26,
    padAttack: 1.4,
    padRelease: 2.0,
    padSend: 0.6,
  },
};

const REEL_PLAN = [
  ['soft', 1, 2],
  ['dream', 1, 3],
  ['bright', 1, 3],
  ['warm', 1, 3],
  ['night', 1, 2],
  ['drive', 1, 7],
  ['ambient', 0, 2],
];

let accTime = 0;
export const REEL_SEGMENTS = REEL_PLAN.map(([mood, first, bars]) => {
  const m = MOODS[mood];
  const bar = (4 * 60) / m.bpm;
  const seg = {
    mood,
    name: m.name,
    key: m.key,
    bpm: m.bpm,
    chords: m.chords,
    barsPerChord: m.bars || 1,
    firstBar: first,
    bars,
    start: Number(accTime.toFixed(4)),
    length: Number((bars * bar).toFixed(4)),
    from: Number((first * bar).toFixed(4)),
  };
  accTime += bars * bar;
  return seg;
});

export const REEL_DURATION = Number(accTime.toFixed(4));

export const DRUM_PATTERNS = {
  none: { kick: [], clap: [], ticks: false },
  soft: { kick: [0, 2], clap: [], ticks: false },
  full: { kick: [0, 1, 2, 3], clap: [1, 3], ticks: true },
  half: { kick: [0, 2.5], clap: [2], ticks: true },
};

export const SFX_ORDER = [
  'click',
  'tap',
  'tick',
  'toggle',
  'pop',
  'whoosh',
  'swoosh-up',
  'thud',
  'chime',
  'error',
];

export const SOUND_SPECS = {
  click: { label: 'Click', desc: '1.9 kHz tone + noise · 50 ms', use: 'Buttons', gain: 0.42 },
  tap: { label: 'Tap', desc: '1.2 kHz soft · 60 ms', use: 'Cards, rows, checkboxes', gain: 0.36 },
  tick: { label: 'Tick', desc: '3.2 kHz crisp · 20 ms', use: 'Slider steps, steppers', gain: 0.28 },
  toggle: { label: 'Toggle', desc: '880 Hz then 1320 Hz', use: 'Switches, option changes', gain: 0.34 },
  pop: { label: 'Pop', desc: '900 → 350 Hz · 90 ms', use: 'New content, bubbles', gain: 0.38 },
  whoosh: { label: 'Whoosh', desc: 'Band-passed noise · 350 ms', use: 'Closing panels, drawers', gain: 0.32 },
  'swoosh-up': { label: 'Swoosh up', desc: 'Swelling noise + rising sine · 400 ms', use: 'Opening, expanding', gain: 0.34 },
  thud: { label: 'Thud', desc: '150 → 70 Hz · 180 ms', use: 'Drops, items settling', gain: 0.48 },
  chime: { label: 'Chime', desc: 'Two plucks a fifth apart', use: 'Completion, copy, save', gain: 0.34 },
  error: { label: 'Error', desc: '220 Hz, then 196 Hz', use: 'Failed actions, validation', gain: 0.36 },
};

const DEFAULT_ARP_PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];

function clamp(v, a = 0, b = 1) {
  return Math.min(b, Math.max(a, v));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function onepoleLp(input, fc, sr) {
  const out = new Float32Array(input.length);
  const rc = 1 / (2 * Math.PI * Math.max(fc, 20));
  const dt = 1 / sr;
  const alpha = dt / (rc + dt);
  let y = 0;
  for (let i = 0; i < input.length; i += 1) {
    y += alpha * (input[i] - y);
    out[i] = y;
  }
  return out;
}

function synthNoise(dur, decay, hp, lp, gain, sr, rand, attack = 0) {
  const n = Math.max(1, Math.round(dur * sr));
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    raw[i] = rand() * 2 - 1;
  }
  const low = onepoleLp(raw, lp, sr);
  const high = onepoleLp(raw, hp, sr);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / sr;
    let env = Math.exp(-t * decay);
    if (attack > 0) {
      env *= clamp(t / attack);
    }
    out[i] = (low[i] - high[i]) * env * gain;
  }
  return out;
}

function sfxToneSamples(freq, dur, sr) {
  const n = Math.max(1, Math.round(dur * sr));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / sr;
    out[i] = Math.sin(2 * Math.PI * freq * t) * clamp(t / 0.002) * Math.exp(-t * (6 / dur));
  }
  return out;
}

function synthPluckSamples(freq, gain, dur, bright, decay, tone, sr) {
  const n = Math.max(1, Math.round(dur * sr));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / sr;
    let v =
      Math.sin(2 * Math.PI * freq * t) +
      bright * Math.sin(4 * Math.PI * freq * t) * Math.exp(-t * 14) +
      bright * 0.5 * Math.sin(6 * Math.PI * freq * t) * Math.exp(-t * 20);
    if (tone > 0) {
      for (let k = 4; k <= 8; k += 1) {
        if (k * freq < 12000) {
          v += (tone * Math.sin(2 * Math.PI * k * freq * t) * Math.exp(-t * (10 + 6 * k))) / k;
        }
      }
    }
    out[i] = v * Math.exp(-t * decay) * clamp(t / 0.003) * gain;
  }
  return out;
}

function synthesizeSfxSamples(kind, sr, rand) {
  if (kind === 'click') {
    const n = Math.round(0.05 * sr);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / sr;
      out[i] = (Math.sin(2 * Math.PI * 1900 * t) * 0.6 + (rand() * 2 - 1) * 0.25) * Math.exp(-t * 140);
    }
    return out;
  }
  if (kind === 'tap') {
    const n = Math.round(0.06 * sr);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / sr;
      out[i] = Math.sin(2 * Math.PI * 1200 * t) * Math.exp(-t * 110) * 0.8;
    }
    return out;
  }
  if (kind === 'tick') {
    const n = Math.round(0.02 * sr);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / sr;
      out[i] = Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 300) * 0.5;
    }
    return out;
  }
  if (kind === 'toggle') {
    const a = sfxToneSamples(880, 0.045, sr);
    const b = sfxToneSamples(1320, 0.07, sr);
    const out = new Float32Array(a.length + b.length);
    for (let i = 0; i < a.length; i += 1) out[i] = a[i] * 0.7;
    for (let i = 0; i < b.length; i += 1) out[a.length + i] = b[i] * 0.7;
    return out;
  }
  if (kind === 'pop') {
    const n = Math.round(0.09 * sr);
    const out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / sr;
      ph += (2 * Math.PI * (350 + 550 * Math.exp(-t * 45))) / sr;
      out[i] = Math.sin(ph) * Math.exp(-t * 38) * 0.9;
    }
    return out;
  }
  if (kind === 'whoosh') {
    const dur = 0.35;
    const base = synthNoise(dur, 0, 600, 5000, 1.0, sr, rand);
    for (let i = 0; i < base.length; i += 1) {
      const t = i / sr;
      const win = Math.sin((Math.PI * t) / dur);
      base[i] *= win * win * 0.85;
    }
    return base;
  }
  if (kind === 'swoosh-up') {
    const dur = 0.4;
    const base = synthNoise(dur, 0, 1500, 8000, 0.75, sr, rand);
    let ph = 0;
    for (let i = 0; i < base.length; i += 1) {
      const t = i / sr;
      const f = 300 * Math.pow(2, t * 4);
      ph += (2 * Math.PI * f) / sr;
      const env = Math.pow(t / dur, 1.5) * Math.exp(-Math.max(t - 0.3, 0) * 30);
      base[i] = (base[i] + Math.sin(ph) * 0.24) * env;
    }
    return base;
  }
  if (kind === 'thud') {
    const n = Math.round(0.18 * sr);
    const out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / sr;
      ph += (2 * Math.PI * (70 + 80 * Math.exp(-t * 50))) / sr;
      out[i] = Math.sin(ph) * Math.exp(-t * 22);
    }
    return out;
  }
  if (kind === 'chime') {
    const n = Math.round(0.9 * sr);
    const out = new Float32Array(n);
    const notes = [84, 91];
    notes.forEach((midi, idx) => {
      const p = synthPluckSamples(midiToFreq(midi), 0.5, 0.8, 0.2, 6, 0, sr);
      const offset = Math.round(idx * 0.08 * sr);
      for (let i = 0; i < p.length && offset + i < n; i += 1) {
        out[offset + i] += p[i];
      }
    });
    return out;
  }
  if (kind === 'error') {
    const a = sfxToneSamples(220, 0.07, sr);
    const gap = Math.round(0.04 * sr);
    const b = sfxToneSamples(196, 0.09, sr);
    const out = new Float32Array(a.length + gap + b.length);
    for (let i = 0; i < a.length; i += 1) out[i] = a[i] * 0.8;
    for (let i = 0; i < b.length; i += 1) out[a.length + gap + i] = b[i] * 0.8;
    return out;
  }
  throw new Error(`Unknown sfx type: ${kind}`);
}

function synthesizeKickSamples(gain, sr) {
  const n = Math.round(0.35 * sr);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / sr;
    ph += (2 * Math.PI * (50 + 90 * Math.exp(-t * 35))) / sr;
    out[i] = (Math.sin(ph) * Math.exp(-t * 8) + 0.25 * Math.exp(-t * 400) * Math.sin(ph * 3)) * gain;
  }
  return out;
}

function samplesToBuffer(ctx, samples) {
  const buf = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buf.getChannelData(0).set(samples);
  return buf;
}

function createReverbBuffer(ctx, rlen, rand) {
  const sr = ctx.sampleRate;
  const n = Math.max(1, Math.round(rlen * sr));
  const buf = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch += 1) {
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i += 1) raw[i] = rand() * 2 - 1;
    const filtered = onepoleLp(raw, 4000, sr);
    let absSum = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / sr;
      filtered[i] *= Math.exp(-t * 3.2 * (1.8 / rlen));
      absSum += Math.abs(filtered[i]);
    }
    const norm = absSum > 0 ? 18 / absSum : 1;
    const channel = buf.getChannelData(ch);
    for (let i = 0; i < n; i += 1) {
      channel[i] = filtered[i] * norm;
    }
  }
  return buf;
}

function createSaturationCurve() {
  const n = 2048;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * 1.45) / 1.45;
  }
  return curve;
}

function buildWaves(ctx) {
  const bassReal = new Float32Array(4);
  const bassImag = new Float32Array([0, 1, 0.3, 0.08]);
  const bassWave = ctx.createPeriodicWave(bassReal, bassImag, { disableNormalization: true });

  const subReal = new Float32Array(3);
  const subImag = new Float32Array([0, 1, 0.12]);
  const subWave = ctx.createPeriodicWave(subReal, subImag, { disableNormalization: true });

  const padWaves = new Map();
  const getPadWave = (tone) => {
    const key = String(tone);
    if (padWaves.has(key)) return padWaves.get(key);
    const real = new Float32Array(11);
    const imag = new Float32Array(11);
    imag[1] = 1;
    imag[2] = 0.18;
    for (let k = 3; k <= 10; k += 1) {
      if (tone > 0) {
        imag[k] = tone / Math.pow(k, 1.25);
      }
    }
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: true });
    padWaves.set(key, wave);
    return wave;
  };

  return { bassWave, subWave, getPadWave };
}

function buildSharedBuffers(ctx) {
  const sr = ctx.sampleRate;
  const rand = mulberry32(7);
  const sfxBuffers = new Map();
  for (const kind of SFX_ORDER) {
    sfxBuffers.set(kind, samplesToBuffer(ctx, synthNoiseSafeSfx(kind, sr, rand)));
  }
  const drums = {
    kickSoft: samplesToBuffer(ctx, synthesizeKickSamples(0.42, sr)),
    kickFull: samplesToBuffer(ctx, synthesizeKickSamples(0.48, sr)),
    hatClosed: samplesToBuffer(ctx, synthNoise(0.1, 26, 7000, 12000, 0.12, sr, rand)),
    hatOpen: samplesToBuffer(ctx, synthNoise(0.16, 16, 6500, 12000, 0.16, sr, rand)),
    hatTick: samplesToBuffer(ctx, synthNoise(0.03, 90, 8000, 12000, 0.06, sr, rand)),
    clap: samplesToBuffer(ctx, synthNoise(0.2, 24, 1200, 4500, 0.24, sr, rand)),
    crash: samplesToBuffer(ctx, synthNoise(1.6, 2.6, 2500, 12000, 0.18, sr, rand)),
  };
  const reverbs = {
    standard: createReverbBuffer(ctx, 1.8, rand),
    long: createReverbBuffer(ctx, 3.5, rand),
  };
  return { sfxBuffers, drums, reverbs };
}

function synthNoiseSafeSfx(kind, sr, rand) {
  return synthesizeSfxSamples(kind, sr, rand);
}

function buildAudioGraph(ctx, buffers) {
  const musicPreDuck = ctx.createGain();
  const duckGain = ctx.createGain();
  const presenceFilter = ctx.createBiquadFilter();
  presenceFilter.type = 'highshelf';
  presenceFilter.frequency.value = 1200;
  presenceFilter.gain.value = 0;

  const musicReverbSend = ctx.createGain();
  const musicConvolver = ctx.createConvolver();
  musicConvolver.buffer = buffers.reverbs.standard;
  const musicWetGain = ctx.createGain();
  musicWetGain.gain.value = 0.14;

  const sfxReverbSend = ctx.createGain();
  const sfxConvolver = ctx.createConvolver();
  sfxConvolver.buffer = buffers.reverbs.standard;
  const sfxWetGain = ctx.createGain();
  sfxWetGain.gain.value = 0.12;

  const drumBus = ctx.createGain();
  const sfxBus = ctx.createGain();
  const masterMix = ctx.createGain();

  const lpFilter = ctx.createBiquadFilter();
  lpFilter.type = 'lowpass';
  lpFilter.frequency.value = 10000;
  lpFilter.Q.value = 0.5;

  const saturator = ctx.createWaveShaper();
  saturator.curve = createSaturationCurve();
  saturator.oversample = '2x';

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.8;

  musicPreDuck.connect(duckGain);
  musicReverbSend.connect(musicConvolver);
  musicConvolver.connect(musicWetGain);
  musicWetGain.connect(duckGain);

  duckGain.connect(presenceFilter);
  presenceFilter.connect(masterMix);

  drumBus.connect(masterMix);
  sfxBus.connect(masterMix);
  sfxReverbSend.connect(sfxConvolver);
  sfxConvolver.connect(sfxWetGain);
  sfxWetGain.connect(masterMix);

  masterMix.connect(lpFilter);
  lpFilter.connect(saturator);
  saturator.connect(masterGain);

  return {
    musicPreDuck,
    duckGain,
    presenceFilter,
    musicReverbSend,
    musicConvolver,
    musicWetGain,
    sfxReverbSend,
    drumBus,
    sfxBus,
    lpFilter,
    masterGain,
  };
}

function schedulePadChord(ctx, graph, waves, notes, when, dur, moodCfg, gainScale = 1) {
  const attack = moodCfg.padAttack ?? 0.35;
  const release = moodCfg.padRelease ?? 0.8;
  const safeDur = Math.max(0.25, dur);
  const effectiveAttack = Math.min(attack, safeDur * 0.45);
  const effectiveRelease = Math.min(release, safeDur * 0.45);
  const sustainEnd = Math.max(when + effectiveAttack + 0.02, when + safeDur - effectiveRelease);
  const wave = waves.getPadWave(moodCfg.tone || 0);
  const perNoteGain = (0.048 / Math.sqrt(notes.length)) * gainScale;
  const sendGain = moodCfg.padSend ?? 0.45;
  const width = clamp(moodCfg.width ?? 1, 0.25, 2.2);

  for (let idx = 0; idx < notes.length; idx += 1) {
    const f = midiToFreq(notes[idx]);
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.setPeriodicWave(wave);
    oscR.setPeriodicWave(wave);
    oscL.frequency.setValueAtTime(f * 1.005, when);
    oscR.frequency.setValueAtTime(f * 0.995, when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(perNoteGain, when + effectiveAttack);
    env.gain.setValueAtTime(perNoteGain, sustainEnd);
    env.gain.linearRampToValueAtTime(0.0001, when + safeDur);

    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    const spread = clamp(0.42 * width, -0.95, 0.95);
    panL.pan.setValueAtTime(-spread, when);
    panR.pan.setValueAtTime(spread, when);

    oscL.connect(panL);
    oscR.connect(panR);
    panL.connect(env);
    panR.connect(env);
    env.connect(graph.musicPreDuck);

    if (sendGain > 0) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(sendGain, when);
      env.connect(send);
      send.connect(graph.musicReverbSend);
    }

    oscL.start(when);
    oscR.start(when);
    oscL.stop(when + safeDur + 0.03);
    oscR.stop(when + safeDur + 0.03);
  }
}

function schedulePluckNote(ctx, graph, pluckCache, freq, when, dur, gain, pan, bright, decay, tone, send = 0.3) {
  const key = `${Math.round(freq * 10)}_${dur}_${bright}_${decay}_${tone}`;
  let buf = pluckCache.get(key);
  if (!buf) {
    buf = samplesToBuffer(ctx, synthPluckSamples(freq, 1.0, dur, bright, decay, tone, ctx.sampleRate));
    if (pluckCache.size > 240) pluckCache.clear();
    pluckCache.set(key, buf);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, when);

  const panner = ctx.createStereoPanner();
  panner.pan.setValueAtTime(clamp(pan, -1, 1), when);

  src.connect(g);
  g.connect(panner);
  panner.connect(graph.musicPreDuck);

  if (send > 0) {
    const s = ctx.createGain();
    s.gain.setValueAtTime(send, when);
    panner.connect(s);
    s.connect(graph.musicReverbSend);
  }

  src.start(when);
  src.stop(when + dur + 0.02);
}

function scheduleBassNote(ctx, graph, waves, freq, when, dur, gain, isSub = false) {
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(isSub ? waves.subWave : waves.bassWave);
  osc.frequency.setValueAtTime(freq, when);

  const env = ctx.createGain();
  if (isSub) {
    const attack = Math.min(0.6, dur * 0.35);
    const release = Math.min(1.2, dur * 0.4);
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gain, when + attack);
    env.gain.setValueAtTime(gain, Math.max(when + attack + 0.01, when + dur - release));
    env.gain.linearRampToValueAtTime(0.0001, when + dur);
  } else {
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gain, when + 0.006);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, gain * Math.exp(-dur * 4)), when + dur);
    env.gain.linearRampToValueAtTime(0.0001, when + dur + 0.018);
  }

  osc.connect(env);
  env.connect(graph.musicPreDuck);
  osc.start(when);
  osc.stop(when + dur + 0.03);
}

function scheduleBufferEvent(ctx, target, reverbTarget, buffer, when, gain = 1, pan = 0, send = 0) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, when);
  const p = ctx.createStereoPanner();
  p.pan.setValueAtTime(clamp(pan, -1, 1), when);
  src.connect(g);
  g.connect(p);
  p.connect(target);
  if (send > 0 && reverbTarget) {
    const s = ctx.createGain();
    s.gain.setValueAtTime(send, when);
    p.connect(s);
    s.connect(reverbTarget);
  }
  src.start(when);
}

function scheduleRiser(ctx, graph, when, dur, rand) {
  const sr = ctx.sampleRate;
  const raw = synthNoise(dur, 0, 900, 9000, 1.0, sr, rand);
  for (let i = 0; i < raw.length; i += 1) {
    const frac = i / raw.length;
    raw[i] *= Math.pow(frac, 2.2) * 0.14;
  }
  const buf = samplesToBuffer(ctx, raw);
  scheduleBufferEvent(ctx, graph.drumBus, graph.sfxReverbSend, buf, when, 1, 0, 0.3);
}

function scheduleDuck(duckGain, when, depth) {
  if (depth <= 0) return;
  const g = duckGain.gain;
  const floor = clamp(1 - depth, 0.2, 0.99);
  g.cancelScheduledValues(when);
  g.setValueAtTime(1, when);
  g.linearRampToValueAtTime(floor, when + 0.005);
  g.exponentialRampToValueAtTime(1, when + 0.28);
}

function scheduleSixteenthStep({
  ctx,
  graph,
  buffers,
  waves,
  pluckCache,
  rand,
  moodId,
  moodCfg,
  drumStyle,
  stepIdx,
  totalWholeBars,
  when,
  isEntryStep = false,
  segmentEndWhen = Infinity,
}) {
  const beat = 60 / moodCfg.bpm;
  const bar = beat * 4;
  const spanBars = moodCfg.bars || 1;
  const span = bar * spanBars;
  const local = stepIdx * (beat / 4);
  const sixteenthInBar = stepIdx % 16;
  const beatInBar = sixteenthInBar / 4;
  const barIdx = Math.floor(stepIdx / 16);
  const chordIdx = Math.floor(barIdx / spanBars) % moodCfg.prog.length;
  const chord = moodCfg.prog[chordIdx];

  const sections = Boolean(moodCfg.sections);
  const grooveIn = bar;
  const drumsIn = sections ? 2 * bar : grooveIn;
  const phrase = bar * 4;
  const outro = sections && totalWholeBars >= 8 ? (totalWholeBars - 2) * bar : null;
  const beforeOutro = outro === null || local < outro - 1e-6;
  const full = local >= phrase - 1e-6 && beforeOutro;

  const chordStepSpan = 16 * spanBars;
  if (stepIdx % chordStepSpan === 0) {
    const remaining = segmentEndWhen - when;
    const padDur = Math.min(span + (moodCfg.padRelease ?? 0.8) * 0.75, Math.max(0.4, remaining + 0.35));
    schedulePadChord(ctx, graph, waves, chord, when, padDur, moodCfg, barIdx === 0 ? 0.88 : 1);
    if (moodCfg.bass === 'sustain') {
      scheduleBassNote(ctx, graph, waves, midiToFreq(chord[0] - 12), when, Math.min(span + 0.5, remaining + 0.3), 0.17, true);
    }
  } else if (isEntryStep) {
    const intoChord = local % span;
    const remChord = Math.max(0.4, span - intoChord);
    const remaining = segmentEndWhen - when;
    schedulePadChord(
      ctx,
      graph,
      waves,
      chord,
      when,
      Math.min(remChord + 0.4, remaining + 0.3),
      { ...moodCfg, padAttack: 0.25 },
      0.92,
    );
  }

  if (moodCfg.arp === 'steady') {
    const stepEvery = barIdx === 0 ? 2 : (moodCfg.arpRate === 4 ? 1 : 2);
    if (stepIdx % stepEvery === 0) {
      const pattern = moodCfg.arpPattern || DEFAULT_ARP_PATTERN;
      const arpSlot = Math.floor(stepIdx / stepEvery);
      const noteMidi = chord[pattern[arpSlot % pattern.length]] + 12;
      const g = local >= grooveIn;
      const pan = arpSlot % 2 ? -0.3 : 0.3;
      schedulePluckNote(
        ctx,
        graph,
        pluckCache,
        midiToFreq(noteMidi),
        when,
        0.4,
        g ? 0.052 : 0.072,
        pan,
        0.3,
        10,
        moodCfg.tone || 0,
        0.3,
      );
    }
  } else if (stepIdx % 2 === 0 && rand() < 0.26) {
    const noteMidi = chord[Math.floor(rand() * chord.length)] + (rand() < 0.3 ? 24 : 12);
    schedulePluckNote(
      ctx,
      graph,
      pluckCache,
      midiToFreq(noteMidi),
      when,
      1.8,
      0.06,
      (rand() - 0.5) * 0.9,
      0.15,
      2.4,
      moodCfg.tone || 0,
      0.6,
    );
  }

  if (local >= drumsIn - 1e-6 && beforeOutro) {
    if (moodCfg.bass === 'offbeat' && sixteenthInBar % 4 === 2) {
      scheduleBassNote(ctx, graph, waves, midiToFreq(chord[0] - 12), when, Math.min(0.3, beat * 0.45), 0.22);
    } else if (moodCfg.bass === 'rolling' && sixteenthInBar % 4 !== 0) {
      scheduleBassNote(ctx, graph, waves, midiToFreq(chord[0] - 12), when, (beat / 4) * 0.85, 0.19);
    } else if (moodCfg.bass === 'twice' && (sixteenthInBar === 0 || sixteenthInBar === 8)) {
      let note = chord[0] - 12;
      while (note < 33) note += 12;
      scheduleBassNote(ctx, graph, waves, midiToFreq(note), when, beat * 1.7, 0.24);
    }
  }

  const resolvedDrums = drumStyle === 'auto' ? moodCfg.drums || 'soft' : drumStyle;
  if (resolvedDrums !== 'none') {
    const pat = DRUM_PATTERNS[resolvedDrums] || DRUM_PATTERNS.soft;
    if (local >= drumsIn - 1e-6 && beforeOutro) {
      const dropForRiser = Boolean(moodCfg.riser && barIdx % 4 === 3 && beatInBar >= 2);
      if (!dropForRiser && pat.kick.some((k) => Math.abs(k - beatInBar) < 0.01)) {
        const kickBuf = resolvedDrums === 'soft' ? buffers.drums.kickSoft : buffers.drums.kickFull;
        scheduleBufferEvent(ctx, graph.drumBus, null, kickBuf, when, 1, 0, 0);
        scheduleDuck(graph.duckGain, when, moodCfg.pump ?? 0.5);
      }
    }

    const hatsGain = (moodCfg.hats ?? 1) * 0.42;
    if (hatsGain > 0 && beforeOutro && (!sections || local >= bar - 1e-6)) {
      const useTicks = Boolean(moodCfg.openHats || pat.ticks);
      if (sixteenthInBar % 4 === 2) {
        const hatBuf = moodCfg.openHats && full ? buffers.drums.hatOpen : buffers.drums.hatClosed;
        scheduleBufferEvent(ctx, graph.drumBus, null, hatBuf, when, hatsGain, 0.25, 0);
      } else if (useTicks && local >= grooveIn - 1e-6 && (full || !sections) && sixteenthInBar % 2 === 1) {
        scheduleBufferEvent(ctx, graph.drumBus, null, buffers.drums.hatTick, when, hatsGain, -0.2, 0);
      }
    }

    if (local >= grooveIn - 1e-6 && (full || !sections)) {
      if (pat.clap.some((c) => Math.abs(c - beatInBar) < 0.01)) {
        scheduleBufferEvent(ctx, graph.drumBus, graph.sfxReverbSend, buffers.drums.clap, when, 0.65, -0.1, 0.25);
      }
    }
  }

  if (moodCfg.riser && sixteenthInBar === 0) {
    if (barIdx % 4 === 3 && beforeOutro) {
      scheduleRiser(ctx, graph, when, bar, rand);
    } else if (barIdx > 0 && barIdx % 4 === 0 && beforeOutro) {
      scheduleBufferEvent(ctx, graph.drumBus, graph.sfxReverbSend, buffers.drums.crash, when, 0.65, 0.1, 0.3);
    } else if (outro !== null && Math.abs(local - outro) < 1e-4) {
      scheduleBufferEvent(ctx, graph.drumBus, graph.sfxReverbSend, buffers.drums.crash, when, 0.65, 0.1, 0.3);
    }
  }
}

export class SoundtrackEngine {
  constructor() {
    this.ctx = null;
    this.analyser = null;
    this.graph = null;
    this.buffers = null;
    this.waves = null;
    this.pluckCache = new Map();
    this.rand = mulberry32(19);

    this.isPlaying = false;
    this.scope = 'reel'; // 'reel' | 'mood'
    this.selectedMood = 'soft';
    this.drumOverride = 'auto';
    this.volume = 0.8;

    this._songCursor = 0;
    this._ctxCursor = 0;
    this._anchorSong = 0;
    this._anchorCtx = 0;
    this._schedTimer = null;
    this._lastStepKey = '';
    this._activeSegmentMood = null;

    this._freqData = null;
    this._bandEdges = null;
    this._bandBins = null;
    this._smoothedBands = new Float32Array(24);
    this._smoothedLevel = 0;
    this._peakEnv = 0.12;
  }

  _ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error('Web Audio API is unavailable in this browser');
    }
    const ctx = new AudioCtx();
    this.ctx = ctx;
    this.buffers = buildSharedBuffers(ctx);
    this.waves = buildWaves(ctx);
    this.graph = buildAudioGraph(ctx, this.buffers);
    this.graph.masterGain.gain.value = this.volume;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.72;
    this.graph.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this._freqData = new Float32Array(this.analyser.frequencyBinCount);
    this._buildSpectrumBins(ctx.sampleRate);
    return ctx;
  }

  _buildSpectrumBins(sr) {
    const bands = 24;
    const binCount = this.analyser.frequencyBinCount;
    const binHz = sr / this.analyser.fftSize;
    const edges = [];
    for (let i = 0; i <= bands; i += 1) {
      edges.push(60 * Math.pow(9000 / 60, i / bands));
    }
    this._bandBins = [];
    for (let i = 0; i < bands; i += 1) {
      const fLo = edges[i];
      const fHi = edges[i + 1];
      const fMid = Math.sqrt(fLo * fHi);
      const list = [];
      let bestBin = 1;
      let bestDist = Infinity;
      for (let b = 1; b < binCount; b += 1) {
        const hz = b * binHz;
        if (hz >= fLo && hz < fHi) list.push(b);
        const dist = Math.abs(hz - fMid);
        if (dist < bestDist) {
          bestDist = dist;
          bestBin = b;
        }
      }
      if (!list.length) list.push(bestBin);
      this._bandBins.push(list);
    }
  }

  _applyMoodFilterState(moodId, when) {
    if (!this.graph || !this.ctx) return;
    const m = MOODS[moodId] || MOODS.soft;
    const t = Math.max(this.ctx.currentTime, when);
    this.graph.lpFilter.frequency.setTargetAtTime(m.lp ?? 10000, t, 0.08);
    this.graph.presenceFilter.gain.setTargetAtTime(m.presence ?? 0, t, 0.08);
    this.graph.musicWetGain.gain.setTargetAtTime(m.wet ?? 0.14, t, 0.12);
    const targetIr = (m.reverb ?? 1.8) > 2.5 ? this.buffers.reverbs.long : this.buffers.reverbs.standard;
    if (this.graph.musicConvolver.buffer !== targetIr) {
      this.graph.musicConvolver.buffer = targetIr;
    }
  }

  start(fromSongTime = null) {
    const ctx = this._ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    const startAt = fromSongTime !== null ? Math.max(0, fromSongTime) : this._anchorSong;
    this._anchorSong = startAt;
    this._anchorCtx = ctx.currentTime + 0.03;
    this._songCursor = startAt;
    this._ctxCursor = this._anchorCtx;
    this._lastStepKey = '';
    this._activeSegmentMood = null;

    this._tickScheduler();
    this._schedTimer = setInterval(() => this._tickScheduler(), 25);
  }

  stop() {
    if (!this.isPlaying) return;
    this._anchorSong = this.getSongTime();
    this.isPlaying = false;
    if (this._schedTimer) {
      clearInterval(this._schedTimer);
      this._schedTimer = null;
    }
    if (this.ctx && this.graph) {
      const now = this.ctx.currentTime;
      this.graph.masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
      setTimeout(() => {
        if (!this.isPlaying && this.ctx && this.graph) {
          this.graph.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
        }
      }, 180);
    }
  }

  setVolume(norm) {
    this.volume = clamp(norm, 0, 1);
    if (this.ctx && this.graph && this.isPlaying) {
      this.graph.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    } else if (this.ctx && this.graph) {
      this.graph.masterGain.gain.value = this.volume;
    }
  }

  setScope(scope, moodId = this.selectedMood) {
    this.scope = scope === 'mood' ? 'mood' : 'reel';
    if (moodId && MOODS[moodId]) {
      this.selectedMood = moodId;
    }
    if (this.isPlaying) {
      const now = this.ctx.currentTime;
      if (this.scope === 'reel') {
        const seg = REEL_SEGMENTS.find((s) => s.mood === this.selectedMood) || REEL_SEGMENTS[0];
        this._anchorSong = seg.start;
      } else {
        this._anchorSong = 0;
      }
      this._anchorCtx = now + 0.03;
      this._songCursor = this._anchorSong;
      this._ctxCursor = this._anchorCtx;
      this._lastStepKey = '';
      this._activeSegmentMood = null;
      this._tickScheduler();
    }
  }

  setMood(moodId) {
    if (!MOODS[moodId]) return;
    this.selectedMood = moodId;
    if (this.scope === 'mood' && this.isPlaying) {
      this.setScope('mood', moodId);
    } else if (this.scope === 'reel' && this.isPlaying) {
      const seg = REEL_SEGMENTS.find((s) => s.mood === moodId);
      if (seg) {
        this._anchorSong = seg.start;
        this._anchorCtx = this.ctx.currentTime + 0.03;
        this._songCursor = seg.start;
        this._ctxCursor = this._anchorCtx;
        this._lastStepKey = '';
        this._activeSegmentMood = null;
        this._tickScheduler();
      }
    }
  }

  setDrumOverride(drums) {
    this.drumOverride = drums || 'auto';
  }

  triggerSfx(kind, { pan = 0.2, gain = 1.0 } = {}) {
    if (!SFX_ORDER.includes(kind)) return;
    const ctx = this._ensureContext();
    const buf = this.buffers.sfxBuffers.get(kind);
    if (!buf) return;
    const when = ctx.currentTime + 0.004;
    const spec = SOUND_SPECS[kind];
    scheduleBufferEvent(ctx, this.graph.sfxBus, this.graph.sfxReverbSend, buf, when, spec.gain * gain, pan, 0.12);

    if (this.isPlaying) {
      const g = this.graph.duckGain.gain;
      g.cancelScheduledValues(when);
      g.setValueAtTime(1, when);
      g.linearRampToValueAtTime(0.79, when + 0.008);
      g.exponentialRampToValueAtTime(1, when + 0.18);
    }
  }

  getSongTime() {
    if (!this.isPlaying || !this.ctx) {
      return this._anchorSong;
    }
    return Math.max(0, this._anchorSong + (this.ctx.currentTime - this._anchorCtx));
  }

  getClock(overrideSongTime = null) {
    const rawSong = overrideSongTime !== null ? overrideSongTime : this.getSongTime();
    if (this.scope === 'mood') {
      const m = MOODS[this.selectedMood];
      const beat = 60 / m.bpm;
      const bar = beat * 4;
      const span = bar * (m.bars || 1);
      const loopLen = span * m.prog.length;
      const local = ((rawSong % loopLen) + loopLen) % loopLen;
      const beatIndex = Math.floor(local / beat);
      const beatPhase = (local - beatIndex * beat) / beat;
      const chordIndex = Math.floor(local / span) % m.chords.length;
      const chordProgress = (local % span) / span;
      return {
        songTime: rawSong,
        segment: {
          mood: this.selectedMood,
          name: m.name,
          key: m.key,
          bpm: m.bpm,
          chords: m.chords,
          barsPerChord: m.bars || 1,
          start: 0,
          length: loopLen,
          from: 0,
        },
        localTime: local,
        beatIndex,
        beatPhase,
        chordIndex,
        chordProgress,
      };
    }

    const song = ((rawSong % REEL_DURATION) + REEL_DURATION) % REEL_DURATION;
    const seg = REEL_SEGMENTS.find((s) => song < s.start + s.length) || REEL_SEGMENTS[REEL_SEGMENTS.length - 1];
    const local = song - seg.start + seg.from;
    const beat = 60 / seg.bpm;
    const span = beat * 4 * seg.barsPerChord;
    const beatIndex = Math.floor(local / beat);
    const beatPhase = (local - beatIndex * beat) / beat;
    const chordIndex = Math.floor(local / span) % seg.chords.length;
    const chordProgress = (local % span) / span;
    return {
      songTime: song,
      segment: seg,
      localTime: local,
      beatIndex,
      beatPhase,
      chordIndex,
      chordProgress,
    };
  }

  _tickScheduler() {
    if (!this.isPlaying || !this.ctx) return;
    const lookaheadEnd = this.ctx.currentTime + 0.15;
    let safety = 0;

    while (this._ctxCursor < lookaheadEnd && safety < 32) {
      safety += 1;
      if (this.scope === 'mood') {
        const moodId = this.selectedMood;
        const m = MOODS[moodId];
        const stepDur = 60 / m.bpm / 4;
        const loopBars = (m.bars || 1) * m.prog.length;
        const loopSteps = loopBars * 16;
        const stepInLoop = Math.floor(this._songCursor / stepDur + 1e-6) % loopSteps;
        const stepKey = `m:${moodId}:${Math.floor(this._songCursor / stepDur + 1e-6)}`;
        if (this._activeSegmentMood !== moodId) {
          this._applyMoodFilterState(moodId, this._ctxCursor);
          this._activeSegmentMood = moodId;
        }
        if (stepKey !== this._lastStepKey) {
          scheduleSixteenthStep({
            ctx: this.ctx,
            graph: this.graph,
            buffers: this.buffers,
            waves: this.waves,
            pluckCache: this.pluckCache,
            rand: this.rand,
            moodId,
            moodCfg: m,
            drumStyle: this.drumOverride,
            stepIdx: stepInLoop,
            totalWholeBars: loopBars,
            when: this._ctxCursor,
            isEntryStep: false,
          });
          this._lastStepKey = stepKey;
        }
        this._songCursor += stepDur;
        this._ctxCursor += stepDur;
      } else {
        const pos = ((this._songCursor % REEL_DURATION) + REEL_DURATION) % REEL_DURATION;
        const seg = REEL_SEGMENTS.find((s) => pos < s.start + s.length - 1e-4) || REEL_SEGMENTS[0];
        const m = MOODS[seg.mood];
        const stepDur = 60 / m.bpm / 4;
        const local = pos - seg.start + seg.from;
        const stepIdx = Math.floor(local / stepDur + 1e-4);
        const minStep = seg.firstBar * 16;
        const maxStep = (seg.firstBar + seg.bars) * 16 - 1;
        const clampedStep = clamp(stepIdx, minStep, maxStep);
        const loopIdx = Math.floor(this._songCursor / REEL_DURATION);
        const stepKey = `r:${loopIdx}:${seg.mood}:${clampedStep}`;

        const isNewSegment = this._activeSegmentMood !== `${loopIdx}:${seg.mood}`;
        if (isNewSegment) {
          this._applyMoodFilterState(seg.mood, this._ctxCursor);
          this._activeSegmentMood = `${loopIdx}:${seg.mood}`;
        }

        if (stepKey !== this._lastStepKey) {
          const segEndSong = loopIdx * REEL_DURATION + seg.start + seg.length;
          const segEndCtx = this._anchorCtx + (segEndSong - this._anchorSong);
          scheduleSixteenthStep({
            ctx: this.ctx,
            graph: this.graph,
            buffers: this.buffers,
            waves: this.waves,
            pluckCache: this.pluckCache,
            rand: this.rand,
            moodId: seg.mood,
            moodCfg: m,
            drumStyle: this.drumOverride,
            stepIdx: clampedStep,
            totalWholeBars: seg.firstBar + seg.bars + 1,
            when: this._ctxCursor,
            isEntryStep: isNewSegment && clampedStep % (16 * (m.bars || 1)) !== 0,
            segmentEndWhen: segEndCtx,
          });
          this._lastStepKey = stepKey;
        }
        this._songCursor += stepDur;
        this._ctxCursor += stepDur;
      }
    }
  }

  getSpectrum(fallbackClock = null) {
    if (this.isPlaying && this.analyser && this._freqData && this._bandBins) {
      this.analyser.getFloatFrequencyData(this._freqData);
      let energySum = 0;
      const bands = new Array(24);
      for (let i = 0; i < 24; i += 1) {
        const bins = this._bandBins[i];
        let peakDb = -100;
        for (let j = 0; j < bins.length; j += 1) {
          const db = this._freqData[bins[j]];
          if (db > peakDb) peakDb = db;
        }
        // Subtle tilt for high frequencies so airy hats and arps read crisply in the dither field
        const tilt = (i / 23) * 10;
        const target = clamp((peakDb + 78 + tilt) / 56);
        const prev = this._smoothedBands[i];
        const rate = target > prev ? 0.58 : 0.16;
        this._smoothedBands[i] = prev + (target - prev) * rate;
        bands[i] = this._smoothedBands[i];
        energySum += bands[i];
      }
      const avg = energySum / 24;
      const levelRate = avg > this._smoothedLevel ? 0.55 : 0.14;
      this._smoothedLevel += (avg - this._smoothedLevel) * levelRate;
      return { bands, level: clamp(this._smoothedLevel * 1.15) };
    }

    const clock = fallbackClock || this.getClock(0);
    const t = clock.songTime;
    const beat = 60 / clock.segment.bpm;
    const pulse = Math.exp(-(((t % beat) / beat) * 4));
    const bands = Array.from({ length: 24 }, (_, i) =>
      clamp(0.28 + 0.14 * Math.sin(t * 1.4 + i * 0.65) + 0.36 * pulse * (1 - i / 28)),
    );
    return {
      bands,
      level: clamp(0.28 + 0.38 * pulse),
    };
  }
}

function encodeWav(left, right, sampleRate) {
  const frames = left.length;
  const dataSize = frames * 4;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let pos = 44;
  for (let i = 0; i < frames; i += 1) {
    const l = Math.round(clamp(left[i], -1, 1) * 32767);
    const r = Math.round(clamp(right[i], -1, 1) * 32767);
    view.setInt16(pos, l, true);
    view.setInt16(pos + 2, r, true);
    pos += 4;
  }
  return new Blob([buf], { type: 'audio/wav' });
}

export async function renderWavBlob({ mood = 'soft', seconds = 13.333, cues = [], loop = true, bpm = null, drums = 'auto' } = {}) {
  const SR = 48000;
  const baseMood = MOODS[mood] || MOODS.soft;
  const moodCfg = bpm ? { ...baseMood, bpm } : baseMood;
  const beat = 60 / moodCfg.bpm;
  const bar = beat * 4;
  const tail = loop ? bar : 0;
  const renderSeconds = seconds + tail;
  const totalFrames = Math.max(1, Math.ceil(renderSeconds * SR));

  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineCtx) {
    throw new Error('OfflineAudioContext is not supported in this browser');
  }
  const ctx = new OfflineCtx(2, totalFrames, SR);
  const buffers = buildSharedBuffers(ctx);
  const waves = buildWaves(ctx);
  const graph = buildAudioGraph(ctx, buffers);
  graph.lpFilter.frequency.value = moodCfg.lp ?? 10000;
  graph.presenceFilter.gain.value = moodCfg.presence ?? 0;
  graph.musicWetGain.gain.value = moodCfg.wet ?? 0.14;
  graph.musicConvolver.buffer = (moodCfg.reverb ?? 1.8) > 2.5 ? buffers.reverbs.long : buffers.reverbs.standard;
  graph.masterGain.gain.value = 1;
  graph.masterGain.connect(ctx.destination);

  const rand = mulberry32(29);
  const pluckCache = new Map();
  const stepDur = beat / 4;
  const wholeBars = Math.max(1, Math.floor(seconds / bar + 1e-6));
  const totalSteps = Math.floor(renderSeconds / stepDur);

  for (let stepIdx = 0; stepIdx < totalSteps; stepIdx += 1) {
    const when = stepIdx * stepDur;
    scheduleSixteenthStep({
      ctx,
      graph,
      buffers,
      waves,
      pluckCache,
      rand,
      moodId: mood,
      moodCfg,
      drumStyle: drums,
      stepIdx,
      totalWholeBars: wholeBars,
      when,
      isEntryStep: false,
      segmentEndWhen: renderSeconds,
    });
  }

  for (const cue of cues) {
    const t = Number(cue.t);
    const kind = cue.type || 'click';
    if (!Number.isFinite(t) || t < 0 || t >= seconds || !SFX_ORDER.includes(kind)) continue;
    const buf = buffers.sfxBuffers.get(kind);
    if (!buf) continue;
    const spec = SOUND_SPECS[kind];
    scheduleBufferEvent(ctx, graph.sfxBus, graph.sfxReverbSend, buf, t, spec.gain * (cue.gain ?? 1), cue.pan ?? 0.2, 0.12);
    const g = graph.duckGain.gain;
    g.setValueAtTime(1, t);
    g.linearRampToValueAtTime(0.79, t + 0.008);
    g.exponentialRampToValueAtTime(1, t + 0.18);
  }

  const rendered = await ctx.startRendering();
  const outSamples = Math.min(rendered.length, Math.max(1, Math.round(seconds * SR)));
  const srcL = rendered.getChannelData(0);
  const srcR = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : srcL;

  const L = new Float32Array(outSamples);
  const R = new Float32Array(outSamples);
  for (let i = 0; i < outSamples; i += 1) {
    L[i] = srcL[i];
    R[i] = srcR[i];
  }

  if (loop && rendered.length > outSamples) {
    const extra = Math.min(outSamples, rendered.length - outSamples);
    for (let i = 0; i < extra; i += 1) {
      L[i] += srcL[outSamples + i];
      R[i] += srcR[outSamples + i];
    }
  } else {
    const fadeInSamples = Math.min(outSamples, Math.round(0.3 * SR));
    const fadeOutSamples = Math.min(outSamples, Math.round(1.8 * SR));
    for (let i = 0; i < fadeInSamples; i += 1) {
      const k = i / fadeInSamples;
      L[i] *= k;
      R[i] *= k;
    }
    for (let i = 0; i < fadeOutSamples; i += 1) {
      const idx = outSamples - 1 - i;
      const k = i / fadeOutSamples;
      L[idx] *= k;
      R[idx] *= k;
    }
  }

  let peak = 0;
  for (let i = 0; i < outSamples; i += 1) {
    L[i] = Math.tanh(L[i] * 1.5) / 1.5;
    R[i] = Math.tanh(R[i] * 1.5) / 1.5;
    const al = Math.abs(L[i]);
    const ar = Math.abs(R[i]);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
  }
  const targetPeak = Math.pow(10, -1.5 / 20);
  const norm = peak > 1e-6 ? targetPeak / peak : 1;
  for (let i = 0; i < outSamples; i += 1) {
    L[i] *= norm;
    R[i] *= norm;
  }

  return encodeWav(L, R, SR);
}
