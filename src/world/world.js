// The world: an archipelago made from the world seed (world/mapgen.js), its ground and water, streamed
// decoration chunks (InstancedMesh, pooled), circle colliders and the land's edges (sea, lakes, cliffs).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { gfx } from '../core/settings.js';
import { mulberry32, hashSeed } from '../core/rng.js';
import { flatMaterial, isFine, isRound, setFine } from '../render/geo.js';

const DECOR_LOD = 28; // chunks whose middle is further than this from the hunter show the plain models
import { DECOR, FLOWER_COLORS } from '../render/models/props.js';
import { bakeFootShade, windMaterial, surfaceMaterial } from '../render/atmosphere.js';
import { buildCamp } from './camp.js';
import { buildOutposts } from './outposts.js';
import { buildFeatures } from './features.js';
import { waterMaterial } from '../render/atmosphere.js';
import { gateLevel, levelIn } from '../core/levels.js';
import { t } from '../strings.js';
import { mapFor, SEA, LAND, LAKE, RIVER, CLIFF, PATH, WALKABLE } from './mapgen.js';

const VOID_COLOR = 0x0d0a16;
const MAX_CHUNK_COLLIDERS = 48;
const GATE_CLEAR = 9; // no decoration this close to a gate
// unlit material for glowing decoration (lava, crystals, glowing mushrooms)
const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); // stays bright under tone mapping

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _c = new THREE.Color();
const _c2 = new THREE.Color();

const tSealed = (rank) => t('map.sealed', { rank: CONFIG.levels.rankNames[rank] });

function chunkKey(cx, cz) {
  return (cx + 8192) * 16384 + (cz + 8192); // room for worlds of +-260 000 units
}

const BLOCKED = WALKABLE.map((w) => (w ? 0 : 1));

