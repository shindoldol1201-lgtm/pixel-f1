// =====================================================================
// Paint: track surface split into cells (2 m along x 1 m across), each owned by a car slot
// =====================================================================
const LANES = Math.round(HALF_W * 2);
const PW = HALF_W - 0.4;
let owner, paintData, paintTex, paintMesh = null;
let paintDirty = false;
let painters = [];                                 // per slot: { team, rgb, color, name, me }
let counts = [];
const PAINT = [0xe0141e, 0x00d2be, 0xfac81e, 0xff7a00, 0xb8d400, 0xff87bc, 0x4cc9f0, 0x3a5cff, 0xc0c4cc, 0xf2f4fa, 0xd4a72c];
const rgbOf = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const laneOf = (lat) => Math.max(0, Math.min(LANES - 1, Math.floor((lat + PW) / (2 * PW) * LANES)));
const colorDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function initPaint() {                             // the grid and its mesh follow the current circuit
  owner = new Int8Array(N * LANES).fill(-1);
  paintData = new Uint8Array(N * LANES * 4);
  paintTex = new THREE.DataTexture(paintData, LANES, N, THREE.RGBAFormat);
  paintTex.magFilter = paintTex.minFilter = THREE.NearestFilter;
  paintTex.colorSpace = THREE.SRGBColorSpace;
  paintTex.needsUpdate = true;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N;
    for (const [o, u] of [[-PW, 0], [PW, 1]]) {
      const p = C[k].clone().addScaledVector(NR[k], o);
      pos.push(p.x, surfY(k, o) + 0.07, p.z); uv.push(u, i / N);
    }
  }
  for (let r = 0; r < N; r++) { const a = r * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  paintMesh = new THREE.Mesh(g, new THREE.MeshToonMaterial({ map: paintTex, gradientMap, alphaTest: 0.5 }));
  groundLayer(paintMesh, 2.5);
  paintMesh.visible = false;
  world.add(paintMesh);
}
initPaint();

function resetPaint() {
  owner.fill(-1); paintData.fill(0); paintTex.needsUpdate = true;
  counts = painters.map(() => 0);
}
function setCell(row, lane, who) {
  const i = row * LANES + lane, o = owner[i];
  if (o === who) return;
  if (o >= 0) counts[o]--;
  owner[i] = who; counts[who]++;
  const [r, g, b] = painters[who].rgb, j = i * 4;
  const d = (row + lane) % 2 ? 0 : 14;             // tiny checker so painted areas still read as pixels
  paintData[j] = Math.max(0, r - d); paintData[j + 1] = Math.max(0, g - d); paintData[j + 2] = Math.max(0, b - d); paintData[j + 3] = 255;
  paintDirty = true;
}
function clearCell(row, lane) {
  const i = row * LANES + lane, o = owner[i];
  if (o < 0) return;
  counts[o]--; owner[i] = -1; paintData[i * 4 + 3] = 0; paintDirty = true;
}
function paintAt(c, who) {
  if (c.offTrack || c.vF < 3) return;
  let steps = (c.idx - c.prevIdx + N) % N;
  if (steps > 8) steps = 0;                        // ignore jumps (resets, reversing)
  const l0 = laneOf(c.lat - 1.6), l1 = laneOf(c.lat + 1.6);
  for (let s = -1; s <= steps; s++) {
    const row = (c.prevIdx + s + N) % N;
    for (let l = l0; l <= l1; l++) setCell(row, l, who);
  }
}
function surfaceUnder(c, who) {
  if (c.offTrack || game.race !== 'paint') return 0;
  const o = owner[c.idx * LANES + laneOf(c.lat)];
  return o < 0 ? 0 : o === who ? 1 : -1;
}
// distinct paint colour per slot: the team's own colour unless someone already has something close
function assignColors(slots) {
  const used = [];
  return slots.map((sl) => {
    let color = PAINT[sl.team];
    if (used.some((u) => colorDist(u, rgbOf(color)) < 110)) {
      let best = color, bd = -1;
      for (const c of PAINT) { const d = Math.min(...used.map((u) => colorDist(u, rgbOf(c)))); if (d > bd) { bd = d; best = c; } }
      color = best;
    }
    used.push(rgbOf(color));
    return color;
  });
}
function pickAiTeams(taken, n) {
  const out = [];
  const cand = TEAMS.map((_, i) => i).filter((i) => !taken.includes(i)).sort(() => Math.random() - 0.5);
  for (const minD of [150, 110, 0]) for (const t of cand) {
    if (out.length === n) break;
    if (out.includes(t)) continue;
    const all = [...taken, ...out].map((x) => rgbOf(PAINT[x]));
    if (all.every((u) => colorDist(u, rgbOf(PAINT[t])) > minD)) out.push(t);
  }
  while (out.length < n) out.push((Math.random() * TEAMS.length) | 0);   // big grids: teams may repeat (paint colours stay distinct)
  return out;
}

