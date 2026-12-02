// What waits at the places of interest and on the islets (world/mapgen.js pois / islets):
//  - a shrine:            a blessing once (XP, and every blessing a little damage and health for good)
//  - a natural treasure:  a herb, a fruit or a crystal of the island's rarity; eaten, it raises one bonus for good
//  - a lore stone:        a piece of the world's past in the System's words, and XP
//  - every islet:         a waystone on the shore of its island and one on the islet (they carry the hunter over
//                         the water, sealed like the crossings until the island's grade), and on the islet a treasure
//                         cache (items and a natural treasure one rarity higher) and a lore stone
// Everything is placed by its own random numbers from the world seed (the map itself stays the same). What was
// used is saved by index. The System tells what happened (ui/system.js).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { mulberry32, hashSeed } from '../core/rng.js';
import { TIERS } from '../core/mastery.js';
import { rollLoot } from '../core/items.js';
import { t } from '../strings.js';
import { play } from '../core/sfx.js';

export const KINDS = ['shrine', 'treasure', 'lore'];
const REACH = 3.2; // how near the hunter has to come
// the bonus a natural treasure raises (share per treasure at rarity 0; x (1 + 0.25 x rarity))
export const TREASURE = [
  { key: 'hp', v: 0.012 }, { key: 'mana', v: 0.015 }, { key: 'damage', v: 0.01 }, { key: 'crit', v: 0.004 }, { key: 'speed', v: 0.005 },
];
export const BLESSING = { damage: 0.004, hp: 0.004 }; // per shrine
export const LORE = 10; // lore texts (strings.js 'lore.<n>')
export const HERBS = 8; // treasure names per kind of bonus (strings.js 'herb.<key>.<n>')
const COLOR = { shrine: 0x9fd2ff, treasure: 0x7dff9a, lore: 0xd8c7a0, cache: 0xffd24a, stone: 0x8fb8ff };

export function treasureValue(T, rarity) {
  return T.v * (1 + 0.25 * rarity);
}

// the places (pure: no scene, no DOM; node --test)
export function makePlaces(world, seed) {
  const m = world.map, rng = mulberry32(hashSeed(seed, 7070, 3)), list = [], stones = [];
  // a walkable spot near (x, z), not on the chest of the place
  const near = (x, z, r0) => {
    for (let k = 0; k < 12; k++) {
      const a = rng() * 6.28, r = r0 + k * 0.8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (world.blockedAt(px, pz) < 0.05) return { x: px, z: pz };
    }
    return null;
  };
  m.pois.forEach((p) => {
    const roll = rng(), kind = roll < 0.38 ? 'shrine' : roll < 0.73 ? 'treasure' : 'lore';
    const at = near(p.x, p.z, 6);
    if (!at) return;
    list.push({ kind, x: at.x, z: at.z, rank: world.islandRankAt(at.x, at.z), t: Math.floor(rng() * 1000) });
  });
  // the islets: a waystone pair, a cache and a lore stone
  m.islets.forEach((s, j) => {
    const P = m.islands[s.of];
    if (!P) return;
    const dx = P.x - s.x, dz = P.z - s.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    const cell = (x, z) => world.cellIndex(x, z);
    // the last land of the islet towards its island, and the first land of the island
    let a = null, b = null;
    for (let r = 0; r < d; r += 3) {
      const x = s.x + ux * r, z = s.z + uz * r, k = cell(x, z);
      if (k < 0) break;
      const land = world.blockedAt(x, z) < 0.05;
      if (!b && land && m.isletOf[k] && m.island[k] === s.of) a = { x, z };
      if (a && land && !m.isletOf[k] && m.island[k] === s.of) { b = { x, z }; break; }
    }
    if (!a || !b) return;
    // a little back from the water on both sides
    const back = (q, sx, sz) => { for (let r = 9; r >= 0; r -= 3) { const x = q.x + sx * r, z = q.z + sz * r; if (world.blockedAt(x, z) < 0.05) return { x, z }; } return q; };
    a = back(a, -ux, -uz);
    b = back(b, ux, uz);
    const rank = world.islandRankAt(b.x, b.z);
    stones.push({ j, a, b, rank });
    const c = near(s.x, s.z, 0) || a;
    list.push({ kind: 'cache', x: c.x, z: c.z, rank, islet: j, t: Math.floor(rng() * 1000) });
    const l = near(c.x, c.z, 7);
    if (l) list.push({ kind: 'lore', x: l.x, z: l.z, rank, islet: j, t: Math.floor(rng() * 1000) });
  });
  return { list, stones };
}

