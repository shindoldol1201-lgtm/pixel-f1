// =====================================================================
// Physics (arcade)
// =====================================================================
const VMAX = 100, VMAX_GRASS = 22;          // m/s: engine limit of the acceleration curve (drag holds the real top speed at ~300 km/h)
const DRAG = 0.00062;                        // air drag (per m): with the engine curve this tops out at 83.3 m/s = 300 km/h
// 8-speed gearbox: each gear runs out of revs at gearTop(g); too high a gear for the speed bogs the engine down
const GEARS = 8, VTOP = 83.4;
const GEAR_TOP = [0, ...Array.from({ length: GEARS }, (_, i) => VTOP * 1.035 * Math.pow((i + 1) / GEARS, 0.72))];
function newGearbox() { return { g: 1, cut: 0, rpm: 0 }; }
let gearManual = load('_gear') === '1';             // false = automatic
function gearDrive(gb, v) {                       // share of engine pull that reaches the wheels in this gear at this speed
  const top = GEAR_TOP[gb.g];
  gb.rpm = Math.max(0, v) / top;
  if (gb.cut > 0 || gb.rpm >= 1) return 0;        // mid-shift, or on the rev limiter
  if (gb.g === 1) return 1;
  return Math.min(1, 0.25 + 0.75 * Math.max(0, v) / (0.85 * GEAR_TOP[gb.g - 1]));
}
function shift(gb, d) {
  const g = gb.g + d;
  if (g < 1 || g > GEARS) return false;
  gb.g = g; gb.cut = 0.05;
  return true;
}
function autoShift(gb, v) {
  if (gb.g < GEARS && v > GEAR_TOP[gb.g] * 0.97) shift(gb, 1);
  else if (gb.g > 1 && v < GEAR_TOP[gb.g - 1] * 0.8) shift(gb, -1);
}
const STEER_A = 1.6, STEER_B = 1.08;        // yaw rate at full lock = STEER_A - STEER_B * speed / VMAX (rad/s): little grip at top speed
function nearestIdx(x, z, from, wide) {
  let best = from, bd = 1e18;
  const R = wide ? 40 : 14;                       // a car moves < 2 samples a frame: a narrow window cannot jump across the grass
  for (let o = -R; o <= R; o++) {
    const k = (from + o + N) % N;
    const dx = C[k].x - x, dz = C[k].z - z, d = dx * dx + dz * dz;
    if (d < bd) { bd = d; best = k; }
  }
  if (!wide && bd > 30 * 30) return nearestIdx(x, z, from, true);   // lost (network snap): search wider
  const lat = (x - C[best].x) * NR[best].x + (z - C[best].z) * NR[best].z;
  return [best, Math.sqrt(bd), lat];
}
function track(c) {                                // refresh where a car is on the track
  const [k, dist, lat] = nearestIdx(c.x, c.z, c.idx);
  c.prevIdx = c.idx; c.idx = k; c.lat = lat;
  c.offTrack = dist > HALF_W + 1.4;
  ground(c);
  return dist;
}
// height of the road under a car, and how the car sits on it (pitch up a hill, roll on a banked corner)
function ground(c) {
  const k = c.idx, lat = c.lat;
  const along = (c.x - C[k].x) * T[k].x + (c.z - C[k].z) * T[k].z;
  const fx = Math.cos(c.h), fz = -Math.sin(c.h);
  if (Math.abs(lat) > HALF_W + 9 && !BRIDGE[k]) {  // out on the grass beyond the verge: follow the ground
    c.y = terrainAt(c.x, c.z);
    c.slope = (terrainAt(c.x + fx, c.z + fz) - terrainAt(c.x - fx, c.z - fz)) / 2;
    c.pitch = Math.atan(c.slope);
    c.roll = -Math.atan((terrainAt(c.x - fz, c.z + fx) - terrainAt(c.x + fz, c.z - fx)) / 2);
    return;
  }
  c.y = surfY(k, lat) + along * GR[k];
  const fT = fx * T[k].x + fz * T[k].z, fN = fx * NR[k].x + fz * NR[k].z;
  const bk = Math.abs(lat) < SURF_W ? BK[k] : 0;
  c.slope = GR[k] * fT + bk * fN;                  // rise per metre straight ahead
  c.pitch = Math.atan(c.slope);
  c.roll = -Math.atan(-GR[k] * fN + bk * fT);      // rise per metre to the car's right
}

