// The Path (class tree), merged into the skill selections of the books: at every selection level
// (CONFIG.paths.selections) the System offers three cards, made from the way the hunter plays
// (core/profile.js and the army): see options(). Each card is a pick of a core and brings a skill
// (a new one of the class, see skillCard). A pick weighs 1 / (selections of its grade).
//  - A class has a core (the style it comes from: blade, commander, mage, tank,
//    slayer, delver), maybe a second core (the "mod", a smaller share of its
//    package) and a rarity. Its bonuses grow with the stage and the rarity.
//  - Every class is an upgrade: no drawbacks, and all earlier packages stay.
//  - The core of the last pick gives the class skill; it grows (I-III) with the
//    picks of that core. Some cores unlock a mechanic (see unlocks in the config).
// The offer is made once per stage and saved. The picks are saved with the world
// and can be taken back with a Respec Token.
import { CONFIG } from '../config.js';
import { t } from '../strings.js';
import { play } from './sfx.js';
import { stepsOf, progName } from './classProgression.js';
import { rankOf } from './levels.js';
import { skillOk, skillOpenAt } from './classes.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const C = () => CONFIG.paths;
const at = (x, lv) => (Array.isArray(x) ? x[lv] : x);

// the grade of the n-th selection (1-based) and the weight of a pick made there
export function selectionGrade(n) {
  const L = C().selections[n - 1];
  return L === undefined ? CONFIG.levels.rankNames.length - 1 : rankOf(L);
}

// share of the next rarity a card without a new skill gives each skill in the slots
export const UNDERSTAND = 0.5;

export function selectionWeight(n) {
  const g = selectionGrade(n);
  if (g === 0) return C().firstWeight;
  return 1 / C().selections.filter((l) => rankOf(l) === g).length;
}

// the nodes of the old Path (before the classes) and the core each one becomes
const LEGACY = {};
for (const [core, ids] of Object.entries({
  commander: 'commander1 warBanner graveLegion officerCorps reapersToll legion warlordCommand eternalRanks necromancerKing boneMarshal shadowEmperor undyingHost lichKing shadowMonarch',
  blade: 'blade1 duelist bladeDance bloodlust thousandCuts loneReaper phantomStep spellblade perfectForm deathIncarnate',
  mage: 'mage1 soulFurnace soulSiphon archmage soulTempest lichForm arcaneSovereign soulLord grimHarvest',
  tank: 'graveWard lastStand necroticAegis',
  slayer: 'executioner huntersCall bossBane apexPredator',
  delver: 'gatecrasher abyssTouched',
})) for (const id of ids.split(' ')) LEGACY[id] = core;
const OLD_STAGES = [1, 3, 5, 8]; // the ranks the old picks were made at

// a special card by its key ('pact:id', 'class:key', 'syn:id'), or null
export function specialOf(sp) {
  const S = CONFIG.paths.specials;
  if (typeof sp !== 'string' || !S) return null;
  const [kind, id] = sp.split(':');
  return kind === 'pact' ? S.pacts[id] || null : kind === 'class' ? S.classCards[id] || null : kind === 'syn' ? S.synergies[id] || null : null;
}