export class World {
  constructor(scene, seed) {
    this.scene = scene;
    this.seed = seed;
    this.zones = CONFIG.world.zones;
    this.map = mapFor(seed);
    this.nearZone = this.fillNearest(this.map.zone); // zone of every cell (the sea: of the nearest land)
    this.nearIsland = this.fillNearest(this.map.island); // the same for the islands
    // the box around every zone's land (to pick random spots in it)
    const m = this.map;
    this.zoneBox = this.zones.map(() => ({ x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity }));
    for (let k = 0; k < m.W * m.H; k++) {
      const zi = m.zone[k];
      if (zi < 0) continue;
      const b = this.zoneBox[zi], x = m.x0 + (k % m.W) * m.C, z = m.z0 + ((k / m.W) | 0) * m.C;
      if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x + m.C; if (z < b.z0) b.z0 = z; if (z > b.z1) b.z1 = z + m.C;
    }
    // the middle of every zone's land (for its name on the big map)
    // (the spot of every zone furthest from its edges: a zone that lies around another one still gets a clear spot)
    {
      const N = m.W * m.H, dist = new Int32Array(N).fill(-1), q = [];
      const inZone = (k) => m.zone[k] >= 0 && !m.isletOf[k] && WALKABLE[m.kind[k]];
      for (let k = 0; k < N; k++) {
        if (!inZone(k)) { dist[k] = 0; q.push(k); continue; }
        const ix = k % m.W;
        for (const n of [k - 1, k + 1, k - m.W, k + m.W]) {
          if (n < 0 || n >= N || (n === k - 1 && ix === 0) || (n === k + 1 && ix === m.W - 1)) continue;
          if (m.zone[n] !== m.zone[k]) { dist[k] = 0; q.push(k); break; }
        }
      }
      for (let h = 0; h < q.length; h++) {
        const k = q[h], ix = k % m.W;
        for (const n of [k - 1, k + 1, k - m.W, k + m.W]) {
          if (n < 0 || n >= N || dist[n] >= 0 || (n === k - 1 && ix === 0) || (n === k + 1 && ix === m.W - 1)) continue;
          dist[n] = dist[k] + 1;
          q.push(n);
        }
      }
      const best = this.zones.map(() => -1), bd = this.zones.map(() => -1);
      for (let k = 0; k < N; k++) { const zi = m.zone[k]; if (zi >= 0 && inZone(k) && dist[k] > bd[zi]) { bd[zi] = dist[k]; best[zi] = k; } }
      this.zoneCenter = best.map((k) => (k < 0 ? null : { x: m.x0 + ((k % m.W) + 0.5) * m.C, z: m.z0 + (((k / m.W) | 0) + 0.5) * m.C }));
    }
    this.campRadius = CONFIG.world.campRadius;

    // result of resolve()
    this.rx = 0;
    this.rz = 0;

    // static colliders (camp props): x, z, r triples
    this.statics = [];

    this.chunks = new Map();
    this.freeChunks = [];
    this.meshPool = {};
    this.decor = {};
    for (const type in DECOR) {
      let cap = 0;
      for (const z of this.zones) cap = Math.max(cap, Math.ceil(z.decor[type] || 0));
      this.decor[type] = { def: DECOR[type], geo: null, cap: cap + 1 };
      this.meshPool[type] = [];
    }
    this.lastCx = 1e9;
    this.lastCz = 1e9;
    this.pending = false;

    // Safe places: the camp (index 0) and the outposts of the map (4 per zone). dir names an outpost after
    // the compass point it lies towards from the middle of its zone's outposts (0 north, 1 east, 2 south, 3 west).
    // captured: outposts start in enemy hands and only count as safe once taken
    this.safes = [{ x: 0, z: 0, r: this.campRadius, zone: -1, dir: -1, captured: true }];
    this.zones.forEach((zone, zi) => {
      const ops = this.map.outposts.filter((o) => o.zone === zi);
      if (!ops.length) return;
      const mx = ops.reduce((a, o) => a + o.x, 0) / ops.length, mz = ops.reduce((a, o) => a + o.z, 0) / ops.length;
      const free = [0, 1, 2, 3];
      // the most clearly placed outposts choose first
      const want = ops.map((o) => ({ o, a: Math.atan2(o.x - mx, -(o.z - mz)) })).sort((p, q) => Math.hypot(q.o.x - mx, q.o.z - mz) - Math.hypot(p.o.x - mx, p.o.z - mz));
      for (const { o, a } of want) {
        let best = free[0], bd = 9;
        for (const d of free) { const da = Math.abs(((a - d * Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (da < bd) { bd = da; best = d; } }
        if (free.length) free.splice(free.indexOf(best), 1);
        this.safes.push({ x: o.x, z: o.z, r: CONFIG.outposts.radius, zone: zi, dir: best, captured: false });
      }
    });

    // Gate sites: places in every zone where a gate can open (from the map). They are kept free of decoration,
    // enemy packs and chests.
    this.gateSites = this.map.gates.map((g) => ({ zone: g.zone, x: g.x, z: g.z }));
    // The gates: one of each difficulty per zone. Where they stand and whether
    // they are open is decided by Gates.
    const G = CONFIG.gates;
    this.gates = [];
    this.zones.forEach((zone, zi) => {
      G.difficulties.forEach((d, di) => {
        this.gates.push({ zone: zi, diff: di, level: gateLevel(zi, di), x: 0, z: 0, open: true, gen: 0, t: 0 });
      });
    });

    // The Abyss: a gate in the camp that is always there (see world/abyss.js).
    // It comes last so the gates of saved worlds keep their numbers.
    const A = CONFIG.abyss;
    this.gates.push({ zone: this.zones.length - 1, diff: 2, level: A.unlockLevel, x: A.pos.x, z: A.pos.z, open: true, gen: 0, t: 0, abyss: true });
    // The rank trial: a gate in the camp, open while a trial is due (its zone
    // and level are set when it is entered, see Gates.enter).
    const T = CONFIG.trial;
    this.gates.push({ zone: 0, diff: 2, level: 1, x: T.pos.x, z: T.pos.z, open: false, gen: 0, t: 0, trial: true });

    this.rank = 99; // the hunter's rank (game.js keeps it up to date): crossings to higher islands are sealed
    this.buildGround();
    this.features = buildFeatures(scene, this);
    this.portalCd = 0;
    this.sealNote = 0;
    this.camp = buildCamp(scene, this);
    this.outposts = buildOutposts(scene, this.safes);
  }

  // ---- the map ------------------------------------------------------------------------
  cellIndex(x, z) {
    const m = this.map, ix = Math.floor((x - m.x0) / m.C), iz = Math.floor((z - m.z0) / m.C);
    if (ix < 0 || iz < 0 || ix >= m.W || iz >= m.H) return -1;
    return iz * m.W + ix;
  }

  // every cell gets the value (zone, island) of the nearest land (the sea and the bridges between islands too)
  fillNearest(src) {
    const m = this.map, N = m.W * m.H, out = Int8Array.from(src), q = [];
    for (let k = 0; k < N; k++) if (out[k] >= 0) q.push(k);
    for (let h = 0; h < q.length; h++) {
      const k = q[h], ix = k % m.W;
      for (const n of [k - 1, k + 1, k - m.W, k + m.W]) {
        if (n < 0 || n >= N || out[n] >= 0 || (n === k - 1 && ix === 0) || (n === k + 1 && ix === m.W - 1)) continue;
        out[n] = out[k];
        q.push(n);
      }
    }
    return out;
  }

  // the grade an island needs (the lowest zone on it): crossings and fast travel to it open at that grade
  islandRankAt(x, z) {
    const k = this.cellIndex(x, z), isl = k < 0 ? 0 : this.nearIsland[k];
    return isl < 0 ? 0 : Math.min(...this.map.islands[isl].zones);
  }

  // a random point in the box of zone zi (the caller checks that it is on the zone's land)
  randomInZone(zi, rng) {
    const b = this.zoneBox[zi];
    if (!isFinite(b.x0)) return { x: 0, z: 0 };
    return { x: b.x0 + rng() * (b.x1 - b.x0), z: b.z0 + rng() * (b.z1 - b.z0) };
  }

  // index of the zone at a world point (the nearest one at sea; 0 outside the map)
  zoneAtPos(x, z) {
    const k = this.cellIndex(x, z);
    return k < 0 ? 0 : Math.max(0, this.nearZone[k]);
  }

  // the kind of ground at a point (mapgen: SEA, LAND, LAKE, RIVER, CLIFF, PATH, BRIDGE)
  kindAt(x, z) {
    const k = this.cellIndex(x, z);
    return k < 0 ? SEA : this.map.kind[k];
  }

  // enemy level at a world point: rises from where the island is entered towards its far end
  levelAt(x, z) {
    const k = this.cellIndex(x, z);
    if (k < 0) return 1;
    const zi = this.nearZone[k], d = this.map.depth[k];
    return levelIn(Math.max(0, zi), d < 0 ? 0.5 : d);
  }

  // How blocked a point is, 0..1, smooth between the cell centres (> 0.5: the sea, a lake or a cliff).
  // Outside the map (the gate arenas lie far away) nothing blocks.
  blockedAt(x, z) {
    const m = this.map, fx = (x - m.x0) / m.C - 0.5, fz = (z - m.z0) / m.C - 0.5;
    const ix = Math.floor(fx), iz = Math.floor(fz);
    if (ix < 0 || iz < 0 || ix >= m.W - 1 || iz >= m.H - 1) return 0;
    const tx = fx - ix, tz = fz - iz, k = iz * m.W + ix;
    const a = this.cellBlocked(k), b = this.cellBlocked(k + 1), c = this.cellBlocked(k + m.W), d = this.cellBlocked(k + m.W + 1);
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }

  // 1 where a cell blocks: the sea, lakes, cliffs, and a bridge to an island of a higher rank than the hunter's
  cellBlocked(k) {
    const m = this.map, kind = m.kind[k];
    if (kind === 6 && m.bridgeOf[k] >= 0) { const c = this.features && this.features.crossings[m.bridgeOf[k]]; if (c && c.rank > this.rank) return 1; }
    return BLOCKED[kind];
  }

  // Bridges and portals (every frame): the seals of the crossings follow the hunter's rank, a portal carries
  // the hunter across, and a sealed one says which rank it needs.
  updateCrossings(game, dt) {
    const P = game.player, now = performance.now() / 1000;
    this.rank = game.rankIndex;
    this.portalCd = Math.max(0, this.portalCd - dt);
    this.sealNote = Math.max(0, this.sealNote - dt);
    if (game.gates.active >= 0 || P.dead) return;
    for (const c of this.features.crossings) {
      const locked = c.rank > this.rank;
      if (c.seal) {
        c.seal.visible = locked;
        if (locked) {
          c.seal.material.opacity = 0.35 + Math.sin(now * 2.4) * 0.1;
          if (this.sealNote <= 0 && Math.hypot(P.x - c.seal.position.x, P.z - c.seal.position.z) < 9) {
            this.sealNote = 4;
            game.hud.toast(tSealed(c.rank));
          }
        }
        continue;
      }
      for (let e = 0; e < 2; e++) {
        const end = c.ends[e], other = c.ends[1 - e];
        end.disc.material.opacity = locked ? 0.25 : 0.65 + Math.sin(now * 3 + e) * 0.12;
        if (Math.hypot(P.x - end.x, P.z - end.z) > 2.8 || this.portalCd > 0) continue;
        if (locked) {
          if (this.sealNote <= 0) { this.sealNote = 4; game.hud.toast(tSealed(c.rank)); }
          continue;
        }
        // through: a few steps out of the other portal, the army follows
        const ox = other.x - end.x, oz = other.z - end.z, d = Math.hypot(ox, oz) || 1;
        const to = this.landTarget(other.x, other.z, other.x + (ox / d) * 6, other.z + (oz / d) * 6);
        P.x = to.x; P.z = to.z;
        game.cam.snap(P.x, P.z);
        game.army.relocate(P.x, P.z);
        game.effects.burst(P.x, 1.2, P.z, 24, CONFIG.world.zones[c.rank].gateColor, 6, 0.25, 0.6);
        this.portalCd = 1.5;
        this.update(P.x, P.z, true);
        break;
      }
    }
  }

  walkable(x, z) {
    return this.blockedAt(x, z) < 0.5;
  }

  // Pushes a circle back onto the land (out of the sea, lakes and cliffs), along the slope of blockedAt.
  pushOntoLand(x, z, r) {
    const thr = 0.5 - Math.min(0.35, r / this.map.C);
    for (let it = 0; it < 3; it++) {
      const f = this.blockedAt(x, z);
      if (f <= thr) break;
      const e = 1.5, gx = (this.blockedAt(x + e, z) - this.blockedAt(x - e, z)) / (2 * e), gz = (this.blockedAt(x, z + e) - this.blockedAt(x, z - e)) / (2 * e);
      const g = Math.hypot(gx, gz);
      if (g < 1e-5) break; // deep inside: nothing sensible to do (does not happen while walking)
      const step = (f - thr) / g + 0.05;
      x -= (gx / g) * step;
      z -= (gz / g) * step;
    }
    this.rx = x;
    this.rz = z;
  }

  // the furthest walkable point on the way from (fx, fz) to (tx, tz) (dashes and teleports end on land)
  landTarget(fx, fz, tx, tz) {
    if (this.walkable(tx, tz)) return { x: tx, z: tz };
    const d = Math.hypot(tx - fx, tz - fz), n = Math.max(1, Math.ceil(d / 2));
    let lx = fx, lz = fz;
    for (let i = 1; i <= n; i++) {
      const x = fx + ((tx - fx) * i) / n, z = fz + ((tz - fz) * i) / n;
      if (!this.walkable(x, z)) break;
      lx = x; lz = z;
    }
    return { x: lx, z: lz };
  }

  // index of the (captured) safe place (0 = camp) at (x, z), or -1
  safeIndexAt(x, z) {
    const S = this.safes;
    for (let i = 0; i < S.length; i++) {
      if (!S[i].captured) continue;
      const dx = x - S[i].x, dz = z - S[i].z;
      if (dx * dx + dz * dz < S[i].r * S[i].r) return i;
    }
    return -1;
  }

  nearSafe(x, z, extra) {
    const S = this.safes;
    for (let i = 0; i < S.length; i++) {
      const dx = x - S[i].x, dz = z - S[i].z, r = S[i].r + extra;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  // Pushes a circle out of every safe place (enemies use this). Result in rx / rz.
  pushOutOfSafe(x, z, r) {
    const S = this.safes;
    for (let i = 0; i < S.length; i++) {
      if (!S[i].captured) continue;
      const dx = x - S[i].x, dz = z - S[i].z, m = S[i].r + r + 1.2;
      const d2 = dx * dx + dz * dz;
      if (d2 < m * m && d2 > 1e-4) {
        const k = m / Math.sqrt(d2);
        x = S[i].x + dx * k;
        z = S[i].z + dz * k;
      }
    }
    this.rx = x;
    this.rz = z;
  }

  // near a place where a gate can open
  nearGate(x, z, dist) {
    for (const g of this.gateSites) {
      const dx = g.x - x, dz = g.z - z;
      if (dx * dx + dz * dz < dist * dist) return true;
    }
    return false;
  }

  // ---- ground and water -------------------------------------------------------------
  // The ground is split into square tiles (only where there is land near), so the camera draws just the few it
  // sees. Vertex colours come from the zone under them; the ground sinks under the sea, the lakes and (a
  // little) the rivers, and one water surface lies over all of it, so coasts and banks slope into the water.
  buildGround() {
    const T = CONFIG.world.groundTile, C = CONFIG.world.groundCell, n = Math.round(T / C), m = this.map;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const seed = this.seed;
    const rnd = (ix, iz, k) => hashSeed(seed, ix * 7 + k, iz) / 4294967296;
    const W = CONFIG.world.water;
    const deep = new THREE.Color(W.bed), sand = new THREE.Color(W.sand), rockC = new THREE.Color(W.cliff), pathC = new THREE.Color(W.path);
    // water depth around a point (bilinear between the cell centres): 1 = sea or lake, rivers count less
    const WET = [1, 0, 1, 0.45, 0, 0, 1];
    const wetAt = (x, z) => {
      const fx = (x - m.x0) / m.C - 0.5, fz = (z - m.z0) / m.C - 0.5;
      const ix = Math.max(0, Math.min(m.W - 2, Math.floor(fx))), iz = Math.max(0, Math.min(m.H - 2, Math.floor(fz)));
      const tx = Math.max(0, Math.min(1, fx - ix)), tz = Math.max(0, Math.min(1, fz - iz)), k = iz * m.W + ix, K = m.kind;
      return (WET[K[k]] * (1 - tx) + WET[K[k + 1]] * tx) * (1 - tz) + (WET[K[k + m.W]] * (1 - tx) + WET[K[k + m.W + 1]] * tx) * tz;
    };
    // one index buffer shared by all tiles
    const idx = [];
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const index = new THREE.Uint16BufferAttribute(idx, 1);
    this.ground = new THREE.Group();
    const tx0 = Math.floor(m.x0 / T), tx1 = Math.ceil(m.x1 / T), tz0 = Math.floor(m.z0 / T), tz1 = Math.ceil(m.z1 / T);
    for (let tz = tz0; tz < tz1; tz++) {
      for (let tx = tx0; tx < tx1; tx++) {
        const x0 = tx * T, z0 = tz * T;
        // only tiles with land (or a shore) in them
        let land = false;
        for (let z = z0 - m.C; z <= z0 + T + m.C && !land; z += m.C / 2) for (let x = x0 - m.C; x <= x0 + T + m.C && !land; x += m.C / 2) {
          const k = this.cellIndex(x, z);
          if (k >= 0 && m.kind[k] !== SEA) land = true;
        }
        if (!land) continue;
        const pos = new Float32Array((n + 1) * (n + 1) * 3);
        const col = new Float32Array((n + 1) * (n + 1) * 3);
        let k = 0;
        for (let j = 0; j <= n; j++) {
          for (let i = 0; i <= n; i++) {
            const ix = tx * n + i, iz = tz * n + j;
            const x = ix * C, z = iz * C;
            const wet = wetAt(x, z), ci = this.cellIndex(x, z), kind = ci < 0 ? SEA : m.kind[ci];
            const zi = this.zoneAtPos(x, z), zone = this.zones[zi];
            const gc = zone.groundColors;
            _c.setHex(gc[(rnd(ix, iz, 2) * gc.length) | 0]);
            _c.multiplyScalar(0.9 + rnd(ix, iz, 3) * 0.2);
            if (kind === CLIFF) _c.lerp(rockC, 0.75);
            else if (kind === PATH) _c.lerp(pathC, 0.55);
            // the bank: sand towards the water, the bed below it
            if (wet > 0.2) _c.lerp(sand, Math.min(1, (wet - 0.2) * 3) * 0.6);
            if (wet > 0.5) _c.lerp(deep, Math.min(1, (wet - 0.5) * 2.2));
            const y = wet > 0.42 ? -(wet - 0.42) * W.depth : 0;
            pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
            col[k] = _c.r; col[k + 1] = _c.g; col[k + 2] = _c.b;
            k += 3;
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.setIndex(index);
        g.computeVertexNormals();
        g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, material);
        mesh.matrixAutoUpdate = false;
        this.ground.add(mesh);
      }
    }
    this.scene.add(this.ground);
    // the water: one surface over the whole map (and far beyond, so the sea never ends in view)
    const pad = 3000, wg = new THREE.PlaneGeometry(m.x1 - m.x0 + pad * 2, m.z1 - m.z0 + pad * 2);
    wg.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(wg, waterMaterial(new THREE.MeshLambertMaterial({ color: W.color, transparent: true, opacity: W.opacity, depthWrite: false })));
    this.water.position.set((m.x0 + m.x1) / 2, W.level, (m.z0 + m.z1) / 2);
    this.water.renderOrder = 1;
    this.water.updateMatrix();
    this.water.matrixAutoUpdate = false;
    this.scene.add(this.water);
  }

  // ---- collision ----------------------------------------------------------
  addStatic(x, z, r) {
    this.statics.push(x, z, r);
  }

  // Pushes a circle out of all nearby colliders. Result in this.rx / this.rz.
  resolve(x, z, r) {
    const cr = this.campRadius + 4;
    if (x * x + z * z < cr * cr) {
      const s = this.statics;
      for (let i = 0; i < s.length; i += 3) {
        const dx = x - s[i], dz = z - s[i + 1], min = r + s[i + 2];
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2), k = (min - d) / d;
          x += dx * k; z += dz * k;
        }
      }
    }
    const cs = CONFIG.world.chunkSize;
    const m = r + 1.6;
    const cx0 = Math.floor((x - m) / cs), cx1 = Math.floor((x + m) / cs);
    const cz0 = Math.floor((z - m) / cs), cz1 = Math.floor((z + m) / cs);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const ch = this.chunks.get(chunkKey(cx, cz));
        if (!ch) continue;
        const col = ch.col;
        for (let j = 0, n = ch.nCol * 3; j < n; j += 3) {
          const dx = x - col[j], dz = z - col[j + 1], min = r + col[j + 2];
          const d2 = dx * dx + dz * dz;
          if (d2 < min * min && d2 > 1e-6) {
            const d = Math.sqrt(d2), k = (min - d) / d;
            x += dx * k; z += dz * k;
          }
        }
      }
    }
    // the landmarks (a few big ones, one per island)
    for (const l of this.features ? this.features.landmarks : []) {
      const dx = x - l.x, dz = z - l.z, min = r + l.r, d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-6) { const d = Math.sqrt(d2), k = (min - d) / d; x += dx * k; z += dz * k; }
    }
    // the land's edges: the sea, lakes and cliffs
    this.pushOntoLand(x, z, r);
  }

  // ---- decoration streaming ----------------------------------------------
  update(px, pz, force) {
    const cs = CONFIG.world.chunkSize;
    const pcx = Math.floor(px / cs), pcz = Math.floor(pz / cs);
    if (!force && !this.pending && pcx === this.lastCx && pcz === this.lastCz) return;
    this.lastCx = pcx;
    this.lastCz = pcz;
    const R = gfx.decorRadius;
    const span = Math.ceil(R / cs);
    let budget = force ? 999 : 2;
    this.pending = false;
    for (let cx = pcx - span; cx <= pcx + span; cx++) {
      for (let cz = pcz - span; cz <= pcz + span; cz++) {
        const dx = (cx + 0.5) * cs - px, dz = (cz + 0.5) * cs - pz;
        if (dx * dx + dz * dz > R * R) continue;
        if (this.chunks.has(chunkKey(cx, cz))) continue;
        if (budget <= 0) { this.pending = true; continue; }
        this.loadChunk(cx, cz);
        budget--;
      }
    }
    this.lodDecor(px, pz);
    // unload far chunks
    const U = R + cs * 1.5;
    for (const ch of this.chunks.values()) {
      const dx = (ch.cx + 0.5) * cs - px, dz = (ch.cz + 0.5) * cs - pz;
      if (dx * dx + dz * dz > U * U) this.unloadChunk(ch);
    }
  }

  // near chunks show the detailed models, far ones the plain ones (checked when the hunter enters a chunk)
  lodDecor(px, pz) {
    const cs = CONFIG.world.chunkSize, L2 = DECOR_LOD * DECOR_LOD;
    for (const ch of this.chunks.values()) {
      const dx = (ch.cx + 0.5) * cs - px, dz = (ch.cz + 0.5) * cs - pz, near = dx * dx + dz * dz <= L2;
      for (let i = 0; i < ch.meshes.length; i++) { const d = this.decor[ch.types[i]], g = near ? d.geo : d.far; if (ch.meshes[i].geometry !== g) ch.meshes[i].geometry = g; }
    }
  }

  takeMesh(type) {
    const pool = this.meshPool[type];
    if (pool.length) return pool.pop();
    const d = this.decor[type];
    if (!d.geo) {
      d.geo = d.def.build();
      if (!d.def.glow) bakeFootShade(d.geo); // darker towards the foot (looks like ambient occlusion)
      // far away: the plain model of the same shape (render/geo.js), fewer triangles
      d.far = d.geo;
      if (isFine()) { const round = isRound(); setFine(false); d.far = d.def.build(); setFine(true, round); if (!d.def.glow) bakeFootShade(d.far); d.far.computeBoundingBox(); }
      d.geo.computeBoundingBox();
      // plants sway in the wind (one material per type: the sway is scaled to its height)
      const base = d.def.glow ? glowMaterial : flatMaterial;
      d.mat = d.def.surface ? surfaceMaterial(base, d.def.surface) : d.def.wind ? windMaterial(base, d.geo.boundingBox.max.y, d.def.wind) : base;
    }
    const mesh = new THREE.InstancedMesh(d.geo, d.mat, d.cap);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(d.cap * 3).fill(1), 3);
    mesh.boundingSphere = new THREE.Sphere();
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = !d.def.glow && d.def.shadow !== false; // used when shadow maps are on (small plants do not cast)
    if (d.def.shadow === false) mesh.userData.noShadow = true;
    if (d.def.glow) mesh.userData.glow = true; // shines on "ultra" (render/bloom.js)
    return mesh;
  }

