// =====================================================================
// Lights
// =====================================================================
const hemi = new THREE.HemisphereLight(0xfff4e0, 0x5a6a50, 0.8);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
sun.shadow.bias = -0.002;
scene.add(sun, sun.target);
const SUN_OFF = new THREE.Vector3(18, 34, 14);
buildWorld(TRACK);

// =====================================================================
// Cars
// =====================================================================
const ghostMat = new THREE.MeshToonMaterial({ color: 0x9fe8ff, gradientMap, transparent: true, opacity: 0.42, depthWrite: false });
function makeCar(teamIdx, ghost = false) {
  const g = buildCar(TEAMS[teamIdx]);
  const front = [];
  for (const w of g.userData.wheels) if (w.parent.position.x > 0) front.push(w.parent);
  g.userData.front = front;
  if (ghost) g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === outlineMat) { o.visible = false; return; }
    o.material = ghostMat; o.castShadow = false; o.receiveShadow = false;
  });
  scene.add(g);
  return g;
}
function disposeCar(g) {
  if (!g) return;
  scene.remove(g);
  const shared = new Set([...Object.values(M), ghostMat]);   // materials reused by every car: never dispose these
  const mats = new Set();
  g.traverse((o) => { if (o.isMesh && o.material !== outlineMat) { o.geometry.dispose(); if (!shared.has(o.material)) mats.add(o.material); } });
  mats.forEach((m) => m.dispose());
  for (let i = outlines.length - 1; i >= 0; i--) { let p = outlines[i]; while (p && p !== g) p = p.parent; if (p === g) outlines.splice(i, 1); }
}

