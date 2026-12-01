// The look of the world, cheap on purpose (no extra render pass):
//  - tone mapping (soft highlights that keep the colours of the art) with an exposure per zone
//  - depth haze: distance fog in the colour of the zone; it also hides where
//    the decoration and the enemies stop being drawn
//  - wind: grass, flowers, bushes and tree tops sway a little, moved on the
//    graphics card (one shared time value, nothing per plant on the CPU)
//  - foot shading: decoration is baked darker towards its foot once, when its
//    geometry is built (looks like ambient occlusion, costs nothing while playing)
// Every part can be switched per graphics preset (CONFIG.graphics.presets: tone, haze, wind).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { gfx } from '../core/settings.js';

const windTime = { value: 0 };
const TONE = { soft: THREE.CustomToneMapping, neutral: THREE.NeutralToneMapping, aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping };

// 'soft' tone mapping: the colours of the art stay as they are below the knee; brighter ones (sunlit faces,
// glows, flashes) roll off softly instead of turning flat white, and the saturation is lifted a little.
// The ready made curves (ACES, AgX) change the hues of this hand-picked palette too much.
{
  const T = CONFIG.graphics.haze;
  const f = (v) => Number(v).toFixed(3);
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) {
      color *= toneMappingExposure;
      float knee = ${f(T.knee)};
      float m = max( max( color.r, color.g ), color.b );
      if ( m > knee ) {
        float n = knee + ( 1.0 - knee ) * ( 1.0 - exp( -( m - knee ) / ( 1.0 - knee ) ) );
        color *= n / m;
      }
      float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
      return max( mix( vec3( l ), color, ${f(T.saturation)} ), 0.0 );
    }`,
  );
}
const _c = new THREE.Color();

// ---- tone mapping and haze ---------------------------------------------------
let exposure = 1; // of the zone, blended (the renderer gets it times the global factor)

export function applyTone(renderer, ex = exposure) {
  exposure = ex;
  const on = gfx.tone !== false, H = CONFIG.graphics.haze;
  const tm = on ? TONE[H.tone] || THREE.CustomToneMapping : THREE.NoToneMapping;
  if (renderer.toneMapping !== tm) renderer.toneMapping = tm;
  renderer.toneMappingExposure = on ? ex * (H.exposure || 1) : 1;
}

// the haze of a scene; returns the fog (or null while it is switched off)
export function syncHaze(scene) {
  const H = CONFIG.graphics.haze;
  if (gfx.haze === false) {
    if (scene.fog) scene.fog = null;
    return null;
  }
  if (!scene.fog) scene.fog = new THREE.Fog(0x0d0a16, H.near, H.far);
  return scene.fog;
}

// blends the haze colour, the background and the exposure towards those of a zone (k = 1: at once)
export function blendAtmosphere(scene, renderer, light, k) {
  const fog = syncHaze(scene);
  const H = CONFIG.graphics.haze;
  _c.setHex(light.haze || H.color);
  if (fog) {
    fog.color.lerp(_c, k);
    if (scene.background && scene.background.isColor) scene.background.copy(fog.color);
  }
  const ex = light.exposure || 1;
  applyTone(renderer, exposure + (ex - exposure) * k);
}

// ---- wind --------------------------------------------------------------------
// the time of the wind (called once a frame; stays still while the wind is off)
export function tickWind(dt) {
  if (gfx.wind) windTime.value = (windTime.value + dt) % 600;
}

// A copy of a decoration material that sways. top = how far (world units) the
// highest point of the model moves; the sway grows with the square of the height,
// so trunks and stems stay put and only crowns and tips move.
export function windMaterial(base, height, top) {
  const m = base.clone();
  const amp = { value: height > 0 ? top / (height * height) : 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWindTime = windTime;
    sh.uniforms.uWindAmp = amp;
    sh.vertexShader = 'uniform float uWindTime;\nuniform float uWindAmp;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 wOrg = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 wOrg = vec2(0.0);
      #endif
      float wH = max(position.y, 0.0);
      float wP = uWindTime * 1.7 + wOrg.x * 0.23 + wOrg.y * 0.19;
      float wS = (sin(wP) + 0.45 * sin(wP * 2.3 + 1.3)) * uWindAmp * wH * wH;
      transformed.x += wS;
      transformed.z += wS * 0.5;`,
    );
  };
  m.customProgramCacheKey = () => 'noctis-wind';
  m.userData.wind = amp;
  return m;
}

