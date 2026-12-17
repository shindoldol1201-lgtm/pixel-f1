// =====================================================================
// Input
// =====================================================================
const keys = { left: false, right: false, gas: false, brake: false };
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake' };
addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.code === 'KeyM') setSound(!SND.on);
  if (e.code === 'KeyN') setMusic(!MUSIC.on);
  if (e.code === 'KeyP') setDot(DOTS[(DOTS.indexOf(dotPref) + 1) % DOTS.length], true);
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (game.mode === 'garage') {
    if (screen === 'car') {
      if (e.code === 'ArrowLeft') setTeam(teamIdx - 1, -1);
      if (e.code === 'ArrowRight') setTeam(teamIdx + 1, 1);
      if (e.code === 'Enter') carNext();
    } else if (screen === 'set' && e.code === 'Enter') startFromSettings();
    else if (screen === 'track') {
      if (e.code === 'ArrowLeft') trkGo(trkIdx - 1);
      if (e.code === 'ArrowRight') trkGo(trkIdx + 1);
      if (e.code === 'Enter') trkConfirm();
      if (e.code === 'Escape') show('set');
    }
    return;
  }
  if (e.code === 'KeyC') nextView();
  if (e.code === 'KeyE' || e.code === 'KeyQ') { manualShift(e.code === 'KeyE' ? 1 : -1); return; }
  if (game.mode === 'qresult' && e.code === 'Enter') { raceFromQuali(); return; }
  if (net.mode === 'off') {
    if (e.code === 'KeyR' || (game.mode === 'result' && e.code === 'Enter')) startSolo();
    if (e.code === 'KeyG' && game.race === 'ta') { ghostOn = !ghostOn; toast(ghostOn ? '고스트 ON' : '고스트 OFF', 900); }
    if (e.code === 'Escape') exitRace();
  } else if (e.code === 'Escape') exitRace();
});
// leave the race: solo back to the settings, host back to the lobby, guest out of the room
function exitRace() {
  if (game.mode === 'garage') return;
  if (net.mode === 'off') toGarage();
  else if (net.mode === 'host') hostToLobby();
  else leaveRoom('방에서 나왔어요');
}
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.querySelectorAll('.touch button').forEach((b) => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => { keys[k] = true; b.setPointerCapture(e.pointerId); e.preventDefault(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { keys[k] = false; });
});
const $ = (id) => document.getElementById(id);
// manual gearbox: E / Q or the + / − buttons (in automatic they switch to manual on the spot)
function manualShift(d) {
  if (!S.gb || (game.mode !== 'run' && game.mode !== 'countdown')) return;
  if (!gearManual) { setGearMode(true); toast('수동 변속으로 바꿨어요', 1000); }
  if (d < 0 && S.gb.g > 1 && S.vF > GEAR_TOP[S.gb.g - 1] * 1.02) { toast('속도가 너무 빨라요', 600); return; }
  shift(S.gb, d);
}
for (const [id, d] of [['gearUp', 1], ['gearDn', -1]]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); manualShift(d); });
function setGearMode(m) {
  gearManual = m; save('_gear', m ? '1' : '0');
  $('tG').hidden = !m;
  for (const b of $('gearPick').children) b.setAttribute('aria-pressed', +b.dataset.v === +m);
  $('gearMode').textContent = m ? 'MT' : 'AT';
}
// size of the touch buttons (phones and tablets)
const TSIZES = [0.8, 1, 1.2, 1.4];
let tSize = TSIZES.includes(+load('_tsz')) ? +load('_tsz') : 1;
function setTouchSize(v) {
  tSize = v; save('_tsz', v);
  document.documentElement.style.setProperty('--ts', v);
  for (const b of $('tszPick').children) b.setAttribute('aria-pressed', +b.dataset.v === v);
}
$('prevTeam').addEventListener('click', () => setTeam(teamIdx - 1, -1));
$('nextTeam').addEventListener('click', () => setTeam(teamIdx + 1, 1));
$('camBtn').addEventListener('click', () => nextView());
// phones have no ESC key: EXIT asks for a second tap so a stray touch never ends a race
let exitArmed = 0;
$('exitTouch').addEventListener('click', () => {
  const btn = $('exitTouch'), disarm = () => { btn.classList.remove('armed'); btn.textContent = 'EXIT'; };
  if (performance.now() - exitArmed < 2500) { exitArmed = 0; disarm(); exitRace(); return; }
  exitArmed = performance.now();
  btn.classList.add('armed'); btn.textContent = '다시 탭';
  toast(net.mode === 'client' ? '한 번 더 누르면 방에서 나가요' : '한 번 더 누르면 나가요', 2400);
  setTimeout(() => { if (performance.now() - exitArmed >= 2400) disarm(); }, 2500);
});
$('againBtn').addEventListener('click', () => (game.mode === 'qresult' ? raceFromQuali() : net.mode === 'host' ? hostStart() : startSolo()));
$('backBtn').addEventListener('click', () => (net.mode === 'off' ? toGarage() : net.mode === 'host' ? hostToLobby() : leaveRoom('방에서 나왔어요')));

