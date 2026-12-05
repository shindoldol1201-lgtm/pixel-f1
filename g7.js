// =====================================================================
// Minimap (track tinted by paint ownership in paint battle)
// =====================================================================
const map = $('map'), mctx = map.getContext('2d');
mctx.imageSmoothingEnabled = false;
let mapBounds;
function computeMapBounds() {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  for (const p of C) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.z); d = Math.max(d, p.z); }
  const s = Math.min((map.width - 16) / (b - a), (map.height - 16) / (d - c));
  mapBounds = { minX: a, minZ: c, s, ox: (map.width - (b - a) * s) / 2, oz: (map.height - (d - c) * s) / 2 };
}
computeMapBounds();
const mp = (x, z) => [Math.round(mapBounds.ox + (x - mapBounds.minX) * mapBounds.s), Math.round(mapBounds.oz + (z - mapBounds.minZ) * mapBounds.s)];
const mapBase = document.createElement('canvas'); mapBase.width = map.width; mapBase.height = map.height;
const bctx = mapBase.getContext('2d');
function drawMapBase() {
  bctx.clearRect(0, 0, map.width, map.height);
  bctx.lineJoin = bctx.lineCap = 'round';
  bctx.strokeStyle = '#1a1220'; bctx.lineWidth = 6; bctx.beginPath();
  C.forEach((p, i) => { const [x, y] = mp(p.x, p.z); i ? bctx.lineTo(x, y) : bctx.moveTo(x, y); }); bctx.closePath(); bctx.stroke();
  bctx.strokeStyle = '#9a96a6'; bctx.lineWidth = 3; bctx.stroke();
  if (game.race === 'paint' && painters.length && game.mode !== 'garage') {
    bctx.lineWidth = 3; bctx.lineCap = 'butt';
    for (let r = 0; r < N; r += 2) {
      const tally = new Array(painters.length).fill(0);
      for (let rr = r; rr < r + 2; rr++) for (let l = 0; l < LANES; l++) { const o = owner[(rr % N) * LANES + l]; if (o >= 0) tally[o]++; }
      let bw = -1, bn = 3;
      tally.forEach((n, w) => { if (n > bn) { bn = n; bw = w; } });
      if (bw < 0) continue;
      const [x0, y0] = mp(C[r].x, C[r].z), [x1, y1] = mp(C[(r + 2) % N].x, C[(r + 2) % N].z);
      bctx.strokeStyle = hex(painters[bw].color); bctx.beginPath(); bctx.moveTo(x0, y0); bctx.lineTo(x1, y1); bctx.stroke();
    }
  }
  const [sx, sy] = mp(C[0].x, C[0].z); bctx.fillStyle = '#f2f4fa'; bctx.fillRect(sx - 2, sy - 2, 4, 4);
}
function dot(x, z, color, size) {
  const [px, py] = mp(x, z);
  mctx.fillStyle = '#1a1220'; mctx.fillRect(px - size / 2 - 1, py - size / 2 - 1, size + 2, size + 2);
  mctx.fillStyle = color; mctx.fillRect(px - size / 2, py - size / 2, size, size);
}
function drawMap(gx, gz) {
  mctx.clearRect(0, 0, map.width, map.height);
  mctx.drawImage(mapBase, 0, 0);
  if (gx != null) { const [x, y] = mp(gx, gz); mctx.fillStyle = '#5fd0f0'; mctx.fillRect(x - 3, y - 3, 6, 6); }
  cars.forEach((c, i) => { if (i !== mySlot && !c.gone) dot(c.s.x, c.s.z, hex(painters[i].color), 5); });
  dot(S.x, S.z, hex(cars.length ? painters[mySlot].color : TEAMS[teamIdx].primary), 7);
}

