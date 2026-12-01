// The Path offer: three roles, never the same three cores twice in a row, roll anew once per stage, respec
import './dom-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import '../src/core/classes.js'; // (fills in the cores of the evolution classes, as the game does)
import { Paths } from '../src/core/paths.js';
import { Profile } from '../src/core/profile.js';

function world(cls = 'necromancer', rank = 9) {
  const g = {
    mainClass: cls, rankIndex: rank, classTree: '', progression: null,
    classDue: () => false, profile: new Profile(), army: { deployed: [] },
    player: { level: CONFIG.levels.maxLevel, known: [], newSkills: [], learn(id) { this.known.push(id); }, stats: { int: 5, str: 5 }, maxHp: 100, essence: 1e9, slots: [null, null, null, 'x'], recalc() {} },
    hud: { syncSkills() {}, banner() {} }, save() {}, quests: { respecs: 0 }, aff: { values: () => ({}) },
    hasArmy: () => !!(CONFIG.classes.list[cls] && CONFIG.classes.list[cls].army), classMechanic: '', mech: cls,
  };
  g.path = new Paths(g, null);
  return g;
}

test('every offer has the three roles and three different cores', () => {
  for (const cls of ['necromancer', 'warrior', 'mage', 'berserker', 'beastmaster']) {
    const g = world(cls);
    for (let k = 0; k < 9; k++) {
      const o = g.path.options();
      assert.equal(o[0].role, 'deepen'); assert.ok(['branch', 'new'].includes(o[1].role)); assert.equal(o[2].role, 'wild');
      assert.equal(new Set(o.map((c) => c.core)).size, 3, cls + ' stage ' + (k + 1));
      assert.ok(g.path.pick(k % 3));
    }
  }
});

test('two offers in a row are never the same three cores', () => {
  for (const cls of ['necromancer', 'warrior', 'mage', 'rogue', 'stormcaller', 'sentinel']) {
    const g = world(cls);
    let last = null;
    for (let k = 0; k < 9; k++) {
      const set = g.path.options().map((c) => c.core).sort().join();
      if (last && g.path.cores().length > 3) assert.notEqual(set, last, cls + ' stage ' + (k + 1));
      last = set;
      g.path.pick(0); // always the way on: the old offer logic gave the same three every time
    }
  }
});

test('branch brings the core picked least', () => {
  const g = world('necromancer');
  const P = g.path;
  for (let k = 0; k < 4; k++) P.pick(0);
  const o = P.options();
  const counts = P.cores().filter((c) => c !== o[0].core).map((c) => P.coreCount(c));
  assert.equal(P.coreCount(o[1].core), Math.min(...counts));
});

test('the offer is saved: reloading does not roll it anew', () => {
  const g = world('warrior');
  g.path.pick(0);
  const before = JSON.stringify(g.path.options());
  const back = new Paths(g, JSON.parse(JSON.stringify(g.path.serialize())));
  assert.equal(JSON.stringify(back.options()), before);
});

test('roll anew: once per stage, costs essence, the way on stays, the other cards change', () => {
  const g = world('necromancer');
  const P = g.path, before = P.options().map((c) => c.core), e0 = g.player.essence;
  assert.ok(P.reroll());
  const after = P.options().map((c) => c.core);
  assert.equal(after[0], before[0]);
  assert.ok(after.slice(1).some((c) => !before.slice(1).includes(c)));
  assert.equal(g.player.essence, e0 - P.rerollCost());
  assert.equal(P.reroll(), false); // only once per stage
  const back = new Paths(g, JSON.parse(JSON.stringify(P.serialize())));
  assert.equal(back.canReroll(), false); // and not again after a reload
  P.pick(0);
  assert.ok(P.canReroll()); // the next stage may roll again
});