export class Paths {
  constructor(game, saved) {
    this.game = game;
    const S = saved || {};
    const cores = CONFIG.paths.cores;
    const okClass = (c) => c && cores[c.core] && (!c.mod || cores[c.mod]) && Number.isInteger(c.rarity) && c.rarity >= 0 && c.rarity < C().rarityMult.length && (!c.sp || !!specialOf(c.sp));
    this.chosen = []; // [{ core, mod, rarity, st? }] one per stage
    this.legacy = false; // the picks were converted from the old nodes: a Respec Token is due
    if ((S.v === 2 || S.v === 3) && Array.isArray(S.chosen)) {
      this.chosen = S.chosen.filter(okClass).map((c) => ({ core: c.core, mod: c.mod || '', rarity: c.rarity, ...(c.st !== undefined ? { st: c.st } : {}), ...(c.sp ? { sp: c.sp } : {}), ...(c.w ? { w: c.w } : {}), ...(c.sk ? { sk: c.sk } : {}), ...(c.ut ? { ut: c.ut } : {}) }));
      this.legacy = !!S.legacy;
    } else if (Array.isArray(S.chosen)) {
      S.chosen.filter((id) => LEGACY[id]).forEach((id, i) => this.chosen.push({ core: LEGACY[id], mod: '', rarity: 1, st: OLD_STAGES[i] || i + 1 }));
      this.legacy = this.chosen.length > 0;
    }
    this.chosen = this.chosen.slice(0, C().selections.length);
    // older worlds (one pick per grade): their picks weigh 1 and stand for as many selections as their weights fill
    this.carried = Number.isInteger(S.carried) ? S.carried : 0;
    if (S.v !== 3) {
      let w = this.chosen.reduce((a, c) => a + (c.w || 1), 0), n = 0;
      while (w > 1e-6 && n < C().selections.length) { w -= selectionWeight(n + 1); n++; }
      this.carried = Math.max(0, n - this.chosen.length);
    }
    // the offer of the stage that is due: { stage, list: [{ core, mod, rarity }] }
    const o = (S.v === 2 || S.v === 3) && S.offer;
    this.offer = o && o.stage === this.chosen.length + 1 && Array.isArray(o.list) && o.list.length === 3 && o.list.every(okClass) ? o : null;
    // the cores of the last offer (the next one is never the same three) and the stage that was rolled anew
    this.lastCores = Array.isArray(S.lastCores) ? S.lastCores.filter((c) => cores[c]).slice(0, 3) : [];
    this.rerolled = Number.isInteger(S.rerolled) ? S.rerolled : 0;
    this.lastSp = typeof S.lastSp === 'string' ? S.lastSp : ''; // the kind of the last special card offered
    this.announced = false;
    this.rallyCd = 0;
    this.dirty = true;
  }

  serialize() {
    return { v: 3, chosen: this.chosen.map((c) => ({ ...c })), carried: this.carried, offer: this.offer, legacy: this.legacy, lastCores: [...this.lastCores], rerolled: this.rerolled, lastSp: this.lastSp };
  }

  // how many selections the hunter's level has reached
  unlocked() {
    const lv = this.game.player ? this.game.player.level : 1;
    return C().selections.filter((l) => lv >= l).length;
  }

  // a pick is waiting
  due() {
    return !this.game.classDue() && this.chosen.length + this.carried < this.unlocked();
  }

  // the selection that is due (1 = the first one; older worlds start after the ones their picks stand for)
  stage() {
    return this.chosen.length + this.carried + 1;
  }

  // the grade a pick counts as (older picks: the grade index of their stage)
  stageOf(i) {
    return this.chosen[i].st !== undefined ? this.chosen[i].st : i + 1;
  }

  // the weight of pick i (older picks: 1)
  weightOf(i) {
    return this.chosen[i].w || 1;
  }

  // the weight of all picks made
  weightAll() {
    return this.chosen.reduce((a, c) => a + (c.w || 1), 0);
  }

  // ---- how the hunter plays: every measure 0 .. 1 -------------------------------------------
  metrics() {
    const g = this.game, pf = g.profile, A = g.army, S = g.player.stats;
    const officers = A.deployed.filter((u) => (u.rank || 0) >= 3).length;
    const intShare = S.int / Math.max(1, S.int + S.str);
    return {
      army: clamp(A.deployed.length / 40) * 0.7 + intShare * 0.3,
      hunter: pf.hunterShare(),
      caster: clamp(pf.castRate() / 6),
      dodger: clamp(pf.dodgeRate() / 4),
      deaths: clamp(pf.deathRate() / 6),
      lossy: clamp(pf.lossRate() / 80),
      elite: clamp(pf.eliteShare() / 0.12),
      gates: clamp(pf.gateShare() / 0.4),
      sprint: clamp(pf.sprintShare() / 0.12),
      officers: clamp(officers / 7),
      critty: clamp(pf.critRate() / 0.5),
      tank: clamp(pf.takenPerMin() / Math.max(60, g.player.maxHp * 0.5)),
    };
  }

