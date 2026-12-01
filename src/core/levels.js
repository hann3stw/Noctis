// Levels, ranks (grades F ... S and the divine circles I ... III) and power. Every grade is one zone and
// covers a range of levels (CONFIG.levels.rankLevels). "Rank progress" is a smooth number:
// 0 at level 1, 1 at the first D level, 2 at the first C level and so on.
// Every power value below grows by a fixed factor per rank.
import { CONFIG } from '../config.js';
import { t as tr } from '../strings.js';

const L = CONFIG.levels;

// names of the ranks: F, E, D, C, B, A, S, I, II, III
export const RANKS = L.rankNames;

// rank index of a level: 0 = F ... 6 = S, 7 ... 9 = the divine circles
export function rankOf(level) {
  let r = 0;
  for (let i = 0; i < L.rankLevels.length; i++) if (level >= L.rankLevels[i]) r = i;
  return r;
}

export function rankProgress(level) {
  const r = rankOf(level), a = L.rankLevels[r], b = L.rankLevels[r + 1] || L.maxLevel + 1;
  return r + Math.min(1, Math.max(0, (level - a) / (b - a)));
}

export function levelFromProgress(p) {
  const r = Math.max(0, Math.min(L.rankLevels.length - 1, Math.floor(p)));
  const a = L.rankLevels[r], b = L.rankLevels[r + 1] || L.maxLevel + 1;
  return Math.max(1, Math.min(L.maxLevel, Math.round(a + (p - r) * (b - a))));
}

// the name of a grade ("E-Grade", "Divine Circle I"); short: for small labels
export function gradeName(r, short) {
  const n = RANKS[Math.max(0, Math.min(RANKS.length - 1, r))];
  return r >= 7 ? tr(short ? 'grade.circleShort' : 'grade.circle', { rank: n }) : tr('grade.name', { rank: n });
}

// the grade and stage of a level as one label ("E-Grade · Peak", "S-Grade · Demigod", "Circle II")
export function gradeLabel(level, short) {
  const r = rankOf(level), s = stageOf(level);
  if (s < 0) return gradeName(r, short);
  return tr('hud.gradeStage', { rank: short ? RANKS[r] : gradeName(r), stage: tr(r === 6 && s === 3 ? 'stage.demigod' : 'stage.' + s) });
}

// the stage of a level inside its grade: 0 early, 1 mid, 2 late, 3 peak; -1 for grades without stages (F, I-III)
export function stageOf(level) {
  const st = L.stages && L.stages[rankOf(level)];
  if (!st) return -1;
  let s = 0;
  for (let i = 0; i < st.length; i++) if (level >= st[i]) s = i;
  return s;
}

// ---- stats ----------------------------------------------------------------------------
// Every level brings race stats (all five), class stats (the class's main stats) and free points; only
// the spent free points are stored (core: entities/player.js). The effect of a stat point is measured
// against the old scale: statUnit(level) = all points one has now / the free points one had at the same
// place (same rank progress) before. A stat's effect = its points / statUnit.
const tables = {};
function table(level) {
  if (!tables.ok) {
    const G = CONFIG.progression, N = L.maxLevel + 2;
    const race = new Float64Array(N), cls = new Float64Array(N), free = new Float64Array(N), legacy = new Float64Array(N);
    for (let l = 2; l < N; l++) {
      const r = rankOf(l - 1), up = rankOf(l) > r ? G.rankPoints[rankOf(l)] || 0 : 0;
      race[l] = race[l - 1] + G.raceStats[r];
      cls[l] = cls[l - 1] + G.classStatsPerLevel[r];
      free[l] = free[l - 1] + G.pointsPerLevel[r] + up;
    }
    // the free points of before at the same rank progress
    const O = G.legacy, oldRank = (l) => { let r = 0; for (let i = 0; i < O.rankLevels.length; i++) if (l >= O.rankLevels[i]) r = i; return r; };
    const oldCum = new Float64Array(O.maxLevel + 2);
    for (let l = 2; l <= O.maxLevel + 1; l++) {
      const rate = O.pointsPerLevel[oldRank(l - 1)];
      oldCum[l] = oldCum[l - 1] + Math.floor(l * rate) - Math.floor((l - 1) * rate) + (oldRank(l) > oldRank(l - 1) ? O.rankPoints[oldRank(l)] : 0);
    }
    for (let l = 1; l < N; l++) {
      const p = rankProgress(l), r = Math.min(O.rankLevels.length - 1, Math.floor(p));
      const a = O.rankLevels[r], b = O.rankLevels[r + 1] || O.maxLevel + 1;
      const ol = Math.min(O.maxLevel + 1, a + (p - r) * (b - a)), lo = Math.floor(ol);
      legacy[l] = oldCum[Math.max(1, lo)] + (oldCum[Math.min(O.maxLevel + 1, lo + 1)] - oldCum[Math.max(1, lo)]) * (ol - lo);
    }
    Object.assign(tables, { race, cls, free, legacy, ok: true });
  }
  return Math.max(1, Math.min(L.maxLevel + 1, level | 0));
}