test('respec: one token takes the last pick back, all picks cost more; the slots stay with the grade', () => {
  const g = world('mage');
  const P = g.path;
  for (let k = 0; k < 5; k++) P.pick(0);
  g.quests.respecs = 1;
  assert.ok(P.respecLast());
  assert.equal(P.chosen.length, 4);
  assert.equal(g.quests.respecs, 0);
  assert.equal(P.respecLast(), false);
  g.quests.respecs = CONFIG.paths.respecAll - 1;
  assert.equal(P.respec(), false);
  g.quests.respecs = CONFIG.paths.respecAll;
  assert.ok(P.respec());
  assert.equal(P.chosen.length, 0);
  assert.equal(g.player.slots[3], 'x'); // the skill slots come with the grade (here the highest), not with the picks
  g.rankIndex = 1; assert.equal(P.skillSlots(), 2); g.rankIndex = 2; assert.equal(P.skillSlots(), 3); g.rankIndex = 4; assert.equal(P.skillSlots(), 4);
});

test('new cores open with the rank and come as "newly found" once', () => {
  const g = world('warrior', 1);
  const P = g.path;
  assert.ok(!P.cores().includes('blood') && !P.cores().includes('void')); // rank D: only the first cores
  P.pick(0);
  g.rankIndex = 2; // rank C: Blood opens
  assert.ok(P.cores().includes('blood'));
  const o = P.options();
  assert.equal(o[1].core, 'blood'); assert.equal(o[1].role, 'new');
  for (let r = 3; r <= 9; r++) { g.rankIndex = r; P.pick(0); }
  assert.ok(P.cores().includes('void') && P.cores().includes('flow') && P.cores().includes('fortune'));
  // every class ends with 7 or more cores, all of them real
  for (const id in CONFIG.classes.list) {
    const c = CONFIG.classes.list[id];
    if (!c.ready) continue;
    assert.ok(c.cores.length >= 7, id + ' has ' + c.cores.length);
    for (const k of c.cores) assert.ok(CONFIG.paths.cores[k], id + ': ' + k);
  }
});

test('every core is complete: names, mod, skill text and numbers, only rules the game reads', async () => {
  const { t } = await import('../src/strings.js');
  const { PATH_CORES } = await import('../src/core/classComponents.js');
  const KNOWN_RULES = ['selfXp', 'slotCapPlus', 'armyKillXp', 'reviveCostMult', 'killMana', 'hpRegenMult', 'manaRegenMult']; // each read in game.js / player.js / army.js
  const BONUS = ['hp', 'speed', 'mana', 'crit', 'reload', 'damage', 'damageTaken', 'armyDamage', 'armyHp', 'armySlots', 'skillDamage', 'ultCharge', 'charges', 'cooldown', 'killHeal', 'hitHeal', 'companionDamage', 'companionHp'];
  const has = (k) => t(k) !== k;
  assert.deepEqual(Object.keys(CONFIG.paths.cores).sort(), [...PATH_CORES].sort());
  for (const c in CONFIG.paths.cores) {
    const d = CONFIG.paths.cores[c];
    assert.ok(has('class.core.' + c) && has('class.mod.' + c), c);
    for (let n = 1; n <= 9; n++) assert.ok(has('class.n.' + c + '.' + n), c + ' name ' + n);
    assert.ok(has('cskill.' + d.skill.id) && has('cskill.' + d.skill.id + '.desc'), c + ' skill text');
    assert.equal(d.skill.value.length, 3, c);
    for (const k in d.rule) assert.ok(KNOWN_RULES.includes(k), c + ' rule ' + k);
    for (const k in d.bonus) assert.ok(BONUS.includes(k), c + ' bonus ' + k);
    for (const k in d.like) assert.ok(typeof d.like[k] === 'number', c);
  }
});

