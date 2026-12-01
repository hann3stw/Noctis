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
