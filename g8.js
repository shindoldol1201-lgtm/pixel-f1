// =====================================================================
// Weather: sun, clouds, rain (wet track: less grip) and fog. In random mode it changes now and then mid-race.
// =====================================================================
const WX_TYPES = ['clear', 'cloud', 'rain', 'fog'];
const WX_LABEL = { clear: 'SUN', cloud: 'CLOUD', rain: 'RAIN', fog: 'FOG' };
const WX_TOAST = { clear: '☀ 날이 개고 있어요', cloud: '☁ 구름이 몰려와요', rain: '☔ 비가 와요!<br>노면이 미끄러워요', fog: '🌫 안개가 짙어져요' };
const WX_PREFS = [null, 'clear', 'rain', 'fog'];   // settings: random, sunny, rain, fog
let wxPref = [0, 1, 2, 3].includes(+load('_wx')) ? +load('_wx') : 0;
const WX = { type: 'clear', cloud: 0, rain: 0, fog: 0, wet: 0, next: 0 };
const wxTarget = (t) => ({ cloud: t === 'cloud' ? 1 : t === 'rain' ? 0.6 : 0, rain: t === 'rain' ? 1 : 0, fog: t === 'fog' ? 1 : 0 });
function wxRoll(not) {
  const pool = [['clear', 4], ['cloud', 2], ['rain', 2.5], ['fog', 1.5]].filter(([t]) => t !== not);
  let r = Math.random() * pool.reduce((a, b) => a + b[1], 0);
  for (const [t, w] of pool) if ((r -= w) <= 0) return t;
  return 'clear';
}
function pickWx() {
  const p = net.mode === 'client' ? null : WX_PREFS[shownWxPref()];
  return p || wxRoll();
}
function wxStart(t) {
  WX.type = t; Object.assign(WX, wxTarget(t)); WX.wet = WX.rain;
  WX.next = 30 + Math.random() * 45;
  wxApply(0);
}
function wxChange(t) {
  if (t === WX.type) return;
  WX.type = t;
  if (game.mode !== 'garage') toast(WX_TOAST[t], 2200);
}
// the rain itself: short falling streaks in a box that follows the camera
const RAIN_N = 900, RAIN_BOX = 70, RAIN_H = 36;
const rainPos = new Float32Array(RAIN_N * 6), rainSeed = new Float32Array(RAIN_N * 3);
for (let i = 0; i < RAIN_N; i++) { rainSeed[i * 3] = Math.random(); rainSeed[i * 3 + 1] = Math.random(); rainSeed[i * 3 + 2] = Math.random(); }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0xc4d0e4, transparent: true, opacity: 0, depthWrite: false });
const rainMesh = new THREE.LineSegments(rainGeo, rainMat); rainMesh.frustumCulled = false; rainMesh.visible = false; rainMesh.renderOrder = 5;
scene.add(rainMesh);
let rainT = 0;
const wxSky = new THREE.Color(), WX_GREY = new THREE.Color(0x7d8794), WX_MIST = new THREE.Color(0xc9ced6), WX_ROADWET = new THREE.Color(0xa8acb8), WHITE_C = new THREE.Color(0xffffff);
function wxApply(dt) {
  const tg = wxTarget(WX.type), k = Math.min(1, dt / 6);
  for (const f of ['cloud', 'rain', 'fog']) WX[f] += (tg[f] - WX[f]) * (dt ? k : 1);
  WX.wet += (WX.rain - WX.wet) * Math.min(1, dt / (WX.rain > WX.wet ? 10 : 35));
  if (!TH) return;
  const dim = Math.max(WX.rain, WX.cloud * 0.7, WX.fog * 0.5);
  wxSky.set(TH.sky).lerp(WX_GREY, Math.max(WX.rain * 0.75, WX.cloud * 0.5)).lerp(WX_MIST, WX.fog * 0.85);
  scene.background.copy(wxSky); scene.fog.color.copy(wxSky);
  const near = TH.fog[0] * (1 - 0.6 * WX.rain), far = TH.fog[1] * (1 - 0.45 * WX.rain);
  scene.fog.near = near + (12 - near) * WX.fog; scene.fog.far = far + (150 - far) * WX.fog;
  hemi.intensity = TH.hemi[2] * (1 - 0.3 * dim); sun.intensity = TH.sun * (1 - 0.6 * dim);
  if (roadMesh) roadMesh.material.color.copy(WHITE_C).lerp(WX_ROADWET, WX.wet);
  if (SND.rain) SND.rain.gain.setTargetAtTime(game.mode === 'garage' ? 0 : WX.rain * 0.09, SND.ctx.currentTime, 0.3);
  const wxEl = $('wxTxt'); if (wxEl && wxEl.textContent !== WX_LABEL[WX.type]) wxEl.textContent = WX_LABEL[WX.type];
}
function wxTick(dt) {
  if (game.mode === 'run' && net.mode !== 'client' && WX_PREFS[shownWxPref()] == null && (WX.next -= dt) <= 0) {
    WX.next = 35 + Math.random() * 55;
    wxChange(wxRoll(WX.type));
  }
  wxApply(dt);
  rainMesh.visible = WX.rain > 0.02 && game.mode !== 'garage';
  if (!rainMesh.visible) return;
  rainMat.opacity = 0.6 * WX.rain;
  rainT += dt;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, H = RAIN_H;
  for (let i = 0; i < RAIN_N; i++) {
    const a = rainSeed[i * 3], b = rainSeed[i * 3 + 1], c = rainSeed[i * 3 + 2];
    const wrap = (v, base) => base - RAIN_BOX / 2 + ((((v - base + RAIN_BOX / 2) % RAIN_BOX) + RAIN_BOX) % RAIN_BOX);
    const x = wrap(a * 997, cx), z = wrap(b * 997, cz);
    const y = cy + H / 2 - ((c * H + rainT * 30) % H);
    const o = i * 6;
    rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = z;
    rainPos[o + 3] = x + 0.15; rainPos[o + 4] = y - 1.3; rainPos[o + 5] = z;
  }
  rainGeo.attributes.position.needsUpdate = true;
}