// =====================================================================
// Sound (synthesised with Web Audio, so there are no files to download)
// =====================================================================
const SND = { ctx: null, master: null, on: load('_sound') !== '0', eng: null, crashT: 0 };
function audio() {
  if (SND.ctx) return SND.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = SND.ctx = new AC();
  SND.master = ctx.createGain(); SND.master.gain.value = SND.on ? 0.5 : 0; SND.master.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0);   // 1 s of white noise
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  SND.noise = buf;
  // engine: two detuned saws + a square an octave down, through a resonant low-pass
  const eg = ctx.createGain(); eg.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 5;
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator(), g3 = ctx.createGain();
  o1.type = o2.type = 'sawtooth'; o3.type = 'square'; o2.detune.value = 14; g3.gain.value = 0.5;
  o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(eg); eg.connect(SND.master);
  for (const o of [o1, o2, o3]) o.start();
  SND.eng = { eg, lp, o1, o2, o3 };
  // looping filtered noise: tyre squeal and grass rumble
  const loop = (type, freq, q) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(SND.master); s.start();
    return g;
  };
  SND.squeal = loop('bandpass', 1900, 7);
  SND.rumble = loop('lowpass', 160, 1);
  SND.rain = loop('highpass', 2600, 0.6);
  return ctx;
}
const unlockAudio = () => { const c = audio(); if (c && c.state === 'suspended') c.resume(); };
addEventListener('pointerdown', unlockAudio);
addEventListener('keydown', unlockAudio);
document.addEventListener('visibilitychange', () => { if (SND.ctx) (document.hidden ? SND.ctx.suspend() : SND.ctx.resume()).catch(() => {}); });
function setSound(on) {
  SND.on = on; save('_sound', on ? '1' : '0');
  if (SND.master) SND.master.gain.setTargetAtTime(on ? 0.5 : 0, SND.ctx.currentTime, 0.05);
  $('sndBtn').textContent = on ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
  $('sndBtn').setAttribute('aria-pressed', on);
}
$('sndBtn').addEventListener('click', () => setSound(!SND.on));
setSound(SND.on);
function tone(freq, dur, type = 'square', vol = 0.2, when = 0) {
  const ctx = SND.ctx; if (!ctx || !SND.on) return;
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(SND.master); o.start(t); o.stop(t + dur + 0.05);
}
const sfx = {
  light: () => tone(440, 0.2, 'square', 0.2),
  go: () => tone(880, 0.5, 'square', 0.22),
  lap: () => { tone(660, 0.12, 'triangle', 0.3); tone(990, 0.22, 'triangle', 0.3, 0.12); },
  best: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.3, i * 0.1)),
  finish: (win) => (win ? [523, 659, 784, 1047, 784, 1047] : [392, 494, 587]).forEach((f, i) => tone(f, 0.24, 'square', 0.16, i * 0.13)),
  crash(power) {
    const ctx = SND.ctx; if (!ctx || !SND.on || ctx.currentTime < SND.crashT) return;
    SND.crashT = ctx.currentTime + 0.25;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = SND.noise; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.25 + 0.5 * power, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    s.connect(f); f.connect(g); g.connect(SND.master); s.start(t); s.stop(t + 0.35);
    tone(90, 0.2, 'sine', 0.3 * power);
  },
};
// ---------- background music: a small chiptune loop, scheduled ahead on the audio clock ----------
// A minor: Am - F - C - G. Calm in the garage, faster with full drums while racing.
const MUSIC = { on: load('_music') !== '0', gain: null, next: 0, step: 0 };
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const LEAD = [   // one note per 16th step (0 = rest), 4 bars
  76, 0, 74, 0, 72, 0, 69, 0, 72, 0, 74, 0, 76, 0, 0, 0,
  77, 0, 76, 0, 72, 0, 69, 0, 72, 0, 0, 0, 69, 0, 72, 0,
  79, 0, 76, 0, 72, 0, 76, 0, 79, 0, 81, 0, 79, 0, 0, 0,
  74, 0, 71, 0, 74, 0, 79, 0, 78, 0, 76, 0, 74, 0, 71, 0,
];
function musicOut() {
  const ctx = SND.ctx; if (!ctx) return null;
  if (!MUSIC.gain) { MUSIC.gain = ctx.createGain(); MUSIC.gain.gain.value = MUSIC.on ? 0.16 : 0; MUSIC.gain.connect(ctx.destination); }
  return MUSIC.gain;
}
function mNote(f, t, dur, type, vol) {
  const ctx = SND.ctx, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(MUSIC.gain); o.start(t); o.stop(t + dur + 0.02);
}
function mDrum(t, kind) {
  const ctx = SND.ctx;
  if (kind === 'kick') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g); g.connect(MUSIC.gain); o.start(t); o.stop(t + 0.2);
    return;
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = SND.noise; f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800;
  const dur = kind === 'hat' ? 0.04 : 0.12;
  g.gain.setValueAtTime(kind === 'hat' ? 0.25 : 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(MUSIC.gain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function musicTick() {
  const ctx = SND.ctx; if (!ctx || !musicOut() || ctx.state !== 'running') return;
  const racing = game.mode !== 'garage';
  const stepLen = 60 / (racing ? 150 : 112) / 4;
  if (MUSIC.next < ctx.currentTime) MUSIC.next = ctx.currentTime + 0.05;
  while (MUSIC.next < ctx.currentTime + 0.15) {
    const t = MUSIC.next, st = MUSIC.step % 64, beat = st % 16, chord = CHORDS[(st / 16) | 0];
    if (MUSIC.on) {
      if (beat % 2 === 0 && [0, 3, 6, 8, 11, 14].includes(beat)) mNote(midi(chord[0] - 12), t, stepLen * 2.5, 'triangle', 0.55);
      mNote(midi(chord[[0, 1, 2, 1][st % 4]] + 12), t, stepLen * 0.9, 'square', 0.07);
      if (LEAD[st] && racing) mNote(midi(LEAD[st]), t, stepLen * 1.8, 'square', 0.12);
      if (LEAD[st] && !racing && beat % 4 === 0) mNote(midi(LEAD[st]), t, stepLen * 3, 'triangle', 0.16);
      if (racing) {
        if (beat % 4 === 0) mDrum(t, 'kick');
        if (beat === 4 || beat === 12) mDrum(t, 'snare');
        if (beat % 2 === 1) mDrum(t, 'hat');
      } else if (beat === 0) mDrum(t, 'kick');
    }
    MUSIC.next += stepLen; MUSIC.step++;
  }
}
function setMusic(on) {
  MUSIC.on = on; save('_music', on ? '1' : '0');
  if (MUSIC.gain) MUSIC.gain.gain.setTargetAtTime(on ? 0.16 : 0, SND.ctx.currentTime, 0.05);
  $('musBtn').textContent = on ? '🎵 음악 켜짐' : '🎵 음악 꺼짐';
  $('musBtn').setAttribute('aria-pressed', on);
}
$('musBtn').addEventListener('click', () => setMusic(!MUSIC.on));
setMusic(MUSIC.on);
setInterval(musicTick, 40);   // keeps playing in the garage too (the render loop is not needed)

// every frame: engine pitch follows a 7-speed gearbox, squeal grows with sideways slip, rumble on the grass
function soundTick() {
  const E = SND.eng; if (!E) return;
  const t = SND.ctx.currentTime;
  const live = game.mode === 'countdown' || game.mode === 'run';
  const sp = Math.max(0, S.vF), gb = S.gb || { g: 1, rpm: sp / GEAR_TOP[1] };
  const gear = gb.g - 1, r = Math.min(1.04, gb.rpm), buzz = r >= 1 ? Math.sin(performance.now() * 0.09) * 0.04 : 0;
  const rpm = game.mode === 'countdown' ? (keys.gas ? 0.85 : 0.15) : 0.15 + r * 0.7 + gear * 0.025 + buzz;
  const f = 42 + rpm * 110;
  E.o1.frequency.setTargetAtTime(f, t, 0.04); E.o2.frequency.setTargetAtTime(f, t, 0.04); E.o3.frequency.setTargetAtTime(f / 2, t, 0.04);
  E.lp.frequency.setTargetAtTime(350 + rpm * 1600 + (keys.gas ? 500 : 0), t, 0.05);
  E.eg.gain.setTargetAtTime(live ? (keys.gas ? 0.15 : 0.08) : 0, t, live ? 0.06 : 0.4);
  const slip = Math.abs(S.slip || 0);
  SND.squeal.gain.setTargetAtTime(live && !S.offTrack && sp > 8 ? Math.min(0.1, Math.max(0, slip - 2.5) * 0.015) : 0, t, 0.05);
  SND.rumble.gain.setTargetAtTime(live && S.offTrack ? Math.min(0.4, sp / 50) : 0, t, 0.05);
}

