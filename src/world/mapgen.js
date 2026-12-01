// The world map: an archipelago made from the world seed.
//  - a chain of islands: the start island holds the camp and ranks E and D, every later island one rank;
//    later islands are bigger (the hunter is faster there)
//  - between neighbouring islands: a bridge when the sea is narrow, a pair of portals when it is wide
//  - on the land: height (noise), lakes, rivers, cliff lines (walls), paths from the camp to the outposts
//    and the bridges, outposts, gate sites, places of interest and one landmark per island
// Everything is a grid of cells; the same seed always gives the same map. No three.js and no DOM here, so
// the tests and tools/mapPreview.mjs can use it too.
import { mulberry32, hashSeed } from '../core/rng.js';

export const MAP = {
  cell: 16, // world units per cell
  // islands in the order they are reached; zones = indices into CONFIG.world.zones
  islands: [
    { zones: [0, 1], r: 820 },
    { zones: [2], r: 720 },
    { zones: [3], r: 770 },
    { zones: [4], r: 810 },
    { zones: [5], r: 860 },
    { zones: [6], r: 900 },
    { zones: [7], r: 950 },
    { zones: [8], r: 990 },
    { zones: [9], r: 1040 },
  ],
  meadow: 0.45, // share of the start island's radius around the camp that is the first zone
  gap: [110, 330], // open sea between two neighbouring islands
  islets: [2, 4], // small islands around every big one (treasure, secrets)
  bridgeMax: 300, // a crossing longer than this is a pair of portals
  turn: [0.75, 1.9], // radians the chain turns from one island to the next
  campR: 20,
  outposts: 4, gateSites: 8, // per zone
  poiSpacing: 150, // places of interest are at least this far apart
  lake: 0.24, cliff: 0.972, rivers: 2,
};

// land kinds of a cell
export const SEA = 0, LAND = 1, LAKE = 2, RIVER = 3, CLIFF = 4, PATH = 5, BRIDGE = 6;
// where one can walk (rivers have fords everywhere; the sea, lakes and cliffs block)
export const WALKABLE = [false, true, false, true, false, true, true];

// the maps made so far (a world is loaded again and again: menu, tests, co-op)
const cache = new Map();
export function mapFor(seed) {
  let m = cache.get(seed);
  if (!m) {
    m = generateMap(seed);
    cache.set(seed, m);
    if (cache.size > 3) cache.delete(cache.keys().next().value);
  }
  return m;
}

// ---- noise -------------------------------------------------------------------------
function valueNoise(seed) {
  const h = (x, y) => hashSeed(seed, x, y) / 4294967296;
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = s(x - xi), yf = s(y - yi);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}

function fbm(n, x, y, oct = 4) {
  let v = 0, amp = 0.5, f = 1, sum = 0;
  for (let i = 0; i < oct; i++) { v += n(x * f, y * f) * amp; sum += amp; amp *= 0.5; f *= 2.03; }
  return v / sum;
}

// a binary heap of (priority, value) for the path search
class MinHeap {
  constructor() { this.p = []; this.v = []; }
  get size() { return this.p.length; }
  push(pr, val) {
    const p = this.p, v = this.v;
    let i = p.length;
    p.push(pr); v.push(val);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (p[up] <= pr) break;
      p[i] = p[up]; v[i] = v[up]; i = up;
    }
    p[i] = pr; v[i] = val;
  }
  pop() {
    const p = this.p, v = this.v, top = v[0], lp = p.pop(), lv = v.pop();
    if (p.length) {
      let i = 0;
      const n = p.length;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && p[c + 1] < p[c]) c++;
        if (p[c] >= lp) break;
        p[i] = p[c]; v[i] = v[c]; i = c;
      }
      p[i] = lp; v[i] = lv;
    }
    return top;
  }
}