// =====================================================================
// Camera, resize, loop
// =====================================================================
let camSnap = true;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
// Phones have far fewer CSS pixels than a desktop, so 4 px dots would leave only ~100 rows on a landscape phone.
// Shrink the dot on small screens so the picture keeps about the same pixel density as a desktop at PIXEL.
// dot size: 0 = automatic (by screen size), otherwise screen pixels per game pixel (1 = sharpest, 6 = chunkiest)
const DOTS = [0, 1, 2, 3, 4, 6];
let dotPref = DOTS.includes(+load('_dot')) ? +load('_dot') : 0;
function setDot(v, say) {
  dotPref = v; save('_dot', v);
  for (const b of $('dotPick').children) b.setAttribute('aria-pressed', +b.dataset.v === v);
  resize();
  if (say) toast(v ? `도트 크기 ${v}` : '도트 크기 자동', 800);
}
function dotSize() {
  if (dotPref) return dotPref;
  const m = Math.min(innerWidth, innerHeight);
  return m >= 600 ? PIXEL : m >= 450 ? Math.min(PIXEL, 3) : Math.min(PIXEL, 2);
}
function resize() {
  const px = dotSize();
  renderer.setSize(Math.max(1, Math.floor(innerWidth / px)), Math.max(1, Math.floor(innerHeight / px)), false);
  outlineMat.uniforms.thickness.value = 0.035;
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? Math.min(85, 50 / camera.aspect * 0.9) : 50;
  camera.updateProjectionMatrix();
  showCam.aspect = camera.aspect;
  showCam.fov = showCam.aspect < 1.2 ? Math.min(80, 35 * 1.2 / showCam.aspect) : 35;
  showCam.updateProjectionMatrix();
}
addEventListener('resize', resize);
for (const b of $('dotPick').children) b.addEventListener('click', () => setDot(+b.dataset.v));
setDot(dotPref);
resize();

