// The look of a skill: its school (the colour of its icon) and a picture of what it does (the Skills page).
// Icons: the white symbol of ui/icons.js on the colour of the school, the rim in the colour of the rarity
// (core/mastery.js TIERS). The picture: the hunter seen from above with the shape of the skill as it is now
// (a cone, a beam, a blow at a distance or a ring around the hunter, from skillDef, so a higher rarity shows
// a bigger shape), in the colours of the school.

// colours of a school: [light, mid, dark]
export const SCHOOLS = {
  fire: ['#ffd27a', '#ff6a1a', '#5a1404'],
  frost: ['#e6fbff', '#4ab4f0', '#06244a'],
  storm: ['#fff6b0', '#e8c41a', '#3a3006'],
  arcane: ['#e2d6ff', '#7a6aff', '#16104a'],
  hunt: ['#d8ffb0', '#5ab83a', '#0e3008'],
  war: ['#ffd8b0', '#c8703a', '#3a1606'],
  earth: ['#f0dcb0', '#a8804a', '#2e1e0a'],
  blood: ['#ffc0c0', '#d0283a', '#3a0408'],
  shadow: ['#e6d0ff', '#9a5ae8', '#1a0638'],
  death: ['#c8ffe8', '#2ab08a', '#062a20'],
  holy: ['#fff8d0', '#f0c040', '#4a3006'],
};

const LIST = {
  fire: 'fireball meteor cataclysm explosiveTrap',
  frost: 'frostNova blackFrost',
  storm: 'chainLightning thunderLance stormfield tempestAscension',
  arcane: 'arcaneBolt arcaneSurge timeStop',
  hunt: 'piercingShot multiShot bearTrap huntersFocus beastCommand arrowStorm primalFury preyMark packAssault primalApex huntersMark',
  war: 'shieldBash cleave groundSlam shieldRush challengingRoar ironWill earthshatter unbreakable frenzyCleave recklessCharge',
  blood: 'bloodRage lifeLeech rupture bloodstorm eviscerate',
  shadow: 'shadowWave nightLance daggerRain bladeDance phantomStrike shadowStep rulersGrasp umbralShield nightfall eclipse voidStorm umbralAegis oblivionRay backstab fanOfKnives smokeBomb evasion deathBlossom assassinate',
  death: 'darkMend warCry legionsCall',
  holy: 'smite holyNova consecration mend divineShield judgement divineIntervention sunburst aegisOath radiantSweep lastBastion',
};
const SCHOOL_OF = {};
for (const s in LIST) for (const id of LIST[s].split(' ')) SCHOOL_OF[id] = s;
// the elements of the Spell Forge (core/forge.js) and their school
const ELEMENT_SCHOOL = { fire: 'fire', frost: 'frost', arcane: 'arcane', lightning: 'storm', shadow: 'shadow', earth: 'earth', nature: 'hunt', storm: 'storm' };

export function setSchool(id, element) {
  SCHOOL_OF[id] = ELEMENT_SCHOOL[element] || 'arcane';
}

export function schoolOf(id) {
  return SCHOOL_OF[id] || 'arcane';
}

// the CSS of a skill's circle: the school's colours as a sphere (put on an element as style="...")
export function orbStyle(id) {
  const c = SCHOOLS[schoolOf(id)];
  return `background:radial-gradient(circle at 40% 32%, ${c[1]}, ${c[2]} 82%);color:#fff`;
}

// the rarity colours (the same as .t-* in styles/theme4.css)
export const TIER_COLORS = ['#9a9a9a', '#e8e8e8', '#6fdc6f', '#5aa8ff', '#c07bff', '#ff9f45', '#ffd84a', '#ff5a6e', '#ffffff'];

// a small number from a text (the same every time), for the sparks of a picture
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