  // how well each core fits the way the hunter plays: 0 .. 1
  scores() {
    // the play measures and the affinities (0..1) together: the newer cores read the affinities
    const m = this.metrics(), out = {};
    const aff = this.game.aff ? this.game.aff.values() : {};
    for (const a in aff) m[a] = aff[a] / 100;
    for (const c of this.cores()) {
      const like = C().cores[c].like;
      let s = 0, w = 0;
      for (const k in like) { const a = Math.abs(like[k]), v = m[k] || 0; s += a * (like[k] > 0 ? v : 1 - v); w += a; }
      out[c] = w ? s / w : 0;
    }
    return out;
  }

  // the cores the main class gets, as far as the rank has opened them (minRank)
  cores() {
    const k = CONFIG.classes.list[this.game.mainClass], r = this.game.rankIndex;
    const all = k && k.cores ? k.cores : Object.keys(C().cores);
    return all.filter((c) => C().cores[c] && (C().cores[c].minRank || 0) <= r);
  }

  // cores that opened at the rank of this stage and were never picked: they come as "newly found"
  freshCores(st) {
    const rank = Math.max(this.stageRank(st), this.game.rankIndex); // (older worlds catch up their selections at their grade)
    return this.cores().filter((c) => C().cores[c].minRank === rank && !this.coreCount(c));
  }

  // the core of the last pick ('' = none)
  currentCore() {
    return this.chosen.length ? this.chosen[this.chosen.length - 1].core : '';
  }

  // picks of a core so far, weighed (one old pick per grade = 1)
  coreCount(core) {
    return this.chosen.reduce((a, c) => a + (c.core === core ? c.w || 1 : 0), 0);
  }

  // Common .. Legendary from how strong the style is: one core strong = Rare, two = Epic,
  // an extreme mix from rank SS on = Legendary
  rarityOf(stage, s, ms) {
    let r = s < 0.35 ? 0 : s < 0.55 ? 1 : 2;
    if (ms >= 0.55 && s >= 0.55) r = 3;
    if (stage >= 6 && s >= 0.85 && ms >= 0.55) r = 4;
    return r;
  }

  // The three classes of the stage that is due, made from the way the hunter plays:
  // The offer of a stage: three cards with three roles, so they are never the same kind of choice:
  //  - deepen: the core of the last pick (the best fitting core at the first pick)
  //  - branch: the core picked least so far (a core that is new to the hunter first)
  //  - wild:   another core; never the same three cores as the last offer
  // Each card gets the best fitting other core as its mod when that fits well enough.
  // The offer stays the same until a pick is made (it is saved; reloading rolls nothing).
  options() {
    const st = this.stage();
    if (this.offer && this.offer.stage === st) return this.offer.list;
    this.offer = { stage: st, list: this.makeOffer(st, []) };
    return this.offer.list;
  }

  // avoid: cores that should not come (a roll anew avoids the cards it replaces)
  makeOffer(st, avoid) {
    const sc = this.scores(), all = this.cores();
    const byFit = all.slice().sort((a, b) => sc[b] - sc[a]);
    const main = this.currentCore() || byFit[0];
    const free = (c, used) => c && !used.includes(c);
    const used = [main];
    // branch: a core that just opened at this rank, else the least picked, then best fitting
    const fresh = this.freshCores(st).filter((c) => free(c, used) && !avoid.includes(c)).sort((a, b) => sc[b] - sc[a])[0];
    const branch = fresh || all.filter((c) => free(c, used) && !avoid.includes(c)).sort((a, b) => this.coreCount(a) - this.coreCount(b) || sc[b] - sc[a])[0]
      || byFit.find((c) => free(c, used));
    used.push(branch);
    // wild: any other core, the best fitting one that does not make the same three as the last offer
    const rest = byFit.filter((c) => free(c, used));
    const same = (c) => this.lastCores.length === 3 && [main, branch, c].every((x) => this.lastCores.includes(x));
    const wild = rest.filter((c) => !avoid.includes(c)).find((c) => !same(c)) || rest.find((c) => !same(c)) || rest[0] || byFit.find((c) => c !== main) || main;
    const mod = (core, c) => (c && c !== core && sc[c] >= 0.4 ? c : '');
    const make = (core, m, role) => ({ core, mod: m, rarity: this.rarityOf(this.stageRank(st), sc[core], m ? sc[m] : 0), role, w: selectionWeight(st) });
    const list = [make(main, mod(main, branch), 'deepen'), make(branch, mod(branch, main), fresh ? 'new' : 'branch'), make(wild, mod(wild, branch), 'wild')];
    // the Wildcard may carry a special card (a pact, a class card or a synergy), never the same kind twice in a row
    const sp = this.stageRank(st) >= 2 && Math.random() < C().specials.chance * Math.min(1, selectionWeight(st) * 1.5) ? this.pickSpecial() : '';
    if (sp) { list[2].sp = sp; this.lastSp = sp.split(':')[0]; }
    this.lastCores = list.map((c) => c.core);
    this.skillCards(list, st);
    return list;
  }