function updateCamera(dt) {
  updateCamera0(dt);
  const gy = terrainAt(camera.position.x, camera.position.z) + 0.8;
  if (camera.position.y < gy && VIEWS[view].id !== 'cockpit' && VIEWS[view].id !== 'onboard') camera.position.y = gy;
}
function updateCamera0(dt) {
  const fx = Math.cos(S.h), fz = -Math.sin(S.h);
  const speed = Math.hypot(S.vx, S.vz);
  const v = VIEWS[view].id;
  const near = v === 'cockpit' ? 0.02 : v === 'onboard' ? 0.05 : 1;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  camera.up.copy(UP);
  if (player && player.userData.helmet) { player.userData.helmet.visible = v !== 'cockpit'; player.userData.pillar.visible = v !== 'cockpit'; }
  if (v === 'cockpit') {
    // driver's eye inside the halo: low, close to the road, with a little vibration at speed
    const shake = Math.sin(performance.now() * 0.06) * 0.006 * Math.min(1, speed / 60);
    camera.position.set(S.x + fx * 0.18, S.y + 0.98 + shake, S.z + fz * 0.18);
    camera.lookAt(S.x + fx * 40, S.y + 0.55 + S.slope * 40, S.z + fz * 40);
    camSnap = true;
    return;
  }
  if (v === 'close') {
    tmp.set(S.x - fx * (5.2 - speed * 0.012), S.y + 1.9, S.z - fz * (5.2 - speed * 0.012));
    if (camSnap) { camPos.copy(tmp); camSnap = false; }
    camPos.lerp(tmp, 1 - Math.exp(-dt * 8));
    camera.position.copy(camPos);
    camLook.set(S.x + fx * 5, S.y + 0.9 + S.slope * 5, S.z + fz * 5);
    camera.lookAt(camLook);
    return;
  }
  if (v === 'onboard') {
    camera.position.set(S.x - fx * 0.35, S.y + 1.5, S.z - fz * 0.35);
    camera.lookAt(S.x + fx * 30, S.y + 0.2 + S.slope * 30, S.z + fz * 30);
    camSnap = true;
    return;
  }
  if (v === 'top') {
    tmp.set(S.x + fx * 8, S.y + 62, S.z + fz * 8);
    if (camSnap) { camPos.copy(tmp); camSnap = false; }
    camPos.lerp(tmp, 1 - Math.exp(-dt * 5));
    camera.position.copy(camPos);
    camera.up.set(fx, 0, fz);
    camera.lookAt(camPos.x, S.y, camPos.z);
    return;
  }
  const far = v === 'far';
  const back = far ? 15 - speed * 0.02 : 8.6 - speed * 0.02;
  const up = far ? 6.5 : 2.8;
  tmp.set(S.x - fx * back, S.y + up, S.z - fz * back);
  if (camSnap) { camPos.copy(tmp); camSnap = false; }
  camPos.lerp(tmp, 1 - Math.exp(-dt * 6));
  camera.position.copy(camPos);
  camLook.set(S.x + fx * (far ? 9 : 6), S.y + (far ? 0.4 : 1.1) + S.slope * (far ? 9 : 6), S.z + fz * (far ? 9 : 6));
  camera.lookAt(camLook);
}

function spinWheels(mesh, c, dt) {
  for (const w of mesh.userData.wheels) w.rotation.z -= (c.vF * dt) / 0.36;
  for (const f of mesh.userData.front) f.rotation.y = c.steer * 0.35;
}

