// The Evolution (like the Primal Hunter books): passing the trial at the peak of a grade evolves the hunter.
//  - a title: [Evolution (E)], or [Perfect Evolution (E)] when everything of the grade was done first
//    (+ stats on all five, the perfect one 10 % more)
//  - from grade C on a spirit: a small part of one's Path to specialize in (it deepens when taken again)
//  - when no new class is offered at this grade: a version of one's class (steady, focused or reckless)
// From grade D on the trial waits for an evolution quest ("Affirm your Path"): a Hard (or harder) gate of
// one's own grade cleared at its peak. No DOM here (node --test).
import { CONFIG } from '../config.js';
import { raceStatsAt, classStatsAt, freePointsAt } from './levels.js';

// the spirits (shares on the hunter's bonuses, per time taken)
export const SPIRITS = {
  hunter: { damage: 0.05, crit: 0.02, speed: 0.02 }, // strength in the hunt
  arcane: { skillDamage: 0.07, mana: 0.08, cooldown: 0.02 }, // the power of spells
  warden: { hp: 0.08, damageTaken: -0.04 }, // endurance
  sovereign: { armyDamage: 0.08, armyHp: 0.08, companionDamage: 0.08, companionHp: 0.08 }, // those who follow you
};

// the versions of a class (class stats per level x mult; reckless: more, but you take more damage)
export const VARIANTS = {
  steady: { mult: 1, bonus: { hp: 0.04 } },
  focused: { mult: 1.12, bonus: {} },
  reckless: { mult: 1.25, bonus: { damageTaken: 0.08 } },
};

export const SPIRIT_RANK = 3; // grade C: the first spirit
export const QUEST_RANK = 2; // from the peak of D on, the trial waits for the evolution quest

// stats of an evolution title on each of the five (raw points, see core/levels.js statUnit)
export function titleStats(rank, perfect) {
  const lv = CONFIG.levels.rankLevels[rank] || 1;
  const base = 0.08 * (raceStatsAt(lv) + 0.3 * classStatsAt(lv) + 0.3 * freePointsAt(lv));
  return Math.round(base * (perfect ? 1.1 : 1));
}

export class EvolutionState {
  // saved: { list: [{ rank, perfect }], spirits: { id: n }, variant: '', pending: { rank, spirit, variant } | null, quest: rank }
  constructor(saved) {
    const s = saved || {};
    this.list = Array.isArray(s.list) ? s.list.filter((e) => e && e.rank > 0).map((e) => ({ rank: e.rank | 0, perfect: !!e.perfect, miss: Array.isArray(e.miss) ? e.miss.filter((m) => typeof m === 'string') : [] })) : [];
    this.spirits = {};
    for (const k in s.spirits || {}) if (SPIRITS[k]) this.spirits[k] = Math.max(0, s.spirits[k] | 0);
    this.variant = VARIANTS[s.variant] ? s.variant : '';
    // spirit: how many spirits are still to choose (older worlds can have several at once)
    this.pending = s.pending && s.pending.rank > 0 ? { rank: s.pending.rank | 0, spirit: s.pending.spirit === true ? 1 : Math.max(0, s.pending.spirit | 0), variant: !!s.pending.variant } : null;
    this.quest = s.quest | 0; // the grade whose evolution quest is done (0 = none)
  }

  serialize() {
    return { list: this.list.map((e) => ({ ...e })), spirits: { ...this.spirits }, variant: this.variant, pending: this.pending ? { ...this.pending } : null, quest: this.quest };
  }

  has(rank) {
    return this.list.some((e) => e.rank === rank);
  }

  // the raw stat points all evolution titles give to each stat
  titlePoints() {
    return this.list.reduce((a, e) => a + titleStats(e.rank, e.perfect), 0);
  }

  // the shares of the spirits and the class version, added to the hunter's bonuses
  addBonus(b) {
    for (const k in this.spirits) for (const key in SPIRITS[k]) b[key] = (b[key] || 0) + SPIRITS[k][key] * this.spirits[k];
    const V = VARIANTS[this.variant];
    if (V) for (const key in V.bonus) b[key] = (b[key] || 0) + V.bonus[key];
  }

  classMult() {
    return VARIANTS[this.variant] ? VARIANTS[this.variant].mult : 1;
  }

  // the evolution to grade `rank` happened: its title, and what is still to choose
  evolve(rank, perfect, needsVariant, miss = []) {
    if (this.has(rank)) return false;
    this.list.push({ rank, perfect, miss: perfect ? [] : miss });
    this.pending = { rank, spirit: rank >= SPIRIT_RANK ? 1 : 0, variant: !!needsVariant };
    this.settle(); // nothing to choose: only the title is shown
    return true;
  }

  pickSpirit(id) {
    if (!this.pending || !this.pending.spirit || !SPIRITS[id]) return false;
    this.spirits[id] = (this.spirits[id] || 0) + 1;
    this.pending.spirit--;
    this.settle();
    return true;
  }

  pickVariant(id) {
    if (!this.pending || !this.pending.variant || !VARIANTS[id]) return false;
    this.variant = id;
    this.pending.variant = false;
    this.settle();
    return true;
  }

  settle() {
    if (this.pending && this.pending.spirit <= 0 && !this.pending.variant) this.pending = null;
  }

  // worlds from before the Evolution: the titles of the grades already reached (not perfect), and a spirit to
  // choose for every grade from C up to the current one
  catchUp(rankIndex) {
    for (let r = 1; r <= rankIndex; r++) if (!this.has(r)) this.list.push({ rank: r, perfect: false, miss: ['skipped'] });
    const spirits = Math.max(0, rankIndex - SPIRIT_RANK + 1);
    if (spirits > 0) this.pending = { rank: rankIndex, spirit: spirits, variant: false };
  }
}