// =====================================================================
// Camera views
// =====================================================================
const VIEWS = [
  { id: 'chase', name: '체이스 캠' },
  { id: 'close', name: '근접 캠' },
  { id: 'cockpit', name: '콕핏 캠' },
  { id: 'onboard', name: '온보드 캠 (T캠)' },
  { id: 'far', name: '원거리 캠' },
  { id: 'top', name: '탑뷰' },
];
let view = 0;
{ const v = +load('_view'); if (v >= 0 && v < VIEWS.length) view = v; }
function nextView() {
  view = (view + 1) % VIEWS.length;
  save('_view', view);
  camSnap = true;
  $('camBtn').textContent = 'CAM ' + (view + 1);
  toast(VIEWS[view].name, 800);
}

// =====================================================================
// Flow
// =====================================================================
const garageEl = $('garage');
const hudEls = ['hudL', 'mapBox', 'speed', 'pauseHint', 'camBtn'].map($);
const hudR = $('hudR'), deltaEl = $('delta'), sideHud = $('paintHud'), resultsEl = $('results'), toastEl = $('toast');
let toastTimer = 0;
function toast(html, ms = 2200) { toastEl.innerHTML = html; toastEl.style.display = 'block'; toastTimer = ms / 1000; }

function clearCars() {
  for (const c of cars) { if (c.mesh !== player) disposeCar(c.mesh); if (c.tag) { scene.remove(c.tag); c.tag.material.map.dispose(); c.tag.material.dispose(); } }
  cars = [];
}
function toGarage(scr = 'set') {
  game.mode = 'garage';
  quali = null; $('againBtn').textContent = 'AGAIN';
  clearCars();
  paintMesh.visible = false;
  Object.assign(S, newState(N - 6, 0));
  placeCarMesh(player, S);
  if (ghost) ghost.visible = false;
  garageEl.style.display = 'block';
  orbit.enabled = true;
  hudEls.forEach((el) => (el.style.visibility = 'hidden'));
  hudR.style.visibility = 'hidden';
  document.querySelectorAll('.touch').forEach((el) => (el.style.visibility = 'hidden'));
  deltaEl.style.display = 'none';
  sideHud.style.display = 'none';
  resultsEl.style.display = 'none';
  toastEl.style.display = 'none';
  lights.forEach((l) => l.material.color.set(0x3a1a1a));
  wxStart('clear');
  updateRecordLine();
  screen = scr; renderPanel();
}

// name label floating above a car (multiplayer)
function nameTag(text, color) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const x = cv.getContext('2d');
  x.font = '700 30px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const w = Math.min(248, x.measureText(text).width + 28);
  x.fillStyle = '#1a1220'; x.fillRect(128 - w / 2, 8, w, 48);
  x.fillStyle = hex(color); x.fillRect(128 - w / 2, 50, w, 6);
  x.fillStyle = '#fff8e8'; x.fillText(text, 128, 30);
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(4, 1, 1); sp.renderOrder = 10;
  scene.add(sp);
  return sp;
}

