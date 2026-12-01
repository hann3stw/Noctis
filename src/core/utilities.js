// Utility skills (like in the Primal Hunter books): passive skills that need no slot and work all the time.
// They come from skill selections (a card can offer one instead of a new skill) and rise in rarity like every
// skill (core/mastery.js; their points are kept under 'u:<id>'), each by doing what it is about:
//  - tracking:   more of the hunt on the minimap (every pack, the hunted monster); from Rare on the elites and
//                bosses of explored land on the big map too                          (grows with elite kills)
//  - stealth:    enemies notice you later; the opening strike of a fight hits harder, from Rare on for the
//                first seconds of the fight too                                      (grows with ambushes)
//  - traps:      a dodge leaves a snare behind that holds and hurts the first enemy (grows with snares sprung)
//  - treasure:   chests show on the maps even under the fog, more often good items; from Rare on the places
//                of interest of unexplored islands too                               (grows with chests opened)
//  - pathfinder: faster on paths, bridges and fords out of a fight; from Rare on fast travel works from
//                anywhere out of a fight, not only from a safe place                 (grows with the way walked)
// No DOM here (node --test).
import { TIERS } from './mastery.js';
import { PATH, BRIDGE, RIVER } from '../world/mapgen.js';
import { t } from '../strings.js';

export const UTILITY_IDS = ['tracking', 'stealth', 'traps', 'treasure', 'pathfinder'];
export const RARE = 3; // the rarity from which the bigger effects open

// the numbers per rarity (n = 0 Inferior .. 8 Divine)
export const UT = {
  tracking: { radius: (n) => 1.15 + 0.1 * n },
  stealth: { aggro: (n) => 0.8 - 0.035 * n, ambush: (n) => 0.15 + 0.03 * n },
  traps: { cooldown: (n) => 10 - 0.6 * n, power: (n) => 1.2 + 0.15 * n, stun: (n) => 1 + 0.12 * n, radius: (n) => 3.5 + 0.15 * n, cap: (n) => 2 + Math.floor(n / 3) },
  treasure: { range: (n) => 420 + 90 * n, luck: (n) => 0.15 + 0.05 * n },
  pathfinder: { speed: (n) => 0.12 + 0.02 * n },
};
// points towards the next rarity (core/mastery.js LEVELS)
const GAIN = { eliteKill: 1, kill: 0.04, ambush: 2, trap: 1, chest: 3, walk: 1 / 60 };

export class Utilities {
  constructor(game, saved) {
    this.game = game;
    this.owned = Array.isArray(saved) ? saved.filter((id, i, a) => UTILITY_IDS.includes(id) && a.indexOf(id) === i) : [];
    this.trapCd = 0;
    this.walked = 0;
    this.wasFight = true;
    this.cache();
  }

  serialize() {
    return [...this.owned];
  }

  has(id) {
    return this.owned.includes(id);
  }

  key(id) {
    return 'u:' + id;
  }

  // the rarity of an owned utility (-1: not owned)
  tier(id) {
    if (!this.has(id)) return -1;
    const M = this.game.mastery;
    return M ? M.tier(this.key(id)) : 0;
  }

  tierName(id) {
    return TIERS[Math.max(0, this.tier(id))];
  }

  // the value of a number of an owned utility (null: not owned)
  val(id, k) {
    const n = this.tier(id);
    return n < 0 ? null : UT[id][k](n);
  }

  open() {
    return UTILITY_IDS.filter((id) => !this.has(id));
  }

  learn(id) {
    if (!UTILITY_IDS.includes(id) || this.has(id)) return false;
    this.owned.push(id);
    this.cache();
    if (this.game.sys) this.game.sys.say('utility', { skill: t('ut.' + id) });
    return true;
  }

  // the numbers the hot loops read (enemies.js, player.js), made again when a rarity changes
  cache() {
    const s = this.val('stealth', 'aggro');
    this.aggroMult = s == null ? 1 : Math.max(0.45, s);
    const p = this.val('pathfinder', 'speed');
    this.pathSpeed = p == null ? 0 : p;
    this.ver = this.game.mastery ? this.game.mastery.ver : 0;
  }

