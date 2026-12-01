// Draws the map of a seed as a PNG (no browser needed): node tools/mapPreview.mjs <seed> <out.png> [pixels per cell]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { generateMap, SEA, LAND, LAKE, RIVER, CLIFF, PATH, BRIDGE } from '../src/world/mapgen.js';
import { CONFIG } from '../src/config.js';

const seed = Number(process.argv[2] || 12345) >>> 0;
const out = process.argv[3] || 'map.png';
const S = Number(process.argv[4] || 3);
const m = generateMap(seed);
const Wp = m.W * S, Hp = m.H * S;
const img = Buffer.alloc(Wp * Hp * 3);
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= Wp || y >= Hp) return; const o = (y * Wp + x) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; };
const shade = (c, f) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * f))));

for (let iz = 0; iz < m.H; iz++) for (let ix = 0; ix < m.W; ix++) {
  const k = iz * m.W + ix;
  let c;
  switch (m.kind[k]) {
    case SEA: { // deeper further from any land
      let near = 0;
      for (let d = 1; d <= 6 && !near; d++) for (const [o, p] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const q = (iz + p) * m.W + ix + o; if (q >= 0 && q < m.kind.length && m.kind[q] !== SEA) near = d; }
      c = near ? rgb(0x1d3f63) : rgb(0x0e2138); if (near) c = shade(c, 1.25 - near * 0.06); break;
    }
    case LAKE: c = rgb(0x2c5d8c); break;
    case RIVER: c = rgb(0x3a7ab8); break;
    case CLIFF: c = rgb(0x2a2420); break;
    case PATH: c = rgb(0xc8b080); break;
    case BRIDGE: c = rgb(0x8a6236); break;
    default: {
      const z = CONFIG.world.zones[m.zone[k]];
      c = shade(rgb(z ? z.groundColors[1] : 0x444444), 0.72 + m.height[k] * 0.6);
    }
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) put(ix * S + x, iz * S + y, c);
}
const px = (wx) => Math.round(((wx - m.x0) / m.C) * S), pz = (wz) => Math.round(((wz - m.z0) / m.C) * S);
const disc = (x, z, r, c, ring) => { for (let y = -r; y <= r; y++) for (let x2 = -r; x2 <= r; x2++) { const d = Math.hypot(x2, y); if (d <= r && (!ring || d > r - 2)) put(px(x) + x2, pz(z) + y, c); } };
const square = (x, z, r, c) => { for (let y = -r; y <= r; y++) for (let x2 = -r; x2 <= r; x2++) put(px(x) + x2, pz(z) + y, (Math.abs(y) === r || Math.abs(x2) === r) ? [20, 10, 30] : c); };
const star = (x, z, r, c) => { for (let a = 0; a < 5; a++) { const t = a * 1.2566 - 1.57; for (let d = 0; d <= r; d++) { const w = Math.max(0, 2 - d / r * 2); for (let o = -w; o <= w; o++) put(px(x) + Math.round(Math.cos(t) * d + o), pz(z) + Math.round(Math.sin(t) * d), c); } } };
for (const p of m.pois) disc(p.x, p.z, 3, [240, 210, 90]);
for (const g of m.gates) disc(g.x, g.z, 5, rgb(CONFIG.world.zones[g.zone].gateColor), true);
for (const o of m.outposts) square(o.x, o.z, 6, [176, 120, 255]);
for (const l of m.landmarks) star(l.x, l.z, 14, [255, 255, 255]);
for (const c of m.crossings) if (c.type === 'portal') { disc(c.ax, c.az, 8, [80, 230, 255], true); disc(c.bx, c.bz, 8, [80, 230, 255], true); }
disc(m.camp.x, m.camp.z, 10, [255, 240, 200]);
disc(m.camp.x, m.camp.z, 14, [255, 170, 60], true);

// PNG
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const raw = Buffer.alloc((Wp * 3 + 1) * Hp);
for (let y = 0; y < Hp; y++) img.copy(raw, y * (Wp * 3 + 1) + 1, y * Wp * 3, (y + 1) * Wp * 3);
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(Wp); ihdr.writeUInt32BE(Hp, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`seed ${seed}: ${m.W}x${m.H} cells (${Math.round(m.W * m.C)} x ${Math.round(m.H * m.C)} units), islands ${m.islands.length}, crossings ${m.crossings.map((c) => c.type + ' ' + Math.round(c.len)).join(', ')}, outposts ${m.outposts.length}, gates ${m.gates.length}, places ${m.pois.length}`);
