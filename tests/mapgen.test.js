// The archipelago map (src/world/mapgen.js): same seed, same map; every island reachable; places on land.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMap, MAP, SEA, LAND, PATH } from '../src/world/mapgen.js';

const at = (m, x, z) => m.kind[Math.floor((z - m.z0) / m.C) * m.W + Math.floor((x - m.x0) / m.C)];

test('the same seed gives the same map', () => {
  const a = generateMap(777), b = generateMap(777);
  assert.equal(a.W, b.W);
  assert.equal(a.H, b.H);
  assert.deepEqual(Array.from(a.kind.slice(0, 5000)), Array.from(b.kind.slice(0, 5000)));
  assert.deepEqual(a.outposts, b.outposts);
});

test('islands, crossings and places', () => {
  for (const seed of [1, 12345, 2026]) {
    const m = generateMap(seed);
    assert.equal(m.islands.length, MAP.islands.length);
    assert.equal(m.crossings.length, MAP.islands.length - 1, 'every island is reached from the one before');
    for (const c of m.crossings) assert.ok(c.type === 'bridge' || c.type === 'portal');
    assert.notEqual(at(m, m.camp.x, m.camp.z), SEA, 'the camp stands on land');
    for (const o of [...m.outposts, ...m.gates]) assert.ok([LAND, PATH].includes(at(m, o.x, o.z)), 'outposts and gates stand on land');
    assert.ok(m.outposts.length >= MAP.islands.length * MAP.outposts);
  }
});

test('every zone has land, levels rise with the depth', async () => {
  const { CONFIG } = await import('../src/config.js');
  const { levelIn } = await import('../src/core/levels.js');
  const m = generateMap(4242);
  CONFIG.world.zones.forEach((z, zi) => {
    assert.ok(m.area[zi] > 2e5, 'zone ' + z.id + ' has land');
    assert.equal(levelIn(zi, 0), z.level);
    assert.equal(levelIn(zi, 1), z.levelTo);
  });
  for (let k = 0; k < m.W * m.H; k += 97) if (m.zone[k] >= 0) assert.ok(m.depth[k] >= 0 && m.depth[k] <= 1);
});

test('from the camp everything can be reached (bridges open, portals as jumps)', async () => {
  const { reachable } = await import('../src/world/mapgen.js');
  for (let seed = 100; seed < 125; seed++) {
    const m = generateMap(seed), r = reachable(m);
    const ok = (p) => r[m.cellOf(p.x, p.z).iz * m.W + m.cellOf(p.x, p.z).ix] === 1;
    assert.equal(m.unreached, 0, 'seed ' + seed + ': nothing had to be dropped');
    for (const o of m.outposts) assert.ok(ok(o), 'seed ' + seed + ': outpost reachable');
    for (const g of m.gates) assert.ok(ok(g), 'seed ' + seed + ': gate site reachable');
    m.islands.forEach((s, i) => assert.ok(ok(s.entry), 'seed ' + seed + ': island ' + i + ' reachable'));
    for (const c of m.crossings) if (c.ends) for (const e of c.ends) assert.ok(ok(e), 'seed ' + seed + ': portal end on reachable land');
  }
});
