// V1131_THOROUGHFARES
// ============================================================================
// AUDIO — sampled SFX + a PROCEDURAL WEBAUDIO BANK.
//
// v1.40 takes the sound-effect vocabulary to 48 events (from 5 sampled)
// WITHOUT adding a single byte of download. The five original samples stay
// exactly as they were (additive philosophy); everything new is synthesised at
// runtime from oscillators and noise, so the whole expansion is free.
//
// Why synthesis suits this game: a momentum system wants sound that RESPONDS
// to a continuous variable. A sample can only be pitched; a synthesised
// hoofbeat can get faster, brighter and harder as speed climbs, which is what
// "CHARGE!" actually sounds like.
//
// Everything routes through a master SFX gain so the HUD's SFX slider works.
// ============================================================================

/**
 * V1166_PLAYED_AUDIO
 * The file the page asks for. One rule for both shells.
 * Electron plays the opus twin. A browser plays the vorbis ogg.
 * A stream is left alone. Anything that is not a master is left alone.
 */
const PLAYED_EXT = { mp3: 1, wav: 1, flac: 1, aiff: 1, aif: 1 };

export function shellKind() {
  try {
    if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent || '')) return 'electron';
  } catch (_e) { /* a probe with no navigator is a browser */ }
  return 'browser';
}

export function playedFile(master, shell) {
  const m = String(master || '');
  if (!m || m.indexOf('://') >= 0) return m;
  const dot = m.lastIndexOf('.');
  if (dot < 1) return m;
  const ext = m.slice(dot + 1).toLowerCase();
  if (!PLAYED_EXT[ext]) return m;
  const kind = shell || 'browser';
  return m.slice(0, dot + 1) + (kind === 'electron' ? 'opus' : 'ogg');
}

export function openPlayed(master) {
  const want = playedFile(master, shellKind());
  const a = new Audio(want);
  if (want !== master) {
    let fell = false;
    let asked = false;
    const start = a.play.bind(a);
    a.play = function () {
      asked = true;
      return start();
    };
    a.addEventListener('error', function () {
      if (fell) return;
      fell = true;
      a.src = master;
      if (!asked) return;
      const p = start();
      if (p && p.catch) p.catch(function () {});
    });
  }
  return a;
}

if (typeof window !== 'undefined') window.RNPPlayed = { playedFile: playedFile, shellKind: shellKind, openPlayed: openPlayed };

const SRC = {
  music: 'assets/audio/plane-theme.mp3',
  cast: 'assets/audio/cast-burst.mp3',
  hoof: 'assets/audio/hoofbeat.mp3',
  graze: 'assets/audio/graze-crackle.mp3',
  portal: 'assets/audio/portal-descend.mp3',
};

export class AudioManager {
  constructor() {
    this.muted = false;
    this.unlocked = false;
    this.sfxVolume = 0.7;

    // ---- the original sampled layer (unchanged) ----
    // NOTE: the looping ambience is now handled by MusicManager (32 tracks), so
    // the old one-loop bed is kept but starts silent; set `ambienceLevel` above
    // zero to bring it back under the music.
    this.music = typeof Audio !== 'undefined' ? openPlayed(SRC.music) : { loop: false, volume: 0 };
    if (this.music) {
      this.music.loop = true;
      this.music.volume = 0;
    }
    this.ambienceLevel = 0;

    this.pools = {};
    const vols = { cast: 0.6, hoof: 0.35, graze: 0.5, portal: 0.7 };
    for (const k of ['cast', 'hoof', 'graze', 'portal']) {
      this.pools[k] = typeof Audio !== 'undefined'
        ? Array.from({ length: 4 }, () => {
            const a = openPlayed(SRC[k]);
            a.volume = vols[k];
            return a;
          })
        : [];
      this.pools[k]._i = 0;
      this.pools[k]._base = vols[k];
    }

    // ---- the synthesised layer ----
    this.ac = null;
    this.master = null;
    this._noiseBuf = null;
  }