  // ---- the skills of a selection ----------------------------------------------------------
  // The skills that can still be learned: the skills and ultimates of the class open at the grade of the
  // selection (the pool loot had before). At least one card brings a new skill while there is one; the
  // first card (the way on) the skill that fits the core best.
  skillPool(st) {
    const g = this.game, P = g.player, cls = g.mainClass, grade = this.stageRank(st);
    if (!cls || !P) return [];
    const all = [...Object.keys(CONFIG.skills), ...Object.keys(CONFIG.ultimates)];
    return all.filter((id) => !P.known.includes(id) && skillOk(id, cls) && skillOpenAt(id, grade) && !(CONFIG.skills[id] && CONFIG.skills[id].forge));
  }

  skillCards(list, st) {
    const pool = this.skillPool(st).slice();
    // a stable order: the skills of the class itself first, then the others (seeded by the selection)
    const seed = (st * 7919) % 97;
    pool.sort((a, b) => ((a.length * 31 + seed) % 17) - ((b.length * 31 + seed) % 17) || (a < b ? -1 : 1));
    for (let i = 0; i < list.length && pool.length; i++) {
      if (i > 0 && Math.random() < 0.35 && pool.length < 3) break; // late in a grade: not every card needs one
      list[i].sk = pool.shift();
    }
    // a utility skill (core/utilities.js) on the last card: where it has no skill, or now and then instead of it
    const U = this.game.utils, open = U ? U.open() : [];
    if (open.length && list.length > 1) {
      const last = list[list.length - 1];
      if (!last.sk || Math.random() < C().utilityChance) { delete last.sk; last.ut = open[(st * 13) % open.length]; }
    }
  }

  // ---- special cards ----------------------------------------------------------------------
  // the special cards that can come now: 'pact:id', 'class:key', 'syn:id' (each once, the class card of the class)
  specialsOpen() {
    const S = C().specials, taken = new Set(this.chosen.map((c) => c.sp).filter(Boolean)), out = [];
    if (this.game.rankIndex >= 2) for (const id in S.pacts) if (!taken.has('pact:' + id) && (!S.pacts[id].army || this.game.hasArmy())) out.push('pact:' + id);
    const ck = this.classCardKey();
    if (ck && !taken.has('class:' + ck)) out.push('class:' + ck);
    for (const id in S.synergies) { const f = S.synergies[id].from; if (!taken.has('syn:' + id) && this.cores().includes(f) && this.coreCount(f) >= 1) out.push('syn:' + id); }
    return out;
  }

  // the class card of the class: the one of its own mechanic, else the one of its base class
  classCardKey() {
    const g = this.game, K = C().specials.classCards;
    if (!g.mainClass) return '';
    if (K[g.classMechanic]) return g.classMechanic;
    const base = { warrior: 'rage', mage: 'arcane', rogue: 'combo', cleric: 'faith', ranger: 'rangerCompanion', necromancer: 'shadowArmy' }[g.mech];
    return base && K[base] ? base : '';
  }

  pickSpecial() {
    const open = this.specialsOpen();
    const other = open.filter((x) => x.split(':')[0] !== this.lastSp);
    const pool = other.length ? other : open;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : '';
  }