  loadChunk(cx, cz) {
    const cs = CONFIG.world.chunkSize;
    const ch = this.freeChunks.pop() || {
      cx: 0, cz: 0, key: 0, meshes: [], types: [], col: new Float32Array(MAX_CHUNK_COLLIDERS * 3), nCol: 0,
    };
    ch.cx = cx; ch.cz = cz; ch.key = chunkKey(cx, cz); ch.nCol = 0;
    this.chunks.set(ch.key, ch);

    const rng = mulberry32(hashSeed(this.seed, cx, cz));
    const x0 = cx * cs, z0 = cz * cs;
    const hd = cs * 0.7072;
    // the zones in this chunk (its corners and middle); every piece is checked against its own spot
    const here = new Set();
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) {
      const k = this.cellIndex(x0 + u * cs, z0 + v * cs);
      if (k >= 0 && this.map.zone[k] >= 0) here.add(this.map.zone[k]);
    }
    for (const zi of here) {
      const zone = this.zones[zi];
      for (const type in zone.decor) {
        const d = this.decor[type];
        const dens = zone.decor[type];
        const n = Math.floor(dens) + (rng() < dens % 1 ? 1 : 0);
        let mesh = null, cnt = 0;
        for (let k = 0; k < n; k++) {
          const x = x0 + rng() * cs, z = z0 + rng() * cs;
          const sc = d.def.scale[0] + rng() * (d.def.scale[1] - d.def.scale[0]);
          const rot = rng() * Math.PI * 2;
          const tint = rng();
          const ck = this.cellIndex(x, z);
          if (ck < 0 || this.map.zone[ck] !== zi || this.map.kind[ck] !== LAND) continue; // no plants in water, on paths or cliffs
          if (this.nearGate(x, z, GATE_CLEAR) || this.nearSafe(x, z, 2)) continue;
          if (!mesh) mesh = this.takeMesh(type);
          _q.setFromAxisAngle(_up, rot);
          _m.compose(_p.set(x, 0, z), _q, _s.set(sc, sc, sc));
          mesh.setMatrixAt(cnt, _m);
          if (d.def.tint === 'flower') _c.setHex(FLOWER_COLORS[(tint * FLOWER_COLORS.length) | 0]);
          else _c.setScalar(0.82 + tint * 0.36);
          mesh.setColorAt(cnt, _c);
          cnt++;
          if (d.def.collide > 0 && ch.nCol < MAX_CHUNK_COLLIDERS) {
            const o = ch.nCol++ * 3;
            ch.col[o] = x; ch.col[o + 1] = z; ch.col[o + 2] = d.def.collide * sc;
          }
        }
        if (mesh) {
          mesh.count = cnt;
          mesh.instanceMatrix.needsUpdate = true;
          mesh.instanceColor.needsUpdate = true;
          mesh.boundingSphere.center.set(x0 + cs / 2, 2, z0 + cs / 2);
          mesh.boundingSphere.radius = hd + 4;
          this.scene.add(mesh);
          ch.meshes.push(mesh);
          ch.types.push(type);
        }
      }
    }
  }

  unloadChunk(ch) {
    for (let i = 0; i < ch.meshes.length; i++) {
      this.scene.remove(ch.meshes[i]);
      this.meshPool[ch.types[i]].push(ch.meshes[i]);
    }
    ch.meshes.length = 0;
    ch.types.length = 0;
    this.chunks.delete(ch.key);
    this.freeChunks.push(ch);
  }
}