// slots: [{ kind: 'me' | 'ai' | 'remote', team, name, peer, auth }]
function beginRace(slots, race, goAt) {
  if (race !== 'ta') learnTrack();                 // the AI's practice laps (once per circuit)
  clearCars();
  game.race = race;
  game.finishers = []; game.finishT = -1; game.t = 0; game.res = null;
  const colors = assignColors(slots);
  painters = slots.map((sl, i) => ({ team: sl.team, rgb: rgbOf(colors[i]), color: colors[i], name: sl.name, me: sl.kind === 'me' }));
  mySlot = Math.max(0, slots.findIndex((sl) => sl.kind === 'me'));
  cars = slots.map((sl, i) => {
    const [k, lat] = race === 'ta' ? [N - 6, 0] : GRID[i];
    const s = sl.kind === 'me' ? Object.assign(S, newState(k, lat), { lapT: 0, samples: [], sampleT: 0, gb: newGearbox() })
            : sl.kind === 'ai' ? aiCar(newState(k, lat), aiLevel) : newState(k, lat);
    const mesh = sl.kind === 'me' ? player : makeCar(sl.team);
    placeCarMesh(mesh, s);
    const car = { kind: sl.kind, s, mesh, team: sl.team, name: sl.name, peer: sl.peer || null, auth: sl.kind === 'me' || (sl.kind === 'ai' && sl.auth !== false),
                  gone: false, net: null, skill: sl.skill || AI_LEVELS[aiLevel][1] + Math.random() * AI_LEVELS[aiLevel][2], brakeA: AI_LEVELS[aiLevel][3], targetLat: lat, think: 0, tag: null };
    if (net.mode !== 'off' && sl.kind !== 'ai') car.tag = nameTag(sl.kind === 'me' ? '나' : sl.name, colors[i]);
    return car;
  });
  wxStart(net.mode === 'client' && net.lastG && WX_TYPES.includes(net.lastG.wx) ? net.lastG.wx : pickWx());
  if (race === 'paint') resetPaint();
  paintMesh.visible = race === 'paint';
  if (ghost) ghost.visible = false;
  game.mode = 'countdown';
  game.countdown = 0;
  game.goAt = goAt;
  garageEl.style.display = 'none';
  orbit.enabled = false;
  resultsEl.style.display = 'none';
  hudEls.forEach((el) => (el.style.visibility = 'visible'));
  hudR.style.visibility = race === 'ta' ? 'visible' : 'hidden';
  const solo1 = race === 'ta' || race === 'quali';
  document.querySelectorAll('.touch').forEach((el) => (el.style.visibility = 'visible'));
  deltaEl.style.display = 'none';
  sideHud.style.display = solo1 ? 'none' : 'block';
  toastEl.style.display = 'none';
  $('lapLbl').textContent = race === 'quali' ? 'QUALI' : 'LAP';
  $('timeLbl').textContent = race === 'paint' ? 'MY PAINT' : 'TIME';
  $('lapNo').textContent = race === 'ta' ? '1' : race === 'quali' ? 'OUT' : `1/${LAPS}`;
  $('lapTime').textContent = race === 'paint' ? '0%' : fmt(0);
  $('last').textContent = '-:--.---';
  $('pauseHint').textContent = net.mode === 'host' ? 'C 시점 · ESC 대기실' : net.mode !== 'off' ? 'C 시점 · ESC 방 나가기' : race === 'ta' ? 'E/Q 기어 · C 시점 · R 재시작 · G 고스트 · ESC 메뉴' : 'E/Q 기어 · C 시점 · R 재시작 · ESC 메뉴';
  $('camBtn').textContent = 'CAM ' + (view + 1);
  updateSideHud();
  camSnap = true;
}
const startDelay = () => 5 * 0.7 + 0.4 + Math.random() * 0.6;
let quali = null;                                  // { race, ai: [slots], time, rows }
function startSolo() {
  if (net.mode !== 'off') return;
  const me = { kind: 'me', team: teamIdx, name: TEAMS[teamIdx].name };
  if (gameMode === 'ta') { beginRace([me], 'ta', startDelay()); return; }
  const ai = pickAiTeams([teamIdx], RACERS - 1).map((t) => ({ kind: 'ai', team: t, name: TEAMS[t].name, skill: AI_LEVELS[aiLevel][1] + Math.random() * AI_LEVELS[aiLevel][2] }));
  if (QUALI) {                                     // one flying lap first; the grid follows the times
    quali = { race: gameMode, ai, time: null, start: null };
    beginRace([me], 'quali', startDelay());
    toast('QUALIFYING<br>한 바퀴 타임으로 출발 순서를 정해요', 2600);
    return;
  }
  ai.sort((a, b) => b.skill - a.skill);            // no qualifying: the AI line up by pace, I start last
  beginRace([...ai, me], gameMode, startDelay());
}
// an AI's qualifying lap: drive it alone on an empty track with the real physics, off screen
// The AI learns the circuit: practice laps alone in the player's car. Where it ran wide it slows the corner before it,
// where it stayed clean it tries a little faster. The fastest clean lap's speeds are kept (computed once per circuit).
const AI_CACHE = (t) => `_ai5_${TRACKS[t].id}`;     // learned line per circuit, kept on this device
function learnTrack() {
  if (MUL_FOR === TRACK && MUL.length === N) return;
  try {                                             // learned before on this device
    const c = JSON.parse(load(AI_CACHE(TRACK)) || 'null');
    if (c && c.n === N) {
      computeLine(c.edge);
      const b = atob(c.m); MUL = new Float32Array(N);
      for (let i = 0; i < N; i++) MUL[i] = 0.7 + b.charCodeAt(i) / 255 * 1.5;
      MUL_FOR = TRACK; return;
    }
  } catch (e) {}
  let pick = null;
  computeLine(LEARN.edge);
  const r = learnLine();
  if (r.clean) pick = { edge: LEARN.edge, t: r.t, mul: MUL.slice() };
  if (pick) { computeLine(pick.edge); MUL = pick.mul; } else { computeLine(1.8); MUL = new Float32Array(N).fill(0.85); }
  MUL_FOR = TRACK;
  let bin = ''; for (let i = 0; i < N; i++) bin += String.fromCharCode(Math.max(0, Math.min(255, Math.round((MUL[i] - 0.7) / 1.5 * 255))));
  save(AI_CACHE(TRACK), JSON.stringify({ n: N, edge: pick ? pick.edge : 1.8, m: btoa(bin) }));
}
function learnLine() {
  MUL = new Float32Array(N).fill(1);
  const keep = cars, keepRace = game.race, dt = 1 / 60;
  game.race = 'race';
  let best = null, bestT = 1e9;
  // two passes: big steps to find the limit, then small ones from the best clean lap to polish it
  for (let it = 0; it < LEARN.it + LEARN.fine; it++) {
    const fine = it >= LEARN.it;
    if (it === LEARN.it && best) MUL = best.slice();
    const car = { s: newState(N - 6, 0), skill: 1, brakeA: LEARN.brake, targetLat: 0, think: 0 };
    cars = [car];
    const bad = new Uint8Array(N);
    let t = 0, start = null, grass = 0;
    for (let n = 0; n < 60 * 200; n++) {
      step(car.s, aiInput(car, 0, dt), dt, true);
      t += dt;
      if (start != null && (car.s.offTrack || car.saved || Math.abs(car.s.lat) > HALF_W + LEARN.kerb)) bad[car.s.idx] = 1;
      if (start != null && car.s.offTrack) grass++;
      const done = lapCheck(car.s);
      if (car.s.lap === 1 && start == null) start = t;
      if (done) break;
    }
    const lap = start == null ? 1e9 : t - start;
    const clean = grass === 0;   // touching the kerb is allowed, the grass is not
    if (clean && lap < bestT) { bestT = lap; best = MUL.slice(); }
    const slow = new Uint8Array(N);
    const back = fine ? 22 : 40;   // the fine pass only slows the braking zone right before the mistake
    for (let i = 0; i < N; i++) if (bad[i]) for (let o = -back; o <= 2; o++) slow[(i + o + N) % N] = 1;
    const up = fine ? LEARN.upFine : LEARN.up, down = fine ? 0.98 : 0.93;
    for (let i = 0; i < N; i++) MUL[i] = slow[i] ? Math.max(0.45, MUL[i] * down) : Math.min(2.2, MUL[i] * up);
  }
  if (best) MUL = best; else MUL.fill(0.85);
  cars = keep; game.race = keepRace;
  return { clean: !!best, t: bestT };
}
function simLap(sk) {
  learnTrack();
  const car = { s: aiCar(newState(N - 6, 0), aiLevel), skill: sk, brakeA: AI_LEVELS[aiLevel][3], targetLat: 0, think: 0 };
  const keep = cars, keepRace = game.race;
  cars = [car]; game.race = 'race';
  let t = 0, start = null;
  const dt = 1 / 60;
  for (let n = 0; n < 60 * 240; n++) {
    step(car.s, aiInput(car, 0, dt), dt, true);
    t += dt;
    const done = lapCheck(car.s);
    if (car.s.lap === 1 && start == null) start = t;
    if (done) break;
  }
  cars = keep; game.race = keepRace;
  return start == null ? 999 : t - start + (Math.random() - 0.3) * 0.4;   // small lap-to-lap spread
}
function finishQuali(myTime) {
  quali.time = myTime;
  if (quali.mp) {                                  // multiplayer: hand in the time and wait for the others
    game.mode = 'qwait';
    if (net.mode === 'host') { if (net.q) net.q.times.set('me', myTime); }
    else if (net.room) net.room.presence({ qt: r2(myTime), qe: net.seenEpoch }).catch(() => {});
    sfx.lap();
    showQualiWait();
    return;
  }
  const rows = [{ slot: { kind: 'me', team: teamIdx, name: TEAMS[teamIdx].name }, time: myTime, me: true },
                ...quali.ai.map((a) => ({ slot: a, time: simLap(a.skill) }))].sort((a, b) => a.time - b.time);
  quali.rows = rows;
  showQualiTable(rows.map((r) => ({ name: r.slot.name, team: r.slot.team, time: r.time, me: !!r.me })));
}
function showQualiWait(done, total) {
  if (net.mode === 'host' && net.q) { done = net.q.times.size; total = net.q.humans.length; }
  $('resTitle').textContent = 'QUALIFYING';
  $('resList').innerHTML = `<div class="prow big me"><span class="rk">·</span><i style="background:${hex(TEAMS[teamIdx].primary)}"></i>` +
    `<span class="pn">나 · ${esc(myName || TEAMS[teamIdx].name)}</span><span class="pb ghostbar"></span><span class="pp wide">${fmt(quali ? quali.time : null)}</span></div>` +
    `<p class="rnote">다른 선수의 퀄리파잉 랩을 기다리는 중…${Number.isInteger(done) && Number.isInteger(total) ? ` (${done}/${total} 완료)` : ''}</p>`;
  $('againBtn').hidden = true;
  $('backBtn').textContent = net.mode === 'host' ? '대기실로' : '방 나가기';
  $('resWait').hidden = true;
  resultsEl.style.display = 'grid';
}
// qualifying table in grid order: [{ name, team, time, me }]
function showQualiTable(rows) {
  game.mode = 'qresult';
  const pole = rows.length ? rows[0].time : null;
  $('resTitle').textContent = 'QUALIFYING';
  $('resList').innerHTML = rows.map((r, k) => `<div class="prow big${r.me ? ' me' : ''}"><span class="rk">${k + 1}</span>` +
    `<i style="background:${hex(TEAMS[r.team].primary)}"></i><span class="pn">${r.me ? '나 · ' : ''}${esc(r.name)}</span>` +
    `<span class="pb ghostbar"></span><span class="pp wide">${r.time == null ? '기록 없음' : k && pole != null ? '+' + (r.time - pole).toFixed(3) : fmt(r.time)}</span></div>`).join('') +
    `<p class="rnote">내 출발 위치: <b>P${rows.findIndex((r) => r.me) + 1}</b> · 이 순서대로 그리드에 서요</p>`;
  $('againBtn').textContent = 'RACE'; $('againBtn').hidden = net.mode === 'client';
  $('backBtn').textContent = net.mode === 'off' ? '설정으로' : net.mode === 'host' ? '대기실로' : '방 나가기';
  $('resWait').hidden = net.mode !== 'client';
  resultsEl.style.display = 'grid';
  sfx.lap();
}
function raceFromQuali() {
  if (net.mode === 'client') return;
  $('againBtn').textContent = 'AGAIN';
  if (net.mode === 'host') {
    const q = net.q; if (!q || !q.rows) return;
    quali = null;
    hostRace(q.rows.map((r) => r.slot));
    return;
  }
  const q = quali; if (!q || !q.rows) return;
  quali = null;
  beginRace(q.rows.map((r) => r.slot), q.race, startDelay());
}

