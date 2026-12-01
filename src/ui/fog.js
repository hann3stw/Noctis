// Fog of the map: a whole island lies in the fog until the hunter sets foot on it; then all of it is
// uncovered at once (its small islands and the sea around it too). The start island is always known.
// The maps (minimap and big map) lay a small picture over the land: one pixel per two map cells,
// transparent where explored, smoothly scaled so the edge looks soft. Saved with the world as the list of
// uncovered islands ("i:0,1,4").

import { CONFIG } from '../config.js';
import { t } from '../strings.js';

const DARK = [9, 6, 16, 238];
const STEP = 2; // map cells per fog pixel

export class Fog {
  constructor(game, saved) {
    this.game = game;
    const m = game.world.map;
    this.map = m;
    this.near = game.world.nearIsland; // every cell: the island it belongs to (the sea: the nearest)
    this.cell = m.C * STEP;
    this.nx = Math.ceil(m.W / STEP);
    this.nz = Math.ceil(m.H / STEP);
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.nx;
    this.canvas.height = this.nz;
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(this.nx, this.nz);
    const d = this.img.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = DARK[0]; d[i + 1] = DARK[1]; d[i + 2] = DARK[2]; d[i + 3] = DARK[3]; }
    // the fog pixels of every island
    this.pixels = m.islands.map(() => []);
    for (let pz = 0; pz < this.nz; pz++) {
      for (let px = 0; px < this.nx; px++) {
        const k = Math.min(m.H - 1, pz * STEP + 1) * m.W + Math.min(m.W - 1, px * STEP + 1), isl = this.near[k];
        if (isl >= 0) this.pixels[isl].push(pz * this.nx + px);
      }
    }
    this.open = new Set();
    this.t = 0;
    this.dirty = true;
    if (typeof saved === 'string' && saved.startsWith('i:')) {
      for (const v of saved.slice(2).split(',')) if (v !== '' && m.islands[+v]) this.reveal(+v);
    } else if (saved) {
      // worlds from before the islands: the islands of the zones they know are uncovered
      for (const zi of game.knownZones) { const isl = m.islands.findIndex((s) => s.zones.includes(zi)); if (isl >= 0) this.reveal(isl); }
    }
    this.reveal(0); // the start island (with the camp) is always known
    this.flush();
  }

  islandAt(x, z) {
    const k = this.game.world.cellIndex(x, z);
    return k < 0 ? -1 : this.near[k];
  }

  explored(x, z) {
    return this.open.has(this.islandAt(x, z));
  }

  // uncovers a whole island
  reveal(isl) {
    if (isl < 0 || this.open.has(isl)) return;
    this.open.add(isl);
    const d = this.img.data;
    for (const i of this.pixels[isl]) d[i * 4 + 3] = 0;
    this.dirty = true;
  }

  // share of the land that is explored
  share() {
    const A = this.map.area;
    let all = 0, seen = 0;
    this.map.islands.forEach((s, i) => { for (const zi of s.zones) { all += A[zi]; if (this.open.has(i)) seen += A[zi]; } });
    return all ? seen / all : 0;
  }

  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    this.ctx.putImageData(this.img, 0, 0);
  }

  update(dt) {
    if ((this.t -= dt) > 0) return;
    this.t = 0.25;
    const P = this.game.player;
    if (this.game.gates.active >= 0 || P.dead) return;
    // only on land: standing on a bridge does not uncover the island ahead yet
    if (!this.game.world.walkable(P.x, P.z) || this.game.world.kindAt(P.x, P.z) === 6) return;
    const isl = this.islandAt(P.x, P.z);
    if (isl < 0 || this.open.has(isl)) return;
    this.reveal(isl);
    // the System names the new land (its first zone) and the grade it asks for
    const zi = this.map.islands[isl].zones[0], Z = CONFIG.world.zones[zi];
    if (Z && this.game.sys) this.game.sys.say('island', { zone: t('zone.' + Z.id), grade: Z.rank });
  }

  // Draws the fog over a map: (cx, cz) world point in the middle, k pixels per world unit, size W x H.
  draw(g, cx, cz, k, W, H = W) {
    this.flush();
    const c = this.cell, m = this.map;
    // the world rectangle seen, in fog pixels
    const sx = (cx - W / 2 / k - m.x0) / c, sz = (cz - H / 2 / k - m.z0) / c, sw = W / k / c, sh = H / k / c;
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    const x0 = Math.max(0, sx), z0 = Math.max(0, sz), x1 = Math.min(this.nx, sx + sw), z1 = Math.min(this.nz, sz + sh);
    if (x1 > x0 && z1 > z0) {
      g.drawImage(this.canvas, x0, z0, x1 - x0, z1 - z0, ((x0 - sx) / sw) * W, ((z0 - sz) / sh) * H, ((x1 - x0) / sw) * W, ((z1 - z0) / sh) * H);
    }
    g.restore();
  }

  serialize() {
    return 'i:' + [...this.open].sort((a, b) => a - b).join(',');
  }
}