  // the bonus of the special cards picked (pacts: as they are; synergies: per pick of their core)
  specialBonus() {
    const b = {}, S = C().specials;
    for (const c of this.chosen) {
      if (!c.sp) continue;
      const [kind, id] = c.sp.split(':');
      const src = kind === 'pact' ? S.pacts[id].bonus : kind === 'syn' ? S.synergies[id].per : null;
      const n = kind === 'syn' ? this.coreCount(S.synergies[id].from) : 1;
      if (src) for (const k in src) b[k] = (b[k] || 0) + src[k] * n;
    }
    return b;
  }

  // the ops of the class cards picked, for the class progression (core/classProgression.js apply)
  classCardOps() {
    const out = [], K = C().specials.classCards;
    for (const c of this.chosen) {
      if (!c.sp || !c.sp.startsWith('class:')) continue;
      const k = K[c.sp.slice(6)];
      if (k) out.push({ id: k.id, ops: { add: k.add || {}, mul: k.mul || {}, bonus: {} } });
    }
    return out;
  }

  // roll the offer of the due stage anew (once per stage, for essence); the new cards avoid the old ones
  rerollCost() {
    return CONFIG.paths.reroll * (this.game.rankIndex + 1);
  }

  canReroll() {
    return this.due() && this.rerolled !== this.stage() && this.game.player.essence >= this.rerollCost();
  }

  reroll() {
    if (!this.canReroll()) return false;
    const st = this.stage(), old = this.options().map((c) => c.core);
    this.game.player.essence -= this.rerollCost();
    this.rerolled = st;
    this.offer = { stage: st, list: this.makeOffer(st, old.slice(1)) }; // the way on (deepen) stays
    play('ui');
    this.game.save();
    return true;
  }

  // ---- names, bonuses, rules ------------------------------------------------------------
  nameOf(cls, n) {
    const base = t('class.n.' + cls.core + '.' + Math.min(9, Math.max(1, Math.ceil(n - 1e-9))));
    return cls.mod ? t('class.mod.' + cls.mod) + ' ' + base : base;
  }

  // the name of a pick that was made
  chosenName(i) {
    let n = 0;
    for (let k = 0; k <= i; k++) if (this.chosen[k].core === this.chosen[i].core) n += this.weightOf(k);
    return this.nameOf(this.chosen[i], n);
  }

  // the name of a class that is offered
  offerName(cls) {
    return this.nameOf(cls, this.coreCount(cls.core) + (cls.w || 1));
  }

  // stage and rarity make a package bigger
  factor(cls, stage) {
    return (1 + C().stageScale * (stage - 1)) * C().rarityMult[cls.rarity];
  }

  // a sum of the bonuses (what = 'bonus') or rules of a class: core + the share of the mod
  sumOf(cls, stage, what) {
    const f = this.factor(cls, stage) * (cls.w || 1), out = {}; // a pick's weight (see selectionWeight)
    const add = (core, share) => {
      const src = C().cores[core][what];
      for (const k in src) out[k] = (out[k] || 0) + src[k] * f * share;
    };
    add(cls.core, 1);
    if (cls.mod) add(cls.mod, C().modShare);
    return out;
  }

  bonusOf(cls, stage) {
    return this.sumOf(cls, stage, 'bonus');
  }

  rulesOf(cls, stage) {
    return this.sumOf(cls, stage, 'rule');
  }

  // ---- keystones and combos ------------------------------------------------------------------
  // the keystones a core has reached with n picks: [{ core, at, bonus, rule }]
  keystonesOf(core, n = this.coreCount(core)) {
    return (C().keystones[core] || []).filter((k) => n >= k[0] - 1e-9).map((k) => ({ core, at: k[0], bonus: k[1] || {}, rule: k[2] || {} }));
  }

  // the keystone the next pick of a core would reach (or null)
  nextKeystone(core) {
    const now = this.coreCount(core), n = now + selectionWeight(this.stage()) + 1e-9, k = (C().keystones[core] || []).find((x) => x[0] > now + 1e-9 && x[0] <= n);
    return k ? { core, at: k[0], bonus: k[1] || {}, rule: k[2] || {} } : null;
  }

