// Mood particles of the zones: fireflies on the meadow, spores in the swamp, snow on the ice, embers in the
// volcano, motes of the void ... One Points mesh around the hunter, moved completely on the graphics card
// (every mote is a fixed random seed; time, the wind of the zone and wrapping around the hunter do the rest),
// so they cost one draw call and nothing on the processor. How many: CONFIG.graphics.presets[*].motes.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { gfx } from '../core/settings.js';

const MAX = 160;

const VERT = `
attribute float aPhase;
uniform float uTime, uSize, uScale, uWobble, uBlink, uFade;
uniform vec3 uCenter, uBox, uVel;
varying float vAlpha;
void main() {
  float ph = aPhase * 6.2831;
  vec3 w = uWobble * vec3( sin( uTime * 0.7 + ph ), 0.5 * sin( uTime * 1.1 + ph * 1.7 ), cos( uTime * 0.9 + ph * 2.3 ) );
  vec3 p = position * uBox + uVel * uTime + w;
  vec2 half_ = uBox.xz * 0.5;
  p.xz = mod( p.xz - uCenter.xz + half_, uBox.xz ) + uCenter.xz - half_;
  p.y = 0.15 + mod( p.y, uBox.y );
  // fade in and out at the edges of the box and at its top and bottom, blink if asked
  vec2 e = abs( p.xz - uCenter.xz ) / half_;
  float a = ( 1.0 - smoothstep( 0.75, 1.0, max( e.x, e.y ) ) );
  float hy = ( p.y - 0.15 ) / uBox.y;
  a *= smoothstep( 0.0, 0.12, hy ) * ( 1.0 - smoothstep( 0.8, 1.0, hy ) );
  a *= mix( 1.0, 0.5 + 0.5 * sin( uTime * 2.4 + ph * 3.0 ), uBlink );
  vAlpha = a * uFade;
  vec4 mv = modelViewMatrix * vec4( p, 1.0 );
  gl_PointSize = uSize * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float d = length( gl_PointCoord - 0.5 );
  float a = smoothstep( 0.5, 0.05, d ) * vAlpha;
  if ( a < 0.01 ) discard;
  gl_FragColor = vec4( uColor * a, a );
}`;

export class Motes {
  constructor(scene) {
    const pos = new Float32Array(MAX * 3), phase = new Float32Array(MAX);
    for (let i = 0; i < MAX; i++) {
      pos[i * 3] = Math.random(); pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random();
      phase[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    this.u = {
      uTime: { value: 0 }, uSize: { value: 0.2 }, uScale: { value: 600 }, uWobble: { value: 0.5 }, uBlink: { value: 0 }, uFade: { value: 0 },
      uCenter: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(60, 5, 60) }, uVel: { value: new THREE.Vector3() },
      uColor: { value: new THREE.Color() },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
    scene.add(this.points);
    this.zone = -2; // the style shown
    this.want = -1; // the style to show (after the fade)
    this.fade = 0;
  }

  setStyle(zi) {
    const M = CONFIG.world.zones[Math.max(0, zi)].motes || CONFIG.graphics.motes;
    const u = this.u;
    // the colour goes to the screen as it is (sRGB numbers, no conversion in this shader)
    const k = (M.glow || 1) / 255;
    u.uColor.value.setRGB(((M.color >> 16) & 255) * k, ((M.color >> 8) & 255) * k, (M.color & 255) * k);
    u.uVel.value.fromArray(M.vel || [0.3, 0, 0.2]);
    u.uWobble.value = M.wobble ?? 0.5;
    u.uBlink.value = M.blink || 0;
    u.uSize.value = M.size || 0.2;
    u.uBox.value.y = M.height || 5;
    this.share = M.share ?? 1; // of the preset's count
    this.zone = zi;
  }

  // zi = zone whose mood is shown; height of the canvas in pixels (point size)
  update(dt, x, z, zi, pixelHeight) {
    const u = this.u;
    u.uTime.value = (u.uTime.value + dt) % 1000;
    u.uCenter.value.set(x, 0, z);
    u.uScale.value = pixelHeight * 1.4;
    // a new zone: fade out, take its style, fade in
    if (zi !== this.zone) {
      this.fade = Math.max(0, this.fade - dt * 2);
      if (this.fade <= 0 || this.zone === -2) this.setStyle(zi);
    } else {
      this.fade = Math.min(1, this.fade + dt * 1.2);
    }
    u.uFade.value = this.fade;
    const count = Math.min(MAX, Math.round((gfx.motes || 0) * (this.share ?? 1)));
    this.points.visible = count > 0;
    this.points.geometry.setDrawRange(0, count);
  }
}
