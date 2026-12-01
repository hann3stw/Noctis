// Skill rarity (core/mastery.js): the mastery level is the rarity; from Rare on the shape changes, not the damage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mastery, TIERS, POWER_LEVELS } from '../src/core/mastery.js';
import { shapeByTier } from '../src/combat/skills.js';

const game = () => ({ hud: { toast() {} }, player: { known: [] }, profile: { dodges: 0 } });

test('nine rarities, old mastery shows its rarity at once', () => {
  assert.equal(TIERS.length, 9);
  const m = new Mastery(game(), { xp: { cleave: 260 } });
  assert.equal(TIERS[m.tier('cleave')], 'epic');
  assert.equal(m.tier('fireball'), 0);
  m.xp.cleave = 99999;
  assert.equal(TIERS[m.tier('cleave')], 'divine');
  assert.equal(m.need('cleave'), 0);
});

test('insight from a selection fills half a step of the skills in the slots', () => {
  const m = new Mastery(game(), {});
  m.understand(['cleave', null], 0.5);
  assert.equal(m.xp.cleave, 7.5);
  m.understand(['cleave'], 0.5); m.understand(['cleave'], 0.5);
  assert.equal(m.tier('cleave'), 1);
});

test('the shape grows from Rare on, by aim', () => {
  const arc = shapeByTier({ aim: 'arc', range: 6, arcDeg: 100, power: 2 }, 6);
  assert.equal(arc.power, 2);
  assert.ok(arc.arcDeg > 150 && arc.range > 6);
  assert.equal(shapeByTier({ aim: 'arc', arcDeg: 250 }, 6).arcDeg, 300);
  assert.equal(shapeByTier({ aim: 'point', radius: 4 }, 0).radius, 4);
  assert.equal(shapeByTier({ aim: 'self', radius: 5, duration: 6 }, 2).duration, 6.96);
  assert.ok(POWER_LEVELS < TIERS.length - 1);
});

import { Utilities, UTILITY_IDS } from '../src/core/utilities.js';

test('utility skills: learned once, no slot, rise in rarity by doing', () => {
  const g = game();
  g.mastery = new Mastery(g, {});
  g.gates = { active: -1 };
  const U = new Utilities(g, ['stealth', 'bogus', 'stealth']);
  assert.deepEqual(U.owned, ['stealth']);
  assert.equal(UTILITY_IDS.length, 5);
  assert.ok(U.aggroMult < 1 && U.aggroMult > 0.45);
  assert.equal(U.tier('traps'), -1);
  assert.ok(U.learn('traps') && !U.learn('traps'));
  g.fightHold = 0;
  assert.ok(U.ambush() > 0);
  g.fightHold = 6;
  assert.equal(U.ambush(), 0);
  for (let i = 0; i < 20; i++) U.onTrap();
  assert.equal(U.tier('traps'), 1);
  assert.deepEqual(new Utilities(g, U.serialize()).owned, ['stealth', 'traps']);
});

import { TITLES, TITLE_BONUS, Titles } from '../src/core/titles.js';

test('every title has a bonus, ids fit the leaderboard, earned ones add up', () => {
  for (const id in TITLES) { assert.ok(TITLE_BONUS[id], id); assert.match(id, /^[a-z0-9_]{1,24}$/); }
  const T = new Titles({}, { earned: ['unbroken', 'apex_hunter', 'nope'] });
  const b = { hp: 0 };
  T.addBonus(b);
  assert.equal(Math.round(b.hp * 100), 13);
  assert.equal(b.damageTaken, -0.02);
});

import { sysText, COUNT } from '../src/ui/system.js';
import { t } from '../src/strings.js';

test('System templates: every variant exists, never the same one twice in a row', () => {
  for (const k in COUNT) for (let i = 1; i <= COUNT[k]; i++) assert.notEqual(t('sys.' + k + '.' + i), 'sys.' + k + '.' + i, k + i);
  const a = sysText('level', { level: 5 }, 0, () => 0.1);
  const b = sysText('level', { level: 5 }, a.k, () => 0.1);
  assert.notEqual(a.k, b.k);
  assert.ok(!a.text.includes('{level}'));
});