  // the combos in force: two picks or more of both of their cores
  combos() {
    const out = [];
    for (const id in C().combos) { const k = C().combos[id]; if (k.cores.every((c) => this.coreCount(c) >= 2 - 1e-9)) out.push(id); }
    return out;
  }

  // the combo a pick of this core would complete (or '')
  comboWith(core) {
    const n = (c) => this.coreCount(c) + (c === core ? selectionWeight(this.stage()) : 0) + 1e-9;
    for (const id in C().combos) { const k = C().combos[id]; if (k.cores.includes(core) && k.cores.every((c) => n(c) >= 2) && !this.combos().includes(id)) return id; }
    return '';
  }

  // all keystones in force
  allKeystones() {
    const out = [];
    for (const core of new Set(this.chosen.map((c) => c.core))) out.push(...this.keystonesOf(core));
    return out;
  }

  // all bonuses of the picks (with the bonus of every pick, the keystones and the combos); the army slots are whole
  totals() {
    const b = {}, pb = C().pickBonus;
    this.chosen.forEach((c, i) => {
      const bo = this.bonusOf(c, this.stageOf(i));
      for (const k in bo) b[k] = (b[k] || 0) + bo[k];
      for (const k in pb) b[k] = (b[k] || 0) + pb[k] * this.weightOf(i);
    });
    for (const ks of this.allKeystones()) for (const k in ks.bonus) b[k] = (b[k] || 0) + ks.bonus[k];
    for (const id of this.combos()) { const bo = C().combos[id].bonus; for (const k in bo) b[k] = (b[k] || 0) + bo[k]; }
    const sb = this.specialBonus();
    for (const k in sb) b[k] = (b[k] || 0) + sb[k];
    if (b.armySlots) b.armySlots = Math.round(b.armySlots);
    return b;
  }

  // adds the bonuses of the picks to b (Player.recalc)
  apply(b) {
    const tot = this.totals();
    for (const k in tot) b[k] = (b[k] || 0) + tot[k];
  }

  // all rules of the picks, summed (cached until a pick changes)
  rules() {
    if (this.dirty || !this._rules) {
      const r = {};
      this.chosen.forEach((c, i) => {
        const ro = this.rulesOf(c, this.stageOf(i));
        for (const k in ro) r[k] = (r[k] || 0) + ro[k];
      });
      for (const ks of this.allKeystones()) for (const k in ks.rule) r[k] = (r[k] || 0) + ks.rule[k];
      this._rules = r;
      this.dirty = false;
    }
    return this._rules;
  }

  // a rule value of the picks (0 = none); armyKillXp is a factor
  rule(name) {
    const v = this.rules()[name] || 0;
    return name === 'armyKillXp' ? 1 + v : v;
  }

  // a rule that multiplies (1 = none)
  mult(name) {
    return Math.max(0.3, 1 + (this.rules()[name] || 0));
  }

  // the most army slots there can be
  slotCap() {
    return CONFIG.shadows.maxSlots + Math.round(this.rules().slotCapPlus || 0);
  }

  // ---- unlocked mechanics ---------------------------------------------------------------
  // a core unlocks mechanics from a stage on; a class at that stage or later is enough
  has(id) {
    return this.chosen.some((c, i) => C().cores[c.core].unlocks.some((u) => u.id === id && this.stageOf(i) >= u.stage));
  }

  // the unlocked mechanics that exist in the game
  unlockedList() {
    const out = [];
    for (const core in C().cores) for (const u of C().cores[core].unlocks) if (C().live.includes(u.id) && this.has(u.id)) out.push(u.id);
    return out;
  }

  // the unlocks a class would bring (only mechanics that exist in the game)
  unlocksOf(cls, stage) {
    return C().cores[cls.core].unlocks.filter((u) => C().live.includes(u.id) && stage >= u.stage && !this.has(u.id)).map((u) => u.id);
  }