// one car, one tick. inp = { steer: -1..1 (left +), gas, brake }
function step(c, inp, dt, active) {
  const fx = Math.cos(c.h), fz = -Math.sin(c.h);
  const rx = -fz, rz = fx;
  let vF = c.vx * fx + c.vz * fz;
  let vL = c.vx * rx + c.vz * rz;
  c.slip = vL;                                     // sideways speed (tyre squeal)
  const dist = track(c);

  c.steer += (inp.steer - c.steer) * Math.min(1, dt * 7);
  const gas = active && inp.gas, brake = active && inp.brake;
  const boost = c.surface === 1 ? 1.12 : c.surface === -1 ? 0.82 : 1;   // paint battle: own colour fast, rival colour slow
  const pw = c.pw || 1, gr = c.gr || 1;            // AI levels: stronger engine / stickier tyres
  const vmax = c.offTrack ? VMAX_GRASS : VMAX * boost * pw;
  let acc = 0, drive = 1;
  if (c.gb) {                                     // the player's gearbox (AI cars shift perfectly)
    const gb = c.gb;
    if (gb.cut > 0) gb.cut -= dt;
    if (!gearManual && active) autoShift(gb, vF);
    drive = gearDrive(gb, vF);
    if (gb.rpm >= 1 && vF > 2) acc -= 3 + (gb.rpm - 1) * 30;   // over-revving: engine braking
  }
  const wet = WX.wet;                             // 0 dry .. 1 soaked: less grip to brake, accelerate and turn
  const grass = c.offTrack;                        // off the track: wheelspin, weak brakes, little grip
  if (gas) acc += 33 * boost * pw * Math.max(0, 1 - vF / vmax) * drive * (vF < 25 ? 1 - 0.18 * wet : 1) * (grass ? 0.55 : 1);
  if (brake) acc -= vF > 0.5 ? 52 * (grass ? 0.4 : gr) * (1 - 0.22 * wet) : 12;
  acc -= DRAG * vF * Math.abs(vF) + (c.offTrack ? 13 : 1.2) * Math.sign(vF) * Math.min(1, Math.abs(vF));
  if (vF > vmax) acc -= (vF - vmax) * 2.5;
  if (active) acc -= 9.8 * Math.max(-0.35, Math.min(0.35, c.slope || 0));   // uphill slows, downhill speeds up
  vF += acc * dt;
  if (!active) vF *= Math.exp(-dt * 3);
  if (brake && vF < 0) vF = Math.max(vF, -8);

  const sp = Math.abs(vF);
  const bank = c.offTrack ? 0 : Math.abs(BK[c.idx]);   // a banked corner holds the car: more grip
  const yawRate = c.steer * Math.min(1, sp / 7) * (STEER_A - STEER_B * Math.min(1, sp / VMAX)) * Math.sign(vF || 1) * (1 + 1.2 * bank) * (1 - 0.14 * wet) * (c.offTrack ? 0.5 : gr);
  c.h += yawRate * dt;
  vL *= Math.exp(-(c.offTrack ? 0.9 : 5.5 * gr * (1 + bank) * (1 - 0.35 * wet)) * dt);   // the car slides wide when pushed
  const nfx = Math.cos(c.h), nfz = -Math.sin(c.h), nrx = -nfz, nrz = nfx;
  c.vx = nfx * vF + nrx * vL; c.vz = nfz * vF + nrz * vL;
  c.x += c.vx * dt; c.z += c.vz * dt;
  if (!BRIDGE[c.idx]) {                            // tyre wall: bounce back, lose speed
    const k = c.idx, lat = (c.x - C[k].x) * NR[k].x + (c.z - C[k].z) * NR[k].z, side = Math.sign(lat), lim = side > 0 ? WALL_R[k] : WALL_L[k];
    if (Math.abs(lat) > lim) {
      const over = Math.abs(lat) - lim;
      c.x -= NR[k].x * side * over; c.z -= NR[k].z * side * over;
      const vn = c.vx * NR[k].x + c.vz * NR[k].z;
      if (vn * side > 0) {
        c.vx -= NR[k].x * vn * 1.35; c.vz -= NR[k].z * vn * 1.35; c.vx *= 0.85; c.vz *= 0.85; vF *= 0.85;
        if (c === S && Math.abs(vn) > 3) sfx.crash(Math.min(1, Math.abs(vn) / 20));
      }
    }
  }
  if (BRIDGE[c.idx] && Math.abs(c.lat) > HALF_W + 0.9) {   // bridge parapet: bounce back onto the deck
    const k = c.idx, side = Math.sign(c.lat), over = Math.abs(c.lat) - (HALF_W + 0.9);
    c.x -= NR[k].x * side * over; c.z -= NR[k].z * side * over;
    const vn = c.vx * NR[k].x + c.vz * NR[k].z;
    if (vn * side > 0) { c.vx -= NR[k].x * vn * 1.3; c.vz -= NR[k].z * vn * 1.3; vF *= 0.9; }
  }
  c.vF = vF;
  if (dist > 60) {                                 // wandered off into the woods: put back on track
    const k = c.idx;
    c.x = C[k].x; c.z = C[k].z; c.h = Math.atan2(-T[k].z, T[k].x); c.vx = c.vz = 0;
    if (c === S) toast('코스로 복귀', 1000);
  }
  return vF;
}

// car-to-car contact: each car is 3 circles along its length
function collide(list) {
  let hit = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if ((b.x - a.x) ** 2 + (b.z - a.z) ** 2 > 64) continue;
    for (const oa of [-1.8, 0, 1.8]) for (const ob of [-1.8, 0, 1.8]) {
      const ax = a.x + Math.cos(a.h) * oa, az = a.z - Math.sin(a.h) * oa;
      const bx = b.x + Math.cos(b.h) * ob, bz = b.z - Math.sin(b.h) * ob;
      let dx = bx - ax, dz = bz - az;
      const d = Math.hypot(dx, dz), R2 = 1.9;
      if (d >= R2 || d < 1e-4) continue;
      dx /= d; dz /= d;
      const push = (R2 - d) / 2;
      a.x -= dx * push; a.z -= dz * push; b.x += dx * push; b.z += dz * push;
      const rv = (b.vx - a.vx) * dx + (b.vz - a.vz) * dz;
      if (rv < 0) { a.vx += dx * rv * 0.6; a.vz += dz * rv * 0.6; b.vx -= dx * rv * 0.6; b.vz -= dz * rv * 0.6; if (a === S || b === S) hit = Math.max(hit, -rv); }
    }
  }
  return hit;
}

// race / paint lap counting; returns true when a lap is completed
function lapCheck(c) {
  if (c.idx > N * 0.3 && c.idx < N * 0.4) c.cps |= 1;
  if (c.idx > N * 0.6 && c.idx < N * 0.7) c.cps |= 2;
  if (!(c.prevIdx > N * 0.9 && c.idx < N * 0.1)) return false;
  const ok = c.lap === 0 || c.cps === 3;           // first crossing starts lap 1; later ones need both checkpoints
  c.cps = 0;
  if (ok) c.lap++;
  return ok && c.lap > 1;
}
function lapTick(c, isMe) {
  if (c.done) return;
  if (!lapCheck(c)) return;
  if (c.lap > LAPS) {
    c.done = true; c.ft = game.t;
    if (isMe) toast(game.race === 'race' ? `FINISH! P${game.finishers.length + 1}<br>${fmt(game.t)}<br>다른 차를 기다리는 중` : `FINISH!<br>${fmt(game.t)}`, 3200);
  } else if (isMe) {
    sfx.lap();
    toast(c.lap === LAPS ? 'FINAL LAP' : `LAP ${c.lap}/${LAPS}`, 1200);
  }
}

// time attack lap timing
function taTiming(dt) {
  const crossed = S.prevIdx > N * 0.9 && S.idx < N * 0.1;
  if (S.idx > N * 0.3 && S.idx < N * 0.4) S.cps |= 1;
  if (S.idx > N * 0.6 && S.idx < N * 0.7) S.cps |= 2;
  S.lapT += dt;
  S.sampleT += dt;
  if (S.sampleT >= 0.05) { S.sampleT = 0; S.samples.push([+S.x.toFixed(2), +S.z.toFixed(2), +S.h.toFixed(3), lapProg()]); }
  if (crossed) {
    if (S.cps === 3 || S.lap === 0) onLap(S.lap > 0 ? S.lapT : null);
    else { S.lapT = 0; S.samples = []; }
    S.cps = 0;
  }
}
function lapProg() { return (S.idx >= N - 10 && S.lapT < 3 ? 0 : S.idx) * (TRACK_LEN / N); }
function onLap(time) {
  if (time != null) {
    S.last = time;
    $('last').textContent = fmt(time);
    const isBest = !rec || time < rec.time;
    if (isBest) {
      S.samples.push([+S.x.toFixed(2), +S.z.toFixed(2), +S.h.toFixed(3), TRACK_LEN]);
      rec = { time, team: teamIdx, samples: S.samples };
      save(TK, JSON.stringify(rec));
      $('best').textContent = fmt(time);
      refreshGhost();
      toast(`LAP ${S.lap}<br>${fmt(time)}<br><span class="gold">NEW BEST!</span>`); sfx.best();
    } else {
      toast(`LAP ${S.lap}<br>${fmt(time)}<br>+${(time - rec.time).toFixed(3)}`); sfx.lap();
    }
  }
  S.lap += 1; S.lapT = 0; S.samples = []; S.sampleT = 0;
  S.samples.push([+S.x.toFixed(2), +S.z.toFixed(2), +S.h.toFixed(3), 0]);
  $('lapNo').textContent = S.lap;
}
function ghostAt(t) {
  const s = rec.samples, i = Math.min(s.length - 2, Math.floor(t / 0.05));
  if (i < 0) return s[0];
  const a = s[i], b = s[i + 1], u = Math.min(1, t / 0.05 - i);
  let dh = b[2] - a[2]; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + dh * u];
}
function ghostTimeAtProg(p) {
  const s = rec.samples;
  let lo = 0, hi = s.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (s[m][3] < p) lo = m + 1; else hi = m; }
  if (lo === 0) return 0;
  const a = s[lo - 1], b = s[lo], u = (p - a[3]) / Math.max(1e-6, b[3] - a[3]);
  return (lo - 1 + Math.max(0, Math.min(1, u))) * 0.05;
}
function placeCarMesh(g, s) { g.position.set(s.x, s.y || 0, s.z); g.rotation.set(s.roll || 0, s.h, s.pitch || 0, 'YZX'); }

