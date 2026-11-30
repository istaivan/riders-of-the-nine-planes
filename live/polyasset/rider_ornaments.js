/* Rider ornaments — the score answering at pivotal moments.
   ==========================================================================
   polyasset derived six short SFX by QUOTING the pitch content of pivotal
   phrases in the canon Stoothoff tracks, then re-voicing them as stings,
   tolls, swells and flourishes. This is the iMUSE idea (LucasArts, X-Wing /
   TIE Fighter) reached from the other end: we cannot re-sequence a 32-track
   mp3 catalogue and we must not try, so instead of steering the music we
   quote it.

   ADDITIVE, exactly like the rest of this game's audio doctrine:
     - The 32-track catalogue is untouched. Not re-encoded, not excerpted.
     - The existing 48-event bank still fires exactly as before. An ornament
       is LAYERED UNDER a handful of pivotal events at low gain.
     - Every ornament has a .wav twin. If the .doa decoder is missing, late,
       or throws, the twin answers. If both fail, the game is precisely the
       game it was.
     - Mute and the SFX slider are respected via the same master gain.

   Doctrine: POLYASSET_PLAYBOOK §Ornaments (iMUSE-flavoured event SFX).
   ========================================================================== */
(function () {
  'use strict';

  var BASE = './polyasset/';
  var MANIFEST = BASE + 'polyasset_rider.json';

  // Which of Rider's 48 events gets a musical undertone. Deliberately few —
  // an ornament everywhere is wallpaper, and stops being pivotal.
  var MAP = {
    'portal':      { file: 'orn-portal',      gain: 0.30 },
    'graze':       { file: 'orn-graze',       gain: 0.16 },
    'cast':        { file: 'orn-burst',       gain: 0.22 },
    'achievement': { file: 'orn-mastery',     gain: 0.34 },
    'stairs-down': { file: 'orn-descend',     gain: 0.26 },
    'seal-break':  { file: 'orn-achievement', gain: 0.38 },
    'sitting':     { file: 'orn-sitting',     gain: 0.32 },
    'seizure':     { file: 'orn-seizure',     gain: 0.30 },
    'coronation':  { file: 'orn-coronation',  gain: 0.40 },
    // v6.66 — the roads to ground, each with its own sting. Derived from
    // the canon score by `polyasset ornament` under the aliases in the
    // tool (parcel-promise -> flourish, conquest/folded -> pulse, rung -
    // > swell, threat -> toll). Additive: the bank above already played;
    // these layer underneath at low gain, exactly like the older set.
    'parcel-promise': { file: 'orn-parcel-promise', gain: 0.30 },
    'parcel-conquest': { file: 'orn-parcel-conquest', gain: 0.34 },
    'parcel-folded':  { file: 'orn-parcel-folded',  gain: 0.26 },
    'rung-ascent':    { file: 'orn-rung-ascent',    gain: 0.36 },
    'parcel-threat':  { file: 'orn-parcel-threat',  gain: 0.30 },
    // v6.67 — the plane is the boundary: a whole plane closes, and a rider
    // holding across planes is a marcher. Same derivation, same fail-soft.
    'stanchiar':      { file: 'orn-stanchiar',      gain: 0.38 },
    'marcher':        { file: 'orn-marcher',        gain: 0.32 },
    // v6.75 — THE BOARD'S OWN VOICE. The Great Game events that were
    // synthesised but never ornamented. Same derivation, same fail-soft:
    // if the .doa or .wav twin is absent the ornament simply does not fire.
    'war-won':        { file: 'orn-war-won',        gain: 0.30 },
    'betrayal':       { file: 'orn-betrayal',       gain: 0.36 },
    'seat-filled':    { file: 'orn-seat-filled',    gain: 0.40 },
    'land-lost':      { file: 'orn-land-lost',      gain: 0.28 },
    'land-granted':   { file: 'orn-land-granted',   gain: 0.26 },
    'marriage-bells': { file: 'orn-marriage-bells',  gain: 0.32 },
    'war-lost':       { file: 'orn-war-lost',       gain: 0.34 },
    // v8.74 — THE CITY HALL'S OWN VOICE. Five quotes of the canon score
    // (`polyasset ornament`, seed 874): a great person (bgm05, flourish), a
    // governor posted (bgm02, toll) and established (bgm07, swell), a
    // workshop founded or raised (bgm03, pulse), the factor's sale (bgm08,
    // sting). Each .doa a quarter of its .wav twin. Same fail-soft.
    'great-person':         { file: 'orn-great-person',         gain: 0.40 },
    'governor-posted':      { file: 'orn-governor-posted',      gain: 0.30 },
    'governor-established': { file: 'orn-governor-established', gain: 0.32 },
    'workshop':             { file: 'orn-workshop',             gain: 0.24 },
    'factor-sale':          { file: 'orn-factor-sale',          gain: 0.20 },
  };

  var ctx = null;
  var master = null;
  var buffers = {};
  var meta = {};
  var enabled = true;
  var lastAt = {};
  // Kept in step by the host: audio.js passes its live sfxVolume on every
  // call, so the HUD slider and the M key govern ornaments too.
  var hostVolume = 0.7;

  function audioCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 1.0;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function decode(arrayBuf) {
    return new Promise(function (res, rej) {
      var c = audioCtx();
      if (!c) return rej(new Error('no AudioContext'));
      c.decodeAudioData(arrayBuf, res, rej);
    });
  }

  /* Prefer the house .doa (it is a quarter the size of the twin), fall back
     to the .wav the moment anything is off. Same fail-soft contract as
     polyasset_glue.js. */
  function load(name) {
    if (buffers[name] !== undefined) return Promise.resolve(buffers[name]);
    buffers[name] = null;
    var m = meta[name] || {};
    var houseStem = m.house || (name + '.doa');
    var house = BASE + 'ornaments/' + houseStem;
    var twin = BASE + 'ornaments/' + (m.twin || (name + '.wav'));

    // V1194_PAX_FIRST (Candidate #42): query bundle.pax first to eliminate 404s on itch
    // where loose .doa files are omitted from the distribution zip.
    var viaPax = (window.polyasset && window.polyasset.packedSound)
      ? window.polyasset.packedSound(houseStem, audioCtx(),
                                    BASE + 'ornaments/bundle.pax').then(function (r) {
          if (r && r.ok && r.decoded && r.decoded.audioBuffer) return r.decoded.audioBuffer;
          throw new Error('pax miss');
        })
      : Promise.reject(new Error('no pax'));

    return viaPax
      .catch(function () {
        // Fall back to loose house .doa if unbundled or glue lacks packedSound.
        if (window.polyasset && window.polyasset.sound) {
          return window.polyasset.sound(house, audioCtx()).then(function (r) {
            if (r && r.ok && r.decoded && r.decoded.audioBuffer) return r.decoded.audioBuffer;
            throw new Error('glue miss');
          });
        }
        return fetch(house)
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
          .then(decode);
      })
      .catch(function () {
        // V1166_PLAYED_AUDIO — the quote's master stays on disk. The page asks for opus in the exe and ogg in a browser.
        var want = twin;
        if (window.RNPPlayed && window.RNPPlayed.playedFile) want = window.RNPPlayed.playedFile(twin);
        function pull(url) {
          return fetch(url)
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
            .then(decode);
        }
        return pull(want).catch(function () {
          if (want === twin) throw new Error('twin miss');
          return pull(twin);
        });
      })
      .then(function (b) { buffers[name] = b; return b; })
      .catch(function () { buffers[name] = null; return null; });
  }

  function play(evt, sfxVolume) {
    if (!enabled) return;
    var cfg = MAP[evt];
    if (!cfg) return;
    if (typeof sfxVolume === 'number') hostVolume = sfxVolume;
    // An ornament is a punctuation mark. Do not let a rapid event (graze on a
    // long run) turn the score into a stutter.
    var now = Date.now();
    if (lastAt[evt] && now - lastAt[evt] < 900) return;
    lastAt[evt] = now;

    load(cfg.file).then(function (buf) {
      if (!buf) return;
      var c = audioCtx();
      if (!c || c.state === 'closed') return;
      if (c.state === 'suspended') { c.resume().catch(function () {}); }
      try {
        var s = c.createBufferSource();
        var g = c.createGain();
        s.buffer = buf;
        g.gain.value = cfg.gain * ornamentVolume();
        s.connect(g); g.connect(master);
        s.start(0);
      } catch (e) { /* fail-soft: the game is the game */ }
    });
  }

  /* Follow the game's own SFX slider and mute, so the ornaments never become
     the one thing the player cannot turn down. */
  function ornamentVolume() {
    return hostVolume;
  }

  fetch(MANIFEST)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.ornaments) return;
      j.ornaments.forEach(function (o) {
        meta[o.event ? 'orn-' + o.event : o.house] = o;
      });
    })
    .catch(function () { /* no manifest: MAP defaults still resolve */ });

  window.polyassetOrnament = play;
  window.polyassetOrnaments = {
    play: play,
    events: Object.keys(MAP),
    setEnabled: function (v) { enabled = !!v; },
    isEnabled: function () { return enabled; }
  };
})();
