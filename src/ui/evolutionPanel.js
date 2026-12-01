// The Evolution window (core/evolution.js): opens after the trial of a grade (outside the arenas). It shows the
// title of the evolution (perfect or not, and what was missing), and asks what this grade asks for: from grade C on
// a spirit, and a version of the class when the grade brings no new class. The class choices and the Path pick
// come after it. The game is paused while it is open.
import { CONFIG } from '../config.js';
import { SPIRITS, VARIANTS, titleStats } from '../core/evolution.js';
import { gradeName } from '../core/levels.js';
import { describeOps } from './classPanel.js';
import { t } from '../strings.js';
import { play } from '../core/sfx.js';
import { fmt, flashClass } from '../core/format.js';

export class EvolutionPanel {
  constructor(root, game) {
    this.game = game;
    this.el = document.createElement('div');
    this.el.id = 'evo-panel';
    this.el.className = 'class-panel-like';
    root.appendChild(this.el);
    this.isOpen = false;
    this.spirit = '';
    this.variant = '';
    this.last = 0;
    this.el.addEventListener('pointerup', (e) => { this.last = performance.now(); this.onClick(e); });
    this.el.addEventListener('click', (e) => { if (performance.now() - this.last > 500) this.onClick(e); });
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.spirit = '';
    this.variant = '';
    this.game.setPaused(true);
    this.el.classList.add('on');
    this.render();
    flashClass(this.el, 'enter');
    play('levelup');
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.classList.remove('on');
    this.game.setPaused(false);
  }

  onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    play('ui');
    const g = this.game, P = g.evo.pending;
    if (b.dataset.act === 'spirit') this.spirit = b.dataset.id;
    else if (b.dataset.act === 'variant') this.variant = b.dataset.id;
    else if (b.dataset.act === 'go') {
      if (P && P.spirit && !this.spirit) return;
      if (P && P.variant && !this.variant) return;
      if (P && P.spirit) g.evo.pickSpirit(this.spirit);
      if (P && P.variant) g.evo.pickVariant(this.variant);
      g.evoShow = 0;
      g.player.recalc();
      // more spirits to choose (an older world catching up): the next one
      if (g.evo.pending && g.evo.pending.spirit > 0) { this.spirit = ''; this.render(); return; }
      this.close();
      // the Path pick of this grade comes now (unless a class choice comes first; it opens by itself)
      if (!g.awakeningPending() && g.path.due() && g.gates.active < 0) g.menu.open('path');
      g.save();
      return;
    }
    this.render();
  }

  render() {
    const g = this.game, E = g.evo, P = E.pending, last = E.list[E.list.length - 1];
    if (!last) { this.close(); return; }
    const r = last.rank, cls = g.mainClass;
    const name = t(last.perfect ? 'evo.titlePerfect' : 'evo.title', { rank: CONFIG.levels.rankNames[r] });
    const miss = (last.miss || []).map((m) => t('evo.miss.' + m)).join(' · ');
    const head = `<div class="evo-title${last.perfect ? ' perfect' : ''}"><b>[${name}]</b><span>${t('evo.titleStats', { n: fmt(titleStats(r, last.perfect)) })}</span>
      ${last.perfect ? `<small>${t('evo.perfectSub')}</small>` : miss ? `<small>${t('evo.missed', { list: miss })}</small>` : ''}</div>`;
    const card = (act, id, on, title, sub, lines) => `<button class="cls-card aw-card${on ? ' on' : ''}" data-act="${act}" data-id="${id}">
      <em>${sub}</em><b>${title}</b><ul class="aw-facts">${lines.map((l) => `<li><b>${l}</b></li>`).join('')}</ul></button>`;
    let spirit = '', variant = '';
    if (P && P.spirit) {
      const cards = Object.keys(SPIRITS).map((id) => {
        const n = (E.spirits[id] || 0) + 1;
        return card('spirit', id, this.spirit === id, t('evo.spirit.' + id) + (n > 1 ? ' ' + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][n] : ''), t('evo.spirit.' + id + '.sub'), describeOps({ add: {}, mul: {}, bonus: SPIRITS[id] }));
      }).join('');
      spirit = `<h4>${t('evo.spiritTitle')}${P.spirit > 1 ? ' · ' + t('evo.spiritLeft', { n: P.spirit }) : ''}</h4><small class="mp-note">${t('evo.spiritHint')}</small><div class="cls-grid aw-grid">${cards}</div>`;
    }
    if (P && P.variant && cls) {
      const cn = t('mc.' + cls);
      const cards = Object.keys(VARIANTS).map((id) => {
        const V = VARIANTS[id], lines = [t('evo.classStats', { n: Math.round(V.mult * 100) }), ...describeOps({ add: {}, mul: {}, bonus: V.bonus })];
        return card('variant', id, this.variant === id, t('evo.variant.' + id, { name: cn }), t('evo.variant.' + id + '.sub'), lines);
      }).join('');
      variant = `<h4>${t('evo.variantTitle')}</h4><small class="mp-note">${t('evo.variantHint')}</small><div class="cls-grid aw-grid">${cards}</div>`;
    }
    const next = g.awakeningPending() ? t('evo.nextClass') : g.path.due() ? t('evo.nextPath') : '';
    const ready = !(P && P.spirit && !this.spirit) && !(P && P.variant && !this.variant);
    this.el.innerHTML = `<div class="ab-box mods aw-box evo-box">
      <div class="ab-head"><h2>${t('evo.head')}</h2><small>${t('evo.sub', { grade: gradeName(r) })}</small></div>
      <div class="tr-scroll">${head}${spirit}${variant}${next ? `<p class="k-hint">${next}</p>` : ''}</div>
      <div class="ab-btns"><button class="ap-btn go" data-act="go"${ready ? '' : ' disabled'}>${t(ready ? 'evo.go' : 'evo.pick')}</button></div></div>`;
  }
}