  // skill slots like in the books grow with the grades: 2 in F and E, 3 from D, 4 from B; the Mage core's
  // unlock (thirdSlot) brings the next one a grade early
  skillSlots() {
    const r = this.game.rankIndex, base = r >= 4 ? 4 : r >= 2 ? 3 : 2;
    return Math.min(4, base + (this.has('thirdSlot') && base < 4 && r >= (base === 2 ? 1 : 3) ? 1 : 0));
  }

  // rune sockets per skill grow with the picks
  runeSockets() {
    const n = this.weightAll() + 1e-9, s = C().sockets;
    return 1 + (n >= s[0] ? 1 : 0) + (n >= s[1] ? 1 : 0);
  }

  // ---- class skill ----------------------------------------------------------------------
  // the class skill of the last pick: { core, level 0..2, def } (null = none)
  skill() {
    const core = this.currentCore();
    if (!core) return null;
    const level = Math.min(2, Math.floor((this.coreCount(core) - 1) / C().skillStep));
    return { core, level, def: C().cores[core].skill };
  }

  // the class skill when it is the one of this core
  skillOf(core) {
    const s = this.skill();
    return s && s.core === core ? s : null;
  }

  // the numbers of a class skill for its text: v (percent), s (seconds), c (cooldown)
  skillParams(def, level) {
    return { v: Math.round(at(def.value, level) * 100), s: at(def.time, level) || 0, c: at(def.cooldown, level) || 0 };
  }

  // an elite or boss fell (Commander: Rally)
  onKill(tier) {
    if (tier < 1 || this.rallyCd > 0) return;
    const s = this.skillOf('commander');
    if (!s) return;
    this.game.army.buff(at(s.def.value, s.level), at(s.def.time, s.level));
    this.rallyCd = at(s.def.cooldown, s.level);
  }

  // a gate stage was cleared (Delver: Resolve)
  onStage() {
    const s = this.skillOf('delver'), P = this.game.player;
    if (!s || P.dead) return;
    P.hp = Math.min(P.maxHp, P.hp + P.maxHp * at(s.def.value, s.level));
    this.game.effects.burst(P.x, 1.2, P.z, 8, 0x5cf08a, 3, 0.16, 0.5);
  }

  update(dt) {
    if (this.rallyCd > 0) this.rallyCd -= dt;
    // worlds from before the classes: the picks were converted, a Respec Token is the way out
    if (this.legacy && this.game.playTime > 3) {
      this.legacy = false;
      this.game.quests.addRespec(1);
      this.game.hud.banner(t('path.legacy'), t('path.legacySub'));
      this.game.save();
    }
  }

  // ---- one choice per rank-up: the class step that rides on a pick ---------------------------
  // The rank of a stage (stage 4 = rank A ...). A stage can carry the class step of that rank (A, S, L: a step
  // with two options, core/classProgression.js): then each card of the offer brings one of the two options
  // (cards 1 and 3 the first, card 2 the second), and one pick decides both.
  stageRank(stage) {
    return selectionGrade(stage);
  }

  // the selection is the first one of its grade: the class step of the grade rides on it
  firstOfGrade(stage) {
    return stage === 1 || selectionGrade(stage - 1) !== selectionGrade(stage);
  }

  // the class step the due stage carries: { tree, key, node } or null (none, or already decided)
  stepFor(stage = this.stage()) {
    const g = this.game, tree = g.classTree, rank = this.stageRank(stage);
    if (!tree || rank === undefined || !g.progression || !this.firstOfGrade(stage)) return null;
    const st = stepsOf(tree, Math.max(rank, 0), g.aff.values(), g.progression).find((s) => s.rank === rank);
    if (!st || !st.node.pick || st.picked) return null;
    return { tree, key: st.key, node: st.node };
  }

  // the option of the class step on card i (or null)
  stepOption(i, step = this.stepFor()) {
    return step ? step.node.pick[i % 2] : null;
  }

  // the card that fits the play best (the first of the offer: the way on, or the best core at the first pick)
  bestIndex() {
    return 0;
  }