// =====================================================================
// Multiplayer (room capability). The host runs the race: AI cars, finish order, the paint grid of record and
// results; every player drives their own car locally and shares it through presence.
// =====================================================================
const net = { api: null, kind: '', mode: 'off', room: null, code: '', myPeer: null, order: [], epoch: 0, seenEpoch: -1,
              pubAt: 0, chunk: 0, lastCk: '', hostSeenAt: 0, lastG: null, unsub: null, raceMode: 'race', q: null };
let myName = (load('_name') || '').slice(0, 10);
let screen = 'title';                              // garage menus: 'title' | 'mp' | 'car' | 'set'
let carFromSet = false;                            // the car screen was opened from the settings (so it goes back there)
const NAME_JUNK = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u206f\\ufeff]', 'g');  // control + invisible characters
const cleanName = (s) => String(s || '').replace(NAME_JUNK, '').trim().slice(0, 10);
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const CK_ROWS = 40;
let CK_COUNT = Math.ceil(N / CK_ROWS);
const QUALI_WAIT = 150;                            // multiplayer qualifying: seconds to wait for everyone's lap
const r2 = (v) => Math.round(v * 100) / 100;
const carMsg = (c) => ({ x: r2(c.x), z: r2(c.z), h: r2(c.h), v: r2(c.vF), st: r2(c.steer), lap: c.lap, done: c.done, ft: c.ft == null ? null : r2(c.ft) });
const validTeam = (t) => (Number.isInteger(t) && t >= 0 && t < TEAMS.length ? t : 0);

// P2P transport for the standalone website (no login): a star around the host over WebRTC data channels,
// brokered by the PeerJS signalling service. It offers the same small surface the game uses from the
// claude.ai room: presence(patch), peers(), onPeers(fn), leave().
const PEER_PREFIX = 'pixelf1-v1-';
function p2pJoin(name, opts) {
  return new Promise((resolve, reject) => {
    const PeerCls = window.Peer;
    if (!PeerCls) return reject({ code: 'no_p2p' });
    const host = !!(opts && opts.host);
    const hostId = PEER_PREFIX + name;
    let peer;
    try { peer = host ? new PeerCls(hostId, { debug: 0 }) : new PeerCls({ debug: 0 }); } catch (e) { return reject({ code: 'no_p2p' }); }
    let mine = Object.freeze({}), snap = null, done = false, left = false, stage = 'signal', tries = 0;
    const others = new Map(), conns = new Map(), subs = new Set();
    const changed = () => { snap = null; for (const f of subs) { try { f({}); } catch (e) {} } };
    const room = {
      name,
      presence: async (patch) => {
        const next = Object.assign({}, mine);
        for (const k in patch) { if (patch[k] === null) delete next[k]; else next[k] = patch[k]; }
        mine = Object.freeze(next); snap = null;
        const msg = { t: 'p', p: mine };
        for (const c of conns.values()) if (c.open) { try { c.send(msg); } catch (e) {} }
      },
      peers: () => snap || (snap = [Object.freeze({ peer: peer.id || hostId, presence: mine, sameTab: true, isMe: true }), ...others.values()]),
      onPeers: (f) => { subs.add(f); return () => subs.delete(f); },
      leave: async () => { left = true; subs.clear(); try { peer.destroy(); } catch (e) {} },
    };
    const finish = (ok, err) => { if (done) return; done = true; clearTimeout(timer); if (ok) resolve(room); else { left = true; try { peer.destroy(); } catch (e) {} reject(err); } };
    const attach = (c) => {
      c.on('open', () => {
        conns.set(c.peer, c); stage = 'open';
        if (Object.keys(mine).length) { try { c.send({ t: 'p', p: mine }); } catch (e) {} }
        if (!host) finish(true);
      });
      c.on('data', (m) => {
        if (!m || m.t !== 'p' || typeof m.p !== 'object' || m.p === null || Array.isArray(m.p)) return;
        others.set(c.peer, Object.freeze({ peer: c.peer, presence: Object.freeze(m.p), sameTab: false, isMe: false }));
        changed();
      });
      c.on('close', () => { conns.delete(c.peer); others.delete(c.peer); changed(); });
      c.on('error', () => {});
    };
    const tryConnect = () => { stage = 'connecting'; attach(peer.connect(hostId, { serialization: 'json', reliable: true })); };
    const timer = setTimeout(() => finish(false, { code: host || stage === 'signal' ? 'server_unreachable' : 'connect_failed' }), host ? 15000 : 25000);
    peer.on('open', () => { if (host) finish(true); else tryConnect(); });
    if (host) peer.on('connection', (c) => { if (conns.size >= 11) { try { c.close(); } catch (e) {} return; } attach(c); });
    peer.on('error', (e) => {
      const t = e && e.type;
      if (!host && t === 'peer-unavailable' && !done) {
        // the signalling server may not list the host yet: keep trying for a few seconds before giving up
        if (tries++ === 0) setTimeout(() => { if (!done) finish(false, { code: 'not_found' }); }, 7000);
        setTimeout(() => { if (!done && !peer.destroyed) tryConnect(); }, 2000);
        return;
      }
      if (done) return;
      finish(false, { code: t === 'unavailable-id' ? 'code_taken' : ['network', 'server-error', 'socket-error', 'socket-closed'].includes(t) ? 'server_unreachable' : t || 'error' });
    });
    // keep the host listed on the signalling server after sleep or a Wi-Fi switch
    const revive = () => { if (!left && !peer.destroyed && peer.disconnected) { try { peer.reconnect(); } catch (e) {} } };
    peer.on('disconnected', () => setTimeout(revive, 1000));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) revive(); });
    setInterval(revive, 5000);
  });
}

