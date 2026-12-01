// What stands on the map besides the decoration (world/mapgen.js):
//  - cliffs: rows of big rocks along the cliff lines (they block like walls; the rocks only show it)
//  - bridges between neighbouring islands, portals where the sea is too wide
//  - a landmark on every island, seen from far away
// A crossing to an island of a higher rank is sealed until the hunter has that rank: a shimmering barrier
// across the bridge, a dark portal (World.blockedAt keeps the hunter off a sealed bridge).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { mulberry32, hashSeed } from '../core/rng.js';
import { flatMaterial } from '../render/geo.js';
import { DECOR } from '../render/models/props.js';
import { CLIFF } from './mapgen.js';

const BLOCK = 256; // cliff rocks are grouped in squares of this size (each group is culled on its own)
// the rock of the cliffs and the landmark of every zone (decoration models, much bigger)
const CLIFF_ROCK = ['rock', 'rock', 'rock', 'rock', 'iceRock', 'basalt', 'stormRock', 'stormRock', 'rock', 'basalt'];
const LANDMARK = [
  { type: 'tree', scale: 7 }, { type: 'pine', scale: 7 }, { type: 'deadTree', scale: 7 }, { type: 'pillar', scale: 6 },
  { type: 'iceRock', scale: 6 }, { type: 'emberCrystal', scale: 7 }, { type: 'shardCrystal', scale: 7 }, { type: 'pylon', scale: 6 },
  { type: 'skull', scale: 6 }, { type: 'voidSpire', scale: 6 },
];
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

export function buildFeatures(scene, world) {
  const m = world.map, group = new THREE.Group(), geos = {};
  const geo = (type) => geos[type] || (geos[type] = DECOR[type].build());
  const rng = mulberry32(hashSeed(world.seed, 5150, 7));

  // ---- cliffs: one rock per cliff cell, grouped by square
  const blocks = new Map();
  for (let k = 0; k < m.W * m.H; k++) {
    if (m.kind[k] !== CLIFF) continue;
    const x = m.x0 + ((k % m.W) + 0.5) * m.C, z = m.z0 + (((k / m.W) | 0) + 0.5) * m.C;
    const zi = Math.max(0, world.nearZone[k]), type = CLIFF_ROCK[zi] || 'rock';
    const key = Math.floor(x / BLOCK) * 100000 + Math.floor(z / BLOCK) + '|' + type;
    if (!blocks.has(key)) blocks.set(key, { type, list: [] });
    blocks.get(key).list.push(x, z);
  }
  for (const { type, list } of blocks.values()) {
    const n = list.length / 2;
    const mesh = new THREE.InstancedMesh(geo(type), DECOR[type].glow ? glowMat : flatMaterial, n * 2);
    let cx = 0, cz = 0, c = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 2; j++) {
        const x = list[i * 2] + (rng() - 0.5) * 10, z = list[i * 2 + 1] + (rng() - 0.5) * 10, sc = 3.2 + rng() * 2.6;
        _q.setFromAxisAngle(_up, rng() * 6.28);
        mesh.setMatrixAt(c++, _m.compose(_p.set(x, -0.3, z), _q, _s.set(sc, sc * (0.8 + rng() * 0.7), sc)));
        cx += x; cz += z;
      }
    }
    mesh.count = c;
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }

  // ---- crossings
  const plank = new THREE.MeshLambertMaterial({ color: 0x7a5634, flatShading: true });
  const rope = new THREE.MeshLambertMaterial({ color: 0x4a3420, flatShading: true });
  const crossings = m.crossings.map((c, ci) => {
    const to = m.islands[c.to], rank = Math.min(...to.zones);
    const zone = CONFIG.world.zones[rank];
    const g = new THREE.Group();
    const dx = c.bx - c.ax, dz = c.bz - c.az, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    const out = { ci, rank, type: c.type, ax: c.ax, az: c.az, bx: c.bx, bz: c.bz, group: g, seal: null };
    if (c.type === 'bridge') {
      // deck and rails from shore to shore (a little onto the land on both sides)
      const L = len + 24, deck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.5, L), plank);
      deck.position.set((c.ax + c.bx) / 2, -0.05, (c.az + c.bz) / 2);
      deck.rotation.y = yaw;
      g.add(deck);
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, L), rope);
        rail.position.set(deck.position.x + Math.cos(yaw) * side * 4.3, 1.1, deck.position.z - Math.sin(yaw) * side * 4.3);
        rail.rotation.y = yaw;
        g.add(rail);
        for (let t = 0; t <= L; t += 10) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), rope);
          const f = t / L - 0.5;
          post.position.set(deck.position.x + dx / len * f * L + Math.cos(yaw) * side * 4.3, 0.5, deck.position.z + dz / len * f * L - Math.sin(yaw) * side * 4.3);
          g.add(post);
        }
      }
      // the seal: a shimmering wall at the near end, in the colour of the island behind it
      const seal = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshBasicMaterial({ color: zone.gateColor, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      seal.position.set(c.ax + dx / len * 4, 2.4, c.az + dz / len * 4);
      seal.rotation.y = yaw;
      g.add(seal);
      out.seal = seal;
    } else {
      // a portal on each shore (stepping in carries the hunter to the other one)
      const mc = m.crossings[ci];
      for (const [e, a] of [[mc.ends[0], yaw], [mc.ends[1], yaw + Math.PI]]) {
        // the ends lie on the main land of both islands (world/mapgen.js)
        const ex = e.x, ez = e.z;
        const frame = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.45, 6, 20), new THREE.MeshLambertMaterial({ color: 0x3a3448, flatShading: true }));
        frame.position.set(ex, 2.8, ez);
        frame.rotation.y = a;
        const disc = new THREE.Mesh(new THREE.CircleGeometry(2.3, 24), new THREE.MeshBasicMaterial({ color: zone.gateColor, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
        disc.position.copy(frame.position);
        disc.rotation.y = a;
        disc.userData.glow = true;
        g.add(frame, disc);
        (out.ends || (out.ends = [])).push({ x: ex, z: ez, disc });
      }
    }
    group.add(g);
    return out;
  });

  // ---- landmarks
  const landmarks = m.landmarks.map((l) => {
    const zi = Math.max(0, l.zone), L = LANDMARK[zi] || LANDMARK[0];
    const mesh = new THREE.Mesh(geo(L.type), DECOR[L.type].glow ? glowMat : flatMaterial);
    mesh.position.set(l.x, 0, l.z);
    mesh.scale.setScalar(L.scale);
    mesh.rotation.y = rng() * 6.28;
    mesh.castShadow = true;
    group.add(mesh);
    return { x: l.x, z: l.z, r: (DECOR[L.type].collide || 0.8) * L.scale };
  });

  scene.add(group);
  return { group, crossings, landmarks };
}