  // ---- picking --------------------------------------------------------------------------
  // auto = taken by the game (the rank-up already had an Awakening choice): no class step rides on it, so the
  // class step of that rank stays open in the Path tab
  pick(i, auto = false) {
    if (!this.due()) return false;
    const cls = this.options()[i];
    if (!cls) return false;
    const stage = this.stage(), step = auto ? null : this.stepFor(stage), opt = this.stepOption(i, step);
    this.chosen.push({ core: cls.core, mod: cls.mod, rarity: cls.rarity, st: this.stageRank(stage), w: selectionWeight(stage), ...(cls.sp ? { sp: cls.sp } : {}), ...(cls.sk ? { sk: cls.sk } : {}), ...(cls.ut ? { ut: cls.ut } : {}) });
    // the skill of the card is learned at once and goes straight into a slot: a free one, else the hunter picks
    // which one it replaces (the replaced skill stays learned and can be put back in the camp)
    if (cls.sk && !this.game.player.known.includes(cls.sk)) {
      const P = this.game.player;
      P.learn(cls.sk);
      this.game.sys?.say(CONFIG.ultimates[cls.sk] ? 'ultimate' : 'skill', { skill: t('skill.' + cls.sk), tier: t('tier.inferior') });
      if (!P.slots.includes(cls.sk)) this.game.pendingReplace = cls.sk;
    } else if (cls.ut && this.game.utils) {
      this.game.utils.learn(cls.ut); // a utility skill: no slot, always at work
    } else if (this.game.mastery && this.game.mastery.understand) {
      // a card without a new skill deepens the understanding of the skills in the slots and the utility skills
      const U = this.game.utils;
      this.game.mastery.understand([...this.game.player.slots, ...(U ? U.owned.map((id) => U.key(id)) : [])], UNDERSTAND);
      if (U) U.cache();
    }
    this.offer = null;
    this.dirty = true;
    this.announced = false; // the next selection (older worlds can have several waiting) is announced again
    if (opt) this.game.progression.pick(step.tree, step.key, opt.id, this.stageRank(stage)); // the class step of this rank
    if (this.game.refreshProgression) this.game.refreshProgression();
    this.game.player.recalc();
    this.game.hud.syncSkills();
    this.game.hud.banner(auto ? t('path.autoPicked') : t('path.picked'), this.chosenName(this.chosen.length - 1) + (opt ? ' · ' + progName(opt.id) : ''));
    play('levelup');
    this.game.save();
    return true;
  }

  // one Respec Token takes the last pick back (its stage is offered again); class steps that came with picks stay
  respecLast() {
    const Q = this.game.quests;
    if (!this.chosen.length || Q.respecs <= 0) return false;
    Q.respecs--;
    this.chosen.pop();
    this.afterRespec();
    return true;
  }

  // CONFIG.paths.respecAll tokens take every pick back; the ranks reached give the picks again
  respec() {
    const Q = this.game.quests;
    if (!this.chosen.length || Q.respecs < CONFIG.paths.respecAll) return false;
    Q.respecs -= CONFIG.paths.respecAll;
    this.chosen = [];
    this.afterRespec();
    return true;
  }

  afterRespec() {
    const P = this.game.player;
    this.offer = null;
    this.dirty = true;
    this.announced = false;
    if (this.skillSlots() < 3 && P.slots[3]) P.slots[3] = null; // a skill slot that came with the picks went with them
    if (this.skillSlots() < 4 && P.slots[4]) P.slots[4] = null;
    if (this.game.refreshProgression) this.game.refreshProgression(); // a class card may have gone
    P.recalc();
    this.game.hud.syncSkills();
    play('ui');
    this.game.save();
  }

  // the core with most picks ('' = none)
  line() {
    const n = {};
    for (const c of this.chosen) n[c.core] = (n[c.core] || 0) + 1;
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '';
  }

  // tells the player that a pick is waiting (once per session)
  check() {
    if (!this.due() || this.announced) return;
    this.announced = true;
    const g = this.game;
    g.hud.banner(t('path.ready'), t('path.readySub'));
    // the selection opens by itself when nothing else is going on (no fight, no gate, no other window)
    if (g.gates.active < 0 && !(g.fightHold > 0) && !g.menu.isOpen && !(g.classPanel && g.classPanel.isOpen) && !(g.evoPanel && g.evoPanel.isOpen)) g.menu.open('path');
  }
}