// The picture of a skill. def: its numbers now (combat/skills.js skillDef), glyph: its icon (svg markup).
export function skillPicture(id, def, glyph) {
  const c = SCHOOLS[schoolOf(id)], W = 240, H = 130, hx = 62, hy = 86, rnd = hash(id);
  const k = 6.5; // pixels per metre
  const g = `sa-${id}`;
  let fx = '';
  const aim = def.aim || 'self';
  if (aim === 'arc') {
    const r = Math.min(170, (def.range || 6) * k * 1.6), a = Math.min(300, def.arcDeg || 90) * Math.PI / 180;
    const p = (t) => `${hx + Math.cos(t) * r},${hy + Math.sin(t) * r * 0.55}`;
    fx = `<path d="M${hx},${hy} L${p(-a / 2)} A${r} ${r * 0.55} 0 ${a > Math.PI ? 1 : 0} 1 ${p(a / 2)} Z" fill="url(#${g}-f)" stroke="${c[0]}" stroke-width="1.5" stroke-opacity=".8"/>`;
    for (let i = 1; i <= 3; i++) { const rr = r * i / 3.4; fx += `<path d="M${hx + Math.cos(-a / 2) * rr},${hy + Math.sin(-a / 2) * rr * 0.55} A${rr} ${rr * 0.55} 0 ${a > Math.PI ? 1 : 0} 1 ${hx + Math.cos(a / 2) * rr},${hy + Math.sin(a / 2) * rr * 0.55}" fill="none" stroke="${c[0]}" stroke-opacity="${0.5 - i * 0.1}" stroke-width="2"/>`; }
  } else if (aim === 'line') {
    const L = Math.min(170, (def.range || 15) * k * 1.1), w = Math.max(4, (def.width || 1.2) * k * 1.4);
    fx = `<rect x="${hx}" y="${hy - 14 - w / 2}" width="${L}" height="${w}" rx="${w / 2}" fill="url(#${g}-b)"/><rect x="${hx}" y="${hy - 14 - w / 6}" width="${L}" height="${w / 3}" rx="${w / 6}" fill="#fff" opacity=".85"/>
      <circle cx="${hx + L}" cy="${hy - 14}" r="${w * 0.9}" fill="${c[0]}" opacity=".7"/>`;
  } else if (aim === 'point') {
    const d = Math.min(130, (def.range || 10) * k * 1.3), r = Math.max(10, (def.radius || 3) * k * 1.5), tx = hx + d, ty = hy - 16;
    fx = `<path d="M${hx + 6},${hy - 18} Q${(hx + tx) / 2},${ty - 46} ${tx},${ty}" fill="none" stroke="${c[0]}" stroke-width="2" stroke-dasharray="5 5" opacity=".8"/>
      <ellipse cx="${tx}" cy="${ty}" rx="${r}" ry="${r * 0.55}" fill="url(#${g}-f)" stroke="${c[0]}" stroke-width="1.5"/>
      <ellipse cx="${tx}" cy="${ty}" rx="${r * 0.45}" ry="${r * 0.25}" fill="${c[0]}" opacity=".6"/>`;
  } else {
    // around the hunter: rings as wide as the skill (shields and heals: a glow on the hunter)
    const r = Math.min(110, Math.max(14, (def.radius || 3) * k * 1.6));
    fx = `<ellipse cx="${hx}" cy="${hy}" rx="${r}" ry="${r * 0.55}" fill="url(#${g}-f)" stroke="${c[0]}" stroke-width="1.5"/>
      <ellipse cx="${hx}" cy="${hy}" rx="${r * 0.65}" ry="${r * 0.36}" fill="none" stroke="${c[0]}" stroke-opacity=".5" stroke-width="2"/>`;
    if (def.shield || def.healSelf || def.heal || def.guard) fx += `<ellipse cx="${hx}" cy="${hy - 16}" rx="16" ry="22" fill="none" stroke="${c[0]}" stroke-width="2.5" opacity=".85"/>`;
  }
  let sparks = '';
  for (let i = 0; i < 16; i++) sparks += `<circle cx="${(rnd() * W).toFixed(1)}" cy="${(rnd() * H * 0.9).toFixed(1)}" r="${(0.6 + rnd() * 1.6).toFixed(1)}" fill="${c[0]}" opacity="${(0.25 + rnd() * 0.5).toFixed(2)}"/>`;
  const icon = glyph ? glyph.replace('<svg', `<svg x="${W - 44}" y="8" width="34" height="34" style="color:${c[0]}"`) : '';
  return `<svg class="sk-pic" viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true"><defs>
    <radialGradient id="${g}-bg" cx="35%" cy="70%" r="80%"><stop offset="0" stop-color="${c[1]}" stop-opacity=".55"/><stop offset=".55" stop-color="${c[2]}"/><stop offset="1" stop-color="#05060c"/></radialGradient>
    <radialGradient id="${g}-f"><stop offset="0" stop-color="${c[0]}" stop-opacity=".75"/><stop offset=".7" stop-color="${c[1]}" stop-opacity=".45"/><stop offset="1" stop-color="${c[1]}" stop-opacity=".15"/></radialGradient>
    <linearGradient id="${g}-b" x1="0" x2="1"><stop offset="0" stop-color="${c[1]}" stop-opacity=".95"/><stop offset="1" stop-color="${c[0]}" stop-opacity=".5"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${g}-bg)"/>
    <ellipse cx="${W / 2}" cy="${H + 30}" rx="${W * 0.8}" ry="70" fill="#000" opacity=".25"/>${sparks}${fx}
    <ellipse cx="${hx}" cy="${hy + 2}" rx="9" ry="4" fill="#000" opacity=".45"/>
    <g fill="#f4ecff" stroke="#05060c" stroke-width="1.2"><circle cx="${hx}" cy="${hy - 30}" r="6"/><path d="M${hx - 8} ${hy - 22}h16l2 14h-5l-1 10h-8l-1-10h-5z"/></g>${icon}</svg>`;
}
