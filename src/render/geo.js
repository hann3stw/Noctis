// Helpers to build low-poly models in code: coloured primitives that are merged
// into a single geometry (one draw call per model type).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// The finer look: the same shapes, but boxes with bevelled edges, rounder cones and cylinders, lumpy blobs and
// a little shade at the foot of every part. Off = the plain blocks the game had.
let FINE = true, ROUND = false; // the game's look: detailed blocks (setFine(false) = the plain blocks of before)
// round = false: the details are added but the blocks stay blocks (sharp edges, the old cones and blobs)
export function setFine(on, round = true) {
  FINE = !!on;
  ROUND = !!round;
}
export function isFine() {
  return FINE;
}
export function isRound() {
  return FINE && ROUND;
}

// the geometry of the shapes (also used by models that build meshes themselves, render/models/player.js)
export function boxGeo(w, h, d) {
  if (!FINE || !ROUND) return new THREE.BoxGeometry(w, h, d);
  const r = Math.min(w, h, d) * 0.32;
  return r > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
}
export function coneGeo(r, h, seg) {
  if (!FINE || !ROUND) return new THREE.ConeGeometry(r, h, seg);
  if (r < 0.45) return new THREE.ConeGeometry(r, h, Math.min(12, Math.max(seg * 2, 6)));
  // big cones are foliage: a jagged rim of drooping tips and a ring of folds, like layers of needles or leaves
  const n = Math.min(16, Math.max(seg * 2, 10)) * 2, g = new THREE.ConeGeometry(r, h, n, 3, false), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), t = (h / 2 - y) / h; // 0 at the tip, 1 at the rim
    const tip = Math.round(((a + Math.PI) / (Math.PI * 2)) * n) % 2 === 0;
    const k = 1 + (tip ? 0.16 : -0.06) * t * t + 0.05 * Math.sin(a * 3 + y * 4) * t;
    q.setXYZ(i, x * k, y - (tip ? 0.12 * h * t * t : 0), z * k);
  }
  return g;
}
export function cylGeo(rTop, rBottom, h, seg) {
  if (!FINE || !ROUND) return new THREE.CylinderGeometry(rTop, rBottom, h, seg);
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, Math.min(14, Math.max(seg * 2, 8)), 4), q = g.attributes.position;
  // a slight bend and bark-like ridges
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(a * 5);
    q.setXYZ(i, x * k + Math.sin(y / Math.max(h, 0.01) * 2.4) * Math.max(rTop, rBottom) * 0.25, y, z * k);
  }
  return g;
}
function blobGeo(r, detail) {
  if (!FINE || !ROUND) return new THREE.IcosahedronGeometry(r, detail);
  const g = new THREE.IcosahedronGeometry(r, detail + 1), q = g.attributes.position;
  // a little lumpy (the same at shared corners, so it stays closed)
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i), n = 1 + 0.14 * Math.sin(x * 7.1 / r + z * 3.3 / r) * Math.cos(y * 5.7 / r) + 0.05 * Math.sin(y * 13 / r + x * 2 / r);
    q.setXYZ(i, x * n, y * n, z * n);
  }
  return g;
}

const _c = new THREE.Color();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