// =====================================================================
// AI driving
// =====================================================================
function aiInput(car, who, dt) {
  const c = car.s;
  car.think -= dt;
  if (car.think <= 0) {
    car.think = 0.5 + Math.random() * 0.6;
    if (game.race === 'paint') {                   // chase the lane with the most paint to steal in the next ~40 m
      let best = car.targetLat, bestScore = -1e9;
      for (const off of [-PW + 1.5, -PW / 2, 0, PW / 2, PW - 1.5]) {
        let sc = 0;
        const l = laneOf(off);
        for (let s = 6; s < 26; s += 2) {
          const row = (c.idx + s) % N;
          for (let dl = -1; dl <= 1; dl++) { const o = owner[row * LANES + Math.max(0, Math.min(LANES - 1, l + dl))]; if (o !== who) sc += o < 0 ? 1 : 1.5; }
        }
        sc += Math.random() * 3 - Math.abs(off - c.lat) * 0.25;
        if (sc > bestScore) { bestScore = sc; best = off; }
      }
      car.targetLat = best;
    }
  }
  const racing = game.race !== 'paint';
  if (racing) {                                    // race: the racing line, moved aside only to pass a car in the way
    let block = null;
    for (const o of cars) {
      if (o === car || o.gone) continue;
      const ahead = (o.s.idx - c.idx + N) % N;
      if (ahead > 0 && ahead < 18 && Math.abs(o.s.lat - (RL[o.s.idx] + (car.ofs || 0))) < 2.6 && (!block || ahead < block.ahead)) block = { o, ahead };
    }
    if (block) {
      const ol = block.o.s.lat, side = (PW - ol) > (ol + PW) ? 1 : -1;
      car.ofs = Math.max(-PW + 1.2, Math.min(PW - 1.2, ol + side * 3.6)) - RL[block.o.s.idx];
    } else car.ofs = (car.ofs || 0) * Math.exp(-dt * 1.5);
  }
  const sp = Math.hypot(c.vx, c.vz);
  const k = (c.idx + Math.round(AI_TUNE.look + sp * AI_TUNE.lookV)) % N;
  let tl = racing ? Math.max(-PW + 1.2, Math.min(PW - 1.2, RL[k] + (car.ofs || 0))) : car.targetLat;
  if (Math.abs(c.lat) > HALF_W - 0.6) tl *= 0.5;   // drifting wide: aim back toward the middle
  for (const o of cars) {                         // a car alongside: give it room
    if (o.s === c || o.gone) continue;
    let ah = (o.s.idx - c.idx + N) % N; if (ah > N / 2) ah -= N;
    const dl = c.lat - o.s.lat;
    if (Math.abs(ah) <= 3 && Math.abs(dl) < 3) tl = Math.max(-PW + 1.2, Math.min(PW - 1.2, tl + (dl >= 0 ? 1 : -1) * (3 - Math.abs(dl))));
  }
  const tx = C[k].x + NR[k].x * tl - c.x, tz = C[k].z + NR[k].z * tl - c.z;
  let d = Math.atan2(-tz, tx) - c.h; d = Math.atan2(Math.sin(d), Math.cos(d));
  // feed-forward: the yaw rate the racing line needs a moment from now (the steering wheel takes time to turn)
  let ff = 0;
  if (racing) {
    const kf = (c.idx + Math.round(sp * AI_TUNE.lag / 2)) % N;
    const maxYaw = Math.min(1, sp / 7) * (STEER_A - STEER_B * Math.min(1, sp / VMAX)) * (1 + 1.2 * Math.abs(BK[kf])) * (1 - 0.14 * WX.wet) * (c.offTrack ? 0.5 : (c.gr || 1));
    if (maxYaw > 0.05) ff = sp * RK[kf] / maxYaw * AI_TUNE.ff;
  }
  // fastest speed it can carry now so that it can still brake down to every corner ahead in time
  let vt = VMAX * 1.1 * (c.pw || 1);
  const offLine = racing ? 1 - Math.min(0.25, 0.05 * Math.abs(car.ofs || 0)) : 1;   // off the racing line the corners are tighter
  for (let s = 2; s < 80; s += 2) {
    const cv = racing ? Math.max(RC[(c.idx + s) % N], AI_TUNE.cl * Math.abs(curv[(c.idx + s) % N])) / offLine : Math.abs(curv[(c.idx + s) % N]);
    const j = (c.idx + s) % N;
    const vc = STEER_A / (cv + STEER_B / VMAX) * car.skill * (racing && MUL.length === N ? MUL[j] : 1) * (1 + 1.2 * Math.abs(BK[j])) * (1 - 0.15 * WX.wet) * (c.gr || 1);   // corner speed (inverse of the steering model)
    vt = Math.min(vt, Math.sqrt(vc * vc + 2 * (car.brakeA || 34) * (c.gr || 1) * (1 - 0.22 * WX.wet) * s * 2));  // s samples = 2 s metres away
  }
  for (const o of cars) {                         // keep a gap of ~10 m to the car right ahead until there is room to pass
    if (o.s === c || o.gone) continue;
    const ahead = (o.s.idx - c.idx + N) % N;
    if (ahead > 0 && ahead < 12 && Math.abs(o.s.lat - c.lat) < 2.4) vt = Math.min(vt, Math.max(0, o.s.vF) + (ahead - AI_GAP[aiLevel]) * 1.6);
  }
  if (c.offTrack) vt = Math.min(vt, VMAX_GRASS);
  // stuck (nose in the tyre wall, stopped on the grass): put the car back on the racing line, facing the right way
  car.stuck = sp < 2 && (c.offTrack || Math.abs(c.lat) > HALF_W) ? (car.stuck || 0) + dt : 0;
  if (car.stuck > 1.2) {
    const j = c.idx, l = racing ? RL[j] : 0;
    c.x = C[j].x + NR[j].x * l; c.z = C[j].z + NR[j].z * l; c.h = Math.atan2(-T[j].z, T[j].x); c.vx = c.vz = 0; c.vF = 0; car.stuck = 0;
  }
  const want = racing ? ff + d * AI_TUNE.kh : d * 3;
  // understeer: it needs more lock than the car has, so it is going too fast for this corner: brake
  const wide = (c.lat - RL[c.idx] - (car.ofs || 0)) * Math.sign(RK[c.idx]);   // > 0: pushed to the outside of the corner
  const save = racing && sp > 12 && Math.abs(want) > AI_TUNE.save && wide > AI_TUNE.wide && Math.abs(c.lat) > HALF_W - AI_TUNE.edgeS;
  car.saved = save;
  return { steer: Math.max(-1, Math.min(1, want)), gas: sp < vt && !save, brake: sp > vt + 1.5 || save };
}