export class Places {
  constructor(game, saved) {
    this.game = game;
    const W = game.world, P = makePlaces(W, game.seed);
    this.list = P.list;
    this.stones = P.stones;
    const s = saved || {};
    this.used = new Set(Array.isArray(s.used) ? s.used.filter((i) => Number.isInteger(i) && i >= 0 && i < this.list.length) : []);
    this.bonus = {}; // what the natural treasures and blessings give, for good
    for (const k in s.bonus || {}) if (typeof s.bonus[k] === 'number' && isFinite(s.bonus[k])) this.bonus[k] = s.bonus[k];
    this.t = 0;
    this.cd = 0;
    this.note = 0;
    this.build(game.scene);
  }

  serialize() {
    return { used: [...this.used], bonus: { ...this.bonus } };
  }

  addBonus(b) {
    for (const k in this.bonus) b[k] = (b[k] || 0) + this.bonus[k];
  }

  add(key, v) {
    this.bonus[key] = Math.round(((this.bonus[key] || 0) + v) * 100000) / 100000;
  }

  // ---- the look: one small model per kind, all of a kind in one InstancedMesh
  build(scene) {
    const geo = {
      shrine: new THREE.CylinderGeometry(0.5, 0.8, 3.2, 6).translate(0, 1.6, 0),
      treasure: new THREE.OctahedronGeometry(0.75).translate(0, 1.1, 0),
      lore: new THREE.BoxGeometry(1.6, 2.2, 0.5).translate(0, 1.1, 0),
      cache: new THREE.BoxGeometry(1.8, 1.1, 1.2).translate(0, 0.55, 0),
    };
    this.group = new THREE.Group();
    this.mesh = {};
    for (const kind in geo) {
      const items = this.list.map((p, i) => ({ p, i })).filter((o) => o.p.kind === kind);
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x202030 }); // the colour is per instance
      const mesh = new THREE.InstancedMesh(geo[kind], mat, Math.max(1, items.length));
      mesh.userData.items = items;
      mesh.frustumCulled = false;
      this.mesh[kind] = mesh;
      this.group.add(mesh);
    }
    // the waystones: a ring and a glowing disc on each end
    this.stoneMeshes = this.stones.map((st) => {
      const ends = [st.a, st.b].map((e) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.3, 6, 16), new THREE.MeshLambertMaterial({ color: 0x40506a, flatShading: true }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(e.x, 0.15, e.z);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), new THREE.MeshBasicMaterial({ color: COLOR.stone, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }));
        disc.rotation.x = -Math.PI / 2;
        disc.position.set(e.x, 0.2, e.z);
        this.group.add(ring, disc);
        return disc;
      });
      return ends;
    });
    scene.add(this.group);
    this.refresh();
  }

  // the places used stay, dark and small
  refresh() {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const kind in this.mesh) {
      const mesh = this.mesh[kind], items = mesh.userData.items;
      items.forEach((o, n) => {
        const used = this.used.has(o.i), sc = used ? (kind === 'treasure' ? 0.001 : 0.7) : 1;
        q.setFromAxisAngle(up, o.p.t);
        mesh.setMatrixAt(n, M.compose(p.set(o.p.x, used ? -0.3 : 0, o.p.z), q, s.set(sc, sc, sc)));
        mesh.setColorAt(n, new THREE.Color(used ? 0x3a3a46 : COLOR[kind]));
      });
      mesh.count = items.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  update(dt) {
    const g = this.game, P = g.player, now = performance.now() / 1000;
    if (this.cd > 0) this.cd -= dt;
    if (this.note > 0) this.note -= dt;
    if (P.dead || g.gates.active >= 0) return;
    // the treasures float
    const tm = this.mesh.treasure;
    if (tm) tm.position.y = Math.sin(now * 2) * 0.15;
    // the waystones: stepping on one carries the hunter to the other (sealed until the island's grade)
    for (let w = 0; w < this.stones.length; w++) {
      const st = this.stones[w], [da, db] = this.stoneMeshes[w], locked = st.rank > g.rankIndex;
      da.material.opacity = db.material.opacity = locked ? 0.18 : 0.5 + Math.sin(now * 3 + w) * 0.15;
      if (this.cd > 0) continue;
      for (const [from, to] of [[st.a, st.b], [st.b, st.a]]) {
        if (Math.hypot(P.x - from.x, P.z - from.z) > 1.8) continue;
        if (locked) { if (this.note <= 0) { this.note = 4; g.hud.toast(t('map.sealed', { rank: CONFIG.levels.rankNames[st.rank] })); } continue; }
        const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1;
        const out = g.world.landTarget(to.x, to.z, to.x + (dx / d) * 4, to.z + (dz / d) * 4);
        P.x = out.x; P.z = out.z;
        g.cam.snap(P.x, P.z);
        g.army.relocate(P.x, P.z);
        g.world.update(P.x, P.z, true);
        g.effects.burst(P.x, 1, P.z, 24, COLOR.stone, 6, 0.24, 0.6);
        play('arise');
        this.cd = 1.5;
        if (!st.seen) { st.seen = true; g.sys?.say('waystone', {}); }
        return;
      }
    }
    if ((this.t -= dt) > 0) return;
    this.t = 0.2;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      if (this.used.has(i) || Math.abs(P.x - p.x) > REACH || Math.abs(P.z - p.z) > REACH) continue;
      if (Math.hypot(P.x - p.x, P.z - p.z) > REACH) continue;
      // a cache opens once its guardian and escorts are down (entities/enemies.js guards)
      if (p.kind === 'cache' && this.guarded(p.islet)) { if (this.note <= 0) { this.note = 4; g.hud.toast(t('place.guarded')); } continue; }
      this.use(i);
      break;
    }
  }

  // an islet's guardian (or one of its escorts) still lives
  guarded(j) {
    const E = this.game.enemies, list = E.guards && E.guards[j];
    return !!list && list.some((i) => E.alive[i]);
  }

  // the hunter found place i
  use(i) {
    const g = this.game, P = g.player, p = this.list[i], rar = Math.min(TIERS.length - 1, p.rank + (p.kind === 'cache' ? 1 : 0));
    this.used.add(i);
    g.profile.places++;
    if (p.kind === 'shrine') {
      for (const k in BLESSING) this.add(k, BLESSING[k]);
      P.addXp(Math.round(P.xpNeed() * 0.4));
      g.sys?.say('place', { what: t('place.shrine'), gain: t('place.blessing', { d: BLESSING.damage * 100, h: BLESSING.hp * 100 }) });
    } else if (p.kind === 'lore') {
      P.addXp(Math.round(P.xpNeed() * 0.25));
      g.sys?.say('lore', { text: t('lore.' + (p.t % LORE)) });
    } else {
      // a natural treasure (the cache: one rarity higher, and items)
      const T = TREASURE[p.t % TREASURE.length], v = treasureValue(T, rar);
      this.add(T.key, v);
      const name = t('herb.' + T.key + '.' + (p.t % HERBS));
      g.sys?.say(p.kind === 'cache' ? 'treasure' : 'place', p.kind === 'cache'
        ? { name, tier: t('tier.' + TIERS[rar]), gain: `+${Math.round(v * 1000) / 10} % ${t('prog.b.' + T.key)}` }
        : { what: `[${name} (${t('tier.' + TIERS[rar])})]`, gain: `+${Math.round(v * 1000) / 10} % ${t('prog.b.' + T.key)}` });
      if (p.kind === 'cache') {
        const lv = g.world.levelAt(p.x, p.z);
        for (let k = 0; k < 3; k++) { const a = k * 2.1; g.loot.drop(p.x + Math.cos(a) * 1.8, p.z + Math.sin(a) * 1.8, rollLoot(lv, P.luck + 1, P.known)); }
      }
    }
    g.effects.burst(p.x, 1.2, p.z, 30, COLOR[p.kind], 6, 0.24, 0.8);
    play('chest');
    P.recalc();
    this.refresh();
    g.save();
  }
}