// ---- foot shading --------------------------------------------------------------
// Darkens the vertex colours of a decoration geometry towards its foot (once).
// Flat things (puddles, lava pools) are left alone.
export function bakeFootShade(geo, strength = 0.38) {
  const pos = geo.attributes.position, col = geo.attributes.color;
  if (!pos || !col || geo.userData.footShade) return geo;
  geo.computeBoundingBox();
  const h = geo.boundingBox.max.y;
  if (h < 0.2) return geo;
  const reach = Math.min(1.3, h * 0.65); // the dark part ends this high up
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, pos.getY(i) / reach));
    const f = 1 - strength * (1 - t * t * (3 - 2 * t));
    col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
  }
  col.needsUpdate = true;
  geo.userData.footShade = true;
  return geo;
}

// ---- rim light ---------------------------------------------------------------------
// A soft cool light along the outline of the characters (hunter, shadows, enemies), so they stand out from
// the ground. Added to their lit material in its shader; its strength is 0 while the preset switches it off.
const rim = { color: { value: new THREE.Color() }, strength: { value: 0 } };

export function syncRim() {
  const R = CONFIG.graphics.rim;
  rim.color.value.setHex(R.color);
  rim.strength.value = gfx.rim ? R.strength : 0;
}

export function addRim(m) {
  if (!m || !m.isMeshLambertMaterial || m.userData.rim) return m;
  m.userData.rim = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uRimColor = rim.color;
    sh.uniforms.uRim = rim.strength;
    sh.fragmentShader = 'uniform vec3 uRimColor;\nuniform float uRim;\n' + sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rimF = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );
      outgoingLight += uRimColor * ( rimF * rimF * rimF ) * uRim;
      #include <opaque_fragment>`,
    );
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + '|rim';
  m.needsUpdate = true;
  return m;
}

// the material of the instanced characters (enemies, shadows): the plain flat one with the rim
export const charMaterial = addRim(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));

// every lit material of a model (cheap: materials already done are skipped; new gear is caught next frame)
export function rimModel(root) {
  root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && !o.material.userData.rim) addRim(o.material); });
}

// The sea and the lakes: slow light ripples moving over the water (the wind time drives them).
export function waterMaterial(base) {
  base.onBeforeCompile = (sh) => {
    sh.uniforms.uWindTime = windTime;
    sh.vertexShader = 'varying vec2 vWater;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWater = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = 'uniform float uWindTime;\nvarying vec2 vWater;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float w1 = sin(vWater.x * 0.21 + uWindTime * 0.9) * sin(vWater.y * 0.17 - uWindTime * 0.7);
      float w2 = sin((vWater.x + vWater.y) * 0.09 - uWindTime * 0.5);
      diffuseColor.rgb *= 0.92 + 0.08 * w2;
      diffuseColor.rgb += vec3(0.05, 0.08, 0.1) * pow(max(0.0, w1), 6.0);`);
  };
  base.customProgramCacheKey = () => 'noctis-water';
  return base;
}

// ---- moving surfaces ---------------------------------------------------------------
// Lava pools glow in slow waves, the water of the swamp puddles shimmers. Both on the graphics card, on
// the decoration's own material (wind time drives them, so they stand still while the wind is off).
export function surfaceMaterial(base, kind) {
  const m = base.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWindTime = windTime;
    sh.vertexShader = 'varying vec3 vSurf;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vSurf = vec3( ( instanceMatrix * vec4( position, 1.0 ) ).xz, position.y );
      #else
        vSurf = position;
      #endif`,
    );
    const wave = kind === 'lava'
      ? `float sw = sin( vSurf.x * 1.7 + uWindTime * 1.3 ) * sin( vSurf.y * 1.9 - uWindTime * 1.1 );
         diffuseColor.rgb *= 0.78 + 0.32 * ( sw * 0.5 + 0.5 ) + 0.12 * sin( uWindTime * 2.1 + vSurf.x );`
      : `float sw = sin( vSurf.x * 2.6 + uWindTime * 1.6 ) * sin( vSurf.y * 2.9 - uWindTime * 1.2 );
         if ( vSurf.z > 0.055 ) diffuseColor.rgb += vec3( 0.05, 0.09, 0.09 ) * pow( sw * 0.5 + 0.5, 6.0 );`;
    sh.fragmentShader = 'uniform float uWindTime;\nvarying vec3 vSurf;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + wave);
  };
  m.customProgramCacheKey = () => 'noctis-surface-' + kind;
  return m;
}