// progress for standings: laps then distance
const progressOf = (c) => c.s.lap * N + c.s.idx;
function standings() {
  const order = game.finishers.slice();
  const rest = cars.map((_, i) => i).filter((i) => !order.includes(i))
    .sort((a, b) => (cars[a].gone - cars[b].gone) || progressOf(cars[b]) - progressOf(cars[a]));
  return order.concat(rest);
}

// authority (solo, or the host): finish order and the end of the race
function authorityTick(dt) {
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.s.done && !game.finishers.includes(i)) { game.finishers.push(i); if (game.finishT < 0) game.finishT = 0; }
  }
  if (!game.finishers.length) return;
  if (game.race !== 'race') { endRace(); return; }  // paint battle: over when the winner crosses the line
  // race: over when every car has crossed the line (or a long wait after the winner, for a stuck player)
  game.finishT += dt;
  if (cars.every((c) => c.gone || c.s.done) || game.finishT > FINISH_WAIT) endRace();
}
function computeResult() {
  const total = N * LANES;
  return { order: standings(), share: painters.map((_, i) => (counts[i] || 0) / total), ft: cars.map((c) => c.s.ft) };
}
function endRace() {
  if (game.mode === 'result') return;
  game.res = computeResult();
  showResult(game.res);
}
function showResult(res) {
  game.mode = 'result';
  const paint = game.race === 'paint';
  const rows = paint ? res.share.map((s, i) => ({ i, s })).sort((a, b) => b.s - a.s).map((r) => r.i) : res.order;
  const rank = rows.indexOf(mySlot) + 1;
  let note = '';
  if (paint) {
    const mine = res.share[mySlot] || 0;
    if (net.mode === 'off' && (paintBest == null || mine > paintBest)) { paintBest = mine; save('_paintbest' + TK, mine); note = ' · <b>내 최고 점유율 갱신!</b>'; }
  } else {
    const ft = res.ft[mySlot];
    if (net.mode === 'off' && ft != null && (raceBest == null || ft < raceBest)) { raceBest = ft; save('_racebest' + TK, ft); note = ' · <b>내 최고 기록 갱신!</b>'; }
  }
  $('resTitle').textContent = rank === 1 ? 'YOU WIN!' : `${rank}위`;
  sfx.finish(rank === 1);
  const top = Math.max(0.01, ...res.share);
  $('resList').innerHTML = rows.map((i, k) => {
    const p = painters[i], me = i === mySlot;
    const lap = Math.max(1, Math.min(cars[i] ? cars[i].s.lap : 1, LAPS));   // still running when the winner finished
    const val = paint ? `${Math.round(res.share[i] * 100)}%` : res.ft[i] != null ? fmt(res.ft[i]) : `${lap}/${LAPS}바퀴`;
    const bar = paint ? `<span class="pb"><b style="width:${(res.share[i] / top * 100).toFixed(1)}%;background:${hex(p.color)}"></b></span>` : '<span class="pb ghostbar"></span>';
    return `<div class="prow big${me ? ' me' : ''}"><span class="rk">${k + 1}</span><i style="background:${hex(p.color)}"></i>` +
      `<span class="pn">${me ? '나 · ' : ''}${esc(p.name)}</span>${bar}<span class="pp${paint ? '' : ' wide'}">${val}</span></div>`;
  }).join('') +
    (paint ? `<p class="rnote">완주 순서 · ${res.order.filter((i) => res.ft[i] != null).map((i, k) => `${k + 1}. ${esc(i === mySlot ? '나' : painters[i].name)}`).join('  ') || '없음'}</p>` +
             `<p class="rnote">칠해지지 않은 트랙 ${Math.round((1 - res.share.reduce((a, s) => a + s, 0)) * 100)}%${note}</p>`
           : `<p class="rnote">모든 차가 ${LAPS}바퀴를 마치면 경기가 끝나요${note}</p>`);
  $('againBtn').hidden = net.mode === 'client';
  $('backBtn').textContent = net.mode === 'off' ? '차고로' : net.mode === 'host' ? '대기실로' : '방 나가기';
  $('resWait').hidden = net.mode !== 'client';
  resultsEl.style.display = 'grid';
  sideHud.style.display = 'none';
}
// big grids: show the top 4 and my own row, so the list never covers the start lights
const MORE = '<div class="prow muted"><span class="pn wide">⋯</span></div>';
function shortList(rows, idOf) {
  if (rows.length <= 6) return rows;
  const me = rows.findIndex((r) => idOf(r) === mySlot), out = rows.slice(0, 4);
  if (me >= 4) { if (me > 4) out.push('…'); out.push(rows[me]); } else out.push('…');
  return out;
}
function updateSideHud() {
  if (game.race === 'ta' || game.race === 'quali' || !cars.length) return;
  const lapTxt = (c) => (c.gone ? 'OUT' : c.s.done ? 'FIN' : `L${Math.max(1, Math.min(c.s.lap, LAPS))}`);
  if (game.race === 'paint') {
    const total = N * LANES;
    const rows = painters.map((p, i) => ({ ...p, i, share: (counts[i] || 0) / total })).sort((a, b) => b.share - a.share);
    const top = Math.max(0.01, rows[0].share);
    sideHud.innerHTML = shortList(rows, (r) => r.i).map((r) => r === '…' ? MORE :
      `<div class="prow${r.i === mySlot ? ' me' : ''}"><i style="background:${hex(r.color)}"></i><span class="pn">${r.i === mySlot ? '나' : esc(r.name)}</span>` +
      `<span class="pl">${lapTxt(cars[r.i])}</span><span class="pb"><b style="width:${(r.share / top * 100).toFixed(1)}%;background:${hex(r.color)}"></b></span>` +
      `<span class="pp">${Math.round(r.share * 100)}%</span></div>`).join('') + (rows.length > 6 ? `<div class="prow muted"><span class="pn wide">${rows.length}대 중 ${rows.findIndex((r) => r.i === mySlot) + 1}위</span></div>` : '');
    $('lapTime').textContent = Math.round(((counts[mySlot] || 0) / total) * 100) + '%';
  } else {
    const order = standings();
    sideHud.innerHTML = shortList(order.map((i, k) => ({ i, k })), (r) => r.i).map((r) => {
      if (r === '…') return MORE;
      const { i, k } = r, p = painters[i];
      return `<div class="prow${i === mySlot ? ' me' : ''}"><span class="rk">P${k + 1}</span><i style="background:${hex(p.color)}"></i>` +
        `<span class="pn wide">${i === mySlot ? '나' : esc(p.name)}</span><span class="pl">${lapTxt(cars[i])}</span></div>`;
    }).join('');
  }
  $('lapNo').textContent = S.done ? 'FIN' : `${Math.max(1, Math.min(S.lap, LAPS))}/${LAPS}`;
}

