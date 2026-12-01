// Titles: earned by how the hunter plays or what was done (checked every few
// seconds). Like in the Primal Hunter books every earned title gives its bonus, all of them at once
// (TITLE_BONUS, shares as in Player.recalc). One earned title can be worn: it shows on the leaderboards. The
// ids are sent online (a-z, 0-9 and _ only, at most 24 characters); the names
// are in strings.js as 'title.<id>' and how to get it as 'title.<id>.how'.
import { t } from '../strings.js';
import { play } from './sfx.js';

// the bonus of a title as text (+3 % Damage · ...)
export function bonusText(B) {
  return Object.keys(B || {}).map((k) => `${B[k] > 0 ? '+' : ''}${Math.round(B[k] * 1000) / 10} % ${t('prog.b.' + k)}`).join(' · ');
}

const HOUR = 3600;

// id -> does the hunter have it now? (g = the game)
export const TITLES = {
  shadow_monarch: (g) => g.army.deployed.length >= 40,
  lone_blade: (g) => g.profile.kills() >= 2000 && g.profile.hunterShare() >= 0.7,
  warlord: (g) => g.profile.kills() >= 2000 && g.profile.hunterShare() <= 0.15,
  gate_breaker: (g) => g.profile.gatesCleared >= 50,
  deadly_delver: (g) => Math.max(0, ...g.gateTiers) >= 5,
  abyss_walker: (g) => g.abyss.best >= 10,
  abyss_lord: (g) => g.abyss.best >= 50,
  hunter_of_hunters: (g) => g.profile.huntsSlain >= 15,
  streak_keeper: (g) => g.quests.streak >= 14,
  gravecaller: (g) => g.profile.raised >= 500,
  unbroken: (g) => g.profile.time >= 3 * HOUR && g.profile.deaths === 0,
  soul_weaver: (g) => g.profile.casts >= 5000,
  beast_scholar: (g) => g.bestiary.counts().mastered >= 20,
  completionist: (g) => g.goals.total() >= 60,
  apex_hunter: (g) => g.rankIndex >= 9,
  duelist: (g) => g.duel.won >= 10,
  iron_commander: (g) => g.path.chosen.some((c) => c.core === 'commander'),
  shadow_blade: (g) => g.path.chosen.some((c) => c.core === 'blade'),
  soul_reaper: (g) => g.path.chosen.some((c) => c.core === 'mage'),
  // like in the books
  forerunner: (g) => g.profile.gatesCleared >= 1,
  slayer_of_the_mighty: (g) => g.profile.giantKills >= 1,
  prodigious_slayer: (g) => g.profile.giantKills >= 25,
  perfect_evolver: (g) => !!g.evo && g.evo.list.filter((e) => e.perfect).length >= 3,
  archipelago_walker: (g) => !!g.fog && g.fog.open.size >= 10,
  treasure_seeker: (g) => g.profile.chests >= 100,
  keeper_of_lore: (g) => g.profile.places >= 25,
};

// the bonus of every title (shares; damageTaken below 0 = less damage taken)
export const TITLE_BONUS = {
  shadow_monarch: { armyDamage: 0.06, armyHp: 0.06 },
  lone_blade: { damage: 0.04, crit: 0.01 },
  warlord: { armyDamage: 0.05, armyHp: 0.04 },
  gate_breaker: { damage: 0.03, hp: 0.03 },
  deadly_delver: { damage: 0.02, damageTaken: -0.03 },
  abyss_walker: { hp: 0.03, mana: 0.04 },
  abyss_lord: { damage: 0.05, hp: 0.05 },
  hunter_of_hunters: { damage: 0.03, crit: 0.015 },
  streak_keeper: { hp: 0.02, speed: 0.01 },
  gravecaller: { armyHp: 0.06 },
  unbroken: { hp: 0.05, damageTaken: -0.02 },
  soul_weaver: { skillDamage: 0.05, cooldown: 0.02 },
  beast_scholar: { damage: 0.02, crit: 0.01 },
  completionist: { damage: 0.03, hp: 0.03 },
  apex_hunter: { damage: 0.08, hp: 0.08 },
  duelist: { damage: 0.03, crit: 0.01 },
  iron_commander: { armyDamage: 0.03 },
  shadow_blade: { crit: 0.01, speed: 0.01 },
  soul_reaper: { skillDamage: 0.03 },
  forerunner: { damage: 0.02, hp: 0.02 },
  slayer_of_the_mighty: { damage: 0.02 },
  prodigious_slayer: { damage: 0.05, crit: 0.01 },
  perfect_evolver: { damage: 0.04, hp: 0.04, mana: 0.04 },
  archipelago_walker: { speed: 0.02, hp: 0.02 },
  treasure_seeker: { mana: 0.03, ultCharge: 0.03 },
  keeper_of_lore: { skillDamage: 0.03, mana: 0.03 },
};

export class Titles {
  constructor(game, saved) {
    this.game = game;
    this.earned = saved && Array.isArray(saved.earned) ? saved.earned.filter((id) => TITLES[id]) : [];
    this.worn = saved && TITLES[saved.worn] && this.earned.includes(saved.worn) ? saved.worn : '';
    this.checkT = 5;
  }

  serialize() {
    return { earned: [...this.earned], worn: this.worn };
  }

  has(id) {
    return this.earned.includes(id);
  }

  // the bonuses of all earned titles, added to the hunter's bonuses (Player.recalc)
  addBonus(b) {
    for (const id of this.earned) { const B = TITLE_BONUS[id] || {}; for (const k in B) b[k] = (b[k] || 0) + B[k]; }
  }

  // looks for new titles; the first one earned is worn at once
  update(dt) {
    if ((this.checkT -= dt) > 0) return;
    this.checkT = 10;
    for (const id in TITLES) {
      if (this.has(id) || !TITLES[id](this.game)) continue;
      this.earned.push(id);
      if (!this.worn) this.worn = id;
      this.game.sys?.say('title', { title: t('title.' + id), how: t('title.' + id + '.how'), bonus: bonusText(TITLE_BONUS[id]) });
      play('levelup');
      this.game.player.recalc();
    }
  }

  wear(id) {
    if (id && !this.has(id)) return;
    this.worn = this.worn === id ? '' : id;
    this.game.submitRecords();
  }
}