// race stats (on each stat), class stats (in total) and free points one has at this level
export function raceStatsAt(level) { const l = table(level); return tables.race[l]; }
export function classStatsAt(level) { const l = table(level); return tables.cls[l]; }
export function freePointsAt(level) { const l = table(level); return tables.free[l]; }

// how many points make one point of effect (see above); smooth, 1 at the first level is about 3
export function statUnit(level) {
  const l = table(level);
  return (5 * tables.race[l] + tables.cls[l] + tables.free[l] + 10) / (tables.legacy[l] + 3);
}

// health, damage and XP of an enemy of this level (and of shadows raised from it)
export function enemyPower(level) {
  const p = rankProgress(level), r = Math.floor(p);
  return Math.pow(L.enemyRank, r + (p - r) * L.zoneSpread);
}

// XP the hunter needs for the next level (officer shadows use it too)
export function hunterXpNeed(level) {
  const G = CONFIG.progression;
  return Math.round(G.xpBase * enemyPower(level) * (1 + G.xpPerLevel * (level - 1)) * (L.xpRank ? L.xpRank[rankOf(level)] || 1 : 1));
}

// extra health of normal enemies of this level (see CONFIG.levels.enemyHpRank)
export function rankHp(level) {
  return L.enemyHpRank[rankOf(level)] || 1;
}

// the hunter's damage and health from the level alone
export function playerPower(level) {
  return Math.pow(L.playerRank, rankProgress(level));
}

export function playerHpPower(level) {
  return Math.pow(L.playerHpRank, rankProgress(level));
}

// level of a gate boss: the zone's first level + a share of its levels
export function gateLevel(zi, diff) {
  const z = CONFIG.world.zones[zi];
  return z.level + Math.round(CONFIG.gates.difficulties[diff].level * (z.levelTo - z.level + 1));
}

// damage / defence factor of an item of this level
// Abyss items above the last level: one more rank every levelsPerRankAbove levels.
export function itemLevelPower(level) {
  const p = level > L.maxLevel ? rankProgress(L.maxLevel) + (level - L.maxLevel) / L.levelsPerRankAbove : rankProgress(level);
  return Math.pow(L.itemRank, p);
}

// Enemy level in zone zi at depth f (0 where its island is entered .. 1 at its far end, see world/mapgen.js).
export function levelIn(zi, f) {
  const z = CONFIG.world.zones[zi] || CONFIG.world.zones[0];
  const span = z.levelTo - z.level + 1;
  return z.level + Math.min(span - 1, Math.max(0, Math.floor(f * span)));
}

// extra levels of elites, champions and bosses in zone zi
export function tierLevels(zi, tier) {
  const z = CONFIG.world.zones[zi] || CONFIG.world.zones[0];
  return Math.round(L.tierLevel[tier] * (z.levelTo - z.level + 1));
}