(async () => {
  const framed = !!(window.claude && window.claude.use);
  if (framed) { try { net.api = await window.claude.use('room'); } catch (e) { net.api = null; } if (net.api) net.kind = 'room'; }
  if (!net.api && !framed && window.Peer) { net.api = { join: p2pJoin }; net.kind = 'p2p'; }
  renderPanel();
})();

// ---------- circuit: switching rebuilds the world in place (records are kept per circuit) ----------
function applyTrack(i) {
  if (!(i >= 0 && i < TRACKS.length) || (i === TRACK && N)) return;
  clearCars();
  buildWorld(i);
  loadRecords(); makeGrid(); initPaint(); CK_COUNT = Math.ceil(N / CK_ROWS);
  Object.assign(S, newState(N - 6, 0), { lapT: 0, samples: [], sampleT: 0 });
  Object.assign(ghostS, newState(N - 6, 0));
  placeCarMesh(player, S);
  refreshGhost(); computeMapBounds(); drawMapBase(); updateRecordLine();
  renderTrackList();
}
function setTrack(i) {
  if (net.mode === 'client') return;
  applyTrack((i + TRACKS.length) % TRACKS.length);
  publishLobby();
}
const flag = (t) => `linear-gradient(${hex(t.th.sky)} 50%, ${hex(t.th.ground)} 50%)`;
function renderTrackList() {
  const tr = TRACKS[TRACK];
  $('trackName').textContent = `R${TRACK + 1} ${tr.name}`;
  $('trackSub').textContent = `${(TRACK_LEN / 1000).toFixed(2)}km · 고저차 ${Math.round(Math.max(...Y) - Math.min(...Y))}m · ${tr.sub}`;
  const lock = net.mode === 'client';
  $('trackOpen').disabled = lock;
  if ($('tpvMap').dataset.k !== String(TRACK)) { $('tpvMap').dataset.k = TRACK; drawTrackMap($('tpvMap'), TRACK); }
}
// ---------- circuit maps (drawn from the same path data as the 3D track) ----------
const trackGeo = [];                               // per circuit: { pts: [[x, z]], len, rise }
function geoOf(i) {
  if (trackGeo[i]) return trackGeo[i];
  const t = TRACKS[i];
  const cv = new THREE.CatmullRomCurve3(decodePath(t.path).map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const pts = cv.getSpacedPoints(360).map((p) => [p.x, p.z]);
  const hs = t.elev.map((e) => e[1]);
  return (trackGeo[i] = { pts, len: cv.getLength(), rise: Math.max(...hs) - Math.min(...hs) });
}
function drawTrackMap(cv, i) {
  const t = TRACKS[i], { pts } = geoOf(i), x = cv.getContext('2d'), W = cv.width, H = cv.height;
  x.imageSmoothingEnabled = false;
  x.fillStyle = hex(t.th.ground); x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,248,232,0.35)'; x.fillRect(0, 0, W, H);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [px, pz] of pts) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
  const pad = Math.round(Math.min(W, H) * 0.1), sc = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (z1 - z0));
  const ox = (W - (x1 - x0) * sc) / 2, oz = (H - (z1 - z0) * sc) / 2;
  const P = ([px, pz]) => [Math.round(ox + (px - x0) * sc), Math.round(oz + (pz - z0) * sc)];
  const lw = Math.max(3, Math.round(W / 60));
  x.lineJoin = x.lineCap = 'round';
  x.beginPath(); pts.forEach((p, k) => { const [a, b] = P(p); k ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath();
  x.strokeStyle = '#1a1220'; x.lineWidth = lw + 4; x.stroke();
  x.strokeStyle = '#e8e4dc'; x.lineWidth = lw; x.stroke();
  // start line and the direction of travel
  const [sx, sz] = P(pts[0]), [ax, az] = P(pts[6]);
  const dx = ax - sx, dz = az - sz, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl, s2 = lw + 3;
  x.fillStyle = '#d6141c';
  x.beginPath(); x.moveTo(ax + ux * s2 * 1.4, az + uz * s2 * 1.4); x.lineTo(ax - uz * s2, az + ux * s2); x.lineTo(ax + uz * s2, az - ux * s2); x.closePath(); x.fill();
  x.fillStyle = '#1a1220'; x.fillRect(sx - s2 / 2 - 1, sz - s2 / 2 - 1, s2 + 2, s2 + 2);
  x.fillStyle = '#fff'; x.fillRect(sx - s2 / 2, sz - s2 / 2, s2 / 2, s2 / 2); x.fillRect(sx, sz, s2 / 2, s2 / 2);
}
// full-screen picker: one card per circuit, swipe (or arrows) sideways
let trkIdx = 0, trkBuilt = false;
function buildTrackCards() {
  if (trkBuilt) return;
  trkBuilt = true;
  $('trkStrip').innerHTML = TRACKS.map((t, i) => `<div class="tcard" data-i="${i}"><div class="tchead"><span class="rn px">R${i + 1}</span><b>${esc(t.name)}</b></div>` +
    `<canvas width="240" height="150"></canvas><p class="sub">${esc(t.sub)}</p><p class="meta"></p></div>`).join('');
  $('trkStrip').querySelectorAll('.tcard').forEach((el) => drawTrackMap(el.querySelector('canvas'), +el.dataset.i));
}
function trackMeta(i) {
  const g = geoOf(i);
  let best = '';
  try { const r = JSON.parse(load(`_r_${TRACKS[i].id}`) || 'null'); if (r && r.time) best = ` · 내 기록 ${fmt(r.time)}`; } catch (e) {}
  return `${(g.len / 1000).toFixed(2)}km · 고저차 ${Math.round(g.rise)}m${best}`;
}
function openTrackPicker() {
  if (net.mode === 'client') return;
  buildTrackCards();
  $('trkStrip').querySelectorAll('.tcard').forEach((el) => { const i = +el.dataset.i; el.classList.toggle('cur', i === TRACK); el.querySelector('.meta').textContent = trackMeta(i); });
  show('track');
  trkIdx = TRACK;
  requestAnimationFrame(() => { trkGo(TRACK, false); });
}
const trkStep = () => { const st = $('trkStrip'), c = st.firstElementChild; return c ? c.offsetWidth + 16 : st.clientWidth; };
function trkGo(i, smooth = true) {
  trkIdx = Math.max(0, Math.min(TRACKS.length - 1, i));
  $('trkStrip').scrollTo({ left: trkIdx * trkStep(), behavior: smooth ? 'smooth' : 'auto' });
  trkLabel();
}
function trkLabel() { $('trkCount').textContent = `${trkIdx + 1}/${TRACKS.length}`; }
$('trkStrip').addEventListener('scroll', () => { const i = Math.round($('trkStrip').scrollLeft / trkStep()); if (i !== trkIdx && i >= 0 && i < TRACKS.length) { trkIdx = i; trkLabel(); } }, { passive: true });
$('trkPrev').addEventListener('click', () => trkGo(trkIdx - 1));
$('trkNext').addEventListener('click', () => trkGo(trkIdx + 1));
$('trackOpen').addEventListener('click', () => openTrackPicker());
$('trkBack').addEventListener('click', () => show('set'));
function trkConfirm() { const i = trkIdx; show('set'); if (i !== TRACK) setTimeout(() => setTrack(i), 30); }
$('trkOk').addEventListener('click', () => trkConfirm());
$('trkStrip').addEventListener('click', (e) => { const c = e.target.closest('.tcard'); if (c && +c.dataset.i === trkIdx) trkConfirm(); });
// race settings: AI difficulty, laps, racers, qualifying (in multiplayer the host's choice applies)
const OPTS = {
  ai:     { ids: ['aiPick'],    g: 'lv', get: () => aiLevel, set: (v) => { aiLevel = v; save('_ai', v); } },
  laps:   { ids: ['lapPick'],   g: 'lp', get: () => LAPS,    set: (v) => { LAPS = v; save('_laps', v); } },
  racers: { ids: ['racerPick'], g: 'rc', get: () => RACERS,  set: (v) => { RACERS = v; save('_racers', v); } },
  quali:  { ids: ['qualiPick'], g: 'qq', get: () => +QUALI,  set: (v) => { QUALI = !!v; save('_quali', v); } },
  wx:     { ids: ['wxPick'],    g: 'wp', get: () => wxPref,  set: (v) => { wxPref = v; save('_wx', v); } },
};
function shownWxPref() { return shownOpt(OPTS.wx); }
function shownOpt(o) { const g = net.mode === 'client' ? net.lastG : null; return g && Number.isInteger(g[o.g]) ? g[o.g] : o.get(); }
function shownMode() {
  if (net.mode === 'off') return gameMode;
  if (net.mode === 'host') return net.raceMode;
  const g = net.lastG; return g && g.mode === 'paint' ? 'paint' : 'race';
}
function renderOpts() {
  for (const k in OPTS) {
    const o = OPTS[k], v = shownOpt(o);
    for (const id of o.ids) for (const b of $(id).children) { b.setAttribute('aria-pressed', +b.dataset.v === v); b.disabled = net.mode === 'client'; }
  }
  const m = shownMode();
  for (const b of $('modePick').children) {
    b.setAttribute('aria-pressed', b.dataset.m === m);
    b.hidden = net.mode !== 'off' && b.dataset.m === 'ta';
    b.disabled = net.mode === 'client';
  }
  const ta = m === 'ta';
  for (const id of ['aiPick', 'lapPick', 'racerPick', 'qualiPick']) $(id).parentElement.hidden = ta;
}
for (const k in OPTS) for (const id of OPTS[k].ids) for (const b of $(id).children)
  b.addEventListener('click', () => { if (net.mode === 'client') return; OPTS[k].set(+b.dataset.v); renderOpts(); updateRecordLine(); publishLobby(); if (screen === 'set') renderLobby(); });
for (const b of $('modePick').children) b.addEventListener('click', () => setMode(b.dataset.m));
for (const b of $('gearPick').children) b.addEventListener('click', () => setGearMode(b.dataset.v === '1'));
for (const b of $('tszPick').children) b.addEventListener('click', () => setTouchSize(+b.dataset.v));
setGearMode(gearManual); setTouchSize(tSize);

// ---------- screens ----------
function show(s) { screen = s; renderPanel(); }
function renderPanel() {
  for (const [id, v] of [['scrTitle', 'title'], ['scrMp', 'mp'], ['scrCar', 'car'], ['scrSet', 'set'], ['scrTrack', 'track']]) $(id).hidden = screen !== v;
  if (screen === 'mp') {
    $('mpName').value = $('mpName').value || myName;
    const ok = !!net.api;
    $('mpHost').disabled = !ok; $('mpJoin').disabled = !ok;
    if (!$('mpNote').dataset.msg) $('mpNote').textContent = net.kind === 'p2p' ? '로그인 없이 연결해요. 방장이 방을 만들고 4자리 코드를 알려 주면, 나머지는 같은 주소에서 코드로 들어와요. 빈자리는 AI가 채워요.'
      : ok ? '방장이 방을 만들고 4자리 코드를 알려 주면, 나머지는 같은 페이지에서 코드로 들어와요. 빈자리는 AI가 채워요.'
      : window.claude ? '이 화면에서 멀티플레이를 하려면 claude.ai 로그인이 필요해요. 개인 플레이는 언제든 할 수 있어요.'
      : '멀티플레이 연결 기능을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.';
    $('mpNote').dataset.msg = '';
  }
  if (screen === 'car') {
    $('carRoom').hidden = net.mode === 'off';
    $('carRoom').textContent = `ROOM ${net.code}`;
    $('carNext').textContent = carFromSet ? '이 차로 변경 ✓' : '이 차로 결정 ▶';
  }
  if (screen === 'set') renderLobby();
}
function mpNote(msg) { $('mpNote').textContent = msg; $('mpNote').dataset.msg = '1'; }
$('goSolo').addEventListener('click', () => { carFromSet = false; show('car'); });
$('goMulti').addEventListener('click', () => show('mp'));
$('mpBack').addEventListener('click', () => show('title'));
$('carBack').addEventListener('click', () => {
  if (carFromSet) show('set');
  else if (net.mode !== 'off') leaveRoom();
  else show('title');
});
$('carNext').addEventListener('click', () => carNext());
function carNext() { carFromSet = true; show('set'); }
$('setCar').addEventListener('click', () => { carFromSet = true; show('car'); });
$('setBack').addEventListener('click', () => { if (net.mode !== 'off') leaveRoom(); else show('title'); });
$('mpName').addEventListener('input', () => { myName = cleanName($('mpName').value); save('_name', myName); });
$('mpCode').addEventListener('input', () => { $('mpCode').value = $('mpCode').value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
$('mpHost').addEventListener('click', () => hostRoom());
$('mpJoin').addEventListener('click', () => joinRoom($('mpCode').value));
$('mpCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom($('mpCode').value); });
$('startBtn').addEventListener('click', () => startFromSettings());
function startFromSettings() { if (net.mode === 'host') hostStart(); else if (net.mode === 'off') startSolo(); }
$('lbCopy').addEventListener('click', () => {
  const done = () => { $('lbCopy').textContent = '복사됨'; setTimeout(() => ($('lbCopy').textContent = '코드 복사'), 1500); };
  try { navigator.clipboard.writeText(net.code).then(done, () => {}); } catch (e) {}
});

async function openRoom(code, host) {
  net.room = await net.api.join('f1-' + code.toLowerCase(), host ? { host: true } : undefined);
  net.code = code;
  net.unsub = net.room.onPeers(() => { if (screen === 'set' && game.mode === 'garage') renderLobby(); });
}
async function hostRoom() {
  if (!net.api) return;
  myName = cleanName($('mpName').value) || '방장'; save('_name', myName);
  mpNote('방을 여는 중…');
  let err = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += CODE_CHARS[(Math.random() * CODE_CHARS.length) | 0];
    try { await openRoom(code, true); err = null; break; } catch (e) { err = e; if (!(e && e.code === 'code_taken')) break; }
  }
  if (err) { mpNote('방을 열지 못했어요. 인터넷 연결을 확인하고 잠시 뒤 다시 눌러 주세요.'); return; }
  net.mode = 'host'; net.order = []; net.epoch = 0; net.q = null;
  if (gameMode !== 'ta') net.raceMode = gameMode;
  publishLobby();
  carFromSet = false; show('car');
}
async function joinRoom(code) {
  if (!net.api) return;
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 4) { mpNote('방 코드 4글자를 입력해 주세요.'); return; }
  myName = cleanName($('mpName').value) || '플레이어'; save('_name', myName);
  mpNote('방을 찾는 중…');
  try { await openRoom(code, false); } catch (e) {
    const why = e && e.code;
    mpNote(why === 'not_found' ? `${code} 방을 찾지 못했어요. 코드가 맞는지, 방장이 같은 주소에서 방을 열어 두었는지 확인해 주세요.`
      : why === 'connect_failed' ? '방은 찾았지만 방장과 연결하지 못했어요. 학교·회사 와이파이처럼 연결을 막는 곳일 수 있어요. 한쪽이 휴대폰 데이터로 바꿔서 다시 해 보세요.'
      : why === 'server_unreachable' ? '연결 서버에 닿지 못했어요. 인터넷 연결을 확인하고 잠시 뒤 다시 해 주세요.'
      : '들어가지 못했어요. 잠시 뒤 다시 해 주세요.');
    return;
  }
  net.mode = 'client'; net.seenEpoch = -1; net.hostSeenAt = performance.now(); net.lastG = null;
  net.room.presence({ role: 'player', name: myName, team: teamIdx }).catch(() => {});
  carFromSet = false; show('car');
  setTimeout(() => { if (net.mode === 'client' && !hostPeer()) leaveRoom(`${code} 방을 찾지 못했어요. 코드를 확인해 주세요.`); }, 6000);
}
function leaveRoom(msg) {
  const r = net.room;
  if (net.unsub) net.unsub();
  net.room = null; net.mode = 'off'; net.unsub = null; net.lastG = null; net.q = null; quali = null;
  if (r) r.leave().catch(() => {});
  toGarage(msg ? 'mp' : 'title');
  if (msg) mpNote(msg);
}
function peersNow() {
  const ps = net.room ? net.room.peers() : [];
  const me = ps.find((p) => p.sameTab);
  if (me) net.myPeer = me.peer;
  return ps;
}
function hostPeer() { return peersNow().find((p) => !p.sameTab && p.presence && p.presence.role === 'host'); }
// people in the room, host first, then players in the order they arrived
function roomPlayers() {
  const ps = peersNow();
  for (const p of ps) if (!p.sameTab && p.presence && p.presence.role === 'player' && !net.order.includes(p.peer)) net.order.push(p.peer);
  const byPeer = new Map(ps.map((p) => [p.peer, p]));
  net.order = net.order.filter((pe) => { const p = byPeer.get(pe); return p && p.presence && p.presence.role === 'player'; });
  const out = [];
  if (net.mode === 'host') out.push({ peer: net.myPeer, name: myName, team: teamIdx, me: true, host: true });
  else { const h = hostPeer(); if (h) out.push({ peer: h.peer, name: cleanName(h.presence.name) || '방장', team: validTeam(h.presence.team), host: true }); }
  const players = net.mode === 'host' ? net.order.map((pe) => byPeer.get(pe)) : ps.filter((p) => p.presence && p.presence.role === 'player');
  for (const p of players) out.push({ peer: p.peer, name: p.sameTab ? myName : cleanName(p.presence.name) || '플레이어', team: p.sameTab ? teamIdx : validTeam(p.presence.team), me: p.sameTab });
  return out;
}
// the settings screen: solo race setup, or the room's lobby
function renderLobby() {
  const inRoom = net.mode !== 'off';
  $('roomBox').hidden = !inRoom;
  $('setTitle').textContent = inRoom ? (net.mode === 'host' ? 'LOBBY · HOST' : 'LOBBY') : 'RACE SETUP';
  $('setBack').textContent = inRoom ? '◀ 방 나가기' : '◀ 처음으로';
  const t = TEAMS[teamIdx];
  $('myCarSw').style.background = `linear-gradient(90deg, ${hex(t.primary)} 60%, ${hex(t.accent)} 60%)`;
  $('myCarName').textContent = `${t.name}${inRoom ? ` · ${myName}` : ''}`;
  $('startBtn').hidden = net.mode === 'client';
  $('lbWait').hidden = net.mode !== 'client';
  $('recLine').hidden = inRoom;
  if (inRoom) {
    $('lbCode').textContent = net.code || '----';
    let list;
    if (net.mode === 'host') list = roomPlayers();
    else {
      const g = net.lastG, lob = g && Array.isArray(g.lob) ? g.lob : [];
      list = lob.slice(0, 12).map((r) => ({ name: cleanName(r[0]) || '플레이어', team: validTeam(r[1]), host: !!r[2], me: r[3] === net.myPeer }));
    }
    $('lbList').innerHTML = list.map((p, i) =>
      `<div class="prow"><i style="background:${hex(TEAMS[p.team].primary)}"></i><span class="pn wide">${esc(p.name)}${p.me ? ' (나)' : ''} · ${esc(TEAMS[p.team].name)}</span>` +
      `<span class="pl tag">${p.host ? '방장' : i < MAX_CARS ? '' : '대기'}</span></div>`).join('') +
      (list.length < shownOpt(OPTS.racers) ? `<div class="prow muted"><span class="pn wide">빈자리 ${shownOpt(OPTS.racers) - list.length}개는 AI가 채워요</span></div>` : '');
    $('lbHint').textContent = net.mode === 'host' ? '친구에게 코드를 알려 주세요. 서킷과 설정을 고른 뒤 START를 누르면 출발해요.' : '서킷과 설정은 방장이 정해요. 내 차는 언제든 바꿀 수 있어요.';
  }
  renderTrackList();
  renderOpts();
}
function publishLobby() {
  if (net.mode !== 'host' || !net.room) return;
  const lob = roomPlayers().map((p) => [p.name, p.team, p.host ? 1 : 0, p.peer]);
  net.room.presence({ role: 'host', name: myName, team: teamIdx, g: { phase: 'lobby', mode: net.raceMode, ep: net.epoch, lob, track: TRACK, lv: aiLevel, lp: LAPS, rc: RACERS, qq: +QUALI, wp: wxPref }, car: null }).catch(() => {});
}
function hostStart() {
  if (net.mode !== 'host') return;
  const humans = roomPlayers().slice(0, MAX_CARS).map((p) => ({ kind: p.me ? 'me' : 'remote', team: p.team, name: p.name, peer: p.peer }));
  const ai = pickAiTeams(humans.map((s) => s.team), Math.max(0, RACERS - humans.length))
    .map((t) => ({ kind: 'ai', team: t, name: TEAMS[t].name, skill: AI_LEVELS[aiLevel][1] + Math.random() * AI_LEVELS[aiLevel][2] }));
  if (QUALI) { hostQuali(humans, ai); return; }
  ai.sort((a, b) => b.skill - a.skill);
  hostRace([...ai, ...humans]);                    // no qualifying: the AI line up by pace and the players start behind them
}
function hostRace(slots) {
  net.q = null;
  net.epoch++;
  const goAt = startDelay();
  net.slots = slots.map((s) => ({ k: s.kind === 'ai' ? 'a' : 'h', p: s.peer || null, t: s.team, n: s.name }));
  net.goAt = goAt;
  beginRace(slots, net.raceMode, goAt);
  hostPublish(true);
}
// multiplayer qualifying: everyone drives one timed lap alone; the host times the AI off screen and sets the grid
function hostQuali(humans, ai) {
  net.epoch++;
  net.goAt = startDelay();
  net.q = { ep: net.epoch, humans, ai, times: new Map(), rows: null, t0: performance.now() };
  quali = { race: net.raceMode, ai, time: null, start: null, mp: true };
  beginRace([{ kind: 'me', team: teamIdx, name: myName }], 'quali', net.goAt);
  toast('QUALIFYING<br>한 바퀴 타임으로 출발 순서를 정해요', 2600);
  hostPublishQuali(true);
}
function hostPublishQuali(force) {
  const now = performance.now();
  if (!force && now - net.pubAt < 120) return;
  net.pubAt = now;
  const q = net.q;
  const g = { phase: q.rows ? 'qres' : 'quali', mode: net.raceMode, ep: q.ep, track: TRACK, lp: LAPS, go: r2(net.goAt), wx: WX.type,
              qn: q.humans.length, qd: q.times.size,
              qr: q.rows ? q.rows.map((r) => [r.slot.name, r.slot.team, r.slot.peer || null, r.time == null ? null : r2(r.time)]) : null };
  net.room.presence({ role: 'host', name: myName, team: teamIdx, g, car: null }).catch(() => {});
}
// host: collect lap times; when everyone has one (or time is up) time the AI and publish the grid
function hostQualiTick() {
  const q = net.q;
  if (!q || q.rows) return;
  const byPeer = new Map(peersNow().map((p) => [p.peer, p]));
  let waiting = 0;
  for (const h of q.humans) {
    if (h.kind === 'me') { if (!q.times.has('me')) waiting++; continue; }
    if (q.times.has(h.peer)) continue;
    const p = byPeer.get(h.peer);
    if (!p) { q.times.set(h.peer, null); continue; }             // left the room
    const pr = p.presence || {};
    if (pr.qe === q.ep && typeof pr.qt === 'number' && isFinite(pr.qt) && pr.qt > 0) q.times.set(h.peer, pr.qt);
    else waiting++;
  }
  if (game.mode === 'qwait') showQualiWait();
  if (waiting && (performance.now() - q.t0) / 1000 < QUALI_WAIT + net.goAt) return;
  const rows = [
    ...q.humans.map((h) => ({ slot: h, time: q.times.get(h.kind === 'me' ? 'me' : h.peer) ?? null, me: h.kind === 'me' })),
    ...q.ai.map((a) => ({ slot: a, time: simLap(a.skill) })),
  ].sort((a, b) => (a.time ?? 1e9) - (b.time ?? 1e9));
  q.rows = rows;
  showQualiTable(rows.map((r) => ({ name: r.slot.name, team: r.slot.team, time: r.time, me: r.me })));
  hostPublishQuali(true);
}
function hostToLobby() {
  net.q = null; quali = null;
  publishLobby();
  toGarage('set');
}
// host: the race state everyone else follows (sent ~20x a second through presence)
function hostPublish(force) {
  const now = performance.now();
  if (!force && now - net.pubAt < 50) return;
  net.pubAt = now;
  const g = { phase: game.mode === 'result' ? 'result' : game.mode === 'countdown' ? 'countdown' : 'run', mode: game.race, ep: net.epoch, track: TRACK, lp: LAPS, wx: WX.type,
              go: r2(net.goAt), slots: net.slots,
              ai: cars.map((c, i) => (c.kind === 'ai' ? [i, ...Object.values(carMsg(c.s))] : null)).filter(Boolean),
              fin: game.finishers, gone: cars.map((c, i) => (c.gone ? i : -1)).filter((i) => i >= 0) };
  if (game.race === 'paint') {                    // one slice of the paint grid of record per update
    const ci = net.chunk = (net.chunk + 1) % CK_COUNT;
    const r0 = ci * CK_ROWS, r1 = Math.min(N, r0 + CK_ROWS);
    const bytes = new Uint8Array(Math.ceil(((r1 - r0) * LANES) / 2));
    for (let i = 0; i < (r1 - r0) * LANES; i++) { const v = owner[r0 * LANES + i] + 1; bytes[i >> 1] |= i & 1 ? v << 4 : v; }
    let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
    g.ck = [ci, btoa(bin)];
  }
  g.hum = cars.map((c, i) => (c.kind === 'remote' && c.lastMsg && !c.gone ? [i, c.lastMsg] : null)).filter(Boolean);   // relay for P2P clients
  if (game.res) g.res = { order: game.res.order, share: game.res.share.map((s) => Math.round(s * 1000) / 1000), ft: game.res.ft.map((t) => (t == null ? null : r2(t))) };
  net.room.presence({ role: 'host', name: myName, team: teamIdx, g, car: carMsg(S) }).catch(() => {});
}
function clientPublish() {
  const now = performance.now();
  if (now - net.pubAt < 50) return;
  net.pubAt = now;
  net.room.presence({ car: game.mode === 'garage' || game.race === 'quali' ? null : { ...carMsg(S), ep: net.seenEpoch } }).catch(() => {});
}
// apply one slice of the host's paint grid, leaving alone the rows right behind each car (fresh paint the host may not have yet)
function applyChunk(ck) {
  if (!Array.isArray(ck) || typeof ck[1] !== 'string' || ck[1] === net.lastCk) return;
  net.lastCk = ck[1];
  const ci = ck[0] | 0, r0 = ci * CK_ROWS, r1 = Math.min(N, r0 + CK_ROWS);
  let bin; try { bin = atob(ck[1]); } catch (e) { return; }
  const near = (row) => cars.some((c) => { const d = (c.s.idx - row + N) % N; return d < 14 || d > N - 3; });
  for (let row = r0; row < r1; row++) {
    if (near(row)) continue;
    for (let l = 0; l < LANES; l++) {
      const i = (row - r0) * LANES + l, b = bin.charCodeAt(i >> 1) || 0;
      const o = ((i & 1 ? b >> 4 : b) & 15) - 1;
      if (o >= painters.length) continue;
      if (o < 0) clearCell(row, l); else setCell(row, l, o);
    }
  }
}
// a remote car: ease toward where its owner said it is, extrapolated by its speed
function followNet(c, dt) {
  const m = c.net; if (!m) return;
  const age = Math.min(0.25, (performance.now() - m.at) / 1000);
  const tx = m.x + Math.cos(m.h) * m.v * age, tz = m.z - Math.sin(m.h) * m.v * age;
  const s = c.s;
  if (Math.hypot(tx - s.x, tz - s.z) > 12) { s.x = tx; s.z = tz; s.h = m.h; }
  const k = Math.min(1, dt * 12);
  s.x += (tx - s.x) * k; s.z += (tz - s.z) * k;
  let dh = m.h - s.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); s.h += dh * k;
  s.vF = m.v; s.steer = m.st; s.vx = Math.cos(s.h) * m.v; s.vz = -Math.sin(s.h) * m.v;
  s.lap = m.lap | 0; s.done = !!m.done; s.ft = typeof m.ft === 'number' ? m.ft : null;
  track(s);
}
const asMsg = (o) => (o && typeof o === 'object' && isFinite(o.x) && isFinite(o.z) && isFinite(o.h) ? o : null);
// client: what the host's state says to do
function clientFollow(g) {
  if (Number.isInteger(g.track) && g.track >= 0 && g.track < TRACKS.length && g.track !== TRACK) {
    applyTrack(g.track);                          // the host picked another circuit: build it here too
    if (screen === 'set') renderLobby();
  }
  if (g.phase === 'quali' && g.ep !== net.seenEpoch) {
    net.seenEpoch = g.ep;
    if (LAP_OPTS.includes(g.lp)) LAPS = g.lp;
    quali = { race: g.mode === 'paint' ? 'paint' : 'race', ai: [], time: null, start: null, mp: true };
    beginRace([{ kind: 'me', team: teamIdx, name: myName }], 'quali', g.phase === 'quali' ? Math.max(0, +g.go || 0) : 0);
    toast('QUALIFYING<br>한 바퀴 타임으로 출발 순서를 정해요', 2600);
  }
  if (g.ep === net.seenEpoch && quali && quali.mp) {
    if (g.phase === 'quali' && game.mode === 'qwait') showQualiWait(g.qd, g.qn);
    if (g.phase === 'qres' && Array.isArray(g.qr) && game.mode !== 'qresult') {
      showQualiTable(g.qr.slice(0, MAX_CARS).map((r) => ({ name: cleanName(r[0]) || '플레이어', team: validTeam(r[1]), time: typeof r[3] === 'number' ? r[3] : null, me: r[2] === net.myPeer })));
    }
  }
  if ((g.phase === 'countdown' || g.phase === 'run') && g.ep !== net.seenEpoch && Array.isArray(g.slots)) {
    net.seenEpoch = g.ep; quali = null;
    const slots = g.slots.slice(0, MAX_CARS).map((s) => ({
      kind: s.k === 'a' ? 'ai' : s.p === net.myPeer ? 'me' : 'remote', team: validTeam(s.t), name: cleanName(s.n) || '플레이어', peer: s.p, auth: false }));
    if (LAP_OPTS.includes(g.lp)) LAPS = g.lp;
    if (slots.some((s) => s.kind === 'me')) beginRace(slots, g.mode === 'race' ? 'race' : 'paint', g.phase === 'run' ? 0 : Math.max(0, +g.go || 0));
    else toast('방이 가득 차서 다음 경기를 기다려요', 2500);
  }
  if (g.phase !== 'lobby' && game.mode !== 'garage' && WX_TYPES.includes(g.wx) && g.wx !== WX.type) wxChange(g.wx);
  if (g.phase === 'lobby' && game.mode !== 'garage') { quali = null; toGarage('set'); }
  else if (g.phase === 'lobby' && screen === 'set' && game.mode === 'garage') renderLobby();
  if (g.ep === net.seenEpoch && game.mode !== 'garage' && game.race !== 'quali') {
    if (Array.isArray(g.ai)) for (const a of g.ai) {
      const c = cars[a[0]]; if (!c || c.kind !== 'ai') continue;
      c.net = { x: a[1], z: a[2], h: a[3], v: a[4], st: a[5], lap: a[6], done: a[7], ft: a[8], at: performance.now() };
    }
    if (Array.isArray(g.fin)) game.finishers = g.fin.filter((i) => Number.isInteger(i) && cars[i]);
    if (Array.isArray(g.gone)) for (const i of g.gone) if (cars[i] && cars[i].kind === 'remote') cars[i].gone = true;
    if (game.race === 'paint') applyChunk(g.ck);
    if (g.phase === 'result' && g.res && game.mode !== 'result') {
      const res = g.res;
      if (Array.isArray(res.order) && Array.isArray(res.share) && Array.isArray(res.ft)) showResult({ order: res.order.filter((i) => cars[i]), share: res.share.map((v) => +v || 0), ft: res.ft });
    }
  }
}
// every frame: read the room
function netTick() {
  if (!net.room) return;
  const ps = peersNow();
  if (net.mode === 'client') {
    const host = ps.find((p) => !p.sameTab && p.presence && p.presence.role === 'host');
    if (host) net.hostSeenAt = performance.now();
    else if (performance.now() - net.hostSeenAt > 4000) { leaveRoom('방장이 나가서 방이 닫혔어요.'); return; }
    const g = host && host.presence.g;
    if (g && typeof g === 'object' && g !== net.lastG) { net.lastG = g; clientFollow(g); }
  }
  // remote humans
  if (game.mode !== 'garage' && game.race !== 'quali') {
    const byPeer = new Map(ps.map((p) => [p.peer, p]));
    // clients of a P2P room only see the host, so other players' cars come relayed in the host's g.hum
    const g = net.mode === 'client' ? net.lastG : null;
    const hum = g && g.ep === net.seenEpoch && Array.isArray(g.hum) ? new Map(g.hum.filter(Array.isArray).map((h) => [h[0], h[1]])) : null;
    cars.forEach((c, i) => {
      if (c.kind !== 'remote' || c.gone) return;
      const p = byPeer.get(c.peer);
      if (!p && net.mode === 'host') { toast(`${esc(c.name)} 님이 나갔어요`, 1800); c.gone = true; return; }
      const m = asMsg(p ? p.presence.car : null) || asMsg(hum && hum.get(i));
      if (m && m !== c.lastMsg) { c.lastMsg = m; c.net = { x: +m.x, z: +m.z, h: +m.h, v: +m.v || 0, st: +m.st || 0, lap: m.lap, done: m.done, ft: m.ft, at: performance.now() }; }
    });
  }
  if (net.mode === 'host') {
    if (net.q) { hostQualiTick(); hostPublishQuali(false); }
    else if (game.mode !== 'garage') hostPublish(false);
    else if (performance.now() - (net.lobAt || 0) > 400) { net.lobAt = performance.now(); publishLobby(); if (screen === 'set') renderLobby(); }
  }
  else clientPublish();
}