  // points towards the next rarity
  grow(id, what, mul = 1) {
    if (!this.has(id) || !this.game.mastery) return;
    const M = this.game.mastery, k = this.key(id), before = M.tier(k);
    M.xp[k] = (M.xp[k] || 0) + GAIN[what] * mul;
    const now = M.tier(k);
    if (now > before) {
      M.ver++;
      this.cache();
      if (this.game.sys) this.game.sys.say('utilityRarity', { skill: t('ut.' + id), tier: t('tier.' + TIERS[now]), extra: before < RARE && now >= RARE ? t('ut.rareNow', { what: t('ut.' + id + '.rare') }) : '' });
    }
  }

  // ---- hooks ----------------------------------------------------------------------------------
  onKill(tier) {
    this.grow('tracking', tier >= 1 ? 'eliteKill' : 'kill');
  }

  onChest() {
    this.grow('treasure', 'chest');
  }

  // extra luck for the items of a chest
  chestLuck() {
    const v = this.val('treasure', 'luck');
    return v == null ? 0 : v;
  }

  // the opening strike of a fight (stealth): extra damage while no fight runs yet
  ambush() {
    const g = this.game;
    if (!this.has('stealth') || g.gates.active >= 0) return 0;
    // from Rare on it holds for the first seconds of the fight too
    if (g.fightHold > 0 && !(this.tier('stealth') >= RARE && this.fightT < 3)) return 0;
    return this.val('stealth', 'ambush');
  }

  // fast travel from anywhere out of a fight (pathfinder from Rare on)
  travelAnywhere() {
    const g = this.game;
    return this.tier('pathfinder') >= RARE && !(g.fightHold > 0) && g.gates.active < 0;
  }

  // the dodge left a snare behind (traps)
  onDodge(x, z) {
    if (!this.has('traps') || this.trapCd > 0) return;
    const g = this.game, n = this.tier('traps');
    this.trapCd = UT.traps.cooldown(n);
    const dmg = g.player.skillPower() * UT.traps.power(n);
    g.ranger.addTrap(x, z, { radius: UT.traps.radius(n), stun: UT.traps.stun(n) }, dmg, { cap: UT.traps.cap(n), util: true });
  }

  onTrap() {
    this.grow('traps', 'trap');
  }

  update(dt) {
    const g = this.game, P = g.player;
    if (this.trapCd > 0) this.trapCd -= dt;
    if (g.mastery && g.mastery.ver !== this.ver) this.cache();
    // an ambush: a fight began while the hunter was hidden
    const fight = g.fightHold > 0;
    if (fight && !this.wasFight && this.has('stealth')) this.grow('stealth', 'ambush');
    if (fight && !this.wasFight) this.fightT = 0;
    this.fightT = (this.fightT || 0) + dt;
    this.wasFight = fight;
    // the way walked on paths (pathfinder)
    if (this.pathSpeed && P.moving && !fight && g.gates.active < 0 && this.onPath(P.x, P.z)) this.grow('pathfinder', 'walk', P.speed * dt);
  }

  // on a path, a bridge or a ford
  onPath(x, z) {
    const k = this.game.world.kindAt(x, z);
    return k === PATH || k === BRIDGE || k === RIVER;
  }

  // the speed factor of the pathfinder where the hunter walks (1 elsewhere)
  speedAt(x, z) {
    return this.pathSpeed && this.onPath(x, z) ? 1 + this.pathSpeed : 1;
  }
}

// the numbers of a utility skill for its text (in %, seconds, units)
export function utilVars(U, id) {
  const n = Math.max(0, U.tier(id)), F = UT[id], pc = (v) => Math.round(v * 100);
  if (id === 'tracking') return { r: pc(F.radius(n) - 1) };
  if (id === 'stealth') return { a: pc(1 - Math.max(0.45, F.aggro(n))), d: pc(F.ambush(n)) };
  if (id === 'traps') return { cd: Math.round(F.cooldown(n) * 10) / 10, p: pc(F.power(n)), s: Math.round(F.stun(n) * 10) / 10, n: F.cap(n) };
  if (id === 'treasure') return { r: Math.round(F.range(n)), l: pc(F.luck(n)) };
  return { s: pc(F.speed(n)) };
}
