// =========================================
// Little Water Buddy – shared sound recipes
// =========================================
// This one file is used by BOTH:
//   - popup.js     (the ▶ preview button in Settings)
//   - offscreen.js (the real reminder sound)
// So the preview always sounds exactly like the real reminder.
// All sounds are made with code (Web Audio API), so no sound files are needed.

// ---------- The original 3 sounds (unchanged) ----------

const WATER_BUDDY_SOUNDS = {
  chime: [660, 880], // two gentle tones
  bell: [880], // one gentle tone
  bubble: [440, 660, 880], // three soft bubbling tones
};

function playClassicSound(audioContext, sound) {
  const notes = WATER_BUDDY_SOUNDS[sound] || WATER_BUDDY_SOUNDS.chime;

  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const start = audioContext.currentTime + index * 0.22;

    oscillator.type = sound === "bubble" ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, start);

    // Bubbles slide upwards a little, like a real bubble "bloop"
    if (sound === "bubble") {
      oscillator.frequency.exponentialRampToValueAtTime(
        frequency * 1.4,
        start + 0.15,
      );
    }

    // Fade in quickly, then fade out softly
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(start);
    oscillator.stop(start + 0.21);
  });

  return Math.round((notes.length - 1) * 220 + 210);
}

// ---------- The 4 new instrument sounds ----------
// Each recipe gets: ctx (AudioContext), out (where to connect), t (start time)
// and returns how long the notes last, in seconds.


function wbNote(ctx, out, { freq, t, dur = 0.8, type = "sine", peak = 0.2, attack = 0.005, partials = [] }) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out);

  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.05);

  // Extra quiet overtones make a note sound like a real instrument
  partials.forEach(([ratio, level, decay]) => {
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0001, t);
    pg.gain.linearRampToValueAtTime(peak * level, t + attack);
    pg.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    pg.connect(out);
    const po = ctx.createOscillator();
    po.frequency.setValueAtTime(freq * ratio, t);
    po.connect(pg);
    po.start(t);
    po.stop(t + decay + 0.05);
  });
}

const NOTE = { C5: 523.25, E5: 659.25, G5: 783.99, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, B6: 1975.53, C7: 2093 };

const WB_RECIPES = {
  kalimba(ctx, out, t) {
    [NOTE.G5, NOTE.B5, NOTE.D6].forEach((f, i) =>
      wbNote(ctx, out, { freq: f, t: t + i * 0.16, dur: 1.1, peak: 0.22, partials: [[5.4, 0.25, 0.12], [2, 0.1, 0.4]] }),
    );
    return 1.5;
  },  marimba(ctx, out, t) {
    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) =>
      wbNote(ctx, out, { freq: f, t: t + i * 0.12, dur: 0.55, peak: 0.24, partials: [[4, 0.3, 0.08], [10, 0.08, 0.04]] }),
    );
    return 1.0;
  },  musicbox(ctx, out, t) {
    [NOTE.E6, NOTE.G6, NOTE.C7, NOTE.B6, NOTE.G6].forEach((f, i) =>
      wbNote(ctx, out, { freq: f, t: t + i * 0.17, dur: 1.0, peak: 0.13, partials: [[2, 0.2, 0.3], [3.01, 0.08, 0.2]] }),
    );
    return 1.8;
  },  crystal(ctx, out, t) {
    [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7].forEach((f, i) =>
      wbNote(ctx, out, { freq: f, t: t + i * 0.07, dur: 1.4, peak: 0.12, partials: [[2.76, 0.12, 0.5]] }),
    );
    return 1.7;
  },};

// Gentle "room" echo so every sound feels soft and round, plus a limiter
function wbOutput(ctx) {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 8;
  limiter.connect(ctx.destination);

  const dry = ctx.createGain();
  dry.gain.value = 0.9;
  dry.connect(limiter);

  const reverb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.4);
  const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
  }
  reverb.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  reverb.connect(wet);
  wet.connect(limiter);

  const input = ctx.createGain();
  input.connect(dry);
  input.connect(reverb);
  return input;
}

// One echo/limiter chain per AudioContext, created the first time it's needed
const wbOutputs = new WeakMap();

function getOutput(audioContext) {
  if (!wbOutputs.has(audioContext)) {
    wbOutputs.set(audioContext, wbOutput(audioContext));
  }

  return wbOutputs.get(audioContext);
}

// ---------- The one function everyone calls ----------
// Plays a sound on the given AudioContext.
// Returns how many milliseconds it lasts (including the echo).
function playWaterBuddySound(audioContext, sound) {
  if (sound === "none") return 0;

  if (WB_RECIPES[sound]) {
    const seconds = WB_RECIPES[sound](
      audioContext,
      getOutput(audioContext),
      audioContext.currentTime + 0.03,
    );

    return Math.round(seconds * 1000) + 1400; // + echo tail
  }

  // chime, bell, bubble (and anything unknown falls back to chime)
  return playClassicSound(audioContext, sound);
}