test('keystones come at the 2nd, 4th, 6th and 8th pick of a core and really change the numbers', () => {
  const g = world('warrior');
  const P = g.path;
  P.chosen = [];
  const add = (core, n) => { for (let k = 0; k < n; k++) P.chosen.push({ core, mod: '', rarity: 1 }); P.dirty = true; };
  add('tank', 3);
  assert.equal(P.totals().charges || 0, 0); // three Tank picks: no extra attack charge yet
  assert.equal(P.keystonesOf('tank').length, 1);
  add('tank', 1);
  assert.equal(P.totals().charges, 1); // the fourth: Steady Arm
  assert.ok(P.rules().hpRegenMult >= 0); // rules sum without errors
  add('tank', 2);
  assert.ok(P.rules().hpRegenMult >= 0.1); // the sixth: a rule
  add('tank', 1);
  assert.equal(P.nextKeystone('tank'), null); // a light pick (a selection weighs 1 / picks of its grade) does not reach 8
  P.chosen.push({ core: 'tank', mod: '', rarity: 1, w: 0.95 }); P.dirty = true;
  assert.equal(P.nextKeystone('tank').at, 8); // one that crosses 8 does
});

test('combos need two picks of both cores and show on the card that completes them', () => {
  const g = world('warrior');
  const P = g.path;
  P.chosen = [{ core: 'blade', mod: '', rarity: 1 }, { core: 'blade', mod: '', rarity: 1 }, { core: 'slayer', mod: '', rarity: 1 }, { core: 'slayer', mod: '', rarity: 1, w: 0.95 }];
  P.dirty = true;
  assert.deepEqual(P.combos(), []);
  assert.equal(P.comboWith('slayer'), 'executioner'); // the next pick of Slayer fills its 2
  const before = P.totals().crit || 0;
  P.chosen.push({ core: 'slayer', mod: '', rarity: 1 }); P.dirty = true;
  assert.deepEqual(P.combos(), ['executioner']);
  assert.ok((P.totals().crit || 0) > before + 0.03);
});

test('every keystone and combo has a name and only known numbers', async () => {
  const { t } = await import('../src/strings.js');
  for (const core in CONFIG.paths.keystones) {
    assert.ok(CONFIG.paths.cores[core], core);
    for (const k of CONFIG.paths.keystones[core]) {
      assert.notEqual(t('keystone.' + core + '.' + k[0]), 'keystone.' + core + '.' + k[0]);
      assert.ok(Object.keys(k[1] || {}).length + Object.keys(k[2] || {}).length > 0, core + ' ' + k[0] + ' does nothing');
    }
  }
  for (const c in CONFIG.paths.cores) assert.ok(CONFIG.paths.keystones[c], 'no keystones for ' + c);
  for (const id in CONFIG.paths.combos) {
    assert.notEqual(t('combo.' + id), 'combo.' + id);
    for (const c of CONFIG.paths.combos[id].cores) assert.ok(CONFIG.paths.cores[c], id + ': ' + c);
  }
});

test('special cards: each once, never the same kind twice in a row, real effects, readable', async () => {
  const { t } = await import('../src/strings.js');
  const { specialOf } = await import('../src/core/paths.js');
  const S = CONFIG.paths.specials;
  for (const id in S.pacts) {
    assert.notEqual(t('special.' + id), 'special.' + id);
    const b = S.pacts[id].bonus;
    assert.ok(Object.values(b).some((v) => v > 0) && Object.entries(b).some(([k, v]) => (k === 'damageTaken' ? v > 0 : v < 0)), id + ' needs a gain and a cost');
  }
  for (const k in S.classCards) assert.notEqual(t('special.' + S.classCards[k].id), 'special.' + S.classCards[k].id);
  for (const id in S.synergies) { assert.notEqual(t('special.' + id), 'special.' + id); assert.ok(CONFIG.paths.cores[S.synergies[id].from], id); }
  assert.equal(specialOf('pact:nope'), null);
  // a pact really changes the numbers, a synergy grows with its core
  const g = world('warrior');
  const P = g.path;
  P.chosen = [{ core: 'tank', mod: '', rarity: 1 }, { core: 'tank', mod: '', rarity: 1 }, { core: 'blade', mod: '', rarity: 1, sp: 'syn:ironEdge' }, { core: 'slayer', mod: '', rarity: 1, sp: 'pact:ironOath' }];
  P.dirty = true;
  const sb = P.specialBonus();
  assert.ok(Math.abs(sb.damage - (0.02 - 0.1)) < 1e-9); // Iron Edge: 2 Tank picks x 1 %; Iron Oath: -10 %
  assert.ok(sb.hp > 0.29);
  // a picked special does not come again; the class card fits the class
  g.rankIndex = 4; g.classMechanic = 'rage';
  const open = P.specialsOpen();
  assert.ok(!open.includes('syn:ironEdge') && !open.includes('pact:ironOath'));
  assert.ok(open.includes('class:rage'));
  // over many offers: the kind of special card changes
  let last = '', twice = 0, seen = 0;
  for (let k = 0; k < 60; k++) {
    P.lastSp = last;
    const sp = P.pickSpecial();
    if (!sp) continue;
    seen++;
    if (sp.split(':')[0] === last) twice++;
    last = sp.split(':')[0];
  }
  assert.ok(seen > 0 && twice === 0);
  // the saved pick keeps its special card
  const back = new Paths(g, JSON.parse(JSON.stringify(P.serialize())));
  assert.equal(back.chosen[3].sp, 'pact:ironOath');
});