// =====================================================================
// Showroom (team select) — same look as the 3D viewer: cream backdrop, round plinth, orbit with the mouse
// =====================================================================
const showroom = new THREE.Scene();
const showCam = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
showCam.position.set(6.5, 3.2, 7.5);
const orbit = new OrbitControls(showCam, canvas);
orbit.target.set(0, 0.05, 0);                    // aim a little low so the car sits above the bottom controls
orbit.enableDamping = true; orbit.dampingFactor = 0.08;
orbit.minDistance = 3.5; orbit.maxDistance = 18;
orbit.maxPolarAngle = Math.PI * 0.49;
orbit.enablePan = false;
orbit.autoRotate = true; orbit.autoRotateSpeed = 1.2;
let autoResume = 0;
orbit.addEventListener('start', () => { orbit.autoRotate = false; autoResume = 0; });
orbit.addEventListener('end', () => { autoResume = 4; });     // resume spinning a few seconds after letting go
{
  const plinth = new THREE.Mesh(new THREE.CircleGeometry(5.5, 48), M.ground);
  plinth.rotation.x = -Math.PI / 2; plinth.receiveShadow = true; showroom.add(plinth);
  const rim = new THREE.Mesh(new THREE.RingGeometry(5.5, 5.8, 48), new THREE.MeshBasicMaterial({ color: 0x140e16 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.001; showroom.add(rim);
  showroom.add(new THREE.HemisphereLight(0xfff4e0, 0x6a5a70, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(4, 8, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  key.shadow.bias = -0.002; showroom.add(key);
}
function applyShowBg() {
  const dark = document.documentElement.dataset.theme === 'dark' ||
    (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  showroom.background = new THREE.Color(dark ? 0x1b1726 : 0xf6efdc);
}
applyShowBg();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyShowBg);
const showCars = TEAMS.map((t) => { const g = buildCar(t); g.visible = false; showroom.add(g); return g; });
let slide = null; // { from, to, dir, t }

// =====================================================================
// State & storage
// =====================================================================
const STORE = 'pixelf1_timeattack_v2';          // v2: wider track, so v1 lap records are not comparable
const load = (k) => { try { return localStorage.getItem(STORE + k); } catch (e) { return null; } };
const save = (k, v) => { try { localStorage.setItem(STORE + k, v); } catch (e) {} };
let rec = null; // time attack best lap: { time, team, samples: [[x, z, h, prog], ...] }
let TK = '', paintBest = null, raceBest = null;   // records are kept per circuit: best lap, best paint share (0..1), best race time
function loadRecords() {
  TK = `_r_${TRACKS[TRACK].id}`;
  try { rec = JSON.parse(load(TK) || 'null'); } catch (e) { rec = null; }
  paintBest = load('_paintbest' + TK) != null ? +load('_paintbest' + TK) : null;
  raceBest = load('_racebest' + TK) != null ? +load('_racebest' + TK) : null;
}
loadRecords();
let teamIdx = 0;
{ const t = +load('_team'); if (t >= 0 && t < TEAMS.length) teamIdx = t; }
// AI difficulty: [label, base skill, random spread, braking it dares (m/s²), engine power, tyre grip].
// Every AI drives the same car as the player (power and grip 1). Skill is how close it drives to the corner speeds
// it learned in practice (1 = the fastest clean lap it found); braking is how late it dares to brake.
const AI_LEVELS = [['쉬움', 0.74, 0.03, 28, 1, 1], ['보통', 0.84, 0.02, 36, 1, 1], ['어려움', 0.91, 0.015, 42, 1, 1],
                   ['프로', 0.955, 0.01, 48, 1, 1], ['마스터', 0.985, 0.005, 50, 1, 1], ['레전드', 1.0, 0, 52, 1, 1]];
const AI_GAP = [6, 5.5, 5, 4, 3.5, 3];            // following distance per level (track samples, ~2 m each): the best stay close
const aiCar = (s, lv) => Object.assign(s, { pw: AI_LEVELS[lv][4], gr: AI_LEVELS[lv][5] });
const AI_TUNE = { look: 7, lookV: 0.12, lag: 0.14, ff: 0.5, kh: 3, cl: 0, save: 1, wide: 3, edgeS: 0.5 };
// steering: pursuit look-ahead (samples, plus per m/s), steering lag, racing-line feed-forward and pursuit gain;
// save: brake when it needs more than full lock while pushed `wide` m to the outside within `edgeS` m of the edge
let aiLevel = 1;
{ const l = +load('_ai'); if (load('_ai') != null && l >= 0 && l < AI_LEVELS.length) aiLevel = l; }
let gameMode = ['ta', 'race', 'paint'].includes(load('_mode')) ? load('_mode') : 'ta';
let ghostOn = true;

let player = null, ghost = null;
const LAP_OPTS = [1, 3, 5, 7], RACER_OPTS = [2, 4, 6, 8, 10];
let LAPS = LAP_OPTS.includes(+load('_laps')) ? +load('_laps') : 3;              // race and paint battle length
let RACERS = RACER_OPTS.includes(+load('_racers')) ? +load('_racers') : 4;      // cars on the grid, me included
const FINISH_WAIT = 90;                            // race: after the winner, wait at most this long for everyone else
let QUALI = load('_quali') === '1';                // solo: a one-lap qualifying session sets the grid (off = start last)
const MAX_CARS = 10;
const game = { mode: 'garage', race: 'ta', countdown: 0, goAt: 0, t: 0, finishT: -1, finishers: [], res: null };

// physical state of one car
function newState(k, lat) {
  const s = { x: C[k].x + NR[k].x * lat, z: C[k].z + NR[k].z * lat, h: Math.atan2(-T[k].z, T[k].x),
              vx: 0, vz: 0, vF: 0, steer: 0, idx: k, prevIdx: k, lat, offTrack: false, surface: 0,
              lap: 0, cps: 0, done: false, ft: null, y: 0, slope: 0, pitch: 0, roll: 0 };
  ground(s);
  return s;
}
// the car this viewer drives (+ time attack lap timing fields)
const S = Object.assign(newState(N - 6, 0), { lapT: 0, last: null, samples: [], sampleT: 0, gb: null });
let GRID = [];
function makeGrid() { GRID = Array.from({ length: MAX_CARS }, (_, i) => [N - 6 - 8 * (i >> 1), i % 2 ? 3.5 : -3.5]); }   // two by two, 16 m apart
makeGrid();
const ghostS = newState(N - 6, 0);                 // where the ghost car is (for its height on the road)

// cars in the current race: { kind: 'me' | 'ai' | 'remote', s, mesh, team, name, peer, auth, gone, net, tag, ... }
let cars = [];
let mySlot = 0;

const fmt = (t) => {
  if (t == null || !isFinite(t)) return '-:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
};
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const dotsEl = document.getElementById('dots');
TEAMS.forEach((t, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', t.name);
  b.addEventListener('click', () => setTeam(i, i > teamIdx ? 1 : -1));
  dotsEl.appendChild(b);
});
function setTeam(i, dir = 0) {
  const prev = teamIdx;
  teamIdx = (i + TEAMS.length) % TEAMS.length;
  save('_team', teamIdx);
  disposeCar(player);
  player = makeCar(teamIdx);
  placeCarMesh(player, S);
  const t = TEAMS[teamIdx];
  document.getElementById('tName').textContent = `${teamIdx + 1} / ${TEAMS.length} · ${t.name}`;
  document.getElementById('tSub').textContent = '도색 · ' + t.sub;
  document.getElementById('tDesc').textContent = '형태 · ' + t.desc;
  document.getElementById('tSw').innerHTML = [t.primary, t.secondary, t.accent, t.helmet]
    .map((c) => `<i style="background:${hex(c)}"></i>`).join('');
  [...dotsEl.children].forEach((b, k) => b.setAttribute('aria-current', k === teamIdx));
  if (slide) { slide.from.visible = false; slide.from.position.set(0, 0, 0); slide.to.position.set(0, 0, 0); slide = null; }
  if (dir && prev !== teamIdx) {
    slide = { from: showCars[prev], to: showCars[teamIdx], dir, t: 0 };
    slide.to.visible = true;
  } else {
    showCars.forEach((c, k) => { c.visible = k === teamIdx; c.position.set(0, 0, 0); });
  }
  updateRecordLine();
  if (net.room) net.room.presence({ team: teamIdx }).catch(() => {});
  if (screen === 'set') renderLobby();
}
function setMode(m) {
  if (net.mode === 'client') return;
  if (net.mode === 'host') { if (m === 'ta') return; net.raceMode = m; publishLobby(); }
  else { gameMode = m; save('_mode', m); }
  renderOpts();
  updateRecordLine();
}
function refreshGhost() {
  disposeCar(ghost); ghost = null;
  if (rec && rec.samples && rec.samples.length > 2) { ghost = makeCar(rec.team ?? 0, true); ghost.visible = false; }
}
function updateRecordLine() {
  const el = document.getElementById('recLine');
  const b = (s) => `<b class="px" style="font-size:11px">${s}</b>`;
  if (gameMode === 'paint') {
    el.innerHTML = `<b>페인트 배틀</b> · ${LAPS}바퀴 동안 AI ${RACERS - 1}대(${AI_LEVELS[aiLevel][0]})와 트랙 칠하기<br>내 색 위 = 가속, 상대 색 위 = 감속 · ` +
      (paintBest != null ? `최고 ${b(Math.round(paintBest * 100) + '%')}` : '기록 없음');
  } else if (gameMode === 'race') {
    el.innerHTML = `<b>레이스</b> · AI ${RACERS - 1}대(${AI_LEVELS[aiLevel][0]})와 ${LAPS}바퀴 순위 경쟁 · ${QUALI ? '퀄리파잉 후 출발' : '맨 뒤에서 출발'}<br>` +
      (raceBest != null ? `최고 완주 기록 ${b(fmt(raceBest))}` : '기록 없음');
  } else {
    el.innerHTML = rec
      ? `<b>타임 어택</b> · 최고 기록 ${b(fmt(rec.time))} · ${esc(TEAMS[rec.team ?? 0].name)}`
      : '<b>타임 어택</b> · 아직 기록이 없어요. 첫 기록을 세워 보세요!';
  }
  document.getElementById('best').textContent = fmt(rec && rec.time);
}

