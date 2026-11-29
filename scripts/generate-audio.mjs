/**
 * Procedural Royalty-Free Cozy Audio Generator for The Midnight Café
 * Generates warm, seamlessly loopable WAV ambient beds, lo-fi piano tracks, and SFX.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLE_RATE = 22050;

function writeWav(filename, samples, sampleRate = SAMPLE_RATE) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(1, 22);  // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(OUT_DIR, filename), buffer);
}

// Deterministic PRNG for reproducible warm audio
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

// Crossfade loop ends seamlessly over fadeSamples
function makeSeamlessLoop(raw, fadeSamples = Math.floor(SAMPLE_RATE * 0.45)) {
  const n = raw.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = raw[i];
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    const eq = Math.sin(t * Math.PI * 0.5);
    const inv = Math.cos(t * Math.PI * 0.5);
    out[i] = raw[i] * eq + raw[n - fadeSamples + i] * inv;
  }
  return out;
}

function lowPass(samples, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const alpha = dt / (rc + dt);
  const out = new Float32Array(samples.length);
  let prev = 0;
  for (let i = 0; i < samples.length; i++) {
    prev = prev + alpha * (samples[i] - prev);
    out[i] = prev;
  }
  return out;
}

// 1. Rain against windows (8s seamless loop)
function generateRain() {
  const rng = createRng(104729);
  const duration = 8;
  const n = SAMPLE_RATE * duration;
  const raw = new Float32Array(n);
  let brown = 0;
  for (let i = 0; i < n; i++) {
    const white = rng() * 2 - 1;
    brown = (brown + 0.03 * white) / 1.03;
    const swell = 0.85 + 0.15 * Math.sin((2 * Math.PI * i) / (SAMPLE_RATE * 4));
    raw[i] = (brown * 2.1 + white * 0.12) * swell;
  }
  const filtered = lowPass(raw, 1650);
  // Add gentle window droplet plinks
  for (let d = 0; d < 42; d++) {
    const start = Math.floor(rng() * (n - 2000));
    const freq = 520 + rng() * 680;
    for (let j = 0; j < 1800; j++) {
      const env = Math.exp(-j / 260) * 0.04;
      filtered[start + j] += Math.sin(2 * Math.PI * freq * (j / SAMPLE_RATE)) * env;
    }
  }
  writeWav('rain.wav', makeSeamlessLoop(filtered));
}

// 2. Fireplace crackle & cozy hearth rumble (8s seamless loop)
function generateFireplace() {
  const rng = createRng(55213);
  const duration = 8;
  const n = SAMPLE_RATE * duration;
  const rumbleRaw = new Float32Array(n);
  let b = 0;
  for (let i = 0; i < n; i++) {
    const w = rng() * 2 - 1;
    b = (b + 0.04 * w) / 1.04;
    rumbleRaw[i] = b * 2.5;
  }
  const out = lowPass(rumbleRaw, 320);

  // Add subtle warm crackles and pops
  for (let c = 0; c < 65; c++) {
    const idx = Math.floor(rng() * (n - 800));
    const amp = 0.09 + rng() * 0.16;
    const decay = 35 + rng() * 110;
    for (let j = 0; j < 600; j++) {
      const pop = (rng() * 2 - 1) * Math.exp(-j / decay) * amp;
      out[idx + j] += pop * (j < 20 ? j / 20 : 1);
    }
  }
  writeWav('fireplace.wav', makeSeamlessLoop(out));
}

// 3. Soft café chatter & room murmur (8s seamless loop)
function generateChatter() {
  const rng = createRng(91823);
  const duration = 8;
  const n = SAMPLE_RATE * duration;
  const raw = new Float32Array(n);
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const mod1 = 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.1 * t + Math.sin(2 * Math.PI * 0.35 * t));
    const mod2 = 0.5 + 0.5 * Math.cos(2 * Math.PI * 0.75 * t);
    const w = rng() * 2 - 1;
    b1 = (b1 + 0.05 * w) / 1.05;
    b2 = (b2 + 0.02 * (rng() * 2 - 1)) / 1.02;
    raw[i] = b1 * 1.4 * mod1 + b2 * 1.2 * mod2;
  }
  const filtered = lowPass(raw, 720);
  // Subtle distant porcelain clinks
  for (let k = 0; k < 6; k++) {
    const start = Math.floor(rng() * (n - 4000));
    const f = 1480 + rng() * 450;
    for (let j = 0; j < 2800; j++) {
      filtered[start + j] += Math.sin(2 * Math.PI * f * (j / SAMPLE_RATE)) * Math.exp(-j / 420) * 0.022;
    }
  }
  writeWav('chatter.wav', makeSeamlessLoop(filtered));
}

// 4. Coffee machine steam & espresso hum (4s)
function generateCoffeeMachine() {
  const rng = createRng(77112);
  const duration = 3.2;
  const n = SAMPLE_RATE * duration;
  const out = new Float32Array(n);
  let steam = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const pumpEnv = t < 1.6 ? Math.sin(Math.min(1, t / 0.2) * Math.PI * 0.5) * Math.sin(Math.min(1, (1.6 - t) / 0.25) * Math.PI * 0.5) : 0;
    const steamEnv = t > 1.3 ? Math.sin(Math.min(1, (t - 1.3) / 0.2) * Math.PI * 0.5) * Math.sin(Math.min(1, (duration - t) / 0.4) * Math.PI * 0.5) : 0;
    const hum = (Math.sin(2 * Math.PI * 110 * t) * 0.14 + Math.sin(2 * Math.PI * 220 * t) * 0.06) * pumpEnv;
    const w = rng() * 2 - 1;
    steam = 0.65 * steam + 0.35 * w;
    out[i] = hum + steam * 0.25 * steamEnv + (rng() * 2 - 1) * 0.04 * pumpEnv;
  }
  writeWav('coffee-machine.wav', lowPass(out, 2400));
}

// 5. Cup and spoon delicate clink (1.2s)
function generateCupSpoon() {
  const duration = 1.1;
  const n = SAMPLE_RATE * duration;
  const out = new Float32Array(n);
  const hits = [0.05, 0.28, 0.52];
  for (const h of hits) {
    const start = Math.floor(h * SAMPLE_RATE);
    for (let j = 0; j < 7000 && start + j < n; j++) {
      const t = j / SAMPLE_RATE;
      const env = Math.exp(-t * 14);
      const tone =
        Math.sin(2 * Math.PI * 1860 * t) * 0.22 +
        Math.sin(2 * Math.PI * 3120 * t) * 0.11 +
        Math.sin(2 * Math.PI * 940 * t) * 0.08;
      out[start + j] += tone * env;
    }
  }
  writeWav('cup-spoon.wav', out);
}

// 6. Lo-Fi Electric Piano Tracks (3 distinct warm progressions, seamless loops!)
function generateLofiTrack(filename, chords, bpm, seed) {
  const rng = createRng(seed);
  const beatsPerBar = 4;
  const barSec = (60 / bpm) * beatsPerBar;
  const totalSec = barSec * chords.length;
  const n = Math.floor(SAMPLE_RATE * totalSec);
  const raw = new Float32Array(n);

  chords.forEach((chord, barIdx) => {
    const barStart = Math.floor(barIdx * barSec * SAMPLE_RATE);
    const barSamples = Math.floor(barSec * SAMPLE_RATE);

    // Warm Rhodes chord notes staggered gently like human fingers
    chord.freqs.forEach((freq, noteIdx) => {
      const offset = Math.floor(noteIdx * 0.032 * SAMPLE_RATE);
      for (let j = 0; j < barSamples - offset; j++) {
        const idx = (barStart + offset + j) % n;
        const t = j / SAMPLE_RATE;
        const attack = Math.min(1, t / 0.025);
        const decay = Math.exp(-t * 0.95);
        const tail = j > barSamples - offset - 1200 ? (barSamples - offset - j) / 1200 : 1;
        const rhodes =
          Math.sin(2 * Math.PI * freq * t + 0.35 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * 4)) * 0.14 +
          Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.05;
        raw[idx] += rhodes * attack * decay * tail;
      }
    });

    // Gentle melody bell note on beat 2.5 and 4
    [0.375, 0.75].forEach((pos, mIdx) => {
      const melFreq = chord.melody[mIdx];
      if (!melFreq) return;
      const mStart = Math.floor((barIdx + pos) * barSec * SAMPLE_RATE);
      for (let j = 0; j < Math.floor(SAMPLE_RATE * 1.1); j++) {
        const idx = (mStart + j) % n;
        const t = j / SAMPLE_RATE;
        const env = Math.min(1, t / 0.015) * Math.exp(-t * 2.8);
        raw[idx] += Math.sin(2 * Math.PI * melFreq * t) * env * 0.09;
      }
    });
  });

  // Soft brushed vinyl warmth
  for (let i = 0; i < n; i++) {
    raw[i] += (rng() * 2 - 1) * 0.004;
  }

  writeWav(filename, lowPass(raw, 2100));
}

// 7. Cozy SFX
function generateChime(filename, notes, decay = 6.5) {
  const duration = 0.9;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  notes.forEach(([freq, delay], idx) => {
    const start = Math.floor(delay * SAMPLE_RATE);
    for (let j = 0; start + j < n; j++) {
      const t = j / SAMPLE_RATE;
      const env = Math.min(1, t / 0.01) * Math.exp(-t * decay);
      out[start + j] +=
        (Math.sin(2 * Math.PI * freq * t) * 0.25 +
         Math.sin(2 * Math.PI * freq * 2 * t) * 0.06) * env * (1 - idx * 0.08);
    }
  });
  writeWav(filename, out);
}

generateRain();
generateFireplace();
generateChatter();
generateCoffeeMachine();
generateCupSpoon();

// Track 1: Midnight Rain (Fmaj7 - Em7 - Dm9 - Cmaj7)
generateLofiTrack('music-midnight.wav', [
  { freqs: [174.61, 220.0, 261.63, 329.63], melody: [523.25, 440.0] },
  { freqs: [164.81, 196.0, 246.94, 293.66], melody: [392.0, 493.88] },
  { freqs: [146.83, 220.0, 261.63, 329.63], melody: [440.0, 392.0] },
  { freqs: [130.81, 196.0, 246.94, 329.63], melody: [329.63, 392.0] },
], 68, 2026);

// Track 2: Espresso Waltz (Cmaj7 - A7 - Dm7 - G13)
generateLofiTrack('music-waltz.wav', [
  { freqs: [130.81, 164.81, 196.0, 246.94], melody: [392.0, 493.88] },
  { freqs: [110.0, 164.81, 196.0, 277.18], melody: [440.0, 554.37] },
  { freqs: [146.83, 174.61, 220.0, 261.63], melody: [523.25, 440.0] },
  { freqs: [123.47, 174.61, 196.0, 329.63], melody: [392.0, 329.63] },
], 74, 4096);

// Track 3: Terrace Stars (Dmaj9 - Bm7 - Gmaj7 - A6)
generateLofiTrack('music-terrace.wav', [
  { freqs: [146.83, 220.0, 277.18, 329.63], melody: [554.37, 659.25] },
  { freqs: [123.47, 185.0, 220.0, 293.66], melody: [493.88, 440.0] },
  { freqs: [196.0, 246.94, 293.66, 369.99], melody: [587.33, 493.88] },
  { freqs: [110.0, 164.81, 220.0, 277.18], melody: [440.0, 369.99] },
], 64, 8888);

generateChime('sfx-click.wav', [[580, 0]], 26);
generateChime('sfx-message.wav', [[523.25, 0], [659.25, 0.06]], 12);
generateChime('sfx-chime.wav', [[523.25, 0], [659.25, 0.09], [783.99, 0.18]], 6.5);
generateChime('sfx-hug.wav', [[392.0, 0], [493.88, 0.07], [587.33, 0.14], [783.99, 0.22]], 5.0);
generateChime('sfx-win.wav', [[523.25, 0], [659.25, 0.08], [783.99, 0.16], [1046.5, 0.25]], 4.5);

// 8. Soft pastry bite crunch + warm bell
function generateBite() {
  const rng = createRng(33445);
  const duration = 0.45;
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const crunchEnv = Math.exp(-t * 28) * (0.5 + 0.5 * Math.sin(t * 95));
    const noise = (rng() * 2 - 1) * 0.22 * crunchEnv;
    const chime = Math.sin(2 * Math.PI * 680 * t) * Math.exp(-t * 14) * 0.08;
    out[i] = noise + chime;
  }
  writeWav('sfx-bite.wav', lowPass(out, 2800));
}

// 9. Soft distant midnight thunder rumble
function generateThunder() {
  const rng = createRng(88123);
  const duration = 2.8;
  const n = Math.floor(SAMPLE_RATE * duration);
  const raw = new Float32Array(n);
  let brown = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const w = rng() * 2 - 1;
    brown = (brown + 0.06 * w) / 1.06;
    const swell = Math.min(1, t / 0.35) * Math.exp(-Math.max(0, t - 0.35) * 1.15);
    raw[i] = (brown * 3.2 + Math.sin(2 * Math.PI * 52 * t) * 0.12) * swell;
  }
  writeWav('thunder.wav', lowPass(raw, 240));
}

generateBite();
generateThunder();

console.log('Generated cozy audio assets in public/audio/');