// keep: the geometry has its own colours already (only the shade at the foot is laid over them)
function finish(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, keep = false) {
  if (geo.index) geo = geo.toNonIndexed();
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  geo.applyMatrix4(_m);
  _c.setHex(color);
  const n = geo.attributes.position.count;
  const own = keep && geo.attributes.color ? geo.attributes.color.array : null;
  const col = new Float32Array(n * 3);
  // finer look: the lower part of every piece a little darker (it reads as depth)
  let y0 = 0, y1 = 0;
  if (FINE) { geo.computeBoundingBox(); y0 = geo.boundingBox.min.y; y1 = geo.boundingBox.max.y; }
  const pos = geo.attributes.position;
  for (let i = 0; i < n; i++) {
    const k = FINE && y1 > y0 ? 0.8 + 0.2 * (pos.getY(i) - y0) / (y1 - y0) : 1;
    col[i * 3] = (own ? own[i * 3] : _c.r) * k;
    col[i * 3 + 1] = (own ? own[i * 3 + 1] : _c.g) * k;
    col[i * 3 + 2] = (own ? own[i * 3 + 2] : _c.b) * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

export function box(w, h, d, color, x, y, z, rx, ry, rz) {
  if (FINE && !ROUND) return finish(detailBox(w, h, d, color), color, x, y, z, rx, ry, rz, 1, 1, 1, true);
  return finish(boxGeo(w, h, d), color, x, y, z, rx, ry, rz);
}

// Detailed blocks: a bigger block gets a darker trim at its foot, a lighter edge on top and a few flat patches
// of a darker or lighter shade on its sides (fur, cloth, stone ...). The same block always looks the same
// (the patches follow its size and colour), so a model is identical every time it is built.
function detailBox(w, h, d, color) {
  const parts = [colored(new THREE.BoxGeometry(w, h, d), color, 1)];
  const big = Math.min(w, h, d) >= 0.16 && Math.max(w, h, d) >= 0.34;
  if (big) {
    const t = Math.min(0.03, Math.min(w, d) * 0.08);
    // trim at the foot (a ring of four flat strips) and a light rim on top (one flat strip)
    if (h >= 0.2) {
      const th = h * 0.1, y = -h * 0.45;
      parts.push(colored(quad(w + t, th, 0, y, d / 2 + t / 2, 0), color, 0.78), colored(quad(w + t, th, 0, y, -d / 2 - t / 2, Math.PI), color, 0.78));
      parts.push(colored(quad(d + t, th, w / 2 + t / 2, y, 0, Math.PI / 2), color, 0.78), colored(quad(d + t, th, -w / 2 - t / 2, y, 0, -Math.PI / 2), color, 0.78));
    }
    parts.push(colored(new THREE.PlaneGeometry(w * 0.92, d * 0.92).rotateX(-Math.PI / 2).translate(0, h / 2 + 0.004, 0), color, 1.14));
    // flat patches on the four sides
    let seed = Math.floor((w * 997 + h * 613 + d * 389) * 1000 + color) >>> 0;
    const rnd = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x6d2b79f5) >>> 0) / 4294967296);
    const n = Math.min(4, 2 + Math.floor((w + d) * h * 4));
    for (let i = 0; i < n; i++) {
      const side = i % 4, span = side < 2 ? w : d, pw = span * (0.18 + rnd() * 0.22), ph = h * (0.14 + rnd() * 0.22);
      const u = (rnd() - 0.5) * (span - pw), v = (rnd() - 0.5) * (h * 0.7 - ph), k = rnd() < 0.5 ? 0.84 : 1.12;
      const g = side === 0 ? quad(pw, ph, u, v, d / 2 + 0.005, 0) : side === 1 ? quad(pw, ph, u, v, -d / 2 - 0.005, Math.PI)
        : side === 2 ? quad(pw, ph, w / 2 + 0.005, v, u, Math.PI / 2) : quad(pw, ph, -w / 2 - 0.005, v, u, -Math.PI / 2);
      parts.push(colored(g, color, k));
    }
  }
  const out = mergeGeometries(parts, false);
  for (const q of parts) q.dispose();
  return out;
}

// a flat rectangle (two triangles) facing +Z turned by ry, at (x, y, z)
function quad(w, h, x, y, z, ry) {
  return new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z);
}

// a geometry with every vertex in one colour (k: lighter or darker)
function colored(geo, color, k) {
  if (geo.index) geo = geo.toNonIndexed();
  _c.setHex(color);
  const n = geo.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = Math.min(1, _c.r * k); col[i * 3 + 1] = Math.min(1, _c.g * k); col[i * 3 + 2] = Math.min(1, _c.b * k); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

export function cone(r, h, seg, color, x, y, z, rx, ry, rz) {
  return finish(coneGeo(r, h, seg), color, x, y, z, rx, ry, rz);
}

export function cyl(rTop, rBottom, h, seg, color, x, y, z, rx, ry, rz) {
  return finish(cylGeo(rTop, rBottom, h, seg), color, x, y, z, rx, ry, rz);
}

export function blob(r, color, x, y, z, sx = 1, sy = 1, sz = 1, detail = 0) {
  return finish(blobGeo(r, detail), color, x, y, z, 0, 0, 0, sx, sy, sz);
}

export function merge(parts) {
  const g = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  g.computeBoundingSphere();
  return g;
}

// Shared material for everything built with vertex colours.
export const flatMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// Flat ring sector on the ground pointing towards +Z, used for aim areas and
// slash effects. Radius 1, scale it to the wanted range.
export function sectorGeometry(arcRad, inner = 0, segments = 14) {
  const pos = [];
  for (let i = 0; i < segments; i++) {
    const a0 = -arcRad / 2 + (arcRad * i) / segments;
    const a1 = -arcRad / 2 + (arcRad * (i + 1)) / segments;
    const s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1);
    pos.push(s0 * inner, 0, c0 * inner, s0, 0, c0, s1, 0, c1);
    if (inner > 0) pos.push(s0 * inner, 0, c0 * inner, s1, 0, c1, s1 * inner, 0, c1 * inner);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