const lapTimeEl = $('lapTime'), kmhEl = $('kmh'), startLightsEl = $('startLights'), gearEl = $('gearTxt');
const clock = new THREE.Clock();
let frame = 0, hudT = 0;
const NO_INPUT = { steer: 0, gas: false, brake: false };
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 1 / 30);
  frame++;
  netTick();
  soundTick();
  wxTick(dt);

  if (game.mode === 'garage') {
    startLightsEl.hidden = true;
    if (autoResume > 0 && (autoResume -= dt) <= 0) orbit.autoRotate = true;
    if (slide) {
      slide.t = Math.min(1, slide.t + dt / 0.7);
      const t = slide.t, k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      tmp.set(1, 0, 0).applyQuaternion(showCam.quaternion); tmp.y = 0; tmp.normalize();
      slide.from.position.copy(tmp).multiplyScalar(-slide.dir * 12 * k);
      slide.to.position.copy(tmp).multiplyScalar(slide.dir * 12 * (1 - k));
      for (const w of [...slide.from.userData.wheels, ...slide.to.userData.wheels]) w.rotation.z -= dt * 20;
      if (slide.t >= 1) { slide.from.visible = false; slide.from.position.set(0, 0, 0); slide.to.position.set(0, 0, 0); slide = null; }
    }
    orbit.update();
    renderer.render(showroom, showCam);
    return;
  }

  if (game.mode === 'countdown') {
    game.countdown += dt;
    const lit = Math.min(5, Math.floor(game.countdown / 0.7));
    if (lit > (game.lit || 0)) sfx.light();
    game.lit = lit;
    lights.forEach((l, i) => l.material.color.set(i < lit ? 0xff2a2a : 0x3a1a1a));
    [...startLightsEl.children].forEach((el, i) => el.classList.toggle('on', i < lit));
    if (game.countdown >= game.goAt) {
      lights.forEach((l) => l.material.color.set(0x3a1a1a));
      game.mode = 'run'; S.lap = 0; S.lapT = 0;
      toast('GO!', 700); sfx.go(); game.lit = 0;
    }
  }
  startLightsEl.hidden = game.mode !== 'countdown';   // on-screen copy of the start gantry lights
  const active = game.mode === 'run';
  if (active) game.t += dt;
  const race = game.race;
  const authority = net.mode !== 'client';

  // driving: my car, AI cars where this view is the authority, everyone else from the network
  let vF = 0;
  cars.forEach((c, i) => {
    if (c.gone) { c.mesh.visible = false; if (c.tag) c.tag.visible = false; return; }
    if (c.kind === 'me') {
      S.surface = surfaceUnder(S, i);
      vF = step(S, { steer: (keys.left ? 1 : 0) - (keys.right ? 1 : 0), gas: keys.gas, brake: keys.brake }, dt, active);
    } else if (c.kind === 'ai' && c.auth) {
      c.s.surface = surfaceUnder(c.s, i);
      step(c.s, active ? aiInput(c, i, dt) : NO_INPUT, dt, active);
    } else {
      followNet(c, dt);
    }
  });
  if (cars.length > 1) { const hit = collide(cars.filter((c) => !c.gone).map((c) => c.s)); if (hit > 4) sfx.crash(Math.min(1, hit / 25)); }
  if (active && race === 'quali' && quali) {
    const was = S.lap, lapDone = lapCheck(S);
    if (was === 0 && S.lap === 1) { quali.start = game.t; $('lapNo').textContent = 'TIME'; toast('타임 측정 시작!', 900); }
    if (lapDone) finishQuali(game.t - quali.start);
  }
  if (active && race !== 'ta' && race !== 'quali') {
    cars.forEach((c, i) => {
      if (c.gone) return;
      if (c.kind === 'me' || (c.kind === 'ai' && c.auth)) lapTick(c.s, c.kind === 'me');
      if (race === 'paint' && !c.s.done) paintAt(c.s, i);
    });
    if (authority) authorityTick(dt);
  }
  if (paintDirty) { paintTex.needsUpdate = true; paintDirty = false; }
  if (race === 'ta' && active) taTiming(dt);

  cars.forEach((c) => {
    if (c.gone) return;
    placeCarMesh(c.mesh, c.s);
    spinWheels(c.mesh, c.s, dt);
    if (c.tag) { c.tag.visible = c.kind !== 'me'; c.tag.position.set(c.s.x, c.s.y + 2.6, c.s.z); }
  });

  // ghost replay (time attack)
  let gpos = null;
  if (ghost) {
    const show = race === 'ta' && ghostOn && active && S.lap >= 1;
    ghost.visible = show;
    if (show) {
      const t = Math.min(S.lapT, rec.time);
      gpos = ghostAt(t);
      ghostS.x = gpos[0]; ghostS.z = gpos[1]; ghostS.h = gpos[2]; track(ghostS);
      placeCarMesh(ghost, ghostS);
      for (const w of ghost.userData.wheels) w.rotation.z -= dt * 40;
      const d = S.lapT - ghostTimeAtProg(lapProg());
      if (S.lapT > 1) {
        deltaEl.style.display = 'block';
        deltaEl.textContent = (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(2);
        deltaEl.className = 'hud px ' + (d > 0 ? 'bad' : 'good');
      }
    }
  }

  updateCamera(dt);
  sun.position.set(S.x + SUN_OFF.x, S.y + SUN_OFF.y, S.z + SUN_OFF.z);
  sun.target.position.set(S.x, S.y, S.z);

  // HUD
  kmhEl.textContent = Math.round(Math.max(0, vF) * 3.6);
  if (S.gb) { const gt = String(S.gb.g); if (gearEl.textContent !== gt) gearEl.textContent = gt; gearEl.classList.toggle('lim', S.gb.rpm >= 0.97); }
  if (race === 'ta') lapTimeEl.textContent = fmt(active && S.lap >= 1 ? S.lapT : 0);
  else {
    if (race === 'race') lapTimeEl.textContent = fmt(S.done ? S.ft : game.t);
    if (race === 'quali') lapTimeEl.textContent = fmt(quali && quali.start != null ? game.t - quali.start : 0);
    hudT -= dt;
    if (hudT <= 0 && game.mode !== 'result') { hudT = 0.2; updateSideHud(); }
  }
  if (frame % 12 === 0 || frame < 3) drawMapBase();
  if (frame % 2 === 0) drawMap(gpos && gpos[0], gpos && gpos[1]);
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.style.display = 'none'; }

  renderer.render(scene, camera);
});

// boot
Object.assign(S, newState(N - 6, 0));
setTeam(teamIdx);
setMode(gameMode);
refreshGhost();
toGarage('title');
drawMapBase();
window.__game = { S, keys, get C() { return C; }, get T() { return T; }, get N() { return N; }, get Y() { return Y; }, get TRACK() { return TRACK; },
                  TRACKS, game, net, ground: (x, z) => terrainAt(x, z), get BRIDGE() { return BRIDGE; }, simLap, cars: () => cars, counts: () => counts, setMode, nextView, applyTrack, setTrack, show, WX, wxChange, wxStart, setGearMode, openTrackPicker, aiInput, step, newState, aiCar, AI_TUNE, learnTrack, LEARN, get MUL() { return MUL; }, get AI_LEVELS() { return AI_LEVELS; }, get RL() { return RL; } }; // for debugging