test('every bonus a Path card can show has a text', async () => {
  const { t } = await import('../src/strings.js');
  const keys = new Set();
  for (const c in CONFIG.paths.cores) for (const k in CONFIG.paths.cores[c].bonus) keys.add(k);
  for (const c in CONFIG.paths.keystones) for (const k of CONFIG.paths.keystones[c]) for (const b in k[1] || {}) keys.add(b);
  for (const id in CONFIG.paths.combos) for (const b in CONFIG.paths.combos[id].bonus) keys.add(b);
  for (const id in CONFIG.paths.specials.pacts) for (const b in CONFIG.paths.specials.pacts[id].bonus) keys.add(b);
  for (const id in CONFIG.paths.specials.synergies) for (const b in CONFIG.paths.specials.synergies[id].per) keys.add(b);
  for (const k of keys) assert.notEqual(t('path.b.' + k, { v: '+1' }), 'path.b.' + k, k);
});

test('skill selections: every skill of the class can be learned, one card always brings a new one', async () => {
  const { selectionGrade } = await import('../src/core/paths.js');
  const { skillOk, skillOpenAt } = await import('../src/core/classes.js');
  for (const cls of ['warrior', 'mage', 'rogue', 'cleric', 'ranger', 'necromancer', 'berserker', 'stormcaller', 'beastmaster', 'sentinel']) {
    const g = world(cls, 0);
    const P = g.path, all = [...Object.keys(CONFIG.skills), ...Object.keys(CONFIG.ultimates)].filter((id) => skillOk(id, cls) && !(CONFIG.skills[id] && CONFIG.skills[id].forge));
    for (let n = 1; n <= CONFIG.paths.selections.length; n++) {
      g.rankIndex = selectionGrade(n);
      const o = P.options(), open = all.filter((id) => skillOpenAt(id, g.rankIndex) && !g.player.known.includes(id));
      if (open.length) assert.ok(o.some((c) => c.sk && open.includes(c.sk)), cls + ' selection ' + n + ' offers no new skill');
      const i = Math.max(0, o.findIndex((c) => c.sk));
      assert.ok(P.pick(i), cls + ' pick ' + n);
    }
    const missing = all.filter((id) => !g.player.known.includes(id));
    assert.deepEqual(missing, [], cls + ' never offered: ' + missing.join(', '));
    // the weights: one grade of picks weighs about as much as one pick of the old Path
    const byGrade = {};
    P.chosen.forEach((c) => { byGrade[c.st] = (byGrade[c.st] || 0) + c.w; });
    for (const gr in byGrade) if (+gr > 0) assert.ok(Math.abs(byGrade[gr] - 1) < 1e-6, cls + ' grade ' + gr + ' weighs ' + byGrade[gr]);
  }
});