// Saves from before the new rank levels (8 levels per rank) are moved to the
// same place on the new scale: same rank, same share of it.
export function migrateSave(s) {
  if (!s || (s.version || 1) >= 6) return s;
  if (s.version === 5) return migrateGrades(s);
  if (s.version === 4) return migrateGrades(migrateCompanion(s));
  if (s.version === 3) return migrateGrades(migrateCompanion(migrateClasses(s)));
  if (s.version === 2) return migrateGrades(migrateCompanion(migrateClasses(migrateRarity(s))));
  const map = (lv) => levelFromProgress(((lv || 1) - 1) / 8);
  const items = [];
  if (s.player) {
    s.player.level = map(s.player.level);
    s.player.xp = 0;
    items.push(...(s.player.inventory || []));
    for (const k in s.player.equip || {}) if (s.player.equip[k]) items.push(s.player.equip[k]);
    s.rankIndex = rankOf(s.player.level);
  }
  for (const it of items) if (it && it.level) it.level = map(it.level);
  s.version = 2;
  return migrateGrades(migrateCompanion(migrateClasses(migrateRarity(s))));
}

// Version 6: the grades of the books (F ... S, the divine circles). The level stays; the grade and the trials
// passed follow from it again (rankIndex only ever rises in the game, so it is set here). The free points are
// those of the new scale, spread over the stats as the hunter had spread them before (the rest stays free).
export function migrateGrades(s) {
  if (s.player) {
    const lv = Math.max(1, s.player.level || 1);
    s.rankIndex = rankOf(lv);
    s.trialRank = s.rankIndex;
    const old = s.player.stats || {}, keys = ['str', 'agi', 'vit', 'int', 'per'];
    const spent = keys.reduce((a, k) => a + (old[k] || 0), 0), all = spent + (s.player.points || 0);
    const F = Math.round(freePointsAt(lv)), stats = {};
    let used = 0;
    for (const k of keys) { stats[k] = all > 0 ? Math.floor((F * (old[k] || 0)) / all) : 0; used += stats[k]; }
    s.player.stats = stats;
    s.player.points = F - used;
    s.gradesNote = true; // the game says once what changed
  }
  s.version = 6;
  return s;
}

function playerItems(s) {
  const items = [];
  if (s.player) {
    items.push(...(s.player.inventory || []));
    for (const k in s.player.equip || {}) if (s.player.equip[k]) items.push(s.player.equip[k]);
  }
  return items;
}

// Four rarities became six (uncommon and mythic are new): common stays,
// rare, epic and legendary move up.
function migrateRarity(s) {
  const map = [0, 2, 3, 4];
  for (const it of playerItems(s)) if (it && typeof it.rarity === 'number') it.rarity = map[it.rarity] ?? it.rarity;
  s.version = 3;
  return s;
}

// Version 4: the dynamic class system (affinities, the Awakening). Nothing is taken away and nothing is made
// up: the class, Path, items, skills, spells, army, mastery and runes stay as they are; the affinities start
// empty (they grow from the play from now on) and the class history is filled in by the game from the class
// it has (core/awakening.js). The class mechanics start at 0.
function migrateClasses(s) {
  if (!s.affinities || typeof s.affinities !== 'object') s.affinities = null;
  if (!s.awakening || typeof s.awakening !== 'object') s.awakening = null;
  s.version = 4;
  return s;
}

// Version 5: the companion of the Ranger line is no longer a shadow of the army. In older worlds of that line
// the companion was the one unit of the army (of the companion's kind): it is taken out of the army and kept as
// the companion, with its level, XP and health. Nothing else of the army is touched. Running it twice changes
// nothing (a save that has a companion already is left alone). The class progression starts empty (rewards
// come from the rank the world has).
function migrateCompanion(s) {
  const C = CONFIG.classes && CONFIG.classes.list, c = C && C[s.mainClass];
  const ranger = !!c && (c.base || s.mainClass) === 'ranger';
  if (ranger && !s.companion && s.army && Array.isArray(s.army.units)) {
    const i = s.army.units.findIndex((u) => u && u.type === CONFIG.ranger.companionType);
    if (i >= 0) {
      const u = s.army.units.splice(i, 1)[0];
      s.companion = { id: 'cmp-' + ((s.seed || 0) >>> 0).toString(36), kind: 'beast', type: u.type, tier: u.tier, role: u.role, zone: u.zone, level: u.level, xp: u.xp, totalXp: u.totalXp, stage: u.stage, plv: u.plv, alive: u.alive, hp: u.hp, reviveT: u.reviveT, upgrades: [] };
    }
  }
  s.version = 5;
  return s;
}