// Every cell one can walk to from the camp (4 neighbours, like the hunter: a diagonal squeeze blocks), the
// portals of the crossings taken as jumps. 1 = reachable.
export function reachable(m) {
  const { W, H, kind } = m, out = new Uint8Array(W * H), q = [];
  const cellAt = (p) => { const c = m.cellOf(p.x, p.z); return c.iz * W + c.ix; };
  const jump = new Map();
  for (const c of m.crossings) if (c.ends) { const a = cellAt(c.ends[0]), b = cellAt(c.ends[1]); jump.set(a, b); jump.set(b, a); }
  const start = cellAt(m.camp);
  out[start] = 1; q.push(start);
  for (let h = 0; h < q.length; h++) {
    const k = q[h], ix = k % W;
    const next = [k - 1, k + 1, k - W, k + W];
    if (jump.has(k)) next.push(jump.get(k));
    for (const n of next) {
      if (n < 0 || n >= W * H || out[n] || !WALKABLE[kind[n]]) continue;
      if ((n === k - 1 && ix === 0) || (n === k + 1 && ix === W - 1)) continue;
      out[n] = 1; q.push(n);
    }
  }
  return out;
}

// ---- the map -----------------------------------------------------------------------------
export function generateMap(seed, P = MAP) {
  const rng = mulberry32(hashSeed(seed, 9100, 3));
  const nShape = valueNoise(hashSeed(seed, 9101, 1));
  const nHeight = valueNoise(hashSeed(seed, 9102, 2));
  const nCliff = valueNoise(hashSeed(seed, 9103, 3));
  const nZone = valueNoise(hashSeed(seed, 9104, 4));

  // how far inside island s the point is (> 0 = land). The shape is stretched and turned, with a few big
  // bays and capes (harmonics) and a noisy coast; the noise is read in the island's own coordinates, so the
  // shape does not change with where the island is put.
  const inside = (s, x, z) => {
    const dx = x - s.x, dz = z - s.z;
    if (dx * dx + dz * dz > s.max * s.max) return -1;
    const c = Math.cos(s.rot), sn = Math.sin(s.rot);
    const u = (dx * c + dz * sn) / s.stretch, v = (-dx * sn + dz * c) * s.stretch;
    const th = Math.atan2(v, u);
    let R = 1;
    for (const h of s.harm) R += h.a * Math.sin(h.k * th + h.p);
    R *= s.r * (0.74 + 0.5 * fbm(nShape, (dx + s.ox) / 330, (dz + s.oz) / 330, 5));
    return 1 - Math.hypot(u, v) / R;
  };
  // how far the coast reaches from the centre in the direction a (the furthest land on that ray)
  const reachAt = (s, a) => {
    let far = 0;
    for (let d = 0; d < s.max; d += 24) if (inside(s, s.x + Math.cos(a) * d, s.z + Math.sin(a) * d) > 0) far = d;
    return far;
  };
  const shape = (def, i, islet) => {
    const s = { ...def, i, x: 0, z: 0, harm: [], stretch: islet ? 0.8 + rng() * 0.4 : 0.72 + rng() * 0.5, rot: rng() * Math.PI, ox: rng() * 9000, oz: rng() * 9000 };
    for (let k = 2; k <= (islet ? 4 : 6); k++) s.harm.push({ k, a: islet ? 0.08 + rng() * 0.1 : (0.07 + rng() * 0.1) / Math.sqrt(k - 1), p: rng() * 6.28 });
    s.max = s.r * Math.max(s.stretch, 1 / s.stretch) * 1.6;
    // the real reach in 32 directions (keeps the islands apart)
    s.prof = [];
    for (let j = 0; j < 32; j++) s.prof.push(reachAt(s, (j / 32) * Math.PI * 2));
    s.max = Math.max(...s.prof) + 48;
    return s;
  };
  const reachDir = (s, a) => s.prof[((Math.round((a / (Math.PI * 2)) * 32) % 32) + 32) % 32];
  // the open sea between two shapes along the line between their centres
  const gapBetween = (s, t) => {
    const a = Math.atan2(t.z - s.z, t.x - s.x);
    return Math.hypot(t.x - s.x, t.z - s.z) - reachDir(s, a) - reachDir(t, a + Math.PI);
  };

  // 1. islands: a winding chain, every island placed next to the one before without touching the others
  const islands = [];
  let ang = rng() * Math.PI * 2;
  P.islands.forEach((def, i) => {
    const isl = shape(def, i, false);
    if (i > 0) {
      const prev = islands[i - 1];
      for (let tries = 0; tries < 80; tries++) {
        const a = ang + (rng() < 0.5 ? -1 : 1) * (P.turn[0] + rng() * (P.turn[1] - P.turn[0])) * (tries < 40 ? 1 : 1.6);
        const want = P.gap[0] + rng() * (P.gap[1] - P.gap[0]);
        let d = reachDir(prev, a) + reachDir(isl, a + Math.PI) + want;
        isl.x = prev.x + Math.cos(a) * d; isl.z = prev.z + Math.sin(a) * d;
        const clear = islands.every((o) => o === prev || Math.hypot(o.x - isl.x, o.z - isl.z) > o.max + isl.max || gapBetween(o, isl) > P.gap[0] * 1.5);
        const roomy = islands.every((o) => Math.hypot(o.x - isl.x, o.z - isl.z) > (o.max + isl.max) * 0.6);
        if ((clear && roomy) || tries === 79) { ang = a; break; }
      }
    }
    islands.push(isl);
  });

  // small islands around every big one: same zone, no outposts (later: treasure, secrets)
  const islets = [];
  for (const s of islands) {
    const n = P.islets[0] + Math.floor(rng() * (P.islets[1] - P.islets[0] + 1));
    for (let t = 0; t < 80 && islets.filter((o) => o.of === s.i).length < n; t++) {
      const r = 80 + rng() * 150, a = rng() * 6.28, d = reachDir(s, a) + r * 1.5 + 60 + rng() * 260;
      const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
      if (islands.some((o) => o !== s && Math.hypot(o.x - x, o.z - z) < o.max + r * 1.5 + 120)) continue;
      if (islets.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 60)) continue;
      const it = shape({ zones: [s.zones[s.zones.length - 1]], r }, s.i, true);
      Object.assign(it, { x, z, of: s.i, islet: true });
      islets.push(it);
    }
  }
  // 2. grid around all islands
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const s of [...islands, ...islets]) { const R = s.max + 200; x0 = Math.min(x0, s.x - R); z0 = Math.min(z0, s.z - R); x1 = Math.max(x1, s.x + R); z1 = Math.max(z1, s.z + R); }
  const C = P.cell, W = Math.ceil((x1 - x0) / C), H = Math.ceil((z1 - z0) / C);
  const kind = new Uint8Array(W * H), island = new Int8Array(W * H).fill(-1), zone = new Int8Array(W * H).fill(-1);
  const height = new Float32Array(W * H), coast = new Float32Array(W * H), isletOf = new Uint8Array(W * H); // coast: distance inland (0..1 of the radius)
  const wx = (ix) => x0 + (ix + 0.5) * C, wz = (iz) => z0 + (iz + 0.5) * C;
  const cellOf = (x, z) => ({ ix: Math.floor((x - x0) / C), iz: Math.floor((z - z0) / C) });


  for (let iz = 0; iz < H; iz++) {
    for (let ix = 0; ix < W; ix++) {
      const x = wx(ix), z = wz(iz), k = iz * W + ix;
      // the island the point is most inside of; where two islands (nearly) meet, a narrow strait stays open
      let best = -1, bv = 0, second = -1;
      for (const s of islands) {
        const v = inside(s, x, z);
        if (v > bv) { second = Math.max(second, bv > 0 ? bv : -1); bv = v; best = s.i; } else if (v > second) second = v;
      }
      if (best >= 0 && second < -0.05) { kind[k] = LAND; island[k] = best; coast[k] = bv; }
      if (kind[k] === SEA) {
        for (const s of islets) {
          const v = inside(s, x, z);
          if (v > 0) { kind[k] = LAND; island[k] = s.i; coast[k] = v * 0.3; isletOf[k] = 1; break; }
        }
      }
      if (kind[k] !== SEA) height[k] = fbm(nHeight, x / 520, z / 520, 4);
    }
  }

  // pieces of an island that are cut off from its main land count as small islands (no outposts there)
  {
    const comp = new Int32Array(W * H).fill(-1), sizes = [], owner = [];
    const stack = [];
    for (let k0 = 0; k0 < W * H; k0++) {
      if (kind[k0] === SEA || comp[k0] >= 0 || isletOf[k0]) continue;
      const id = sizes.length;
      let n = 0;
      comp[k0] = id; stack.push(k0);
      while (stack.length) {
        const k = stack.pop(); n++;
        const ix = k % W, iz = (k / W) | 0;
        for (const q of [k - 1, k + 1, k - W, k + W]) {
          if (q < 0 || q >= W * H || comp[q] >= 0 || kind[q] === SEA || isletOf[q] || island[q] !== island[k0]) continue;
          if ((q === k - 1 && ix === 0) || (q === k + 1 && ix === W - 1)) continue;
          comp[q] = id; stack.push(q);
        }
      }
      sizes.push(n); owner.push(island[k0]);
    }
    const main = {};
    sizes.forEach((n, id) => { const i = owner[id]; if (main[i] === undefined || n > sizes[main[i]]) main[i] = id; });
    for (let k = 0; k < W * H; k++) if (comp[k] >= 0 && comp[k] !== main[island[k]]) isletOf[k] = 1;
  }

  // 3. zones: one per island, the start island split between its two zones (meadow around the camp)
  const start = islands[0];
  for (let k = 0; k < W * H; k++) {
    if (island[k] < 0) continue;
    const s = islands[island[k]];
    if (s.zones.length === 1 || isletOf[k]) { zone[k] = s.zones[s.zones.length - 1]; continue; }
    const x = wx(k % W), z = wz((k / W) | 0);
    const d = Math.hypot(x - start.x, z - start.z) / start.r + (fbm(nZone, x / 300, z / 300) - 0.5) * 0.35;
    zone[k] = d < P.meadow ? s.zones[0] : s.zones[1];
  }

  // 4. crossings between neighbouring islands: walk the line between the centres from coast to coast
  const crossings = [], bridgeOf = new Int8Array(W * H).fill(-1); // bridgeOf: the crossing a bridge cell belongs to
  for (let i = 1; i < islands.length; i++) {
    const a = islands[i - 1], b = islands[i];
    const L = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.ceil(L / (C / 2));
    let ax = 0, az = 0, bx = 0, bz = 0, leftA = false, wasOnA = false;
    for (let t = 0; t <= steps; t++) {
      const x = a.x + (b.x - a.x) * (t / steps), z = a.z + (b.z - a.z) * (t / steps);
      // on the main land of a / of b (cut-off pieces are crossed like the sea)
      const { ix, iz } = cellOf(x, z), k = iz * W + ix;
      const onA = kind[k] !== SEA && island[k] === a.i && !isletOf[k], onB = kind[k] !== SEA && island[k] === b.i && !isletOf[k];
      if (onA) wasOnA = true; // (the centre itself can lie in a bay or a lake)
      if (!leftA && wasOnA && !onA) { leftA = true; ax = x; az = z; }
      if (leftA && onB) { bx = x; bz = z; break; }
    }
    const len = Math.hypot(bx - ax, bz - az);
    const c = { from: i - 1, to: i, ax, az, bx, bz, len, type: len <= P.bridgeMax ? 'bridge' : 'portal' };
    crossings.push(c);
    if (c.type === 'bridge') {
      const st = Math.ceil(len / (C / 2)) + 4;
      for (let t = -2; t <= st; t++) {
        const x = ax + (bx - ax) * (t / (st - 4)), z = az + (bz - az) * (t / (st - 4));
        const { ix, iz } = cellOf(x, z);
        for (let o = -1; o <= 1; o++) for (let p = -1; p <= 1; p++) {
          const k = (iz + p) * W + ix + o;
          if (k >= 0 && k < W * H && kind[k] === SEA) { kind[k] = BRIDGE; bridgeOf[k] = crossings.length - 1; }
        }
      }
    }
  }

  // 5. lakes in the low ground, cliff lines on the ridges of a second noise (not near the coast or the camp)
  const campDist = (x, z) => Math.hypot(x - start.x, z - start.z);
  for (let k = 0; k < W * H; k++) {
    if (kind[k] !== LAND) continue;
    const x = wx(k % W), z = wz((k / W) | 0);
    if (campDist(x, z) < P.campR + 120) continue;
    if (height[k] < P.lake && coast[k] > 0.12) { kind[k] = LAKE; continue; }
    const r = 1 - Math.abs(2 * fbm(nCliff, x / 380, z / 380, 3) - 1);
    if (r > P.cliff && coast[k] > 0.1 && fbm(nZone, x / 140, z / 140, 2) > 0.45) kind[k] = CLIFF; // broken lines with gaps
  }

  // 6. rivers: from high ground downhill (with a little wander) until they reach the sea or a lake
  const rivers = [];
  for (const s of islands) {
    for (let n = 0; n < P.rivers; n++) {
      let best = -1, bh = -1;
      for (let t = 0; t < 200; t++) {
        const a = rng() * 6.28, d = rng() * s.r * 0.55;
        const { ix, iz } = cellOf(s.x + Math.cos(a) * d, s.z + Math.sin(a) * d);
        const k = iz * W + ix;
        if (k >= 0 && k < W * H && kind[k] === LAND && island[k] === s.i && height[k] > bh && campDist(wx(ix), wz(iz)) > 150) { bh = height[k]; best = k; }
      }
      if (best < 0) continue;
      const path = [];
      let k = best, guard = 0;
      const seen = new Set();
      const level = (q) => height[q] - coast[q] * 0.35; // downhill and towards the coast
      let pond = false;
      while (guard++ < 500) {
        seen.add(k);
        path.push(k);
        const ix = k % W, iz = (k / W) | 0;
        let nk = -1, nh = Infinity;
        for (const [o, p] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const q = (iz + p) * W + ix + o;
          if (q < 0 || q >= W * H || seen.has(q)) continue;
          const h = level(q) + rng() * 0.004;
          if (h < nh) { nh = h; nk = q; }
        }
        if (nk < 0) break;
        if (kind[nk] === SEA || kind[nk] === LAKE) break;
        if (nh > level(k) + 0.006) { pond = true; break; } // no way down: it ends in a small lake
        k = nk;
      }
      if (pond) {
        const ix = k % W, iz = (k / W) | 0;
        for (let p = -2; p <= 2; p++) for (let o = -2; o <= 2; o++) {
          const q = (iz + p) * W + ix + o;
          if (o * o + p * p <= 5 && q >= 0 && q < W * H && kind[q] === LAND && campDist(wx(ix + o), wz(iz + p)) > P.campR + 80) kind[q] = LAKE;
        }
      }
      for (const q of path) if ((kind[q] === LAND || kind[q] === CLIFF) && campDist(wx(q % W), wz((q / W) | 0)) > P.campR + 80) kind[q] = RIVER;
      rivers.push(path);
    }
  }

  // 7. places: camp, outposts, gate sites, places of interest, landmarks (spread out on the land)
  const free = (k) => kind[k] === LAND;
  // every slot draws from its own random stream: a rounding difference between two devices can move one
  // place, but never shifts all the places after it (co-op and cloud saves need the same map everywhere)
  const pick = (s, n, minD, minCoast, avoid, tag) => {
    const out = [];
    for (let slot = 0; slot < n; slot++) {
      const r2 = mulberry32(hashSeed(seed, 9300 + tag * 37 + s.i, slot));
      for (let t = 0; t < 600; t++) {
        if (tryAt(s, r2, out, minD, minCoast, avoid)) break;
      }
    }
    return out;
  };
  const tryAt = (s, r2, out, minD, minCoast, avoid) => {
    {
      const a = r2() * 6.28, d = Math.sqrt(r2()) * s.r;
      const x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
      const { ix, iz } = cellOf(x, z), k = iz * W + ix;
      if (k < 0 || k >= W * H || island[k] !== s.i || isletOf[k] || !free(k) || coast[k] < minCoast) return false;
      if (campDist(x, z) < P.campR + 60) return false;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < minD) || avoid.some((o) => Math.hypot(o.x - x, o.z - z) < minD)) return false;
      out.push({ x, z, zone: zone[k], island: s.i });
      return true;
    }
  };
  const camp = { x: start.x, z: start.z, r: P.campR };
  const outposts = [], gates = [], pois = [], landmarks = [];
  for (const s of islands) {
    // outposts and gate sites per zone (the start island has two)
    const op = [];
    s.zones.forEach((zi, n) => {
      const mine = pick(s, P.outposts * 3, s.r * (s.zones.length > 1 ? 0.3 : 0.45), 0.12, [camp, ...op], 1 + n * 10).filter((o) => o.zone === zi).slice(0, P.outposts);
      op.push(...mine);
    });
    outposts.push(...op);
    const gs = [];
    s.zones.forEach((zi, n) => gs.push(...pick(s, P.gateSites * 3, 110, 0.08, [camp, ...op, ...gs], 2 + n * 10).filter((o) => o.zone === zi).slice(0, P.gateSites)));
    gates.push(...gs);
    landmarks.push(...pick(s, 1, 0, 0.45, [camp], 3).map((l) => ({ ...l, kind: 'landmark' })));
  }
  for (const s of islands) pois.push(...pick(s, Math.round((s.r * s.r * 3) / (P.poiSpacing * P.poiSpacing * 4)), P.poiSpacing, 0.05, [camp, ...outposts, ...gates, ...landmarks], 4));

  // 8. paths: cheapest way over the land from the camp to every outpost and to every crossing (A*)
  const cost = (k) => {
    switch (kind[k]) {
      case LAND: return 1 + (height[k] > 0.62 ? 1.5 : 0);
      case PATH: return 0.4;
      case BRIDGE: return 0.6;
      case RIVER: return 7; // a ford
      case CLIFF: return 30; // a pass is cut through
      case LAKE: return 60; // a causeway (only if there is no other way)
      default: return Infinity;
    }
  };
  // only over the land of one island (and the start and end cells); gives up after a fixed amount of work
  const astar = (sx, sz, tx, tz, isl, cap = 400000) => {
    const s0 = cellOf(sx, sz), t0 = cellOf(tx, tz);
    const S = s0.iz * W + s0.ix, T = t0.iz * W + t0.ix;
    const g = new Float32Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1);
    const heap = new MinHeap();
    heap.push(0, S);
    g[S] = 0;
    const hfn = (k) => Math.hypot((k % W) - t0.ix, ((k / W) | 0) - t0.iz) * 1.3; // greedy: much faster, the paths still look natural
    let work = 0, found = false;
    while (heap.size && work++ < cap) {
      const k = heap.pop();
      if (k === T) { found = true; break; }
      const ix = k % W, iz = (k / W) | 0;
      for (const [o, p, m] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [-1, -1, 1.41], [1, -1, 1.41], [-1, 1, 1.41]]) {
        const nx = ix + o, nz = iz + p;
        if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const q = nz * W + nx, c = cost(q) * m;
        if (q !== T && (!isFinite(c) || (island[q] !== isl && kind[q] !== BRIDGE))) continue;
        const ng = g[k] + (isFinite(c) ? c : 1);
        if (ng < g[q]) { g[q] = ng; from[q] = k; heap.push(ng + hfn(q), q); }
      }
    }
    const out = [];
    if (!found) return out;
    for (let k = T; k >= 0 && k !== S; k = from[k]) out.push(k);
    return out;
  };
  const paths = [];
  const carve = (k) => { if (kind[k] === LAND || kind[k] === CLIFF || kind[k] === LAKE) kind[k] = PATH; };
  const road = (ax, az, bx, bz, isl, cap) => {
    const p = astar(ax, az, bx, bz, isl, cap);
    for (let i = 0; i < p.length; i++) {
      carve(p[i]);
      // a diagonal step also opens one of the two cells beside it (a squeeze between two corners would block)
      if (i > 0 && p[i] % W !== p[i - 1] % W && ((p[i] / W) | 0) !== ((p[i - 1] / W) | 0)) carve(((p[i] / W) | 0) * W + (p[i - 1] % W));
    }
    paths.push(p);
  };
  // the portal ends: on the main land of both islands, a little back from the crossing point
  const snap = (x, z, isl) => {
    const c0 = cellOf(x, z);
    let best = -1, bd = Infinity;
    for (let r = 0; r < 40 && best < 0; r++) {
      for (let p = -r; p <= r; p++) for (let o = -r; o <= r; o++) {
        if (Math.max(Math.abs(o), Math.abs(p)) !== r) continue;
        const ix = c0.ix + o, iz = c0.iz + p, k = iz * W + ix;
        if (ix < 0 || iz < 0 || ix >= W || iz >= H || island[k] !== isl || isletOf[k] || !WALKABLE[kind[k]] || kind[k] === BRIDGE) continue;
        const d = o * o + p * p;
        if (d < bd) { bd = d; best = k; }
      }
    }
    return best < 0 ? { x, z } : { x: wx(best % W), z: wz((best / W) | 0) };
  };
  for (const c of crossings) {
    if (c.type !== 'portal') continue;
    const dx = c.bx - c.ax, dz = c.bz - c.az, L = Math.hypot(dx, dz) || 1;
    c.ends = [snap(c.ax - (dx / L) * 12, c.az - (dz / L) * 12, c.from), snap(c.bx + (dx / L) * 12, c.bz + (dz / L) * 12, c.to)];
  }
  // where a crossing starts on its own island, and where it lands on the next one
  const leave = (c) => (c.ends ? c.ends[0] : { x: c.ax, z: c.az });
  const land = (c) => (c.ends ? c.ends[1] : { x: c.bx, z: c.bz });
  // every island: from its entry (camp or crossing) to its outposts and on to the next crossing
  islands.forEach((s, i) => {
    const entry = i === 0 ? camp : land(crossings[i - 1]);
    s.entry = entry;
    for (const o of outposts.filter((o) => o.island === i)) road(entry.x, entry.z, o.x, o.z, i);
    if (crossings[i]) road(entry.x, entry.z, leave(crossings[i]).x, leave(crossings[i]).z, i);
  });

  // everything that matters must be reachable from the camp: what is not gets a road without limits, and an
  // outpost or gate site that still cannot be reached is dropped
  const at = (p) => { const c0 = cellOf(p.x, p.z); return c0.iz * W + c0.ix; };
  let reached = reachable({ W, H, kind, crossings, camp, cellOf });
  const targets = (i) => [...outposts.filter((o) => o.island === i), ...gates.filter((g) => g.island === i), ...(crossings[i] ? [leave(crossings[i])] : [])];
  let fixed = false;
  islands.forEach((s, i) => {
    for (const t of targets(i)) if (!reached[at(t)]) { road(s.entry.x, s.entry.z, t.x, t.z, i, 5e6); fixed = true; }
  });
  if (fixed) reached = reachable({ W, H, kind, crossings, camp, cellOf });
  const keep = (p) => reached[at(p)] === 1;
  const lost = outposts.length + gates.length;
  outposts.splice(0, outposts.length, ...outposts.filter(keep));
  gates.splice(0, gates.length, ...gates.filter(keep));
  const unreached = lost - outposts.length - gates.length;

  // 9. depth: how far (walking) a cell is from where its island is entered, 0..1 inside every zone (the
  // enemies grow stronger the deeper one goes). Cells that cannot be reached get the middle.
  const depth = new Float32Array(W * H).fill(-1);
  {
    const dist = new Float32Array(W * H).fill(Infinity), heap = new MinHeap();
    islands.forEach((s) => { const c0 = cellOf(s.entry.x, s.entry.z), k = c0.iz * W + c0.ix; if (k >= 0 && k < W * H) { dist[k] = 0; heap.push(0, k); } });
    while (heap.size) {
      const k = heap.pop(), ix = k % W, iz = (k / W) | 0, dk = dist[k];
      for (const [o, p, m] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [-1, -1, 1.41], [1, -1, 1.41], [-1, 1, 1.41]]) {
        const nx = ix + o, nz = iz + p;
        if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const q = nz * W + nx;
        if (!WALKABLE[kind[q]] || kind[q] === BRIDGE) continue; // a bridge is not part of an island
        if (dk + m < dist[q]) { dist[q] = dk + m; heap.push(dk + m, q); }
      }
    }
    const lo = new Float32Array(16).fill(Infinity), hi = new Float32Array(16).fill(0);
    for (let k = 0; k < W * H; k++) if (zone[k] >= 0 && isFinite(dist[k])) { lo[zone[k]] = Math.min(lo[zone[k]], dist[k]); hi[zone[k]] = Math.max(hi[zone[k]], dist[k]); }
    for (let k = 0; k < W * H; k++) {
      if (zone[k] < 0) continue;
      const z = zone[k];
      depth[k] = isFinite(dist[k]) && hi[z] > lo[z] ? (dist[k] - lo[z]) / (hi[z] - lo[z]) : 0.5;
    }
  }

  // land area of every zone (square units), for how many enemies and chests it gets
  const area = new Float64Array(16);
  for (let k = 0; k < W * H; k++) if (zone[k] >= 0 && WALKABLE[kind[k]]) area[zone[k]] += C * C;

  return { cellOf, seed, W, H, C, x0, z0, x1: x0 + W * C, z1: z0 + H * C, kind, island, zone, height, coast, depth, area, isletOf, islets, islands, crossings, bridgeOf, unreached, camp, outposts, gates, pois, landmarks, rivers, paths };
}