  // -------------------------------------------------------------------------
  // Lifecycle
  // -------------------------------------------------------------------------
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ac = new AC();
        this.master = this.ac.createGain();
        this.master.gain.value = this.muted ? 0 : this.sfxVolume;
        this.master.connect(this.ac.destination);
      }
    } catch (_) { this.ac = null; }
    if (this.ac && this.ac.state === 'suspended') this.ac.resume().catch(() => {});
    if (!this.muted && this.ambienceLevel > 0) this.music.play().catch(() => {});
  }

  // A single quiet environmental loop through the existing SFX bus. Music
  // keeps its own catalogue; mute, volume and delayed decodes cannot leak it.
  setThoroughfareAmbience(kind) {
    const wanted = this.unlocked && !this.muted && this.ac && this.master
      && (kind === 'reach' || kind === 'march') ? kind : null;
    if (wanted === (this._thoroughfareKind || null)) return;
    this._thoroughfareKind = wanted;
    const ticket = this._thoroughfareTicket = (this._thoroughfareTicket || 0) + 1;
    if (this._thoroughfareSource) {
      try { this._thoroughfareSource.stop(); this._thoroughfareSource.disconnect(); } catch (_) {}
      this._thoroughfareSource = null;
    }
    if (!wanted) return;
    const file = wanted === 'reach' ? 'reach-air.doa' : 'march-under.doa';
    const url = `polyasset/thoroughfares/${file}`;
    this._thoroughfareBuffers = this._thoroughfareBuffers || {};
    if (!this._thoroughfareBuffers[wanted]) {
      this._thoroughfareBuffers[wanted] = Promise.resolve().then(async () => {
        if (typeof window !== 'undefined' && window.polyasset && window.polyasset.sound) {
          try {
            const r = await window.polyasset.sound(url, this.ac);
            if (r && r.ok && r.decoded && r.decoded.audioBuffer) return r.decoded.audioBuffer;
          } catch (_) {}
        }
        const res = await fetch(url.replace(/\.\w+$/, '.wav'));
        if (!res.ok) throw new Error('ambience twin unavailable');
        return this.ac.decodeAudioData(await res.arrayBuffer());
      });
    }
    this._thoroughfareBuffers[wanted].then(buffer => {
      if (ticket !== this._thoroughfareTicket || this.muted || !buffer) return;
      const source = this.ac.createBufferSource(), gain = this.ac.createGain();
      source.buffer = buffer; source.loop = true;
      gain.gain.value = wanted === 'reach' ? 0.065 : 0.08;
      source.connect(gain); gain.connect(this.master);
      source.onended = () => { try { gain.disconnect(); } catch (_) {} };
      this._thoroughfareSource = source; source.start();
    }).catch(() => { /* quiet if both house and twin fail */ });
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.muted ? 0 : this.sfxVolume;
    for (const k in this.pools) {
      const base = this.pools[k]._base;
      for (const a of this.pools[k]) a.volume = this.muted ? 0 : base * this.sfxVolume;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.sfxVolume;
    this.setSfxVolume(this.sfxVolume);
    if (this.muted) this.music.pause();
    else if (this.unlocked && this.ambienceLevel > 0) this.music.play().catch(() => {});
    // keep the music system in step with the game's M key
    try { if (window.RiderMusic) window.RiderMusic.setMuted(this.muted); } catch (_) {}
    return this.muted;
  }

  // -------------------------------------------------------------------------
  // Sampled playback (the original five)
  // -------------------------------------------------------------------------
  play(name) {
    if (this.muted || !this.unlocked) return;
    const pool = this.pools[name];
    if (!pool) { this.synth(name); return; }
    const a = pool[pool._i % pool.length];
    pool._i++;
    try { a.currentTime = 0; a.play().catch(() => {}); } catch (_) {}
  }

  // -------------------------------------------------------------------------
  // Synthesis primitives
  // -------------------------------------------------------------------------
  get now() { return this.ac ? this.ac.currentTime : 0; }

  noiseBuffer() {
    if (this._noiseBuf || !this.ac) return this._noiseBuf;
    const n = this.ac.sampleRate * 1.2;
    const buf = this.ac.createBuffer(1, n, this.ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  /** A pitched blip: oscillator + gain envelope, optional pitch sweep. */
  tone({ freq = 440, to = null, dur = 0.16, type = 'sine', gain = 0.3, delay = 0, detune = 0 }) {
    if (!this.ac || this.muted) return;
    const t0 = this.now + delay;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(freq, t0);
    if (to && to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t0 + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  /** Filtered noise: the workhorse for impacts, wind, crackle and hooves. */
  noise({ dur = 0.2, gain = 0.25, type = 'bandpass', freq = 1200, to = null, q = 1.0, delay = 0 }) {
    if (!this.ac || this.muted) return;
    const t0 = this.now + delay;
    const s = this.ac.createBufferSource();
    s.buffer = this.noiseBuffer();
    const f = this.ac.createBiquadFilter();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (to && to !== freq) f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t0 + Math.min(0.01, dur * 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t0); s.stop(t0 + dur + 0.02);
  }

  // -------------------------------------------------------------------------
  // Polyasset Audio Decoders (DOA / GLD) — v11.19
  // -------------------------------------------------------------------------
  decodeDOA(buf) {
    if (typeof globalThis.decodeDOA === 'function') return globalThis.decodeDOA(buf);
    if (typeof window !== 'undefined' && typeof window.decodeDOA === 'function') return window.decodeDOA(buf);
    return null;
  }

  decodeGLD(buf) {
    if (typeof globalThis.decodeGLD === 'function') return globalThis.decodeGLD(buf);
    if (typeof window !== 'undefined' && typeof window.decodeGLD === 'function') return window.decodeGLD(buf);
    return null;
  }

  playDOA(buf, vol = 1) {
    if (!this.ac || this.muted || !this.unlocked) return;
    const decoded = this.decodeDOA(buf);
    if (!decoded || !decoded.pcm) return;
    try {
      const ch = decoded.channels || 1;
      const buffer = this.ac.createBuffer(ch, (decoded.pcm.length / ch) | 0, decoded.rate || 22050);
      for (let c = 0; c < ch; c++) {
        const data = buffer.getChannelData(c);
        for (let i = 0; i < data.length; i++) data[i] = decoded.pcm[i * ch + c] / 32768.0;
      }
      const src = this.ac.createBufferSource();
      src.buffer = buffer;
      const gain = this.ac.createGain();
      gain.gain.value = vol * this.sfxVolume;
      src.connect(gain);
      gain.connect(this.master || this.ac.destination);
      src.start();
    } catch (_) {}
  }

  playGLD(buf, vol = 1) {
    if (!this.ac || this.muted || !this.unlocked) return;
    const decoded = this.decodeGLD(buf);
    if (!decoded || !decoded.pcm) return;
    try {
      const ch = decoded.channels || 1;
      const buffer = this.ac.createBuffer(ch, (decoded.pcm.length / ch) | 0, decoded.rate || 22050);
      for (let c = 0; c < ch; c++) {
        const data = buffer.getChannelData(c);
        for (let i = 0; i < data.length; i++) data[i] = decoded.pcm[i * ch + c] / 32768.0;
      }
      const src = this.ac.createBufferSource();
      src.buffer = buffer;
      const gain = this.ac.createGain();
      gain.gain.value = vol * this.sfxVolume;
      src.connect(gain);
      gain.connect(this.master || this.ac.destination);
      src.start();
    } catch (_) {}
  }

  // -------------------------------------------------------------------------
  // THE BANK — 43 synthesised events on top of the 5 samples = 48 total.
  //
  // Several take a 0..1 `intensity` so the sound scales with MOMENTUM. That
  // is the point of doing this in synthesis rather than samples.
  // -------------------------------------------------------------------------
  synth(name, intensity = 0.5) {
    if (!this.ac || this.muted || !this.unlocked) return;
    // V1189_DOORWAYS — names the game has played for years with no case below
    // (silent). Each lands on the nearest existing voice.
    const ALIAS = { 'chest-open': 'market-open', 'chest-close': 'menu-close', 'factor-sale': 'coin', 'fanfare': 'herald-call', 'governor-established': 'sitting', 'governor-posted': 'stamp', 'great-person': 'promotion', 'march-step': 'street-hoof', 'parley-open': 'hall-doors', 'portal-descend': 'moongate', 'warp-in': 'spell-teleport', 'workshop': 'grind' };
    if (ALIAS[name]) name = ALIAS[name];
    const k = Math.max(0, Math.min(1, intensity));

    switch (name) {
      // ── riding ──────────────────────────────────────────────────────────
      case 'gallop':          // a hoofbeat that hardens as speed climbs
        this.noise({ dur: 0.07 + 0.03 * (1 - k), gain: 0.12 + 0.18 * k,
                     type: 'bandpass', freq: 180 + 320 * k, q: 1.4 });
        this.tone({ freq: 70 + 40 * k, to: 40, dur: 0.09, type: 'sine', gain: 0.10 + 0.12 * k });
        break;
      case 'momentum-up':     // the rising rung of the momentum ladder
        this.tone({ freq: 320 + 260 * k, to: 480 + 420 * k, dur: 0.10, type: 'triangle', gain: 0.10 + 0.08 * k });
        break;
      case 'momentum-lost':   // reining up — the sound of wasting a charge
        this.tone({ freq: 420, to: 110, dur: 0.22, type: 'sawtooth', gain: 0.14 });
        this.noise({ dur: 0.18, gain: 0.08, type: 'lowpass', freq: 900, to: 220 });
        break;
      case 'charge':          // the commitment: everything spent at once
        this.noise({ dur: 0.34, gain: 0.16 + 0.20 * k, type: 'bandpass', freq: 240, to: 1800 + 1400 * k, q: 0.8 });
        this.tone({ freq: 90, to: 300 + 260 * k, dur: 0.30, type: 'sawtooth', gain: 0.14 + 0.12 * k });
        break;
      case 'trample':
        this.noise({ dur: 0.13, gain: 0.22, type: 'lowpass', freq: 700, to: 140, q: 0.7 });
        this.tone({ freq: 120, to: 48, dur: 0.15, type: 'square', gain: 0.13 });
        break;

      // v11.19 — Geothermal vents, Planar tremors, Clash volleys & War standards
      case 'geothermal-vent':
        this.noise({ dur: 0.42, gain: 0.18 + 0.14 * k, type: 'lowpass', freq: 2400, to: 550, q: 1.2 });
        this.tone({ freq: 52, to: 28, dur: 0.38, type: 'sine', gain: 0.20 + 0.10 * k });
        break;
      case 'planar-rumble':
        this.noise({ dur: 0.65, gain: 0.15 + 0.12 * k, type: 'bandpass', freq: 140, to: 65, q: 2.0 });
        this.tone({ freq: 48, to: 32, dur: 0.60, type: 'triangle', gain: 0.22 });
        this.tone({ freq: 72, to: 42, dur: 0.45, type: 'sawtooth', gain: 0.12, delay: 0.05 });
        break;
      case 'clash-volley':
        this.noise({ dur: 0.28, gain: 0.22 + 0.10 * k, type: 'bandpass', freq: 1100, to: 350, q: 1.5 });
        this.tone({ freq: 420, to: 160, dur: 0.18, type: 'sawtooth', gain: 0.14 });
        this.tone({ freq: 680, to: 240, dur: 0.22, type: 'triangle', gain: 0.12, delay: 0.03 });
        this.tone({ freq: 840, to: 310, dur: 0.16, type: 'sawtooth', gain: 0.10, delay: 0.06 });
        break;
      case 'banner-wave':
        this.noise({ dur: 0.48, gain: 0.12 + 0.08 * k, type: 'bandpass', freq: 420, to: 820, q: 0.7 });
        this.tone({ freq: 88, to: 132, dur: 0.40, type: 'sine', gain: 0.08 });
        break;

      // v11.20 — War Regalia, Livery Standards & Tactical Morale
      case 'horn-call': {
        // Dual brass harmonic fanfare: fifth and octave harmonics sounding the company rally
        const baseH = 220; // A3 brass tone
        this.tone({ freq: baseH, to: baseH * 1.5, dur: 0.35, type: 'sawtooth', gain: 0.14 });
        this.tone({ freq: baseH * 1.5, to: baseH * 2.0, dur: 0.38, type: 'sawtooth', gain: 0.12, delay: 0.10 });
        this.tone({ freq: baseH * 2.0, dur: 0.45, type: 'triangle', gain: 0.10, delay: 0.22 });
        this.noise({ dur: 0.25, gain: 0.05, type: 'bandpass', freq: 1200, q: 2, delay: 0.08 });
        break;
      }
      case 'banner-flutter':
        for (let i = 0; i < 4; i++) {
          this.noise({ dur: 0.12, gain: 0.06 + 0.03 * k, type: 'bandpass', freq: 650 + (i % 2) * 220, q: 1.8, delay: i * 0.08 });
        }
        this.tone({ freq: 110, to: 82, dur: 0.35, type: 'sine', gain: 0.05 });
        break;
      case 'victory-cheer': {
        // Triumphal rising triad flourish: tonic, major third, perfect fifth, high octave
        const cNotes = [523.25, 659.25, 783.99, 1046.50];
        for (let i = 0; i < 4; i++) {
          this.tone({ freq: cNotes[i], dur: 0.42, type: 'triangle', gain: 0.09, delay: i * 0.07 });
          this.tone({ freq: cNotes[i] * 0.5, dur: 0.48, type: 'sawtooth', gain: 0.05, delay: i * 0.07 });
        }
        this.noise({ dur: 0.35, gain: 0.06, type: 'bandpass', freq: 1800, to: 800, delay: 0.25 });
        break;
      }

      // ── the arcana triangle ─────────────────────────────────────────────
      case 'arcana-advantage':   // a bright confirming third
        this.tone({ freq: 660, dur: 0.14, type: 'triangle', gain: 0.16 });
        this.tone({ freq: 990, dur: 0.18, type: 'sine', gain: 0.12, delay: 0.045 });
        break;
      case 'arcana-disadvantage':  // a flat, wrong interval
        this.tone({ freq: 300, dur: 0.16, type: 'square', gain: 0.10 });
        this.tone({ freq: 283, dur: 0.20, type: 'square', gain: 0.09, delay: 0.02 });
        break;

      // ── combat ──────────────────────────────────────────────────────────
      case 'hit-taken':
        this.noise({ dur: 0.16, gain: 0.26, type: 'lowpass', freq: 1400, to: 200 });
        this.tone({ freq: 180, to: 70, dur: 0.18, type: 'sawtooth', gain: 0.16 });
        break;
      case 'kill':
        this.noise({ dur: 0.20, gain: 0.18, type: 'highpass', freq: 900, to: 2600 });
        this.tone({ freq: 240, to: 90, dur: 0.22, type: 'triangle', gain: 0.12 });
        break;
      case 'stationary-warning':   // you are standing still and it is costing you
        this.tone({ freq: 155, dur: 0.30, type: 'sine', gain: 0.10 });
        this.tone({ freq: 156.5, dur: 0.30, type: 'sine', gain: 0.10 });  // slow beat
        break;

      // ── the world ───────────────────────────────────────────────────────
      case 'shatter':          // a secret wall coming apart at speed
        this.noise({ dur: 0.30, gain: 0.24, type: 'bandpass', freq: 2600, to: 420, q: 0.6 });
        for (let i = 0; i < 5; i++)
          this.tone({ freq: 900 + Math.random() * 1600, to: 200, dur: 0.14,
                      type: 'triangle', gain: 0.07, delay: i * 0.022 });
        break;
      case 'secret-sense':     // the shimmer when a hidden wall is felt
        this.tone({ freq: 1500, to: 2100, dur: 0.20, type: 'sine', gain: 0.055 });
        break;
      case 'pickup':
        this.tone({ freq: 620, to: 1240, dur: 0.13, type: 'triangle', gain: 0.14 });
        break;
      case 'relic':            // a permanent artifact — the good one
        this.tone({ freq: 520, dur: 0.20, type: 'sine', gain: 0.14 });
        this.tone({ freq: 780, dur: 0.24, type: 'sine', gain: 0.12, delay: 0.08 });
        this.tone({ freq: 1040, dur: 0.34, type: 'sine', gain: 0.10, delay: 0.16 });
        break;
      case 'levelup':
        for (let i = 0; i < 4; i++)
          this.tone({ freq: 440 * Math.pow(2, i / 4), dur: 0.16, type: 'triangle',
                      gain: 0.13, delay: i * 0.055 });
        break;
      case 'achievement':      // mount mastery
        for (let i = 0; i < 5; i++)
          this.tone({ freq: [523, 659, 784, 1047, 1319][i], dur: 0.30, type: 'sine',
                      gain: 0.12, delay: i * 0.07 });
        break;

      // ── the mount allocation (the title-screen draw) ────────────────────
      // "blrrp" — the chunky pulse-wave blip of an early-80s arcade cabinet
      // (Zookeeper register): a hard square tone with a fast downward sweep and
      // a rasp of noise on the attack. `intensity` rises as the wheel slows, so
      // the blips get lower and fatter as it settles.
      case 'shuffle-tick': {
        const base = 780 - 300 * k;
        this.tone({ freq: base, to: base * 0.55, dur: 0.055, type: 'square', gain: 0.11 + 0.05 * k });
        this.tone({ freq: base * 1.5, to: base * 0.8, dur: 0.035, type: 'square', gain: 0.05, delay: 0.008 });
        this.noise({ dur: 0.025, gain: 0.06, type: 'highpass', freq: 2200 });
        break;
      }
      case 'shuffle-ding': {
        // A MEDIEVAL FANFARE, not a bell — this is a mount being presented to a
        // cavalier, and that wants trumpets.
        //
        // Built the way a natural (valveless) trumpet actually works: it can
        // only sound the HARMONIC SERIES of its tube, which is why every real
        // fanfare is made of the same few notes. On a D trumpet those are
        // D–A–D–F♯–A — so the flourish below is 5th, octave, 3rd, 5th, tonic,
        // with the last note held and answered a fourth below by a second
        // trumpet. Brass timbre comes from a sawtooth plus a soft-clipped
        // upper partial and a breathy attack.
        const D = 587.33, A = 880.0, Fs = 739.99, D2 = 1174.66;
        const call = [
          { f: D,  t: 0.00, d: 0.16 },
          { f: A,  t: 0.15, d: 0.16 },
          { f: D2, t: 0.30, d: 0.16 },
          { f: A,  t: 0.45, d: 0.11 },
          { f: Fs, t: 0.56, d: 0.11 },
          { f: A,  t: 0.67, d: 0.13 },
          { f: D2, t: 0.80, d: 0.62 },
        ];
        for (const n of call) {
          // principal — sawtooth reads as brass
          this.tone({ freq: n.f, dur: n.d, type: 'sawtooth', gain: 0.10, delay: n.t });
          // the bright partial that makes it a trumpet and not a string
          this.tone({ freq: n.f * 2, dur: n.d * 0.7, type: 'square', gain: 0.028, delay: n.t + 0.004 });
          // a second trumpet a fourth below — the standard fanfare doubling
          this.tone({ freq: n.f * 0.75, dur: n.d, type: 'sawtooth', gain: 0.055, delay: n.t + 0.012 });
          // the breath on the attack
          this.noise({ dur: 0.035, gain: 0.030, type: 'bandpass', freq: n.f * 2.2, q: 2.0, delay: n.t });
        }
        // the hall it is played in
        this.tone({ freq: D / 2, dur: 1.30, type: 'triangle', gain: 0.045, delay: 0.80 });
        break;
      }
      case 'shuffle-lock':
        // The wheel stops. A rising three-note sting, same pulse voice.
        for (let i = 0; i < 3; i++)
          this.tone({ freq: [392, 587, 880][i], to: [392, 587, 880][i] * 1.02,
                      dur: 0.20, type: 'square', gain: 0.13, delay: i * 0.075 });
        this.noise({ dur: 0.30, gain: 0.10, type: 'bandpass', freq: 1800, to: 400, delay: 0.14 });
        break;


      // ══════════════════════════════════════════════════════════════════
      // v1.40 — the bank doubles. 24 events to 48, still zero download.
      // ══════════════════════════════════════════════════════════════════

      // ── the three new spells ─────────────────────────────────────────
      case 'spell-snare':     // roots closing behind you: a low creak + snap
        this.noise({ dur: 0.34, gain: 0.14 + 0.10 * k, type: 'lowpass', freq: 900, to: 180, q: 1.2 });
        this.tone({ freq: 120, to: 62, dur: 0.30, type: 'triangle', gain: 0.12 });
        for (let i = 0; i < 4; i++)
          this.noise({ dur: 0.05, gain: 0.07, type: 'bandpass', freq: 700 + i * 260, q: 6, delay: 0.05 + i * 0.05 });
        break;
      case 'spell-cleave':    // two scythes, one each side, a beat apart
        for (const d of [0, 0.055]) {
          this.noise({ dur: 0.20, gain: 0.16, type: 'bandpass', freq: 2800, to: 500, q: 0.8, delay: d });
          this.tone({ freq: 900, to: 220, dur: 0.18, type: 'sawtooth', gain: 0.09, delay: d });
        }
        break;
      case 'spell-sunder':    // the big one: a whole-spectrum collapse
        this.noise({ dur: 0.90, gain: 0.30, type: 'lowpass', freq: 6000, to: 70, q: 0.5 });
        this.tone({ freq: 70, to: 30, dur: 1.00, type: 'sawtooth', gain: 0.24 });
        this.tone({ freq: 1600, to: 90, dur: 0.70, type: 'square', gain: 0.12, delay: 0.05 });
        for (let i = 0; i < 6; i++)
          this.tone({ freq: 200 + i * 340, to: 60, dur: 0.30, type: 'triangle', gain: 0.06, delay: i * 0.035 });
        break;

      // ── riding, in more detail ───────────────────────────────────────
      case 'gallop-heavy':    // a grind-gait mount: fewer, deeper beats
        this.noise({ dur: 0.13, gain: 0.22, type: 'lowpass', freq: 260, q: 1.1 });
        this.tone({ freq: 52, to: 34, dur: 0.16, type: 'sine', gain: 0.18 });
        break;
      case 'gallop-light':    // a burst-gait mount: quick and bright
        this.noise({ dur: 0.05, gain: 0.10 + 0.10 * k, type: 'highpass', freq: 900 + 700 * k });
        this.tone({ freq: 220 + 180 * k, to: 130, dur: 0.06, type: 'triangle', gain: 0.08 });
        break;
      case 'top-speed':       // you have hit the mount's ceiling
        this.tone({ freq: 520, to: 1040, dur: 0.22, type: 'triangle', gain: 0.13 });
        this.tone({ freq: 780, to: 1560, dur: 0.18, type: 'sine', gain: 0.08, delay: 0.05 });
        break;
      case 'rein-up':         // a wall, at speed. the worst sound in the game
        this.noise({ dur: 0.26, gain: 0.26, type: 'lowpass', freq: 1600, to: 120, q: 0.7 });
        this.tone({ freq: 240, to: 55, dur: 0.24, type: 'square', gain: 0.14 });
        break;

      // ── the arcana, per element ──────────────────────────────────────
      case 'arc-ember':   this.noise({ dur: 0.22, gain: 0.16, type: 'bandpass', freq: 1400, to: 3200, q: 0.9 });
                          this.tone({ freq: 300, to: 900, dur: 0.18, type: 'sawtooth', gain: 0.09 }); break;
      case 'arc-rime':    this.tone({ freq: 1800, to: 2600, dur: 0.24, type: 'sine', gain: 0.10 });
                          this.noise({ dur: 0.16, gain: 0.08, type: 'highpass', freq: 3400 }); break;
      case 'arc-verdure': this.noise({ dur: 0.20, gain: 0.13, type: 'lowpass', freq: 700, to: 240, q: 1.4 });
                          this.tone({ freq: 180, to: 300, dur: 0.20, type: 'triangle', gain: 0.10 }); break;
      case 'arc-umbra':   this.tone({ freq: 140, to: 70, dur: 0.34, type: 'sine', gain: 0.14 });
                          this.tone({ freq: 141.5, to: 71, dur: 0.34, type: 'sine', gain: 0.10 }); break;
      case 'arc-aether':  this.tone({ freq: 990, dur: 0.16, type: 'square', gain: 0.08 });
                          this.tone({ freq: 1485, dur: 0.20, type: 'sine', gain: 0.07, delay: 0.04 }); break;

      // ── wardens ──────────────────────────────────────────────────────
      case 'warden-brace':    // your blow lands on something that does not care
        this.noise({ dur: 0.10, gain: 0.20, type: 'lowpass', freq: 320, q: 0.6 });
        this.tone({ freq: 88, to: 66, dur: 0.14, type: 'square', gain: 0.12 });
        break;
      case 'warden-breach':   // the opening. bright, and short
        this.tone({ freq: 660, to: 1320, dur: 0.18, type: 'square', gain: 0.14 });
        this.tone({ freq: 990, to: 1980, dur: 0.14, type: 'triangle', gain: 0.09, delay: 0.04 });
        this.noise({ dur: 0.22, gain: 0.14, type: 'highpass', freq: 2000, to: 5000 });
        break;
      case 'warden-wrath':     // the siren. get out of the circle
        for (let i = 0; i < 3; i++)
          this.tone({ freq: 300, to: 520, dur: 0.26, type: 'sawtooth', gain: 0.13, delay: i * 0.24 });
        this.noise({ dur: 0.80, gain: 0.10, type: 'lowpass', freq: 500, to: 140 });
        break;
      case 'warden-fall':      // it comes apart
        this.noise({ dur: 1.20, gain: 0.28, type: 'lowpass', freq: 4000, to: 60, q: 0.4 });
        this.tone({ freq: 200, to: 40, dur: 1.30, type: 'sawtooth', gain: 0.18 });
        for (let i = 0; i < 7; i++)
          this.tone({ freq: 900 - i * 100, to: 60, dur: 0.34, type: 'triangle', gain: 0.06, delay: i * 0.07 });
        break;

      // ── travel ───────────────────────────────────────────────────────
      case 'stairs-down':
        for (let i = 0; i < 4; i++)
          this.tone({ freq: 520 - i * 90, dur: 0.13, type: 'triangle', gain: 0.11, delay: i * 0.08 });
        break;
      case 'stairs-up':
        for (let i = 0; i < 4; i++)
          this.tone({ freq: 260 + i * 90, dur: 0.13, type: 'triangle', gain: 0.11, delay: i * 0.08 });
        break;
      case 'moongate':         // two moons agreeing. a shimmering fifth
        this.tone({ freq: 440, dur: 0.90, type: 'sine', gain: 0.11 });
        this.tone({ freq: 660, dur: 0.90, type: 'sine', gain: 0.09, delay: 0.06 });
        this.tone({ freq: 880, dur: 0.70, type: 'sine', gain: 0.06, delay: 0.14 });
        this.noise({ dur: 0.60, gain: 0.05, type: 'highpass', freq: 4000, delay: 0.10 });
        break;
      case 'leyrift':          // unsanctioned, unstable, and it hurts
        this.noise({ dur: 0.70, gain: 0.24, type: 'bandpass', freq: 300, to: 4200, q: 0.5 });
        this.tone({ freq: 62, to: 700, dur: 0.60, type: 'sawtooth', gain: 0.16 });
        this.tone({ freq: 1300, to: 200, dur: 0.40, type: 'square', gain: 0.08, delay: 0.12 });
        break;
      case 'march-camp':       // a day turns on the March
        this.tone({ freq: 300, to: 200, dur: 0.40, type: 'triangle', gain: 0.10 });
        this.noise({ dur: 0.50, gain: 0.06, type: 'lowpass', freq: 600, to: 200 });
        break;
      case 'unmaking-near':     // the dark has taken another league
        this.tone({ freq: 46, dur: 0.90, type: 'sawtooth', gain: 0.16 });
        this.noise({ dur: 0.90, gain: 0.10, type: 'lowpass', freq: 400, to: 90 });
        break;

      // ── the Guild, the Code, the Register ────────────────────────────
      case 'code-sworn':
        for (let i = 0; i < 3; i++)
          this.tone({ freq: [523, 784, 1047][i], dur: 0.28, type: 'triangle', gain: 0.12, delay: i * 0.10 });
        break;
      case 'code-broken':
        this.tone({ freq: 400, to: 180, dur: 0.36, type: 'square', gain: 0.12 });
        this.noise({ dur: 0.20, gain: 0.08, type: 'lowpass', freq: 800, to: 200 });
        break;
      case 'register-entry':    // a mount entered against your name
        for (let i = 0; i < 5; i++)
          this.tone({ freq: 440 * Math.pow(2, i / 6), dur: 0.34, type: 'sine', gain: 0.10, delay: i * 0.09 });
        this.tone({ freq: 220, dur: 1.00, type: 'triangle', gain: 0.06, delay: 0.20 });
        break;
      case 'promotion':         // a companion promoted
        for (let i = 0; i < 4; i++)
          this.tone({ freq: [392, 523, 659, 784][i], dur: 0.30, type: 'sawtooth', gain: 0.10, delay: i * 0.10 });
        this.noise({ dur: 0.10, gain: 0.05, type: 'bandpass', freq: 2400, q: 3, delay: 0.02 });
        break;
      case 'recruit':
        this.tone({ freq: 330, dur: 0.16, type: 'triangle', gain: 0.11 });
        this.tone({ freq: 495, dur: 0.22, type: 'triangle', gain: 0.09, delay: 0.09 });
        break;

      // ── the world ────────────────────────────────────────────────────
      case 'trick-sprung':      // an ICE surprise fires
        this.tone({ freq: 700, to: 210, dur: 0.26, type: 'square', gain: 0.13 });
        this.noise({ dur: 0.22, gain: 0.12, type: 'bandpass', freq: 1600, to: 400, q: 1.2 });
        break;
      case 'deadfall':          // the floor is not a floor
        this.noise({ dur: 0.60, gain: 0.24, type: 'lowpass', freq: 1400, to: 60, q: 0.6 });
        this.tone({ freq: 300, to: 40, dur: 0.70, type: 'sawtooth', gain: 0.18 });
        break;
      case 'root-snap':
        this.noise({ dur: 0.07, gain: 0.14, type: 'bandpass', freq: 1100, q: 5 });
        break;
      case 'essence':
        this.tone({ freq: 880, to: 1320, dur: 0.11, type: 'sine', gain: 0.10 });
        break;
      case 'weather':           // the plane's own ambience, ticked occasionally
        this.noise({ dur: 0.9, gain: 0.03 + 0.03 * k, type: 'bandpass', freq: 600 + 900 * k, q: 0.7 });
        break;
      case 'levelup-big':
        for (let i = 0; i < 6; i++)
          this.tone({ freq: 392 * Math.pow(2, i / 6), dur: 0.22, type: 'triangle', gain: 0.12, delay: i * 0.06 });
        break;

      // ── v6.47 — the planes under your hooves. Each late-game family has
      // a voice so a rider six layers down knows where they are without
      // looking: the gilded rings coin, the under drags a chain, the cog
      // grinds and steams, the kiln gutters a last ember.
      case 'goldfall':      // a gold-leaf drifts past, catches the light
        for (let i = 0; i < 3; i++)
          this.tone({ freq: 1320 * Math.pow(2, (i % 2) * 2), dur: 0.16, type: 'sine', gain: 0.06, delay: i * 0.07 });
        break;
      case 'ticker':        // the Exchange's tide, a glissando of gilt
        for (let i = 0; i < 5; i++)
          this.tone({ freq: 880 * Math.pow(2, i * 0.12), dur: 0.09, type: 'triangle', gain: 0.055, delay: i * 0.05 });
        break;
      case 'chain-drag':    // a chain a road thick, dragging somewhere far up
        this.tone({ freq: 62, to: 74, dur: 0.9, type: 'sawtooth', gain: 0.07 });
        this.tone({ freq: 130, to: 118, dur: 0.5, type: 'square', gain: 0.035, delay: 0.25 });
        this.noise({ dur: 0.5, gain: 0.03, type: 'lowpass', freq: 500, to: 200, delay: 0.3 });
        break;
      case 'grind':         // a gear under the floor, turning on schedule
        for (let i = 0; i < 4; i++)
          this.noise({ dur: 0.12, gain: 0.06, type: 'bandpass', freq: 300, q: 3, delay: i * 0.14 });
        this.tone({ freq: 90, dur: 0.6, type: 'sawtooth', gain: 0.03 });
        break;
      case 'steam-vent':    // a hiss from the plates below
        this.noise({ dur: 0.7, gain: 0.05, type: 'highpass', freq: 2600, to: 1800 });
        break;
      case 'ember-gutter':  // the last of a bone-ash fire, breathing out
        this.noise({ dur: 0.35, gain: 0.045, type: 'lowpass', freq: 900, to: 300 });
        break;

      // ── the Guild, the Bureau, the Seal ─────────────────────────────────
      case 'stamp':            // a Bureau requisition, stamped
        this.noise({ dur: 0.08, gain: 0.28, type: 'lowpass', freq: 400, to: 90, q: 0.5 });
        this.tone({ freq: 95, to: 55, dur: 0.10, type: 'square', gain: 0.16 });
        break;
      case 'trainer':          // a trainer will speak with you
        this.tone({ freq: 392, dur: 0.14, type: 'triangle', gain: 0.11 });
        this.tone({ freq: 587, dur: 0.18, type: 'triangle', gain: 0.09, delay: 0.07 });
        break;
      case 'seal-break':       // the run's whole point, when it finally happens
        this.noise({ dur: 1.10, gain: 0.30, type: 'lowpass', freq: 3200, to: 60, q: 0.4 });
        this.tone({ freq: 55, to: 27.5, dur: 1.20, type: 'sawtooth', gain: 0.22 });
        this.tone({ freq: 1320, to: 110, dur: 0.90, type: 'sine', gain: 0.14, delay: 0.10 });
        break;

      // v2.10 — buckling tack onto the MOUNT. Leather and a metal tongue,
      // which is a different sound from a rider pulling on a mail shirt.
      case 'gear-fasten':
        this.noise({ dur: 0.11, gain: 0.10 + 0.06 * k, type: 'bandpass',
                     freq: 900 + 500 * k, to: 380, q: 2.2 });
        this.tone({ freq: 620 + 180 * k, to: 300, dur: 0.09, delay: 0.05,
                    type: 'square', gain: 0.045 + 0.03 * k });
        break;

      // ══════════════════════════════════════════════════════════════════
      // v2.09 — THE DECK CHARGE. A gallop PASSAGE, not a beat.
      //
      // `gallop` is one hoofbeat. A mount charging across the splash deck's
      // navigation dots is a phrase, so it gets its own event: N impacts
      // scheduled across the run, tightening through the middle as the
      // mount winds up, and landing on a lower, louder, longer final thump
      // above the destination dot. That last impact is the punctuation —
      // without it the charge just fades and reads as a bug.
      //
      // `k` is the distance jumped, 0..1, same convention as the rest of
      // the bank. Farther = more beats, brighter, harder-edged.
      // ══════════════════════════════════════════════════════════════════
      case 'deck-charge': {
        const beats = 3 + Math.round(9 * k);        // trot 3 → career 12
        const span = 0.34 + 0.62 * k;               // matches the animation
        // The breath on the wind-up: effort, before a single hoof lands.
        this.noise({ dur: 0.09, gain: 0.05 + 0.05 * k, type: 'highpass',
                     freq: 2200 + 1200 * k });
        for (let i = 0; i < beats; i++) {
          const u = i / Math.max(1, beats - 1);
          // Spacing tightens through the middle: gather, drive, arrive.
          const t = span * (u - 0.14 * Math.sin(Math.PI * u));
          const drive = 0.35 + 0.65 * Math.sin(Math.PI * u);
          this.noise({ dur: 0.06 + 0.02 * (1 - drive), delay: t,
                       gain: (0.09 + 0.13 * k) * drive,
                       type: 'bandpass', freq: 180 + 320 * drive * (0.5 + 0.5 * k),
                       q: 1.4 });
          this.tone({ freq: 74 + 34 * drive, to: 44, dur: 0.085, delay: t,
                      type: 'sine', gain: (0.07 + 0.10 * k) * drive });
        }
        // THE ARRIVAL. Lower, louder, longer — the mount plants itself.
        const land = span + 0.02;
        this.noise({ dur: 0.20 + 0.10 * k, delay: land, gain: 0.16 + 0.16 * k,
                     type: 'lowpass', freq: 900, to: 150, q: 0.7 });
        this.tone({ freq: 96 + 24 * k, to: 40, dur: 0.24 + 0.10 * k,
                    delay: land, type: 'triangle', gain: 0.13 + 0.13 * k });
        break;
      }

      // ══════════════════════════════════════════════════════════════════
      // v6.42 — THE BANK TRIPLES: 48 events to 144, still zero download.
      //
      // Every new event exists because something in the game happens and
      // nobody said so out loud: the market had a coin sound already, the
      // forge had none; the board declared wars and the player heard only
      // the log. Each family below is wired to its real trigger in game.js;
      // the ten that start the section are the ones that were CALLED for
      // versions and fell through the default silently — they get voices
      // first, because their event-reasons were already there.
      // ══════════════════════════════════════════════════════════════════

      // ── the called-but-silent ten ────────────────────────────────────
      case 'deny':          // a refusal: flat, final, a door that does not open
        this.tone({ freq: 180, to: 120, dur: 0.16, type: 'square', gain: 0.10 });
        this.noise({ dur: 0.08, gain: 0.08, type: 'lowpass', freq: 500, to: 200 });
        break;
      case 'sitting':       // the Assize is in session: a herald's hammer, once
        this.tone({ freq: 220, to: 180, dur: 0.22, type: 'square', gain: 0.14 });
        this.tone({ freq: 440, to: 660, dur: 0.10, type: 'triangle', gain: 0.08, delay: 0.05 });
        break;
      case 'coronation':    // the Seat fills: a long brass chord
        this.tone({ freq: 262, dur: 0.9, type: 'sawtooth', gain: 0.10 });
        this.tone({ freq: 330, dur: 0.9, type: 'sawtooth', gain: 0.08, delay: 0.03 });
        this.tone({ freq: 392, dur: 0.9, type: 'sawtooth', gain: 0.08, delay: 0.06 });
        this.tone({ freq: 524, dur: 1.1, type: 'sine', gain: 0.10, delay: 0.10 });
        break;
      case 'seizure':       // the board takes a holding by force
        this.noise({ dur: 0.35, gain: 0.20, type: 'lowpass', freq: 1200, to: 150 });
        this.tone({ freq: 300, to: 90, dur: 0.32, type: 'square', gain: 0.12 });
        break;
      case 'cast-boom':     // a spell lands: the whole thing at once
        this.noise({ dur: 0.5, gain: 0.22, type: 'bandpass', freq: 300, to: 3200, q: 0.6 });
        this.tone({ freq: 90, to: 320, dur: 0.4, type: 'sawtooth', gain: 0.12 });
        break;
      case 'coin':          // a purchase settles
        this.tone({ freq: 880, dur: 0.07, type: 'triangle', gain: 0.09 });
        this.tone({ freq: 1320, dur: 0.12, type: 'sine', gain: 0.07, delay: 0.05 });
        break;
      case 'slay':          // a kill in a duel or a charge
        this.noise({ dur: 0.24, gain: 0.16, type: 'highpass', freq: 1000, to: 3000 });
        this.tone({ freq: 220, to: 80, dur: 0.24, type: 'triangle', gain: 0.12 });
        break;
      case 'cast-hit':      // a spell connects with its target
        this.noise({ dur: 0.18, gain: 0.14, type: 'bandpass', freq: 1600, to: 800, q: 2 });
        this.tone({ freq: 520, to: 240, dur: 0.16, type: 'square', gain: 0.09 });
        break;
      case 'cast-fizzle':   // not enough speed, wrong element: it dies
        this.tone({ freq: 240, to: 90, dur: 0.20, type: 'sine', gain: 0.09 });
        this.noise({ dur: 0.14, gain: 0.06, type: 'highpass', freq: 2200 });
        break;
      case 'unmaking':      // the dark takes a league
        this.tone({ freq: 40, dur: 1.0, type: 'sawtooth', gain: 0.15 });
        this.noise({ dur: 1.0, gain: 0.10, type: 'lowpass', freq: 350, to: 70 });
        break;

      // ── the market, the forge, the services ──────────────────────────
      case 'market-open':   // the shutters come off
        this.noise({ dur: 0.18, gain: 0.10, type: 'bandpass', freq: 700, to: 1400, q: 1.5 });
        this.tone({ freq: 330, dur: 0.12, type: 'triangle', gain: 0.08 });
        break;
      case 'market-buy':    // something leaves the shelf
        this.tone({ freq: 660, to: 880, dur: 0.09, type: 'triangle', gain: 0.10 });
        this.noise({ dur: 0.05, gain: 0.05, type: 'highpass', freq: 2000 });
        break;
      case 'market-sell':   // something goes onto the shelf
        this.tone({ freq: 440, to: 330, dur: 0.10, type: 'triangle', gain: 0.09 });
        break;
      case 'market-haggle': // the counter moves
        this.tone({ freq: 520, to: 780, dur: 0.08, type: 'square', gain: 0.06 });
        break;
      case 'market-empty':  // the shelf is bare
        this.tone({ freq: 300, to: 220, dur: 0.14, type: 'sine', gain: 0.08 });
        break;
      case 'forge-lit':     // the bellows breathe
        this.noise({ dur: 0.7, gain: 0.10, type: 'lowpass', freq: 500, to: 200 });
        this.tone({ freq: 80, to: 60, dur: 0.6, type: 'sine', gain: 0.10 });
        break;
      case 'forge-strike':  // the hammer: two rings, one beat
        this.noise({ dur: 0.06, gain: 0.22, type: 'bandpass', freq: 2400, q: 4 });
        this.tone({ freq: 1400, to: 500, dur: 0.08, type: 'square', gain: 0.10 });
        this.tone({ freq: 1800, to: 600, dur: 0.06, type: 'square', gain: 0.06, delay: 0.05 });
        break;
      case 'forge-quench':  // into the water: a hiss
        this.noise({ dur: 0.5, gain: 0.18, type: 'bandpass', freq: 2600, to: 900, q: 0.8 });
        break;
      case 'provender-issue': // a requisition is stamped and handed over
        this.noise({ dur: 0.10, gain: 0.14, type: 'lowpass', freq: 300, to: 120 });
        this.tone({ freq: 660, dur: 0.10, type: 'triangle', gain: 0.07, delay: 0.08 });
        break;
      case 'herald-quill':  // a name goes onto the roll
        this.noise({ dur: 0.08, gain: 0.05, type: 'highpass', freq: 2800 });
        this.tone({ freq: 880, to: 1100, dur: 0.12, type: 'sine', gain: 0.06 });
        break;
      case 'inn-rest':      // the day lets go
        this.tone({ freq: 392, dur: 0.7, type: 'sine', gain: 0.08 });
        this.tone({ freq: 294, dur: 0.7, type: 'sine', gain: 0.06, delay: 0.05 });
        this.noise({ dur: 0.6, gain: 0.04, type: 'lowpass', freq: 400 });
        break;
      case 'inn-door':      // the latch
        this.noise({ dur: 0.08, gain: 0.12, type: 'bandpass', freq: 900, q: 3 });
        break;

      // ── the town itself ──────────────────────────────────────────────
      case 'town-arrive':   // through the gate, the town sounds
        this.noise({ dur: 0.3, gain: 0.08, type: 'bandpass', freq: 800, to: 300 });
        this.tone({ freq: 330, dur: 0.5, type: 'triangle', gain: 0.06, delay: 0.05 });
        break;
      case 'town-leave':    // out through the gate, the road
        this.noise({ dur: 0.22, gain: 0.09, type: 'bandpass', freq: 300, to: 900 });
        break;
      case 'gate-creak':    // the west gate, on its hinges
        this.noise({ dur: 0.4, gain: 0.10, type: 'bandpass', freq: 500, to: 900, q: 0.8 });
        this.tone({ freq: 120, to: 200, dur: 0.35, type: 'triangle', gain: 0.05 });
        break;
      case 'bridge-creak':  // v6.46 — a plank span over the town water
        this.noise({ dur: 0.14, gain: 0.06, type: 'bandpass', freq: 260, to: 420, q: 1.4 });
        this.tone({ freq: 90, to: 130, dur: 0.12, type: 'triangle', gain: 0.03 });
        break;
      case 'bell-toll':     // the town bell: one low note
        this.tone({ freq: 196, dur: 1.2, type: 'sine', gain: 0.14 });
        this.tone({ freq: 392, dur: 0.5, type: 'sine', gain: 0.05, delay: 0.02 });
        break;
      // ── v7.98 THE TILT — the Lists as a flapping duel; every voice new ──
      case 'lists-flap':    // a wingbeat with weight in it: air pushed, then a creak of harness
        this.noise({ dur: 0.16, gain: 0.10 + 0.08 * k, type: 'lowpass', freq: 900, to: 260 });
        this.tone({ freq: 140, to: 90, dur: 0.12, type: 'triangle', gain: 0.06 });
        break;
      case 'lists-clash':   // lance on shield: a crack, then the shaft's ring
        this.noise({ dur: 0.06, gain: 0.22, type: 'highpass', freq: 2200 });
        this.tone({ freq: 620, to: 410, dur: 0.22, type: 'square', gain: 0.07, delay: 0.02 });
        break;
      case 'lists-clash-advantage':   // the element behind the lance: the crack, and a bright chord
        this.noise({ dur: 0.06, gain: 0.24, type: 'highpass', freq: 2400 });
        for (let i = 0; i < 3; i++) this.tone({ freq: [523, 659, 784][i], dur: 0.28, type: 'triangle', gain: 0.08, delay: 0.03 + i * 0.04 });
        break;
      case 'lists-clash-disadvantage': // the lance skates: a scrape that goes nowhere
        this.noise({ dur: 0.22, gain: 0.12, type: 'bandpass', freq: 1400, to: 3000, q: 2.0 });
        break;
      case 'lists-bounce':  // level lances: two shields, a dull double knock
        this.noise({ dur: 0.08, gain: 0.14, type: 'lowpass', freq: 600 });
        this.noise({ dur: 0.08, gain: 0.12, type: 'lowpass', freq: 520, delay: 0.09 });
        break;
      case 'lists-unhorse': // a rider meets the sand: thud, harness, the crowd's intake
        this.noise({ dur: 0.30, gain: 0.26, type: 'lowpass', freq: 240, to: 80 });
        this.tone({ freq: 70, to: 40, dur: 0.35, type: 'sine', gain: 0.16 });
        this.noise({ dur: 0.6, gain: 0.05, type: 'bandpass', freq: 900, to: 600, q: 0.5, delay: 0.25 });
        break;
      case 'herald-call':   // the herald opens the course: two notes of a straight horn
        this.tone({ freq: 392, dur: 0.22, type: 'sawtooth', gain: 0.07 });
        this.tone({ freq: 523, dur: 0.42, type: 'sawtooth', gain: 0.08, delay: 0.22 });
        break;
      case 'ground-closes': // the sand rises: a long low grind
        this.noise({ dur: 0.9, gain: 0.10, type: 'lowpass', freq: 300, to: 120 });
        break;
      case 'crowd-murmur':  // a square full of people, at a distance
        this.noise({ dur: 0.8, gain: 0.05, type: 'bandpass', freq: 700, to: 500, q: 0.4 });
        break;
      // v8.07 — the herald's crowd (grain/herald.gr): three voices, none reused
      case 'crowd-cheer':   // the stands come up: a swell of voices rising, a clap on top
        this.noise({ dur: 1.1, gain: 0.09, type: 'bandpass', freq: 600, to: 1300, q: 0.5 });
        this.noise({ dur: 0.06, gain: 0.10, type: 'highpass', freq: 2200, delay: 0.35 });
        this.noise({ dur: 0.06, gain: 0.08, type: 'highpass', freq: 2400, delay: 0.55 });
        break;
      case 'crowd-jeer':    // jeers from the rail: a falling whistle over a low grumble
        this.tone({ freq: 1400, dur: 0.35, type: 'sine', gain: 0.05, to: 700 });
        this.noise({ dur: 0.7, gain: 0.06, type: 'bandpass', freq: 400, to: 250, q: 0.6, delay: 0.1 });
        break;
      case 'crowd-riot':    // the crowd turns: a wall of noise, something thrown, a horn cut short
        this.noise({ dur: 1.4, gain: 0.12, type: 'lowpass', freq: 1200, to: 400 });
        this.noise({ dur: 0.05, gain: 0.14, type: 'highpass', freq: 1800, delay: 0.5 });
        this.tone({ freq: 392, dur: 0.18, type: 'sawtooth', gain: 0.07, delay: 0.7 });
        break;
      case 'house-door':    // a plain door
        this.noise({ dur: 0.10, gain: 0.12, type: 'lowpass', freq: 700, to: 300 });
        break;
      case 'plaza-fountain': // water over stone
        this.noise({ dur: 0.7, gain: 0.07, type: 'bandpass', freq: 1800, to: 1200, q: 0.5 });
        break;
      case 'street-hoof':   // a canter through a market street
        this.noise({ dur: 0.09, gain: 0.10, type: 'bandpass', freq: 500, q: 1.4 });
        this.noise({ dur: 0.07, gain: 0.08, type: 'bandpass', freq: 700, q: 1.4, delay: 0.09 });
        break;
      case 'town-grow':     // the town has become more than it was
        for (let i = 0; i < 3; i++)
          this.tone({ freq: [392, 523, 659][i], dur: 0.3, type: 'triangle', gain: 0.10, delay: i * 0.09 });
        break;
      case 'hall-doors':    // the great doors of the hall
        this.noise({ dur: 0.5, gain: 0.14, type: 'lowpass', freq: 800, to: 200 });
        this.tone({ freq: 60, to: 45, dur: 0.5, type: 'sine', gain: 0.14 });
        break;

      // ── combat, in more detail ───────────────────────────────────────
      case 'blade-hit':     // steel on steel
        this.noise({ dur: 0.08, gain: 0.20, type: 'bandpass', freq: 3200, q: 5 });
        this.tone({ freq: 2000, to: 700, dur: 0.06, type: 'square', gain: 0.08 });
        break;
      case 'blade-miss':    // a cut that finds air
        this.noise({ dur: 0.16, gain: 0.08, type: 'highpass', freq: 2600, to: 1400 });
        break;
      case 'shield-bash':   // wood and iron, flat
        this.noise({ dur: 0.10, gain: 0.24, type: 'lowpass', freq: 900, to: 250 });
        this.tone({ freq: 200, to: 90, dur: 0.10, type: 'square', gain: 0.10 });
        break;
      case 'armor-clink':   // a plate shifts
        this.noise({ dur: 0.06, gain: 0.12, type: 'bandpass', freq: 2400, q: 6 });
        this.tone({ freq: 1800, dur: 0.05, type: 'triangle', gain: 0.05 });
        break;
      case 'arrow-loosed':  // the string
        this.noise({ dur: 0.07, gain: 0.10, type: 'highpass', freq: 3000 });
        this.tone({ freq: 500, to: 900, dur: 0.06, type: 'triangle', gain: 0.05 });
        break;
      case 'arrow-thud':    // the landing
        this.noise({ dur: 0.10, gain: 0.16, type: 'lowpass', freq: 600, to: 180 });
        break;
      case 'javelin':       // thrown, a single whistle
        this.tone({ freq: 900, to: 1400, dur: 0.22, type: 'sine', gain: 0.07 });
        this.noise({ dur: 0.10, gain: 0.12, type: 'bandpass', freq: 1200, to: 400, delay: 0.18 });
        break;
      case 'rock-hurl':     // a slinger's stone
        this.noise({ dur: 0.05, gain: 0.09, type: 'highpass', freq: 2200 });
        this.tone({ freq: 800, to: 300, dur: 0.06, type: 'square', gain: 0.06, delay: 0.12 });
        break;
      case 'charge-hit':    // the whole weight of a gallop arrives
        this.noise({ dur: 0.22, gain: 0.26, type: 'lowpass', freq: 1000, to: 120, q: 0.7 });
        this.tone({ freq: 110, to: 40, dur: 0.24, type: 'square', gain: 0.16 });
        break;
      case 'crit-blow':     // the one that ends it
        this.noise({ dur: 0.20, gain: 0.24, type: 'bandpass', freq: 2000, to: 400, q: 1.2 });
        this.tone({ freq: 260, to: 60, dur: 0.26, type: 'sawtooth', gain: 0.14 });
        this.tone({ freq: 1320, dur: 0.10, type: 'triangle', gain: 0.08, delay: 0.02 });
        break;
      case 'dodge':         // past the blow
        this.noise({ dur: 0.10, gain: 0.06, type: 'highpass', freq: 3000, to: 1800 });
        break;
      case 'block':         // turned on the shield
        this.noise({ dur: 0.07, gain: 0.16, type: 'bandpass', freq: 1400, q: 6 });
        this.tone({ freq: 1200, to: 500, dur: 0.05, type: 'square', gain: 0.06 });
        break;
      case 'foe-roar':      // the enemy speaks first
        this.tone({ freq: 140, to: 90, dur: 0.5, type: 'sawtooth', gain: 0.10 });
        this.noise({ dur: 0.5, gain: 0.06, type: 'lowpass', freq: 400 });
        break;
      case 'foe-death':     // the enemy is done
        this.noise({ dur: 0.3, gain: 0.14, type: 'lowpass', freq: 900, to: 100 });
        this.tone({ freq: 300, to: 60, dur: 0.34, type: 'triangle', gain: 0.10 });
        break;

      // ── magic, per element and per purpose ───────────────────────────
      case 'cast-fire':
        this.noise({ dur: 0.3, gain: 0.16, type: 'bandpass', freq: 900, to: 3600, q: 0.7 });
        this.tone({ freq: 220, to: 660, dur: 0.22, type: 'sawtooth', gain: 0.08 });
        break;
      case 'cast-frost':
        this.tone({ freq: 1500, to: 2200, dur: 0.3, type: 'sine', gain: 0.10 });
        this.noise({ dur: 0.2, gain: 0.07, type: 'highpass', freq: 3000 });
        break;
      case 'cast-storm':
        this.noise({ dur: 0.4, gain: 0.14, type: 'bandpass', freq: 500, to: 2000, q: 0.5 });
        this.tone({ freq: 80, to: 160, dur: 0.35, type: 'square', gain: 0.07 });
        break;
      case 'cast-light':
        this.tone({ freq: 1244, dur: 0.25, type: 'sine', gain: 0.08 });
        this.tone({ freq: 1866, dur: 0.2, type: 'sine', gain: 0.05, delay: 0.06 });
        break;
      case 'cast-dark':
        this.tone({ freq: 130, to: 60, dur: 0.5, type: 'sine', gain: 0.12 });
        this.tone({ freq: 131.5, to: 61, dur: 0.5, type: 'sine', gain: 0.08 });
        break;
      case 'cast-heal':
        this.tone({ freq: 523, dur: 0.3, type: 'sine', gain: 0.08 });
        this.tone({ freq: 659, dur: 0.3, type: 'sine', gain: 0.07, delay: 0.08 });
        this.tone({ freq: 784, dur: 0.4, type: 'sine', gain: 0.06, delay: 0.16 });
        break;
      case 'cast-buff':
        this.tone({ freq: 392, to: 523, dur: 0.25, type: 'triangle', gain: 0.09 });
        this.tone({ freq: 523, to: 784, dur: 0.25, type: 'triangle', gain: 0.07, delay: 0.1 });
        break;
      case 'cast-curse':
        this.tone({ freq: 330, to: 180, dur: 0.4, type: 'square', gain: 0.09 });
        this.tone({ freq: 333, to: 181, dur: 0.4, type: 'square', gain: 0.07, delay: 0.03 });
        break;
      case 'spell-ward':    // a shield of the arcana closes
        this.tone({ freq: 880, to: 440, dur: 0.3, type: 'triangle', gain: 0.08 });
        this.noise({ dur: 0.2, gain: 0.05, type: 'bandpass', freq: 2000, to: 800 });
        break;
      case 'spell-teleport': // the world folds
        this.noise({ dur: 0.6, gain: 0.16, type: 'bandpass', freq: 300, to: 4000, q: 0.5 });
        this.tone({ freq: 1600, to: 200, dur: 0.5, type: 'sine', gain: 0.10 });
        break;

      // ── the Great Game ───────────────────────────────────────────────
      case 'war-declared':  // the trumpet of a house at war
        this.tone({ freq: 392, dur: 0.25, type: 'sawtooth', gain: 0.11 });
        this.tone({ freq: 311, dur: 0.25, type: 'sawtooth', gain: 0.10, delay: 0.14 });
        this.tone({ freq: 233, dur: 0.5, type: 'sawtooth', gain: 0.10, delay: 0.28 });
        break;
      case 'war-won':       // the field is yours
        for (let i = 0; i < 4; i++)
          this.tone({ freq: [523, 659, 784, 1047][i], dur: 0.3, type: 'triangle', gain: 0.11, delay: i * 0.08 });
        this.noise({ dur: 0.3, gain: 0.08, type: 'bandpass', freq: 1500, to: 400, delay: 0.3 });
        break;
      case 'war-lost':      // the field is not yours
        this.tone({ freq: 311, to: 233, dur: 0.5, type: 'sawtooth', gain: 0.10 });
        this.tone({ freq: 233, to: 175, dur: 0.6, type: 'sawtooth', gain: 0.09, delay: 0.2 });
        break;
      case 'treaty-signed': // two houses agree
        this.tone({ freq: 440, dur: 0.2, type: 'sine', gain: 0.09 });
        this.tone({ freq: 554, dur: 0.2, type: 'sine', gain: 0.08, delay: 0.08 });
        this.tone({ freq: 659, dur: 0.4, type: 'sine', gain: 0.08, delay: 0.16 });
        break;
      case 'betrayal':      // a pact breaks
        this.tone({ freq: 392, to: 196, dur: 0.4, type: 'square', gain: 0.10 });
        this.noise({ dur: 0.25, gain: 0.10, type: 'lowpass', freq: 800, to: 200 });
        break;
      case 'marriage-bells': // a house is joined by a marriage
        this.tone({ freq: 659, dur: 0.3, type: 'sine', gain: 0.10 });
        this.tone({ freq: 880, dur: 0.3, type: 'sine', gain: 0.08, delay: 0.12 });
        this.tone({ freq: 1319, dur: 0.5, type: 'sine', gain: 0.06, delay: 0.24 });
        break;
      case 'heir-born':     // a generation is entered
        this.tone({ freq: 392, dur: 0.2, type: 'triangle', gain: 0.09 });
        this.tone({ freq: 494, dur: 0.2, type: 'triangle', gain: 0.08, delay: 0.1 });
        break;
      case 'land-granted':  // a parcel changes hands, peaceably
        this.tone({ freq: 523, dur: 0.25, type: 'sine', gain: 0.09 });
        this.tone({ freq: 659, dur: 0.3, type: 'sine', gain: 0.08, delay: 0.09 });
        break;
      case 'land-lost':     // a parcel changes hands, otherwise
        this.tone({ freq: 330, to: 220, dur: 0.4, type: 'triangle', gain: 0.09 });
        this.noise({ dur: 0.2, gain: 0.07, type: 'lowpass', freq: 500 });
        break;
      case 'seat-filled':   // a house takes the Seat
        this.tone({ freq: 262, dur: 0.8, type: 'sawtooth', gain: 0.10 });
        this.tone({ freq: 392, dur: 0.8, type: 'sawtooth', gain: 0.09, delay: 0.1 });
        this.tone({ freq: 524, dur: 1.0, type: 'sine', gain: 0.10, delay: 0.2 });
        break;
      case 'board-tick':    // the board moves, quietly
        this.tone({ freq: 330, dur: 0.07, type: 'square', gain: 0.05 });
        break;
      case 'claim-denied':  // the Seat will not hear you
        this.tone({ freq: 220, to: 165, dur: 0.25, type: 'square', gain: 0.10 });
        break;
      // v6.65 — THE ASCENT, SPOKEN. Each road to ground has a sound now.
      case 'parcel-promise':  // a lord's word given — they will speak for you
        this.tone({ freq: 587, dur: 0.22, type: 'sine', gain: 0.09 });
        this.tone({ freq: 784, dur: 0.3, type: 'sine', gain: 0.08, delay: 0.1 });
        this.tone({ freq: 988, dur: 0.45, type: 'sine', gain: 0.07, delay: 0.2 });
        break;
      case 'parcel-conquest':  // the Lists take ground off a beaten house
        for (let i = 0; i < 3; i++)
          this.tone({ freq: [523, 659, 784][i], dur: 0.22, type: 'triangle', gain: 0.11, delay: i * 0.07 });
        this.tone({ freq: 1047, dur: 0.5, type: 'triangle', gain: 0.09, delay: 0.21 });
        this.noise({ dur: 0.25, gain: 0.07, type: 'bandpass', freq: 1800, to: 500, delay: 0.24 });
        break;
      case 'parcel-folded':  // new ground folded into a parcel you hold
        this.tone({ freq: 440, dur: 0.18, type: 'sine', gain: 0.08 });
        this.tone({ freq: 554, dur: 0.24, type: 'sine', gain: 0.07, delay: 0.09 });
        this.tone({ freq: 659, dur: 0.3, type: 'sine', gain: 0.06, delay: 0.18 });
        break;
      case 'rung-ascent':  // the ladder climbs — one note higher than last time
        this.tone({ freq: 392, dur: 0.16, type: 'square', gain: 0.06 });
        this.tone({ freq: 494, dur: 0.16, type: 'square', gain: 0.06, delay: 0.07 });
        this.tone({ freq: 587, dur: 0.2, type: 'square', gain: 0.06, delay: 0.14 });
        this.tone({ freq: 784, dur: 0.4, type: 'square', gain: 0.07, delay: 0.21 });
        break;
      case 'parcel-threat':  // a house is coming for your ground
        this.tone({ freq: 233, dur: 0.35, type: 'sawtooth', gain: 0.09 });
        this.tone({ freq: 233, to: 311, dur: 0.35, type: 'sawtooth', gain: 0.08, delay: 0.3 });
        this.noise({ dur: 0.15, gain: 0.05, type: 'bandpass', freq: 700, q: 4, delay: 0.32 });
        break;
      // v6.67 — THE PLANE IS THE BOUNDARY, AND IT HAS A VOICE.
      case 'stanchiar':  // a whole plane closes — the stanchion answers
        this.tone({ freq: 262, dur: 0.3, type: 'sine', gain: 0.10 });
        this.tone({ freq: 330, dur: 0.3, type: 'sine', gain: 0.09, delay: 0.12 });
        this.tone({ freq: 392, dur: 0.3, type: 'sine', gain: 0.09, delay: 0.24 });
        this.tone({ freq: 523, dur: 0.6, type: 'sine', gain: 0.10, delay: 0.36 });
        this.tone({ freq: 659, dur: 0.8, type: 'triangle', gain: 0.07, delay: 0.5 });
        this.noise({ dur: 0.4, gain: 0.06, type: 'bandpass', freq: 900, q: 3, delay: 0.52 });
        break;
      case 'marcher':  // a third of a second plane — across the gates
        this.tone({ freq: 330, dur: 0.2, type: 'square', gain: 0.07 });
        this.tone({ freq: 415, dur: 0.2, type: 'square', gain: 0.07, delay: 0.1 });
        this.tone({ freq: 494, dur: 0.2, type: 'square', gain: 0.07, delay: 0.2 });
        this.tone({ freq: 587, dur: 0.2, type: 'square', gain: 0.07, delay: 0.3 });
        this.tone({ freq: 740, dur: 0.5, type: 'square', gain: 0.06, delay: 0.4 });
        break;
      // v6.67 — THE PLANE YIELDS. The season's turn on a whole plane: a low
      // swell and a coin note, the harvest of a country rather than a claim.
      case 'season-turn':
        this.tone({ freq: 196, dur: 0.5, type: 'triangle', gain: 0.09 });
        this.tone({ freq: 262, dur: 0.5, type: 'triangle', gain: 0.08, delay: 0.15 });
        this.tone({ freq: 392, dur: 0.8, type: 'sine', gain: 0.07, delay: 0.3 });
        this.noise({ dur: 0.2, gain: 0.05, type: 'bandpass', freq: 1200, q: 5, delay: 0.32 });
        break;
      // v6.67 — THE ORDINANCE: a fine is paid, the watch's attention bought.
      case 'coin-loss':
        this.tone({ freq: 392, to: 262, dur: 0.18, type: 'square', gain: 0.08 });
        this.tone({ freq: 262, to: 196, dur: 0.22, type: 'square', gain: 0.07, delay: 0.12 });
        break;
        break;

      // ── the world, in weather ────────────────────────────────────────
      case 'wind-gust':
        this.noise({ dur: 0.8, gain: 0.07 + 0.05 * k, type: 'bandpass', freq: 400 + 300 * k, to: 700, q: 0.5 });
        break;
      case 'rain':
        this.noise({ dur: 0.6, gain: 0.06, type: 'highpass', freq: 2400 });
        for (let i = 0; i < 6; i++)
          this.noise({ dur: 0.03, gain: 0.04, type: 'bandpass', freq: 3000, q: 8, delay: i * 0.07 });
        break;
      case 'thunder':
        this.noise({ dur: 1.0, gain: 0.22, type: 'lowpass', freq: 800, to: 60, q: 0.4 });
        this.tone({ freq: 50, to: 30, dur: 1.0, type: 'sine', gain: 0.14 });
        break;
      case 'campfire':
        this.noise({ dur: 0.4, gain: 0.05, type: 'bandpass', freq: 900, to: 600 });
        this.noise({ dur: 0.1, gain: 0.06, type: 'bandpass', freq: 1600, q: 2, delay: 0.2 });
        break;
      case 'river':
        this.noise({ dur: 0.8, gain: 0.08, type: 'bandpass', freq: 600, to: 400, q: 0.4 });
        break;
      case 'cave-drip':
        this.tone({ freq: 2200, to: 1800, dur: 0.05, type: 'sine', gain: 0.06 });
        this.noise({ dur: 0.08, gain: 0.04, type: 'bandpass', freq: 2600, q: 4, delay: 0.06 });
        break;
      case 'avalanche':
        this.noise({ dur: 1.2, gain: 0.22, type: 'lowpass', freq: 1000, to: 60, q: 0.5 });
        this.tone({ freq: 70, to: 30, dur: 1.1, type: 'sawtooth', gain: 0.12 });
        break;
      case 'quicksand':
        this.noise({ dur: 0.8, gain: 0.12, type: 'bandpass', freq: 400, to: 180, q: 1.5 });
        this.tone({ freq: 90, to: 50, dur: 0.7, type: 'sine', gain: 0.10 });
        break;
      case 'dust-devil':
        this.noise({ dur: 0.7, gain: 0.08, type: 'bandpass', freq: 700, to: 1400, q: 0.6 });
        this.tone({ freq: 300, to: 500, dur: 0.6, type: 'sine', gain: 0.04 });
        break;

      // v6.43 — the Tides: the water, the oars, the hull, the harbour.
      case 'tide-roll':       // deep water under the rider
        this.noise({ dur: 1.2, gain: 0.05 + 0.05 * k, type: 'lowpass', freq: 300, to: 140, q: 0.6 });
        this.noise({ dur: 0.5, gain: 0.03, type: 'bandpass', freq: 900, q: 2, delay: 0.3 });
        break;
      case 'oar-stroke':     // a ferry's oars, once
        this.noise({ dur: 0.18, gain: 0.12, type: 'bandpass', freq: 500, to: 200, q: 1.2 });
        this.tone({ freq: 90, to: 60, dur: 0.22, type: 'sine', gain: 0.08 });
        break;
      case 'ship-horn':      // a hull answering on the water
        this.tone({ freq: 110, dur: 0.5, type: 'sawtooth', gain: 0.09 });
        this.tone({ freq: 165, dur: 0.5, type: 'sawtooth', gain: 0.05, delay: 0.05 });
        break;
      case 'harbor-bell':    // a port putting out the day
        for (let i = 0; i < 3; i++)
          this.tone({ freq: 660 + (i % 2) * 110, dur: 0.5, type: 'sine', gain: 0.07, delay: i * 0.35 });
        break;

      // ── the UI, the paper, the desk ──────────────────────────────────
      case 'menu-open':
        this.tone({ freq: 392, dur: 0.08, type: 'triangle', gain: 0.07 });
        this.tone({ freq: 523, dur: 0.10, type: 'triangle', gain: 0.06, delay: 0.05 });
        break;
      case 'menu-close':
        this.tone({ freq: 523, dur: 0.08, type: 'triangle', gain: 0.06 });
        this.tone({ freq: 392, dur: 0.10, type: 'triangle', gain: 0.06, delay: 0.05 });
        break;
      // v8.40 — the counting-house and the armoury. Synthesised, so the two
      // new plates cost the download nothing.
      case 'ledger-open':   // a coin set down on paper
        this.noise({ dur: 0.10, gain: 0.05, type: 'highpass', freq: 2400 });
        this.tone({ freq: 1320, dur: 0.12, type: 'sine', gain: 0.05, delay: 0.04 });
        this.tone({ freq: 1980, dur: 0.18, type: 'sine', gain: 0.035, delay: 0.06 });
        break;
      case 'ledger-sort':   // a quill ticks down a column
        this.noise({ dur: 0.05, gain: 0.05, type: 'bandpass', freq: 3200, q: 2 });
        break;
      case 'ledger-row':    // an abacus bead
        this.tone({ freq: 740, dur: 0.04, type: 'triangle', gain: 0.04 });
        break;
      case 'arsenal-open':  // hammer on anvil, once
        this.tone({ freq: 880, to: 860, dur: 0.22, type: 'square', gain: 0.05 });
        this.noise({ dur: 0.06, gain: 0.07, type: 'highpass', freq: 3000 });
        this.tone({ freq: 2640, dur: 0.30, type: 'sine', gain: 0.03, delay: 0.02 });
        break;
      // v8.50 — the demesne: a map unrolled, and a town that has shrunk
      case 'demesne-open':  // parchment unrolled across a table, a weight set on it
        this.noise({ dur: 0.22, gain: 0.05, type: 'bandpass', freq: 1800, q: 1.2 });
        this.tone({ freq: 294, dur: 0.16, type: 'triangle', gain: 0.05, delay: 0.18 });
        this.tone({ freq: 440, dur: 0.22, type: 'sine', gain: 0.04, delay: 0.22 });
        break;
      case 'town-wane':     // the town-grow chord, descending
        for (let i = 0; i < 3; i++)
          this.tone({ freq: [659, 523, 392][i], dur: 0.3, type: 'triangle', gain: 0.08, delay: i * 0.09 });
        break;
      case 'tab':
        this.tone({ freq: 660, dur: 0.05, type: 'square', gain: 0.05 });
        break;
      case 'select':
        this.tone({ freq: 880, dur: 0.06, type: 'triangle', gain: 0.07 });
        break;
      case 'error':
        this.tone({ freq: 220, to: 160, dur: 0.18, type: 'square', gain: 0.08 });
        break;
      case 'save-scribed':  // the run is written down
        this.noise({ dur: 0.25, gain: 0.05, type: 'highpass', freq: 2000 });
        this.tone({ freq: 523, dur: 0.15, type: 'sine', gain: 0.07, delay: 0.08 });
        break;
      case 'load-unsealed': // the run is read back
        this.tone({ freq: 392, dur: 0.2, type: 'sine', gain: 0.08 });
        this.noise({ dur: 0.15, gain: 0.04, type: 'highpass', freq: 1600, delay: 0.1 });
        break;
      case 'journal-page':  // a page turns in the chronicle
        this.noise({ dur: 0.12, gain: 0.07, type: 'bandpass', freq: 1200, to: 800, q: 1.2 });
        break;
      case 'atlas-pin':    // a pin goes into the map
        this.noise({ dur: 0.05, gain: 0.12, type: 'bandpass', freq: 2400, q: 6 });
        break;
      case 'bell-chime':   // a small bell, somewhere up the road
        this.tone({ freq: 1568, dur: 0.5, type: 'sine', gain: 0.06 });
        this.tone({ freq: 2093, dur: 0.4, type: 'sine', gain: 0.04, delay: 0.1 });
        break;

      // ── the retinue ──────────────────────────────────────────────────
      case 'recruit-cheer': // somebody chooses to ride with you
        this.noise({ dur: 0.3, gain: 0.07, type: 'bandpass', freq: 1400, to: 700 });
        this.tone({ freq: 494, dur: 0.2, type: 'triangle', gain: 0.09 });
        this.tone({ freq: 659, dur: 0.3, type: 'triangle', gain: 0.08, delay: 0.12 });
        break;
      case 'payday-coin':   // the season settles
        for (let i = 0; i < 4; i++)
          this.tone({ freq: 700 + i * 140, dur: 0.06, type: 'triangle', gain: 0.06, delay: i * 0.05 });
        break;
      case 'officer-promoted': // a companion rises
        this.tone({ freq: 392, dur: 0.15, type: 'triangle', gain: 0.09 });
        this.tone({ freq: 587, dur: 0.15, type: 'triangle', gain: 0.08, delay: 0.09 });
        this.tone({ freq: 784, dur: 0.3, type: 'triangle', gain: 0.08, delay: 0.18 });
        break;
      case 'muster-march':  // the column moves
        for (let i = 0; i < 6; i++)
          this.noise({ dur: 0.06, gain: 0.08, type: 'bandpass', freq: 500, q: 1.4, delay: i * 0.11 });
        break;
      case 'squad-cheer':   // your people, together
        this.noise({ dur: 0.4, gain: 0.07, type: 'bandpass', freq: 1000, to: 600 });
        for (let i = 0; i < 3; i++)
          this.tone({ freq: [440, 554, 659][i], dur: 0.2, type: 'triangle', gain: 0.07, delay: i * 0.1 });
        break;
      // v6.98 — the bands of the volley, each its own voice. The shot band
      // is a volley of strings and thuds; the craft band is hedgecraft, a
      // violet crackle nothing like a blow; the mend band is the warm
      // green-gold chime of the chirurgeon's bloom.
      case 'muster-shot':   // the files let fly together
        for (let i = 0; i < 3; i++)
          this.noise({ dur: 0.05, gain: 0.09, type: 'highpass', freq: 3000, delay: i * 0.05 });
        for (let i = 0; i < 2; i++)
          this.noise({ dur: 0.09, gain: 0.12, type: 'lowpass', freq: 700, to: 200, delay: 0.16 + i * 0.07 });
        break;
      case 'muster-craft':  // hedgecraft from the back rank
        this.tone({ freq: 620, to: 1240, dur: 0.18, type: 'sine', gain: 0.07 });
        this.noise({ dur: 0.16, gain: 0.07, type: 'bandpass', freq: 2400, to: 3600, q: 2.2, delay: 0.04 });
        this.tone({ freq: 310, to: 180, dur: 0.12, type: 'triangle', gain: 0.05, delay: 0.1 });
        break;
      case 'muster-mend':   // the chirurgeon's bloom settles over the hurt
        this.tone({ freq: 523, dur: 0.25, type: 'sine', gain: 0.07 });
        this.tone({ freq: 784, dur: 0.3, type: 'sine', gain: 0.06, delay: 0.08 });
        this.tone({ freq: 1046, dur: 0.2, type: 'sine', gain: 0.04, delay: 0.16 });
        break;
      // v7.00 — THE OUTSIDERS SPEAK. A voice under the floor for the thing
      // that musters, and the quiet after it falls.
      case 'outsider-roar': // the ground hums under it before you see it
        this.tone({ freq: 60, to: 38, dur: 0.9, type: 'sawtooth', gain: 0.14 });
        this.noise({ dur: 0.8, gain: 0.08, type: 'lowpass', freq: 240, to: 90 });
        this.tone({ freq: 1210, to: 640, dur: 0.5, type: 'triangle', gain: 0.05, delay: 0.12 });
        break;
      case 'outsider-fall': // the host breaks; the field is quiet after
        this.noise({ dur: 0.5, gain: 0.18, type: 'lowpass', freq: 1200, to: 120 });
        this.tone({ freq: 180, to: 50, dur: 0.7, type: 'triangle', gain: 0.12 });
        for (let i = 0; i < 3; i++)
          this.tone({ freq: [392, 523, 659][i], dur: 0.3, type: 'triangle', gain: 0.06, delay: 0.3 + i * 0.14 });
        break;
      case 'mount-saddled': // tack settles onto a horse
        this.noise({ dur: 0.10, gain: 0.12, type: 'bandpass', freq: 800, to: 300, q: 2 });
        this.tone({ freq: 300, to: 180, dur: 0.08, type: 'square', gain: 0.05, delay: 0.04 });
        break;
      case 'mount-nicker':  // the mount approves
        this.tone({ freq: 220, to: 260, dur: 0.25, type: 'sine', gain: 0.06 });
        this.tone({ freq: 240, to: 300, dur: 0.2, type: 'sine', gain: 0.05, delay: 0.1 });
        break;
      case 'feed-crunch':   // grain in a nosebag
        this.noise({ dur: 0.12, gain: 0.10, type: 'bandpass', freq: 600, q: 2 });
        this.noise({ dur: 0.10, gain: 0.08, type: 'bandpass', freq: 800, q: 2, delay: 0.1 });
        break;

      // v11.21 — Fortifications, Sconces & Bastion Defenses
      case 'palisade-creak': // timber fortification groaning under stress
        this.noise({ dur: 0.35, gain: 0.12, type: 'bandpass', freq: 320, to: 160, q: 2.5 });
        this.tone({ freq: 85, to: 110, dur: 0.30, type: 'triangle', gain: 0.08 });
        break;
      case 'sconce-flare':   // pitch brazier or sconce roaring into flame
        this.noise({ dur: 0.45, gain: 0.16, type: 'bandpass', freq: 450, to: 1800, q: 0.9 });
        this.tone({ freq: 160, to: 320, dur: 0.25, type: 'sawtooth', gain: 0.06 });
        break;
      case 'drawbridge-drop': // heavy iron chains and oak gate thud
        this.noise({ dur: 0.18, gain: 0.22, type: 'highpass', freq: 1200, to: 400 });
        this.tone({ freq: 65, to: 35, dur: 0.50, type: 'sawtooth', gain: 0.20 });
        this.noise({ dur: 0.40, gain: 0.25, type: 'lowpass', freq: 300, to: 60, delay: 0.12 });
        break;

      // v11.22 — Planar Atmospheric Weather & Retro Screen Palettes (SLD/SCR)
      case 'gale-howl':     // howling planar wind and gale gusts
        this.noise({ dur: 0.95, gain: 0.18, type: 'bandpass', freq: 480, to: 920, q: 3.5 });
        this.tone({ freq: 280, to: 420, dur: 0.85, type: 'sine', gain: 0.07 });
        break;
      case 'frost-crackle': // crystalline frost fracturing under permafrost pressure
        this.noise({ dur: 0.28, gain: 0.16, type: 'highpass', freq: 2800, to: 4500 });
        this.tone({ freq: 1850, to: 1200, dur: 0.22, type: 'sawtooth', gain: 0.08 });
        this.noise({ dur: 0.15, gain: 0.12, type: 'bandpass', freq: 3400, q: 4.0, delay: 0.08 });
        break;
      case 'thunder-roll':  // deep subsonic rolling thunder across the horizon
        this.noise({ dur: 1.4, gain: 0.24, type: 'lowpass', freq: 420, to: 55, q: 0.5 });
        this.tone({ freq: 58, to: 28, dur: 1.3, type: 'triangle', gain: 0.18 });
        this.noise({ dur: 0.8, gain: 0.14, type: 'lowpass', freq: 260, to: 45, delay: 0.25 });
        break;

      // v11.23 — Heraldic Mantling, Accoutrements & Retainer Livery
      case 'tack-clink':     // harness buckles, stirrups and spurs clinking
        this.noise({ dur: 0.05, gain: 0.08, type: 'bandpass', freq: 4200, q: 6.0 });
        this.tone({ freq: 2400, to: 1800, dur: 0.07, type: 'sine', gain: 0.09 });
        this.tone({ freq: 3600, to: 2800, dur: 0.06, type: 'triangle', gain: 0.06, delay: 0.02 });
        break;
      case 'parchment-unroll': // crisp heraldic parchment or commission unrolled
        this.noise({ dur: 0.28, gain: 0.12, type: 'bandpass', freq: 1600, to: 750, q: 1.4 });
        this.tone({ freq: 320, to: 180, dur: 0.15, type: 'triangle', gain: 0.04, delay: 0.05 });
        break;
      case 'seal-stamp':     // brass signet matrix compressed into red sealing wax
        this.noise({ dur: 0.12, gain: 0.22, type: 'lowpass', freq: 500, to: 120, q: 0.8 });
        this.tone({ freq: 140, to: 70, dur: 0.16, type: 'square', gain: 0.14 });
        this.tone({ freq: 1200, to: 600, dur: 0.04, type: 'sine', gain: 0.06, delay: 0.01 });
        break;

      // v11.24 — Ancient Planar Inscriptions, FBK Codex & Choral Drone
      case 'choral-drone':   // sustained cathedral resonance with harmonic fifth
        this.tone({ freq: 110, to: 109.5, dur: 1.8, type: 'sine', gain: 0.12 });
        this.tone({ freq: 165, to: 164.5, dur: 1.6, type: 'sine', gain: 0.08, delay: 0.05 });
        this.noise({ dur: 1.2, gain: 0.04, type: 'lowpass', freq: 350, to: 120 });
        break;
      case 'monolith-hum':   // low sub-bass frequency oscillation of an ancient stele
        this.tone({ freq: 48, to: 52, dur: 1.5, type: 'triangle', gain: 0.16 });
        this.noise({ dur: 1.0, gain: 0.08, type: 'bandpass', freq: 160, to: 80, q: 2.0 });
        break;
      case 'glyph-resonate': // crystalline overtone shimmer from awakened rune
        this.tone({ freq: 1760, to: 2640, dur: 0.45, type: 'sine', gain: 0.09 });
        this.tone({ freq: 3520, to: 3960, dur: 0.35, type: 'triangle', gain: 0.05, delay: 0.06 });
        this.noise({ dur: 0.25, gain: 0.07, type: 'highpass', freq: 4000 });
        break;

      default:
        break;
    }
  }

  /** Convenience: play whichever layer owns this event name. */
  fx(name, intensity = 0.5) {
    if (this.pools[name]) this.play(name);
    else this.synth(name, intensity);
    // v1.87 — polyasset ornaments. A handful of pivotal events also get a
    // short phrase QUOTED from the canon score, layered underneath at low
    // gain (the iMUSE idea, reached by quoting rather than re-sequencing).
    // Entirely additive and fail-soft: the 48-event bank above already
    // played, the music catalogue is untouched, and if the module is absent
    // this line does nothing at all.
    if (!this.muted) {
      try {
        window.polyassetOrnament &&
          window.polyassetOrnament(name, this.sfxVolume);
      } catch (_) {}
    }
  }
}

export const audio = new AudioManager();

// polyasset SOUND TEST bridge (v1.93). The overlay is a coin-op ROM test —
// press F3. It never duplicates a sound: for the 48-event bank it simply
// calls back into `fx` here, so the test plays the real thing.
// Doctrine: POLYASSET_PLAYBOOK §Sound test (the coin-op ROM test).
try {
  window.polyassetSoundTestFx = (name) => audio.fx(name, 0.7);
} catch (_) {}

// The full event vocabulary, for the audio splash page and the UE5 bridge.
export const SFX_EVENTS = [
  // sampled (5)
  'music', 'cast', 'hoof', 'graze', 'portal',
  // v7.98 — the tilt (8), all synthesised, none reused
  'lists-flap', 'lists-clash', 'lists-clash-advantage', 'lists-clash-disadvantage',
  'lists-bounce', 'lists-unhorse', 'herald-call', 'ground-closes',
  // v8.07 — the herald's crowd (3)
  'crowd-cheer', 'crowd-jeer', 'crowd-riot',
  // synthesised (19)
  'gallop', 'momentum-up', 'momentum-lost', 'charge', 'trample',
  'arcana-advantage', 'arcana-disadvantage',
  'hit-taken', 'kill', 'stationary-warning',
  'shatter', 'secret-sense', 'pickup', 'relic', 'levelup', 'achievement',
  'stamp', 'trainer', 'seal-break',
  'shuffle-tick', 'shuffle-lock', 'shuffle-ding',
  // v1.40 — the bank doubles (24 more)
  'spell-snare', 'spell-cleave', 'spell-sunder',
  'gallop-heavy', 'gallop-light', 'top-speed', 'rein-up',
  'arc-ember', 'arc-rime', 'arc-verdure', 'arc-umbra', 'arc-aether',
  'warden-brace', 'warden-breach', 'warden-wrath', 'warden-fall',
  'stairs-down', 'stairs-up', 'moongate', 'leyrift', 'march-camp', 'unmaking-near',
  'code-sworn', 'code-broken', 'register-entry', 'promotion', 'recruit',
  'trick-sprung', 'deadfall', 'root-snap', 'essence', 'weather', 'levelup-big',
  // v6.47 — the planes under your hooves (gilded / under / cog / kiln voices)
  'goldfall', 'ticker', 'chain-drag', 'grind', 'steam-vent', 'ember-gutter',
  // v2.09 — the splash deck's charging mount
  'deck-charge', 'gear-fasten',
  // v6.42 — the bank triples: 48 -> 144. The ten that START this list are
  // the called-but-silent ones — game.js has been asking for them for
  // versions and the switch fell through to silence. Everything after them
  // is wired to a real trigger in game.js; the families read like the
  // places they come from.
  'deny', 'sitting', 'coronation', 'seizure', 'cast-boom', 'coin', 'slay',
  'cast-hit', 'cast-fizzle', 'unmaking',
  'market-open', 'market-buy', 'market-sell', 'market-haggle', 'market-empty',
  'forge-lit', 'forge-strike', 'forge-quench', 'provender-issue', 'herald-quill',
  'inn-rest', 'inn-door',
  'town-arrive', 'town-leave', 'gate-creak', 'bell-toll', 'crowd-murmur',
  'bridge-creak',
  'house-door', 'plaza-fountain', 'street-hoof', 'town-grow', 'hall-doors',
  'blade-hit', 'blade-miss', 'shield-bash', 'armor-clink', 'arrow-loosed',
  'arrow-thud', 'javelin', 'rock-hurl', 'charge-hit', 'crit-blow', 'dodge',
  'block', 'foe-roar', 'foe-death',
  'cast-fire', 'cast-frost', 'cast-storm', 'cast-light', 'cast-dark',
  'cast-heal', 'cast-buff', 'cast-curse', 'spell-ward', 'spell-teleport',
  'war-declared', 'war-won', 'war-lost', 'treaty-signed', 'betrayal',
  'marriage-bells', 'heir-born', 'land-granted', 'land-lost', 'seat-filled',
  'board-tick', 'claim-denied',
  'parcel-promise', 'parcel-conquest', 'parcel-folded', 'rung-ascent', 'parcel-threat',
  // v6.67 — the plane is the boundary: a whole plane closes (stanchiar),
  // and a rider holding across planes is a marcher.
  'stanchiar', 'marcher',
  // v6.67 — the season turns on a whole plane; the watch is paid off.
  'season-turn', 'coin-loss',
  'wind-gust', 'rain', 'thunder', 'campfire', 'river', 'cave-drip',
  'avalanche', 'quicksand', 'dust-devil',
  'menu-open', 'menu-close', 'tab', 'select', 'error', 'save-scribed',
  'load-unsealed', 'journal-page', 'atlas-pin', 'bell-chime',
  'recruit-cheer', 'payday-coin', 'officer-promoted', 'muster-march',
  'squad-cheer', 'mount-saddled', 'mount-nicker', 'feed-crunch',
  // v6.98 — the volley's bands: the shot looses, the craft casts, the mend
  // settles. One voice each, so the back rank is heard as well as seen.
  'muster-shot', 'muster-craft', 'muster-mend',
  // v7.00 — the tier outside the Great Game speaks, and falls.
  'outsider-roar', 'outsider-fall',
  // v6.43 — the Tides: water, oars, hulls, harbours.
  'tide-roll', 'oar-stroke', 'ship-horn', 'harbor-bell',
  // v8.40 — the counting-house and the armoury (4)
  'ledger-open', 'ledger-sort', 'ledger-row', 'arsenal-open',
  // v8.50 — the demesne (2)
  'demesne-open', 'town-wane',
  // v11.19 — geothermal, planar seismics, clash volleys & war standards (4)
  'geothermal-vent', 'planar-rumble', 'clash-volley', 'banner-wave',
  // v11.20 — War Regalia, Livery Standards & Tactical Morale (3)
  'horn-call', 'banner-flutter', 'victory-cheer',
  // v11.21 — Fortifications, Sconces & Bastion Defenses (3)
  'palisade-creak', 'sconce-flare', 'drawbridge-drop',
  // v11.22 — Planar Atmospheric Weather & Retro Screen Palettes (SLD/SCR) (3)
  'gale-howl', 'frost-crackle', 'thunder-roll',
  // v11.23 — Heraldic Mantling, Accoutrements & Retainer Livery (3)
  'tack-clink', 'parchment-unroll', 'seal-stamp',
  // v11.24 — Ancient Planar Inscriptions, FBK Codex & Choral Drone (3)
  'choral-drone', 'monolith-hum', 'glyph-resonate',
];

export function decodeDOA(buf) { return audio.decodeDOA(buf); }
export function decodeGLD(buf) { return audio.decodeGLD(buf); }
export function playDOA(buf, vol = 1) { return audio.playDOA(buf, vol); }
export function playGLD(buf, vol = 1) { return audio.playGLD(buf, vol); }
export const SYNTH_EVENTS = SFX_EVENTS;

export function selfCheck() {
  const problems = [];
  if (playedFile('assets/music/bgm01.mp3', 'electron') !== 'assets/music/bgm01.opus') problems.push('the exe did not ask for opus');
  if (playedFile('assets/audio/hoofbeat.mp3', 'browser') !== 'assets/audio/hoofbeat.ogg') problems.push('the browser did not ask for ogg');
  if (playedFile('assets/audio/hoofbeat.wav') !== 'assets/audio/hoofbeat.ogg') problems.push('a wav master did not become ogg');
  if (playedFile('https://example.com/a.mp3', 'electron') !== 'https://example.com/a.mp3') problems.push('a stream was rewritten');
  if (playedFile('assets/icon.png', 'electron') !== 'assets/icon.png') problems.push('a picture was treated as audio');
  if (playedFile('steam-extra/beds/extra01.mp3', 'electron') !== 'steam-extra/beds/extra01.opus') problems.push('a heavy bed did not ask for opus');
  if (playedFile('./polyasset/ornaments/orn-portal.wav', 'browser') !== './polyasset/ornaments/orn-portal.ogg') problems.push('a quote did not ask for ogg');
  return problems;
}

