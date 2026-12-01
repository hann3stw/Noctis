// The System (like in the Primal Hunter books): the messages of the big moments, in blue System boxes.
// No AI: every kind of message has a few written templates (strings.js 'sys.<kind>.<n>', COUNT says how many),
// one is picked at random but never the same one twice in a row. The messages wait in a queue (at most two
// boxes are seen at once) and the last ones are kept in a log (the Quests tab). The boxes run on real time,
// so they are read while the game is paused too (the evolution window).
import { t } from '../strings.js';

// how many templates each kind has
export const COUNT = {
  level: 3, levels: 2, evolve: 3, evolvePerfect: 2, skill: 3, ultimate: 2, rarity: 3, utility: 2, utilityRarity: 2,
  title: 3, island: 3, quest: 2, cls: 2, clsEvolved: 2, outpost: 2, place: 3, treasure: 2, lore: 2, waystone: 2,
};
const LOG = 40; // messages kept
const SHOW = 2; // boxes at once
const TIME = 4.2; // seconds a box stays

// the text of a message: one of the templates of its kind (last: the variant shown before, not taken again)
export function sysText(kind, vars, last = 0, rnd = Math.random) {
  const n = COUNT[kind] || 1;
  let k = 1 + Math.floor(rnd() * n);
  if (n > 1 && k === last) k = (k % n) + 1;
  const s = t('sys.' + kind + '.' + k, vars);
  return { text: s.startsWith('sys.') ? t('sys.' + kind + '.1', vars) : s, k };
}

export class SystemLog {
  constructor(root, game) {
    this.game = game;
    this.el = document.createElement('div');
    this.el.id = 'sys-stack';
    root.appendChild(this.el);
    this.queue = [];
    this.shown = []; // { el, until }
    this.log = [];
    this.last = {};
    // its own clock: the boxes go on while the game is paused, and stop with the world
    this.timer = setInterval(() => { if (!this.el.isConnected) clearInterval(this.timer); else this.update(); }, 250);
  }

  // a System message of a kind (vars fill the template)
  say(kind, vars = {}) {
    const { text, k } = sysText(kind, vars, this.last[kind]);
    this.last[kind] = k;
    this.log.unshift({ text, at: Date.now() });
    if (this.log.length > LOG) this.log.length = LOG;
    // the same text waiting already (many kills at once): not twice
    if (!this.queue.includes(text)) this.queue.push(text);
    if (this.queue.length > 6) this.queue.shift();
    this.pump();
  }

  pump() {
    const now = performance.now() / 1000;
    for (let i = this.shown.length - 1; i >= 0; i--) {
      const s = this.shown[i];
      if (now < s.until) continue;
      s.el.classList.add('out');
      setTimeout(() => s.el.remove(), 400);
      this.shown.splice(i, 1);
    }
    while (this.shown.length < SHOW && this.queue.length) {
      const el = document.createElement('div');
      el.className = 'sys-box';
      el.innerHTML = `<em>${t('sys.head')}</em><p></p>`;
      el.querySelector('p').textContent = this.queue.shift();
      this.el.appendChild(el);
      this.shown.push({ el, until: now + TIME + (this.shown.length ? 0.6 : 0) });
    }
  }

  // the clock (also while paused)
  update() {
    if (this.shown.length || this.queue.length) this.pump();
  }
}
