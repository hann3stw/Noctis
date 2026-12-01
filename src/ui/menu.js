// The in-game menu with four tabs: Gear (equipment and inventory), Stats
// (level and stat points), Skills and Army. The game is paused while it is
// open. Equipment, skills and the army can only be changed in the camp.
import { CONFIG } from '../config.js';
import { track } from '../core/track.js';
import { FORMS, ELEMENTS, EFFECTS, buildDef, spellName } from '../core/forge.js';
import { fmt, flashClass } from '../core/format.js';
import { t } from '../strings.js';
import { ArmyPanel } from './armyPanel.js';
import { ShadowStage } from './shadowStage.js';
import { TAB_ICONS, SKILL_ICONS, SET_ICONS, SET_CSS } from './icons.js';
import { gearIcon, WEAPON_ICONS } from './gearIcons.js';
import { msToMidnight, today } from '../core/quests.js';
import { msToMonday } from '../core/goals.js';
import { TITLES, TITLE_BONUS } from '../core/titles.js';
import { titleStats } from '../core/evolution.js';
import { runesOf } from '../core/runes.js';
import { play } from '../core/sfx.js';
import { skillOk } from '../core/classes.js';
import { affinityHtml, historyHtml, classTreeHtml, describeOps } from './classPanel.js';
import { GUARANTEED, stepsOf, progName, STEPS } from '../core/classProgression.js';
import { raceStatsAt, gradeLabel, gradeName, rankOf } from '../core/levels.js';
import { hints } from '../core/hints.js';
import { campView, campHub, campAct, campSections, campNews, SECTIONS } from './camp.js';

const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z" fill="currentColor"/></svg>';
import { STAT_KEYS } from '../entities/player.js';
import { RANKS } from '../world/gates.js';
import { skillDef, SHAPE } from '../combat/skills.js';
import { TIERS, SHAPE_FROM } from '../core/mastery.js';
import { utilVars } from '../core/utilities.js';
import { orbStyle, skillPicture, TIER_COLORS } from './skillArt.js';
import {
  EQUIP_SLOTS, RARITY_CSS, itemName, weaponDamage, weaponDps, armorDefense, armorBonus, bonusText,
  upgradeCost, dismantleValue, itemPower, slotOf, attuneLevel, attuneCost,
} from '../core/items.js';

const TABS = ['gear', 'stats', 'skills', 'path', 'camp', 'army', 'quests', 'bestiary', 'look'];

const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}" fill="currentColor"/></svg>`;
const ICONS = {
  sword: svg('M19 2h3v3L11 16l-3-3zM5 13l6 6-2 2-2-2-3 3-2-2 3-3-2-2z'),
  daggers: svg('M14 2l3 1-7 11-2-2zM10 2L7 3l7 11 2-2zM5 15l4 4-2 2-4-4zM19 15l-4 4 2 2 4-4z'),
  bow: svg('M6 2c8 2 12 8 12 10s-4 8-12 10l-1-2c6-2 10-6 10-8S11 6 5 4zM4 3h2v18H4z'),
  scythe: svg('M5 2h2v20H5zM7 3c7 0 12 3 14 9-4-4-8-5-14-5z'),
  staff: svg('M11 9h2v13h-2zM12 1l4 4-4 4-4-4z'),
  spear: svg('M22 2l-2 8-2-2L5 21l-2 1 1-2L17 7l-2-2z'),
  hammer: svg('M6 3h12v7h-4.500v12h-3V10H6z'),
  crossbow: svg('M2 8c7-3 13-3 20 0l-1 3c-6-2-12-2-18 0zM11 8h2v14h-2zM12 1l2 5-1 4h-2l-1-4z'),
  javelin: svg('M22 2l-2 7-2-2L5 21l-2 1 1-2L17 7l-2-2z'),
  wand: svg('M18 2l4 4-3 3-4-4zM13 8l3 3L5 22l-3-3z'),
  orb: svg('M12 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8 19h8l1 3H7z'),
  grimoire: svg('M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zm2 2v12h10V5zm5 2l1.200 2.600 2.800.400-2 2 .500 2.800L12 13.500l-2.500 1.300.500-2.800-2-2 2.800-.400z'),
  helmet: svg('M4 14a8 8 0 0 1 16 0v6h-5v-5H9v5H4z'),
  chest: svg('M4 4l4-2 4 2 4-2 4 2v6l-2 1v11H6V11l-2-1z'),
  gloves: svg('M7 22V12L5 9V5h2v4h1V3h2v6h1V2h2v7h1V4h2v9l-1 3v6z'),
  boots: svg('M7 2h6v12l7 4v4H5v-6l2-2z'),
};
ICONS.weapon = ICONS.sword; // empty weapon slot and the slot filter
const iconOf = (item) => gearIcon(item) || ICONS[item.type];
const FUNNEL = svg('M3 4h18l-7 8v6l-4 2v-8z');

// the filter of the inventory; sort: rarity, level, power, gain, newest
const SORTS = ['rarity', 'level', 'power', 'gain', 'newest'];
const newFilter = () => ({ slot: 'all', wtype: 'all', set: 'all', bonus: 'all', minR: 0, better: false, sort: 'rarity' });

const pct = (v) => Math.round(v * 100) + '%';

// text for HTML
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export class Menu {
  constructor(root, game) {
    this.game = game;
    this.el = document.createElement('div');
    this.el.id = 'menu';
    root.appendChild(this.el);
    this.army = new ArmyPanel(game);
    // 3D view of the monster in the bestiary (the element stays while the tab is redrawn)
    this.beastStage = new ShadowStage();
    this.beastEl = document.createElement('div');
    this.beastEl.className = 'b-stage';
    this.tab = 'gear';
    this.isOpen = false;
    this.opens = 0; // how often it was opened (the tutorial waits for it)
    this.locked = false;
    this.selItem = null; // selected item (inventory or equipped)
    this.selSkill = null;
    this.confirmId = 0; // item waiting for a second tap on "Dismantle"
    this.bulk = false; // the "dismantle all" panel is shown
    this.bulkConfirm = -1; // rarity waiting for a second tap
    this.bulkDone = '';
    this.flt = newFilter(); // stays while the game runs
    this.fpanel = false; // the filter panel is shown
    this.selBeast = null; // monster shown in the bestiary
    this.qMode = 'quests'; // quests | shop
    this.qPick = -1; // quest whose reward is being picked
    this.qStone = -1; // Soul Stone whose monster kind is being picked
    this.campTab = ''; // the section of the Camp tab
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    window.addEventListener('resize', () => { if (this.isOpen && this.el.isConnected) this.fitHead(); });
  }

  // hint: text shown in the army tab (army full while a soul waits)
  open(tab, hint) {
    if (this.isOpen) return;
    const P = this.game.player;
    this.isOpen = true;
    this.opens++;
    track('menu_open', { tab: tab || '' });
    this.locked = !P.inCamp;
    this.army.locked = false; // the army can be changed anywhere
    this.army.reset();
    this.qPick = this.qStone = -1;
    this.army.hint = hint || '';
    // open where something new waits
    if (tab) this.tab = tab;
    else { const hs = hints(this.game); if (hs.length) this.tab = hs[0].page; } // where something new waits
    this.selItem = null;
    this.selSkill = null;
    this.confirmId = 0;
    this.bulk = false;
    this.fpanel = false;
    this.bulkDone = '';
    this.game.setPaused(true);
    this.el.classList.add('on');
    this.render();
    flashClass(this.el, 'enter');
  }

  // what was shown in a tab is not new any more once the player leaves it
  markSeen(tab) {
    const P = this.game.player;
    if (tab === 'gear') for (const it of P.inventory) delete it.n;
    if (tab === 'skills') P.newSkills.length = 0;
    if (tab === 'bestiary') this.game.bestiary.fresh.clear();
  }

  close() {
    this.markSeen(this.tab);
    this.isOpen = false;
    this.el.classList.remove('on');
    this.game.hud.syncSkills();
    this.game.setPaused(false);
  }

  findItem(id) {
    const P = this.game.player;
    for (const it of P.inventory) if (it.id === id) return it;
    for (const slot of EQUIP_SLOTS) if (P.equip[slot] && P.equip[slot].id === id) return P.equip[slot];
    return null;
  }

  onClick(e) {
    const target = e.target.closest('[data-act]');
    if (!target || target.disabled) return;
    const P = this.game.player;
    const act = target.dataset.act;
    if (act === 'close') { this.close(); return; }
    if (act === 'editor') {
      if (this.locked) return;
      this.close();
      this.game.app.openEditorInCamp();
      return;
    }
    if (this.army.el.contains(target)) return; // handled by the army tab itself
    const item = this.selItem;
    if (act !== 'dismantle') this.confirmId = 0;
    if (act !== 'bulkGo') this.bulkConfirm = -1;
    if (act === 'tab') {
      if (target.dataset.tab !== this.tab) {
        this.markSeen(this.tab);
        flashClass(this.el, 'enter-tab');
      }
      this.tab = target.dataset.tab;
    } else if (act === 'item') {
      this.selItem = this.findItem(Number(target.dataset.id));
      this.bulk = false;
      this.fpanel = false;
    } else if (act === 'bulk') {
      this.bulk = !this.bulk;
      this.fpanel = false;
      this.bulkDone = '';
    } else if (act === 'fpanel') {
      this.fpanel = !this.fpanel;
      this.bulk = false;
    } else if (act === 'flt') {
      this.setFilter(target.dataset.k, target.dataset.v);
    } else if (act === 'bulkGo') {
      // epic and better: a second tap confirms
      const r = Number(target.dataset.r), list = P.bulkList(r);
      if (r >= 3 && this.bulkConfirm !== r) {
        this.bulkConfirm = r;
      } else if (list.length) {
        const e = P.dismantleMany(list);
        if (this.selItem && !P.inventory.includes(this.selItem)) this.selItem = null;
        this.bulkDone = t('gear.bulkDone', { n: list.length, e });
        this.bulkConfirm = -1;
      }
    } else if (act === 'auto') {
      P.autoSalvage = Number(target.dataset.r);
    } else if (act === 'equip' && item && !this.locked) {
      P.equipItem(item);
    } else if (act === 'equipBest' && !this.locked) {
      // every slot gets the strongest item of the bag that beats what is worn (the ▲ items), in one tap
      const picks = this.bestPicks();
      for (const it of picks) P.equipItem(it);
      if (picks.length) { play('pickup'); this.game.hud.toast(t('gear.bestDone', { n: picks.length })); this.game.save(); }
    } else if (act === 'attune' && item && !this.locked) {
      if (P.attuneItem(item, this.game.abyss.best)) {
        play('stage');
        this.game.hud.toast(t('uq.attunedNow', { level: item.level }));
        this.game.save();
      }
    } else if (act === 'upgrade' && item) {
      P.upgradeItem(item);
    } else if (act === 'dismantle' && item) {
      if (item.rarity >= 3 && this.confirmId !== item.id) {
        this.confirmId = item.id;
      } else {
        P.dismantleItem(item);
        this.selItem = null;
        this.confirmId = 0;
      }
    } else if (act === 'claim') {
      this.qPick = Number(target.dataset.k); // the choice of one of three rewards
    } else if (act === 'pick') {
      this.game.quests.claim(this.qPick, Number(target.dataset.i));
      this.qPick = -1;
    } else if (act === 'qcancel') {
      this.qPick = this.qStone = -1;
    } else if (act === 'wkClaim') {
      this.game.goals.claim(Number(target.dataset.k));
    } else if (act === 'qmode') {
      this.qMode = target.dataset.v;
    } else if (act === 'stoneOpen') {
      this.qStone = Number(target.dataset.i);
    } else if (act === 'stoneUse') {
      if (this.game.quests.useStone(this.qStone, target.dataset.t)) this.qStone = -1;
    } else if (act === 'pathPick') {
      this.game.path.pick(Number(target.dataset.id));
    } else if (act === 'step') {
      this.game.progressionPick(target.dataset.k, target.dataset.id); // a class step that waits on its own
    } else if (act === 'classTree') {
      this.close();
      this.game.classPanel.open('tree');
      return;
    } else if (act === 'forgeOpen') {
      this.forgeOn = true;
    } else if (act === 'forgeClose') {
      this.forgeOn = false;
    } else if (act === 'fgForm') {
      this.fg = this.fg || { form: 'wave', elements: [], effects: [], from: '' };
      this.fg.form = target.dataset.k;
    } else if (act === 'fgEl' || act === 'fgFx') {
      const fg = this.fg = this.fg || { form: 'wave', elements: [], effects: [], from: '' };
      const list = act === 'fgEl' ? fg.elements : fg.effects, lim = this.game.forge.limits(!!fg.from)[act === 'fgEl' ? 'el' : 'fx'], k = target.dataset.k;
      const at = list.indexOf(k);
      if (at >= 0) list.splice(at, 1);
      else if (list.length < lim) list.push(k);
      else if (lim === 1) list[0] = k;
    } else if (act === 'fgFuse') {
      const s = this.game.forge.get(target.dataset.id);
      if (s) this.fg = { form: s.form, elements: [...s.elements], effects: [...s.effects], from: s.id };
    } else if (act === 'fgDel') {
      const id = target.dataset.id;
      if (this.fgSure === id) {
        this.game.forge.remove(id);
        this.fgSure = '';
        if (this.fg && this.fg.from === id) this.fg = { form: 'wave', elements: [], effects: [], from: '' };
        if (this.selSkill === id) this.selSkill = null;
      } else this.fgSure = id;
    } else if (act === 'fgCancel') {
      this.fg = { form: 'wave', elements: [], effects: [], from: '' };
    } else if (act === 'fgCraft') {
      const fg = this.fg, G = this.game, from = fg.from ? G.forge.get(fg.from) : null;
      const s = G.forge.make({ form: fg.form, elements: fg.elements, effects: fg.effects }, from);
      if (s) {
        G.hud.toast(t('forge.made', { name: t('skill.' + s.id) }));
        play('levelup');
        this.fg = { form: 'wave', elements: [], effects: [], from: '' };
        this.selSkill = s.id;
        this.forgeOn = false;
      }
    } else if (act === 'mPerk') {
      this.game.mastery.pick(target.dataset.skill, target.dataset.k);
    } else if (act === 'runeWear') {
      this.game.runes.wear(target.dataset.skill, target.dataset.r);
    } else if (act === 'titlePick') {
      this.game.titles.wear(target.dataset.id);
    } else if (act === 'pathRespec') {
      this.game.path.respecLast();
    } else if (act === 'pathRespecAll') {
      this.game.path.respec();
    } else if (act === 'pathReroll') {
      this.game.path.reroll();
    } else if (act === 'useXp') {
      this.game.quests.useXp();
    } else if (act === 'useKey') {
      if (this.game.quests.useKey()) this.close();
    } else if (act === 'buy') {
      this.game.quests.buy(target.dataset.id);
    } else if (act === 'beast') {
      this.selBeast = target.dataset.id;
    } else if (act === 'stat') {
      P.spendPoint(target.dataset.stat);
    } else if (act === 'mastery') {
      P.spendMastery(target.dataset.k);
    } else if (act === 'skill') {
      this.selSkill = target.dataset.id;
    } else if (act === 'slot' && this.selSkill && !this.locked) {
      P.setSlot(Number(target.dataset.slot), this.selSkill);
    } else if (act === 'replaceSlot' && this.game.pendingReplace) {
      // a new skill from a selection goes straight into the slot the hunter picked (anywhere, not only in camp)
      P.setSlot(Number(target.dataset.slot), this.game.pendingReplace);
      this.game.pendingReplace = '';
      this.game.hud.syncSkills();
      this.game.save();
    } else if (act.startsWith('camp')) {
      campAct(this, act, target);
    }
    this.render();
  }

  render() {
    const P = this.game.player;
    const news = {
      stats: P.points + P.mastery.pts > 0 ? P.points + P.mastery.pts : '',
      gear: P.inventory.some((it) => it.n) ? '!' : '',
      skills: P.newSkills.length || this.game.mastery.anyPending() ? '!' : '',
      quests: this.game.quests.ready() + this.game.goals.ready() || '',
      bestiary: this.game.bestiary.fresh.size ? '!' : '',
      path: this.game.classDue() || this.game.path.due() || this.game.progressionPending() ? '!' : '', // also a pick of the class progression
      barracks: campNews(this.game),
    };
    if (this.tab === 'army' && !this.game.hasArmy()) this.tab = 'gear'; // no army without the Necromancer
    // The bar at the bottom has few big pages; related pages share one (chips in the top bar switch
    // between them): Hero = Gear, Stats, Look; Quests = Quests, Bestiary; the camp mechanics the
    // classes unlocked are one page each when there is one, else a Camp page that shows them as cards.
    const secs = campSections(this.game);
    if (SECTIONS.includes(this.tab) && !secs.includes(this.tab)) this.tab = 'gear';
    if (this.tab === 'camp' && secs.length === 1) this.tab = secs[0];
    if (this.tab === 'camp' && secs.length === 0) this.tab = 'gear';
    const groups = [
      { id: 'hero', pages: ['gear', 'stats'], label: 'hero', icon: 'hero', badge: news.stats || news.gear },
      { id: 'skills', pages: ['skills'], label: 'skills', icon: 'skills', badge: news.skills },
      { id: 'path', pages: ['path'], label: 'path', icon: 'path', badge: news.path },
    ];
    if (secs.length === 1) groups.push({ id: 'camp', pages: [secs[0]], label: secs[0], icon: secs[0], badge: news.barracks && secs[0] === 'barracks' ? news.barracks : '' });
    else if (secs.length > 1) groups.push({ id: 'camp', pages: ['camp', ...secs], label: 'camp', icon: 'camp', badge: news.barracks });
    if (this.game.hasArmy()) groups.push({ id: 'army', pages: ['army'], label: 'army', icon: 'army', badge: '' });
    groups.push({ id: 'quests', pages: ['quests', 'bestiary'], label: 'quests', icon: 'quests', badge: news.quests || news.bestiary });
    // the pages in the bar are ordered by how often they are needed while playing (the first is the easiest to
    // reach): gear and stat points at every level-up and drop, the army, skills, camp, the daily quests, and the
    // Path only once per rank
    const FREQ = ['hero', 'army', 'skills', 'camp', 'quests', 'path'];
    groups.sort((a, b) => FREQ.indexOf(a.id) - FREQ.indexOf(b.id));
    const cur = groups.find((gr) => gr.pages.includes(this.tab)) || groups[0];
    if (!this.lastPage) this.lastPage = {};
    this.lastPage[cur.id] = this.tab;
    const tabs = groups.map((gr) => {
      const to = gr.id === 'camp' && gr.pages.length > 1 ? 'camp' : this.lastPage[gr.id] && gr.pages.includes(this.lastPage[gr.id]) ? this.lastPage[gr.id] : gr.pages[0];
      return `<button class="mn-tab${gr === cur ? ' on' : ''}" data-act="tab" data-tab="${to}">${TAB_ICONS[gr.icon]}<span>${t('menu.' + gr.label)}</span>${gr.badge ? `<i>${gr.badge}</i>` : ''}</button>`;
    }).join('');
    let subs = '';
    if (cur.id === 'hero' || cur.id === 'quests') subs = cur.pages.map((p) => `<button class="seg${p === this.tab ? ' on' : ''}" data-act="tab" data-tab="${p}">${t('menu.' + p)}</button>`).join('');
    else if (cur.id === 'camp' && cur.pages.length > 1 && this.tab !== 'camp') subs = `<button class="seg" data-act="tab" data-tab="camp">‹ ${t('menu.camp')}</button>`;
    const scroll = [...this.el.querySelectorAll('[data-scroll]')].map((l) => [l.dataset.scroll, l.scrollTop]);
    // like the Supercell games: the page name and what you own on top, the pages as a big bar at the bottom
    const Pl = this.game.player, Qs = this.game.quests;
    const chips = [['ess', fmt(Pl.essence)], ...(Qs.seals ? [['seal', Qs.seals]] : []), ...(Qs.respecs ? [['tok', Qs.respecs]] : []), ...(Qs.keys ? [['key', Qs.keys]] : [])]
      .map(([k, v]) => `<span class="mn-chip c-${k}"><i></i>${v}</span>`).join('');
    this.el.innerHTML = `
      <div class="mn-head"><button class="mn-x" data-act="close" aria-label="${t('menu.close')}">✕</button><b class="mn-title">${t('menu.' + this.tab)}</b><div class="mn-sub">${subs}</div>
        <span class="mn-note">${this.locked && !['army', 'quests', 'bestiary', 'path', 'camp', ...SECTIONS].includes(this.tab) ? t('menu.campOnly') : ''}</span><div class="mn-res">${chips}</div></div>
      <div class="mn-body"></div>
      <nav class="mn-nav">${tabs}</nav>`;
    this.fitHead();
    const body = this.el.querySelector('.mn-body');
    if (this.tab === 'army') {
      body.appendChild(this.army.el);
      this.army.render();
    } else {
      const views = { gear: () => this.gear(), stats: () => this.stats(), skills: () => this.skills(), look: () => this.look(),
        quests: () => this.questsView(), bestiary: () => this.bestiaryView(), path: () => this.pathView(), camp: () => campHub(this) };
      body.innerHTML = views[this.tab] ? views[this.tab]() : campView(this, this.tab);
      if (this.tab === 'bestiary') this.showBeast(body);
    }
    for (const [key, top] of scroll) {
      const l = this.el.querySelector(`[data-scroll="${key}"]`);
      if (l) l.scrollTop = top;
    }
  }

  // ---- gear -------------------------------------------------------------------
  // per slot the strongest item in the bag that is stronger than the worn one
  bestPicks() {
    const P = this.game.player, best = {};
    for (const it of P.inventory) {
      const s = slotOf(it), cur = P.equip[s];
      if (cur === it || (cur && itemPower(it) <= itemPower(cur))) continue;
      if (!best[s] || itemPower(it) > itemPower(best[s])) best[s] = it;
    }
    return Object.values(best);
  }

  tile(item, extra = '') {
    const P = this.game.player;
    const cur = P.equip[slotOf(item)];
    const better = cur !== item && (!cur || itemPower(item) > itemPower(cur));
    // armour shows the emblem of its set in the corner
    const set = item.set ? `<u style="color:${SET_CSS[item.set]}">${SET_ICONS[item.set]}</u>` : '';
    return `<div class="tile r${item.rarity}${this.selItem === item ? ' sel' : ''}${item.n ? ' new' : ''}${extra}" data-act="item" data-id="${item.id}" style="--rc:${RARITY_CSS[item.rarity]}">
      ${iconOf(item)}${set}<small>${item.level}${item.up ? '+' + item.up : ''}</small>${better ? '<em>▲</em>' : ''}${item.n ? `<b class="nw">${t('menu.new')}</b>` : ''}</div>`;
  }

  // DPS for weapons, defence for armour
  mainStat(item) {
    return item.kind === 'weapon' ? Math.round(weaponDps(item)) : armorDefense(item);
  }

  // main value the item would have at another item level
  mainStatAt(item, level) {
    return this.mainStat({ ...item, level });
  }

  mainLabel(item) {
    return t(item.kind === 'weapon' ? 'item.dps' : 'item.defense');
  }

  diffOf(v, cur) {
    const d = Math.round(v - cur);
    return d === 0 ? '' : `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${fmt(d)}</span>`;
  }

  detail(item) {
    const P = this.game.player, I = CONFIG.items;
    const slot = slotOf(item);
    const cur = P.equip[slot];
    const equipped = cur === item;
    const color = RARITY_CSS[item.rarity];
    const rows = [];
    const main = this.mainStat(item);
    const diff = equipped ? '' : this.diffOf(main, cur ? this.mainStat(cur) : 0);
    rows.push(`<div class="row main"><span>${this.mainLabel(item)}</span><b>${fmt(main)} ${diff}</b></div>`);
    if (item.kind === 'weapon') {
      const w = CONFIG.weapons[item.type];
      const hit = Math.round(weaponDamage(item));
      const hitDiff = equipped ? '' : this.diffOf(hit, cur ? Math.round(weaponDamage(cur)) : 0);
      rows.push(`<div class="row"><span>${t('item.hit')}</span><b>${fmt(hit)} ${hitDiff}</b></div>`);
      rows.push(`<div class="row"><span>${t('item.hits')}</span><b>${t('shape.' + w.shape, { n: w.jumps || 0 })}</b></div>`);
      rows.push(`<div class="row"><span>${t('item.reload')}</span><b>${w.reload}s</b></div>`);
      rows.push(`<div class="row"><span>${t('item.range')}</span><b>${w.range}</b></div>`);
      if (w.stun) rows.push(`<div class="row"><span>${t('item.stun')}</span><b>${w.stun}s</b></div>`);
      if (w.jumps) rows.push(`<div class="row"><span>${t('item.jumps')}</span><b>${w.jumps}</b></div>`);
      rows.push(`<p>${t('weapon.' + item.type + '.desc')}</p>`);
      rows.push(`<p class="hint">${t('item.dpsHint')}</p>`);
    } else {
      rows.push(`<p class="bonus">${bonusText(item.bonus, armorBonus(item))}</p>`);
      const have = P.setCount[item.set] || 0;
      rows.push(`<p class="set" style="color:${SET_CSS[item.set]}"><u>${SET_ICONS[item.set]}</u>${t('item.set', { set: t('set.' + item.set), n: have })}<small>${t('set.' + item.set + '.desc')}</small></p>`);
      const tiers = I.sets[item.set];
      for (const need in tiers) {
        const text = Object.keys(tiers[need]).map((k) => bonusText(k, tiers[need][k])).join(', ');
        rows.push(`<p class="setb${have >= Number(need) ? ' on' : ''}">${t('item.setBonus', { n: need, text })}</p>`);
      }
    }
    if (!equipped && cur) rows.push(`<p class="cmp">${t('item.equipped')}: <b style="color:${RARITY_CSS[cur.rarity]}">${itemName(cur)}</b> (${fmt(this.mainStat(cur))})</p>`);

    const maxed = item.up >= I.maxUpgrade;
    const cost = upgradeCost(item);
    const buttons = [];
    if (!equipped) buttons.push(`<button class="ap-btn" data-act="equip"${this.locked ? ' disabled' : ''}>${t('gear.equip')}</button>`);
    buttons.push(`<button class="ap-btn" data-act="upgrade"${maxed || P.essence < cost ? ' disabled' : ''}>${maxed ? t('gear.maxed') : t('gear.upgrade', { cost })}</button>`);
    if (!equipped) {
      const label = this.confirmId === item.id ? t('gear.confirm') : t('gear.dismantle', { n: dismantleValue(item) });
      buttons.push(`<button class="ap-btn danger" data-act="dismantle">${label}</button>`);
    }
    if (item.uq) {
      // attune: raise it to the deepest Abyss floor cleared (camp only)
      const best = this.game.abyss.best, lvl = attuneLevel(item, best);
      let att = '';
      if (lvl) {
        const cost = attuneCost(item, best), floor = best;
        const gain = Math.round((this.mainStatAt(item, lvl) / this.mainStat(item) - 1) * 100);
        att = `<div class="uq-att"><span>${t('uq.attuneText', { floor, level: lvl, pct: gain })}</span>
          <button class="ap-btn" data-act="attune"${this.locked || P.essence < cost ? ' disabled' : ''}>${t('uq.attune', { cost: fmt(cost) })}</button>
          ${this.locked ? `<small>${t('menu.campOnly')}</small>` : ''}</div>`;
      } else {
        att = `<div class="uq-att done"><span>${t('uq.attuned', { floor: best })}</span></div>`;
      }
      rows.unshift(`<p class="uq-box"><b>${t('item.unique')}</b>${t('uqd.' + item.uq)}</p>` + att);
    }
    return `<div class="d-head">${this.tile(item, ' big')}<div><h3 style="color:${color}">${itemName(item)}</h3>
      <small class="sub">${t('rarity.' + item.rarity)} · ${t('item.level', { level: item.level })}${equipped ? ' · ' + t('item.equipped') : ''}</small></div></div>
      <div class="d-rows" data-scroll="detail">${rows.join('')}</div><div class="d-btns">${buttons.join('')}</div>`;
  }

  gear() {
    const P = this.game.player;
    const slots = EQUIP_SLOTS.map((slot) => {
      const it = P.equip[slot];
      if (!it) return `<div class="g-slot empty"><div class="tile none">${ICONS[slot] || ''}</div><div><b>${t('slot.' + slot)}</b><small>—</small></div></div>`;
      return `<div class="g-slot${this.selItem === it ? ' sel' : ''}" data-act="item" data-id="${it.id}">${this.tile(it)}
        <div><b style="color:${RARITY_CSS[it.rarity]}">${itemName(it)}</b><small>${this.mainLabel(it)} ${fmt(this.mainStat(it))}</small></div></div>`;
    }).join('');
    const shown = this.filtered();
    const inv = shown.length ? shown.map((it) => this.tile(it)).join('')
      : P.inventory.length ? `<div class="g-none">${t('flt.none')}<button class="ap-btn small ghost" data-act="flt" data-k="reset">${t('flt.reset')}</button></div>`
        : `<div class="g-none">${t('gear.empty')}</div>`;
    const detail = this.bulk ? this.bulkPanel() : this.fpanel ? this.filterPanel()
      : this.selItem ? this.detail(this.selItem) : `<div class="g-none">${t('item.select')}</div>`;
    const full = P.inventory.length >= CONFIG.items.inventorySize;
    const n = this.filterCount();
    // quick filter by slot
    const quick = ['all', ...EQUIP_SLOTS].map((s) => `<button class="${this.flt.slot === s ? 'on' : ''}" data-act="flt" data-k="slot" data-v="${s}"
      aria-label="${s === 'all' ? t('flt.all') : t('slot.' + s)}">${s === 'all' ? t('flt.all') : ICONS[s]}</button>`).join('');
    return `<div class="gear">
      <div class="g-left" data-scroll="eq">${slots}<div class="g-ess">${t('gear.essence', { n: P.essence })}</div></div>
      <div class="g-mid"><div class="g-head"><h3 class="${full ? 'full' : ''}">${t('gear.bag', { n: P.inventory.length, max: CONFIG.items.inventorySize })}</h3>
        <div class="g-btns"><button class="ap-btn small ico${this.fpanel ? ' on' : ''}${n ? ' act' : ''}" data-act="fpanel" aria-label="${t('flt.btn')}">${FUNNEL}${n ? `<i>${n}</i>` : ''}</button>
        ${this.bulk ? '' : (() => { const nb = this.bestPicks().length; return `<button class="ap-btn small gold" data-act="equipBest"${nb && !this.locked ? '' : ' disabled'} title="${this.locked ? t('menu.campOnly') : ''}">${t('gear.best', { n: nb })}</button>`; })()}
        <button class="ap-btn small${this.bulk ? ' on' : ''}" data-act="bulk">${this.bulk ? t('gear.back') : t('gear.bulk')}</button></div></div>
        <div class="g-quick">${quick}</div>
        <div class="g-grid" data-scroll="inv">${inv}</div></div>
      <div class="g-right">${detail}</div></div>`;
  }

  // ---- filter -------------------------------------------------------------------
  setFilter(k, v) {
    const f = this.flt;
    if (k === 'reset') { this.flt = newFilter(); return; }
    if (k === 'better') { f.better = !f.better; return; }
    if (k === 'minR') { f.minR = Number(v); return; }
    f[k] = v;
    // weapon type and set / bonus exclude each other
    if (k === 'slot' && v === 'weapon') f.set = f.bonus = 'all';
    if (k === 'slot' && v !== 'weapon' && v !== 'all') f.wtype = 'all';
    if (k === 'wtype' && v !== 'all') { f.set = f.bonus = 'all'; if (f.slot !== 'all') f.slot = 'weapon'; }
    if ((k === 'set' || k === 'bonus') && v !== 'all') { f.wtype = 'all'; if (f.slot === 'weapon') f.slot = 'all'; }
  }

  // how many filters are on (slot and sorting not counted)
  filterCount() {
    const f = this.flt;
    return (f.wtype !== 'all') + (f.set !== 'all') + (f.bonus !== 'all') + (f.minR > 0) + f.better;
  }

  // the bag after the filter, sorted
  filtered() {
    const P = this.game.player, f = this.flt;
    // how much better than what is worn (x1.2 = 20 % better); empty slot = huge
    const gain = (it) => {
      const cur = P.equip[slotOf(it)];
      return cur ? itemPower(it) / Math.max(1e-6, itemPower(cur)) : 1e9;
    };
    const list = P.inventory.filter((it) => (f.slot === 'all' || slotOf(it) === f.slot)
      && it.rarity >= f.minR
      && (f.wtype === 'all' || (it.kind === 'weapon' && it.type === f.wtype))
      && (f.set === 'all' || it.set === f.set)
      && (f.bonus === 'all' || it.bonus === f.bonus)
      && (!f.better || gain(it) > 1));
    const kind = (a, b) => (a.kind === b.kind ? 0 : a.kind === 'weapon' ? -1 : 1);
    const by = {
      rarity: (a, b) => b.rarity - a.rarity || b.level - a.level,
      level: (a, b) => b.level - a.level || b.rarity - a.rarity,
      power: (a, b) => kind(a, b) || itemPower(b) - itemPower(a),
      gain: (a, b) => gain(b) - gain(a),
      newest: () => 0,
    }[f.sort] || (() => 0);
    return list.sort((a, b) => by(a, b) || b.id - a.id);
  }

  filterPanel() {
    const f = this.flt;
    const seg = (k, v, label, on, extra = '') => `<button class="seg${on ? ' on' : ''}${extra}" data-act="flt" data-k="${k}" data-v="${v}">${label}</button>`;
    const sorts = SORTS.map((s) => seg('sort', s, t('flt.s.' + s), f.sort === s)).join('');
    const rar = [seg('minR', 0, t('flt.all'), f.minR === 0)].concat(RARITY_CSS.slice(1).map((c, i) => {
      const r = i + 1;
      return `<button class="seg${f.minR === r ? ' on' : ''}" style="--rc:${c}" data-act="flt" data-k="minR" data-v="${r}">${t('rarity.' + r)}</button>`;
    })).join('');
    const parts = [`<h4 class="bk-auto">${t('flt.sort')}</h4><div class="segs bk-segs fl-segs">${sorts}</div>`,
      `<h4 class="bk-auto">${t('flt.rarity')}</h4><div class="segs bk-segs fl-segs">${rar}</div>`,
      `<div class="segs bk-segs fl-segs fl-one">${seg('better', 1, t('flt.better'), f.better)}</div>`];
    if (f.slot === 'all' || f.slot === 'weapon') {
      const types = Object.keys(CONFIG.weapons).map((w) => `<button class="seg ico${f.wtype === w ? ' on' : ''}" data-act="flt" data-k="wtype" data-v="${w}"
        title="${t('weapon.' + w)}" aria-label="${t('weapon.' + w)}">${WEAPON_ICONS[w]}</button>`).join('');
      parts.push(`<h4 class="bk-auto">${t('flt.weapon')}</h4><div class="segs bk-segs fl-segs">${seg('wtype', 'all', t('flt.all'), f.wtype === 'all')}${types}</div>`);
    }
    if (f.slot !== 'weapon') {
      const sets = Object.keys(CONFIG.items.sets).map((s) => `<button class="seg ico${f.set === s ? ' on' : ''}" style="color:${SET_CSS[s]}" data-act="flt" data-k="set" data-v="${s}"
        title="${t('set.' + s)}" aria-label="${t('set.' + s)}">${SET_ICONS[s]}</button>`).join('');
      const bonuses = Object.keys(CONFIG.items.bonuses).map((b) => seg('bonus', b, t('bname.' + b), f.bonus === b)).join('');
      parts.push(`<h4 class="bk-auto">${t('flt.set')}</h4><div class="segs bk-segs fl-segs">${seg('set', 'all', t('flt.all'), f.set === 'all')}${sets}</div>`);
      parts.push(`<h4 class="bk-auto">${t('flt.bonus')}</h4><div class="segs bk-segs fl-segs">${seg('bonus', 'all', t('flt.all'), f.bonus === 'all')}${bonuses}</div>`);
    }
    parts.push(`<button class="ap-btn small ghost fl-reset" data-act="flt" data-k="reset">${t('flt.reset')}</button>`);
    return `<h3>${t('flt.title')}</h3><div class="d-rows" data-scroll="flt">${parts.join('')}</div>`;
  }

  // dismantle every item of one rarity at once, and the auto-dismantle setting
  bulkPanel() {
    const P = this.game.player;
    const rows = RARITY_CSS.map((c, r) => {
      const list = P.bulkList(r);
      const e = list.reduce((s, it) => s + dismantleValue(it), 0);
      const label = this.bulkConfirm === r ? t('gear.confirm') : t('gear.bulkGo');
      return `<div class="bk-row" style="--rc:${c}"><i></i><div><b>${t('rarity.' + r)}</b><small>${list.length ? t(list.length === 1 ? 'gear.bulkRow1' : 'gear.bulkRow', { n: list.length, e }) : t('gear.bulkNone')}</small></div>
        <button class="ap-btn danger small" data-act="bulkGo" data-r="${r}"${list.length ? '' : ' disabled'}>${label}</button></div>`;
    }).join('');
    const autos = [-1, 0, 1, 2].map((r) => `<button class="seg${P.autoSalvage === r ? ' on' : ''}" data-act="auto" data-r="${r}"
      ${r >= 0 ? `style="--rc:${RARITY_CSS[r]}"` : ''}>${r < 0 ? t('gear.autoOff') : t('rarity.' + r)}</button>`).join('');
    return `<h3>${t('gear.bulkTitle')}</h3>
      <div class="d-rows" data-scroll="bulk"><p class="bk-hint">${t('gear.bulkHint')}</p>${rows}
        <p class="bk-done">${this.bulkDone || ''}</p>
        <h4 class="bk-auto">${t('gear.auto')}</h4><div class="segs bk-segs">${autos}</div></div>`;
  }

  // ---- mastery (after the last level) -------------------------------------------
  masteryRows() {
    const P = this.game.player, m = P.mastery, M = CONFIG.mastery.perPoint;
    if (P.level < CONFIG.levels.maxLevel) return '';
    const rows = Object.keys(M).map((k) => `<div class="s-row ms"><div><b>${t('mastery.' + k)}</b><small>${t('mastery.each', { v: Math.round(M[k] * 1000) / 10 })}</small></div>
      <span>${m.s[k]}</span><button class="ap-btn" data-act="mastery" data-k="${k}"${m.pts > 0 ? '' : ' disabled'}>+</button></div>`).join('');
    return `<div class="ms-head"><b>${t('mastery.title', { n: m.lv })}</b><span>${t('mastery.xp', { xp: fmt(Math.floor(m.xp)), need: fmt(P.masteryNeed()) })}</span>
      <em class="${m.pts > 0 ? 'on' : ''}">${t('mastery.points', { n: m.pts })}</em><small>${t('mastery.hint')}</small></div>${rows}`;
  }

  // ---- stats ------------------------------------------------------------------
  stats() {
    const P = this.game.player, K = CONFIG.progression.defenseK;
    const rows = STAT_KEYS.map((k) => `<div class="s-row"><div><b>${t('stat.' + k)}</b><small>${t(k === 'int' ? 'stat.int.desc.' + this.game.intRole() : 'stat.' + k + '.desc')}</small></div>
      <span title="${t('stats.split', { race: fmt(raceStatsAt(P.level)), cls: fmt(Math.round(P.raw[k] - P.spent[k] - raceStatsAt(P.level))), spent: fmt(P.spent[k]) })}">${fmt(Math.round(P.raw[k]))}</span><button class="ap-btn" data-act="stat" data-stat="${k}"${P.points > 0 ? '' : ' disabled'}>+</button></div>`).join('') + this.masteryRows();
    const d = [
      ['hp', fmt(P.maxHp)], ['hpRegen', fmt(P.hpRegen)], ['mana', P.maxMana], ['manaRegen', P.manaRegen.toFixed(1)],
      ['damage', fmt(P.power())], ['dps', fmt(P.power() * (1 + P.crit * (P.critDmg - 1)) / P.reloadTime)], ['skill', fmt(P.skillPower())], ['crit', pct(P.crit)], ['critDmg', pct(P.critDmg)], ['defense', P.defense],
      ['reduction', pct(1 - P.takenFactor())], ['speed', P.speed.toFixed(1)], ['reload', P.reloadTime.toFixed(2) + 's'],
      ['charges', P.maxCharges],
      ['drop', '+' + pct(P.drop)], ['slots', this.game.army.maxDeployed()], ['armyRange', Math.round(this.game.army.huntRange())],
    ].map(([k, v]) => `<div class="row"><span>${t('derived.' + k)}</span><b>${v}</b></div>`).join('');
    // the rank and when the next one comes
    const L = CONFIG.levels.rankLevels, r = this.game.rankIndex;
    const rank = r + 1 < L.length
      ? this.game.trialDue() ? t('stats.trialRank', { next: gradeName(r + 1) }) : t('stats.nextRank', { next: gradeName(r + 1), level: L[r + 1] })
      : t('stats.maxRank');
    // deadly gate tiers reached per zone
    const tiers = this.game.gateTiers.map((n, zi) => (n > 0 ? t('zone.' + CONFIG.world.zones[zi].id) + ' +' + n : '')).filter(Boolean).join(' · ');
    return `<div class="stats">
      <div class="s-left" data-scroll="stats">
        <div class="s-head">${this.game.mainClass ? `<i class="emb" data-c="${this.game.mainClass}"></i>` : ''}<b>${t('hud.level', { level: P.level })}</b><span>${t('stats.xp', { xp: fmt(Math.floor(P.xp)), need: fmt(P.xpNeed()) })}</span>
          <small class="s-rank">${gradeLabel(P.level)} · ${rank}</small>${tiers ? `<small class="s-rank">${t('stats.tiers', { list: tiers })}</small>` : ''}
          <em class="${P.points > 0 ? 'on' : ''}">${t('stats.points', { n: P.points })}</em></div>${rows}</div>
      <div class="s-right" data-scroll="derived">${d}
        <h4 class="rune-h">${t('aff.title')}</h4><small class="mp-note">${t('aff.hint')}</small>${affinityHtml(this.game, true)}${historyHtml(this.game)}</div></div>`;
  }

  // The tab row must fit (tablets have wide but short screens, phones narrow
  // ones): names of the closed tabs are hidden, then the tabs get narrower.
  fitHead() {
    const head = this.el.querySelector('.mn-nav');
    if (!head) return;
    const over = () => head.scrollWidth > head.clientWidth + 1;
    this.el.classList.remove('compact', 'tiny', 'bare');
    for (const c of ['compact', 'tiny', 'bare']) if (over()) this.el.classList.add(c);
  }

  // ---- daily quests -------------------------------------------------------------
  // the bonuses (bo) and rules (ro) of a class or of all picks, as lines of text
  pathLines(bo, ro) {
    const out = [];
    for (const k in bo) {
      const whole = k === 'armySlots' || k === 'charges';
      const v = bo[k];
      // small shares (healing per hit) keep two decimals instead of becoming 0
      let n = whole ? Math.round(Math.abs(v)) : Math.round(Math.abs(v) * 100);
      if (!n && v && !whole) n = Math.round(Math.abs(v) * 10000) / 100;
      if (n) out.push(`<li>${t('path.b.' + k, { v: (v < 0 ? '-' : '+') + n })}</li>`);
    }
    for (const k in ro) {
      const v = ro[k], n = k === 'slotCapPlus' ? Math.round(v) : k === 'killMana' ? Math.round(v * 1000) / 10 : Math.round(Math.abs(v) * 100);
      if (n && t('path.r.' + k) !== 'path.r.' + k) out.push(`<li class="rule">${t('path.r.' + k, { v: n })}</li>`);
    }
    return out.join('');
  }

  // a special card of the Path (pact, class card, synergy), as a part of its card
  specialHtml(sp) {
    const S = CONFIG.paths.specials, Pa = this.game.path, [kind, id] = sp.split(':');
    const flat = (h) => h.replace(/<\/?li[^>]*>/g, ' ');
    if (kind === 'pact') return `<div class="pa-sp pact"><small>${t('path.sp.pact', { name: t('special.' + id) })}</small><span>${flat(this.pathLines(S.pacts[id].bonus, {}))}</span></div>`;
    if (kind === 'class') { const k = S.classCards[id]; return `<div class="pa-sp class"><small>${t('path.sp.class', { name: t('special.' + k.id) })}</small><span>${describeOps({ add: k.add || {}, mul: k.mul || {}, bonus: {} }).join(' · ')}</span></div>`; }
    const y = S.synergies[id];
    return `<div class="pa-sp syn"><small>${t('path.sp.syn', { name: t('special.' + id) })}</small><span>${t('path.sp.per', { core: t('class.core.' + y.from), n: Pa.coreCount(y.from) })} ${flat(this.pathLines(y.per, {}))}</span></div>`;
  }

  // a class skill of a core at a level (0 .. 2), as text
  skillText(core, level) {
    const def = CONFIG.paths.cores[core].skill;
    return `<b>${t('cskill.' + def.id)} ${['I', 'II', 'III'][level]}</b>: ${t('cskill.' + def.id + '.desc', this.game.path.skillParams(def, level))}`;
  }

  // The Path of the Necromancer: the classes of the pick that is due (cards), and what was picked
  pathView() {
    const Pa = this.game.path, Q = this.game.quests, pb = CONFIG.paths.pickBonus, due = Pa.due();
    // the class step this pick carries (A, S, L): every card brings one of its two options
    const step = due ? Pa.stepFor() : null;
    const card = (cls, i) => {
      const st = Pa.stage(), lvl = Math.min(2, Math.floor(Pa.coreCount(cls.core) / CONFIG.paths.skillStep));
      const un = Pa.unlocksOf(cls, st).map((id) => `<li class="rule">${t('unlock.' + id)}</li>`).join('');
      const opt = Pa.stepOption(i, step);
      const cs = opt ? `<div class="pa-step"><small>${t('path.withStep', { rank: CONFIG.levels.rankNames[Pa.stageRank(Pa.stage())], step: t('tree.step.' + step.key) })}</small><b>${progName(opt.id)}</b><span>${describeOps(opt.ops).join(' · ')}</span></div>` : '';
      const role = cls.role ? `<u class="pa-role ${cls.role}">${t('path.role.' + cls.role)}</u>` : '';
      // what this pick reaches: a keystone of the core, a combo of two cores
      const ks = Pa.nextKeystone(cls.core), cb = Pa.comboWith(cls.core);
      const flat = (h) => h.replace(/<\/?li[^>]*>/g, ' ');
      const extra = (ks ? `<div class="pa-ks"><small>${t('path.keystone', { name: t('keystone.' + ks.core + '.' + ks.at) })}</small><span>${flat(this.pathLines(ks.bonus, ks.rule))}</span></div>` : '')
        + (cb ? `<div class="pa-ks combo"><small>${t('path.combo', { name: t('combo.' + cb) })}</small><span>${flat(this.pathLines(CONFIG.paths.combos[cb].bonus, {}))}</span></div>` : '');
      const spHtml = cls.sp ? this.specialHtml(cls.sp) : '';
      // the skill this selection brings (a new skill or ultimate of the class)
      const skHtml = cls.sk ? `<div class="pa-skill"><small>${t(CONFIG.ultimates[cls.sk] ? 'path.newUltimate' : 'path.newSkill')}</small><b>${t('skill.' + cls.sk)}</b></div>` : cls.ut ? `<div class="pa-skill ut"><small>${t('path.newUtility')}</small><b>${t('ut.' + cls.ut)}</b><span>${t('ut.' + cls.ut + '.desc')}</span></div>` : `<div class="pa-skill und"><small>${t('path.understand')}</small></div>`;
      return `<div class="pa-card pick l-${cls.core} r-${cls.rarity}${cls.sp ? ' sp sp-' + cls.sp.split(':')[0] : ''}">${role}<em>${t('rarity.' + cls.rarity)} · ${t('class.core.' + cls.core)}${cls.mod ? ' + ' + t('class.core.' + cls.mod) : ''}</em><b>${Pa.offerName(cls)}</b>
        <ul>${this.pathLines(Pa.bonusOf(cls, st), Pa.rulesOf(cls, st))}${un}</ul>${skHtml}<p>${this.skillText(cls.core, lvl)}</p>${spHtml}${extra}${cs}
        <button class="ap-btn gold" data-act="pathPick" data-id="${i}">${t('path.choose')}</button></div>`;
    };
    // a class step that waits on its own (no Path pick carries it: older worlds, or a class taken later)
    const G = this.game, aff = G.aff.values(), tree = G.classTree;
    const loose = tree ? stepsOf(tree, G.rankIndex, aff, G.progression).filter((s) => s.status === 'pick' && (!step || s.key !== step.key)) : [];
    const looseHtml = loose.map((s) => `<div class="pa-sub">${t('path.stepWaits', { rank: s.key, step: t('tree.step.' + s.key) })}</div>
      <div class="pa-row pa-offer">${s.node.pick.map((p) => `<div class="pa-card pick pa-stepcard"><em>${t('tree.step.' + s.key)} · ${progName(s.node.id)}</em><b>${progName(p.id)}</b>
        <ul>${describeOps(p.ops).map((l) => `<li>${l}</li>`).join('')}</ul><button class="ap-btn gold" data-act="step" data-k="${s.key}" data-id="${p.id}">${t('path.choose')}</button></div>`).join('')}</div>`).join('');
    // the way from D to M: the Path pick of every rank and the class step that belongs to it
    const RN = CONFIG.levels.rankNames, picks = Pa.chosen;
    const steps = tree ? stepsOf(tree, G.rankIndex, aff, G.progression) : [];
    // one point per grade: its selections taken / all, the cores picked there, its class step
    const SEL = CONFIG.paths.selections, lv = G.player.level;
    const line = RN.map((rn, g) => {
      const sels = SEL.filter((l) => rankOf(l) === g), done = picks.filter((c, i) => Pa.stageOf(i) === g);
      if (!sels.length && !done.length) return '';
      const open = sels.filter((l) => lv >= l).length, cst = steps.find((s) => s.rank === g);
      const mark = cst ? `<i class="pl-step ${cst.status}" title="${progName(cst.node.id)}">${RN[cst.rank]}</i>` : '';
      const dots = done.map((c) => `<i class="pl-dot l-${c.core}"></i>`).join('');
      const what = done.length || open ? `<b>${dots}<small>${done.length}/${sels.length || done.length}</small></b>` : `<b class="pl-off">—</b>`;
      return `<div class="pl-pt${done.length >= sels.length && sels.length ? ' done' : open > done.length ? ' due' : ''}"><u>${rn}</u>${what}${mark}</div>`;
    }).join('');
    // what this rank brings: cores that just opened, the class step that rides on the pick
    const nst = Pa.stage(), fresh = due ? Pa.freshCores(nst) : [];
    const newBits = [...fresh.map((c) => t('path.newCore', { name: t('class.core.' + c) })), ...(step ? [t('path.newStep', { key: step.key })] : [])];
    const newHtml = newBits.length ? `<p class="pa-new">${t('path.newAt', { rank: RN[Pa.stageRank(nst)] })} <b>${newBits.join(' · ')}</b></p>` : '';
    // keystones and combos in force
    const kss = Pa.allKeystones(), cbs = Pa.combos(), sps = Pa.chosen.map((c) => c.sp).filter(Boolean);
    const devHtml = kss.length || cbs.length || sps.length ? `<div class="pa-dev">${kss.length ? `<div><small>${t('path.devKeys')}</small>${kss.map((k) => `<span class="pa-pill l-${k.core}">${t('keystone.' + k.core + '.' + k.at)}</span>`).join('')}</div>` : ''}${cbs.length ? `<div><small>${t('path.devCombos')}</small>${cbs.map((id) => `<span class="pa-pill combo">${t('combo.' + id)}</span>`).join('')}</div>` : ''}${sps.length ? `<div><small>${t('path.devSpecials')}</small>${sps.map((sp) => `<span class="pa-pill sp-${sp.split(':')[0]}">${t('special.' + (sp.startsWith('class:') ? CONFIG.paths.specials.classCards[sp.slice(6)].id : sp.split(':')[1]))}</span>`).join('')}</div>` : ''}</div>` : '';
    const classBox = tree || G.mainClass ? `<details class="pa-cls"${loose.length ? ' open' : ''}><summary>${t('path.classBox', { name: t('mc.' + G.mainClass) })}</summary><div class="pa-cls-in">${classTreeHtml(G, step ? step.key : '')}</div></details>` : '';
    const mine = !Pa.chosen.length ? `<p class="pa-none">${t('path.none')}</p>`
      : Pa.chosen.map((c, i) => `<span class="pa-pill l-${c.core} r-${c.rarity}">${Pa.chosenName(i)}</span>`).join('');
    const sk = Pa.skill(), unl = Pa.unlockedList();
    const info = sk ? `<div class="pa-info"><p>${this.skillText(sk.core, sk.level)}</p>${unl.length ? `<ul class="pa-tot pa-unl">${unl.map((id) => `<li class="rule">${t('unlock.' + id)}</li>`).join('')}</ul>` : ''}<ul class="pa-tot">${this.pathLines(Pa.totals(), Pa.rules())}</ul></div>` : '';
    const all = CONFIG.paths.respecAll;
    const respec = Pa.chosen.length ? `<div class="pa-respec"><button class="ap-btn ghost" data-act="pathRespec"${Q.respecs ? '' : ' disabled'}>${t('path.respecLast', { n: Q.respecs })}</button><button class="ap-btn ghost" data-act="pathRespecAll"${Q.respecs >= all ? '' : ' disabled'}>${t('path.respecAll', { n: all })}</button><small>${Q.respecs ? t('path.respecKeep') : t('path.noToken')}</small></div>` : '';
    const reroll = due ? `<div class="pa-reroll"><button class="ap-btn ghost" data-act="pathReroll"${Pa.canReroll() ? '' : ' disabled'}>${t('path.reroll', { n: fmt(Pa.rerollCost()) })}</button><small>${Pa.rerolled === Pa.stage() ? t('path.rerolled') : t('path.rerollHint')}</small></div>` : '';
    const titles = Object.keys(TITLES).filter((id) => this.game.titles.has(id)).map((id) => {
      const worn = this.game.titles.worn === id;
      const bonus = describeOps({ add: {}, mul: {}, bonus: TITLE_BONUS[id] || {} }).join(' · ');
      return `<button class="ttl${worn ? ' on' : ''}" data-act="titlePick" data-id="${id}" title="${t('title.' + id + '.how')}"><b>[${t('title.' + id)}]</b>${bonus ? `<small>${bonus}</small>` : ''}</button>`;
    }).join('');
    // the evolution titles (core/evolution.js): stats on all five
    const evoTitles = (this.game.evo ? this.game.evo.list : []).map((e) => `<span class="ttl evo${e.perfect ? ' on' : ''}"><b>[${t(e.perfect ? 'evo.titlePerfect' : 'evo.title', { rank: CONFIG.levels.rankNames[e.rank] })}]</b><small>${t('evo.titleStats', { n: fmt(titleStats(e.rank, e.perfect)) })}</small></span>`).join('');
    // a new skill from the last selection waits for its slot: the hunter picks which skill it replaces
    const rep = G.pendingReplace;
    if (rep && G.player.known.includes(rep) && !G.player.slots.includes(rep)) {
      const P = G.player, ult = !!CONFIG.ultimates[rep], targets = ult ? [2] : P.openSlots();
      const btns = targets.map((k) => `<button class="ap-btn gold" data-act="replaceSlot" data-slot="${k}">${P.slots[k] ? t('path.replaceWith', { name: t('skill.' + P.slots[k]) }) : t('skills.equipTo', { slot: t('skills.slot' + k) })}</button>`).join('');
      return `<div class="path" data-scroll="path"><div class="pa-replace"><h3>${t('path.replaceTitle', { name: t('skill.' + rep) })}</h3>
        <p>${ult ? t('path.replaceUlt', { name: t('skill.' + P.slots[2]) }) : t('path.replaceText')}</p><div class="pa-replace-btns">${btns}</div></div></div>`;
    }
    if (rep) G.pendingReplace = '';
    return `<div class="path" data-scroll="path">
      <div class="pa-top"><div class="pa-head">${this.game.mainClass ? `<i class="emb" data-c="${this.game.mainClass}"></i>` : ''}<b>${this.game.mainClass ? t('path.title', { class: t('mc.' + this.game.mainClass) }) : t('path.titleNone')}</b><small>${due ? t('path.dueText') : t('path.hint')}</small></div>
        <div class="pa-chips"><span>${t('path.chipSlots', { n: Pa.skillSlots() })}</span><span>${t('path.chipRunes', { n: Pa.runeSockets() })}</span><span>${t('path.chipPick', { d: Math.round(pb.damage * 100), h: Math.round(pb.hp * 100) })}</span></div>${respec}</div>
      <div class="pa-line">${line}</div>
      ${due ? newHtml : ''}
      ${due ? `<div class="pa-row pa-offer">${Pa.options().map((cls, i) => card(cls, i)).join('')}</div>${reroll}` : ''}${looseHtml}
      <div class="pa-sub">${t('path.yours')}</div><div class="pa-strip">${mine}</div>${info}${devHtml}${classBox}
      ${titles || evoTitles ? `<div class="pa-sub">${t('title.heading')}</div><small class="mp-note">${t('title.bonusNote')}</small><div class="ttl-list">${evoTitles}${titles}</div>` : ''}</div>`;
  }

  // text of one reward of a daily quest
  rewardText(o) {
    if (o.kind === 'essence') return t('quest.o.essence', { n: o.n });
    if (o.kind === 'seals') return t('quest.o.seals', { n: o.n });
    if (o.kind === 'stone') return t('quest.o.stone', { tier: t('quest.tier.' + o.tier) });
    if (o.kind === 'xp') return t('quest.o.xp', { min: Math.round(CONFIG.quests.xpBoost.time / 60) });
    if (o.kind === 'key') return t('quest.o.key');
    if (o.kind === 'respec') return t('quest.o.respec');
    if (o.kind === 'rune') return t('quest.o.rune');
    return t('quest.o.item', { rarity: t('rarity.' + o.rarity) });
  }

  questsView() {
    const Q = this.game.quests, C = CONFIG.quests;
    const ms = msToMidnight(), h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    const shop = this.qMode === 'shop';
    const cards = Q.list.map((q, k) => {
      const w = Math.round((q.have / q.n) * 100);
      const btn = q.claimed ? `<span class="q-got">${t('quest.claimed')}</span>`
        : q.done ? `<button class="ap-btn" data-act="claim" data-k="${k}">${t('quest.claim')}</button>`
          : `<span class="q-n">${q.have} / ${q.n}</span>`;
      return `<div class="q-card d${q.d}${q.done ? ' done' : ''}${q.claimed ? ' got' : ''}">
        <em>${t('quest.d' + q.d)}</em><b>${Q.text(q)}</b>
        <div class="q-bar"><i style="width:${w}%"></i></div>
        <div class="q-foot"><small>${t('quest.reward', { n: C.seals[q.d] })}</small>${btn}</div></div>`;
    }).join('');
    const all = Q.list.filter((q) => q.claimed).length;
    const next = Q.nextStreak();
    const nextTxt = next ? t('quest.streakNext', { days: next.days, what: [next.seals ? t('quest.o.seals', { n: next.seals }) : '', next.item ? t('quest.o.item', { rarity: t('rarity.' + next.item) }) : '', next.stone !== undefined ? t('quest.o.stone', { tier: t('quest.tier.' + next.stone) }) : ''].filter(Boolean).join(' + ') }) : '';
    const claimedToday = Q.streakDay === today();
    const head = `<div class="q-head"><b>${t('quest.title')}</b><small>${t('quest.renew', { h, m })}</small>
        <span class="q-seals" title="${t('quest.sealsHint')}">${t('quest.sealsN', { n: Q.seals })}</span></div>
      <div class="q-streak"><b>${t('quest.streak', { n: Q.streak })}</b><small>${claimedToday ? t('quest.streakDone') : t('quest.streakOpen')}${nextTxt ? ' · ' + nextTxt : ''}</small></div>
      <div class="q-tabs"><button class="seg${this.qMode === 'quests' ? ' on' : ''}" data-act="qmode" data-v="quests">${t('quest.tabQuests')}</button>
        <button class="seg${this.qMode === 'weekly' ? ' on' : ''}" data-act="qmode" data-v="weekly">${t('goal.tabWeekly')}${this.game.goals.ready() ? ' •' : ''}</button>
        <button class="seg${this.qMode === 'goals' ? ' on' : ''}" data-act="qmode" data-v="goals">${t('goal.tabGoals')}</button>
        <button class="seg${shop ? ' on' : ''}" data-act="qmode" data-v="shop">${t('quest.tabShop')}</button>
        ${Q.stones.length ? `<button class="ap-btn gold" data-act="stoneOpen" data-i="0">${t('quest.useStone', { n: Q.stones.length })}</button>` : ''}
        ${Q.xpTokens ? `<button class="ap-btn gold" data-act="useXp">${t('quest.useXp', { n: Q.xpTokens })}</button>` : ''}
        ${Q.respecs ? `<span class="q-seals">${t('quest.respecN', { n: Q.respecs })}</span>` : ''}
        ${Q.keys ? `<button class="ap-btn gold" data-act="useKey"${this.game.gates.active >= 0 ? ' disabled' : ''}>${t('quest.useKey', { n: Q.keys })}</button>` : ''}</div>${this.game.xpBoostT > 0 ? `<div class="q-streak"><b>${t('quest.xpActive', { t: Math.floor(this.game.xpBoostT / 60) + ':' + String(Math.floor(this.game.xpBoostT % 60)).padStart(2, '0') })}</b></div>` : ''}`;
    let body;
    if (this.qMode === 'weekly') body = this.weeklyBody();
    else if (this.qMode === 'goals') body = this.goalsBody();
    else if (shop) {
      body = `<div class="q-list">${C.shop.filter((o) => this.game.hasArmy() || !(o.tier !== undefined || o.id === 'revive')).map((o) => {
        const left = Q.shopLeft(o), ok = Q.seals >= o.cost && left > 0 && !(o.id === 'revive' && !this.game.army.deployed.some((u) => !u.alive)) && !(o.id === 'rune' && !this.game.runes.canFind()) && !(o.id === 'xp' && Q.xpTokens >= C.xpBoost.max) && !(o.id === 'key' && Q.keys >= C.keyGate.max) && !(o.id === 'respec' && Q.respecs >= C.respec.max);
        const desc = o.tier !== undefined ? t('quest.shop.stone', { tier: t('quest.tier.' + o.tier) })
          : o.id === 'essence' ? t('quest.shop.essence', { n: fmt(Q.shopEssence()) })
            : o.id === 'xp' ? t('quest.o.xp', { min: Math.round(C.xpBoost.time / 60) }) : o.id === 'key' ? t('quest.shop.key') : o.id === 'rune' ? t('quest.shop.rune') : o.id === 'respec' ? t('quest.shop.respec') : t('quest.shop.revive');
        return `<div class="q-card shop${ok ? '' : ' off'}"><em>${t('quest.sealsN', { n: o.cost })}</em><b>${desc}</b>
          <div class="q-foot"><small>${o.max ? t('quest.shopLeft', { n: left, max: o.max }) : ''}</small>
          <button class="ap-btn" data-act="buy" data-id="${o.id}"${ok ? '' : ' disabled'}>${t('quest.buy')}</button></div></div>`;
      }).join('')}</div>`;
    } else {
      body = `<div class="q-list">${cards}</div>
        <div class="q-bonus${Q.bonus ? ' got' : ''}">${Q.bonus ? t('quest.bonusDone') : t('quest.bonus', { n: all, seals: C.bonusSeals, rarity: t('rarity.' + C.bonus) })}</div>`;
    }
    // the choice of one of three rewards, or the kind of monster for a Soul Stone
    let modal = '';
    if (this.qPick >= 0 && Q.list[this.qPick] && Q.list[this.qPick].done && !Q.list[this.qPick].claimed) {
      const opts = Q.options(this.qPick);
      modal = `<div class="q-modal"><div class="q-box"><b>${t('quest.pick')}</b>
        <div class="q-opts">${opts.map((o, i) => `<button class="q-opt o-${o.kind}" data-act="pick" data-i="${i}"><i></i><span>${this.rewardText(o)}</span></button>`).join('')}</div>
        <button class="ap-btn ghost" data-act="qcancel">${t('quest.later')}</button></div></div>`;
    } else if (this.qStone >= 0 && Q.stones[this.qStone] !== undefined) {
      const tier = Q.stones[this.qStone];
      modal = `<div class="q-modal"><div class="q-box"><b>${t('quest.stoneTitle', { tier: t('quest.tier.' + tier) })}</b><small>${t('quest.stoneHint')}</small>
        <div class="q-opts">${Q.stoneTypes().map((id) => `<button class="q-opt o-stone" data-act="stoneUse" data-t="${id}"><i></i><span>${t('enemy.' + id)}<small>${t('role.' + CONFIG.enemies.types[id].shadowRole)}</small></span></button>`).join('')}</div>
        <button class="ap-btn ghost" data-act="qcancel">${t('quest.later')}</button></div></div>`;
    }
    // the System's last messages (ui/system.js)
    const L = this.game.sys ? this.game.sys.log : [];
    const clock = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    const sysLog = shop ? '' : `<div class="pa-sub">${t('sys.logTitle')}</div><div class="sys-log">${L.length ? L.slice(0, 20).map((m) => `<p><small>${clock(m.at)}</small>${esc(m.text)}</p>`).join('') : `<small class="mp-note">${t('sys.logEmpty')}</small>`}</div>`;
    return `<div class="quests" data-scroll="quests">${head}${body}${sysLog}${modal}</div>`;
  }

  // weekly goals: three a week, claimed for seals and essence; the featured modifier of the week
  weeklyBody() {
    const Gl = this.game.goals, W = CONFIG.goals.weekly;
    const ms = msToMonday(), d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000);
    const cards = Gl.list.map((q, k) => {
      const have = Gl.have(q), done = Gl.done(q);
      const btn = q.claimed ? `<span class="q-got">${t('quest.claimed')}</span>`
        : done ? `<button class="ap-btn" data-act="wkClaim" data-k="${k}">${t('quest.claim')}</button>`
          : `<span class="q-n">${fmt(have)} / ${fmt(q.n)}</span>`;
      return `<div class="q-card d${q.d}${done ? ' done' : ''}${q.claimed ? ' got' : ''}">
        <em>${t('quest.d' + q.d)}</em><b>${Gl.text(q)}</b>
        <div class="q-bar"><i style="width:${Math.round((have / q.n) * 100)}%"></i></div>
        <div class="q-foot"><small>${t('goal.reward', { seals: W.seals[q.d], ess: fmt(Gl.essence(q)) })}</small>${btn}</div></div>`;
    }).join('');
    const all = Gl.list.filter((q) => q.claimed).length, f = Gl.featured();
    return `<div class="q-list"><div class="q-streak"><b>${t('goal.featured', { name: t('mod.' + f) })}</b><small>${t('goal.featuredHint')} · ${t('goal.renew', { d, h })}</small></div>${cards}</div>
      <div class="q-bonus${Gl.bonus ? ' got' : ''}">${Gl.bonus ? t('goal.bonusDone') : t('goal.bonus', { n: all, seals: W.bonusSeals, rarity: t('rarity.' + W.bonusRarity) })}</div>`;
  }

  // achievements: the ones closest to the next tier first, finished ones last
  goalsBody() {
    const Gl = this.game.goals, A = CONFIG.goals;
    const rows = A.achievements.filter((a) => Gl.usable(a)).map((a) => {
      const v = Gl.value(a), n = Gl.tiers[a.id], top = n >= a.tiers.length, next = top ? a.tiers[a.tiers.length - 1] : a.tiers[n], prev = n > 0 ? a.tiers[n - 1] : 0;
      return { a, v, n, top, next, ratio: top ? -1 : Math.min(1, Math.max(0, (v - prev) / (next - prev))) };
    }).sort((x, y) => y.ratio - x.ratio);
    const cards = rows.map(({ a, v, n, top, next, ratio }) => `<div class="q-card${top ? ' got' : ''}">
        <em>${t('goal.tier', { n, max: a.tiers.length })}</em><b>${t('goal.a.' + a.id + '.name')}</b><small>${t('goal.a.' + a.id + '.desc', { n: fmt(next) })}</small>
        <div class="q-bar"><i style="width:${top ? 100 : Math.round(ratio * 100)}%"></i></div>
        <div class="q-foot"><small>${top ? t('goal.maxed') : t('goal.next', { seals: A.sealsPerTier[Math.min(A.sealsPerTier.length - 1, n)] })}</small><span class="q-n">${fmt(Math.min(v, next))} / ${fmt(next)}</span></div></div>`).join('');
    return `<div class="q-list"><div class="q-streak"><b>${t('goal.total', { n: Gl.total(), max: Gl.max() })}</b><small>${t('goal.totalHint')}</small></div>${cards}</div>`;
  }

  // ---- bestiary ----------------------------------------------------------------
  // Left: every monster by zone (unknown ones as "???"). Right: the page of the
  // monster picked: what it is, how it fights (from step 2), mastery.
  bestiaryView() {
    const B = this.game.bestiary, zones = CONFIG.world.zones, all = CONFIG.enemies.types;
    const ids = Object.keys(all);
    const zoneOf = (id) => zones.findIndex((z) => z.enemyTypes.includes(id) || z.boss === id);
    if (!this.selBeast || !all[this.selBeast]) this.selBeast = ids.find((id) => B.step(id) > 0) || ids[0];
    const card = (id) => {
      const st = B.step(id), n = B.kills[id] || 0, nx = B.next(id);
      const prev = st > 0 ? B.steps(id)[st - 1] : 0;
      const w = nx ? Math.round(((n - prev) / (nx - prev)) * 100) : 100;
      const stars = [1, 2, 3].map((k) => `<s class="${st >= k ? 'on' : ''}"></s>`).join('');
      return `<div class="b-card st${st}${all[id].boss ? ' boss' : ''}${this.selBeast === id ? ' sel' : ''}" data-act="beast" data-id="${id}">
        <b>${st ? t('enemy.' + id) : '???'}</b><span class="b-stars">${stars}</span>
        <div class="b-bar"><i style="width:${w}%"></i></div>${B.fresh.has(id) ? `<b class="nw">${t('menu.new')}</b>` : ''}</div>`;
    };
    let list = '';
    zones.forEach((z, zi) => {
      const mine = ids.filter((id) => zoneOf(id) === zi);
      if (!mine.length) return;
      const known = this.game.knownZones.has(zi) || mine.some((id) => B.step(id) > 0);
      list += `<div class="b-zone"><h4>${known ? t('zone.' + z.id) : t('best.unknownZone', { rank: z.rank })}</h4><div class="b-grid">${mine.map(card).join('')}</div></div>`;
    });
    const rest = ids.filter((id) => zoneOf(id) < 0);
    if (rest.length) list += `<div class="b-zone"><h4>${t('best.other')}</h4><div class="b-grid">${rest.map(card).join('')}</div></div>`;
    const c = B.counts();
    return `<div class="bestiary"><div class="b-stage-slot"></div>
      <div class="b-left" data-scroll="bestiary"><div class="b-sum">${t('best.sum', { seen: c.seen, all: c.all, mastered: c.mastered })}</div>${list}</div>
      <div class="b-right" data-scroll="beast">${this.beastPage(this.selBeast, zoneOf(this.selBeast))}</div></div>`;
  }

  // the monster picked, in 3D on the left (a black outline until it was met)
  showBeast(body) {
    const slot = body.querySelector('.b-stage-slot');
    if (!slot) return;
    const id = this.selBeast, zones = CONFIG.world.zones, zi = zones.findIndex((z) => z.enemyTypes.includes(id) || z.boss === id);
    slot.replaceWith(this.beastEl);
    const known = this.game.bestiary.step(id) > 0;
    const ok = this.beastStage.show(this.beastEl, { id, mode: known ? 'enemy' : 'silhouette', aura: zi >= 0 ? zones[zi].gateColor : 0x8a4dff });
    if (!ok) this.beastEl.remove(); // no WebGL: no view
  }

  beastPage(id, zi) {
    const B = this.game.bestiary, def = CONFIG.enemies.types[id], st = B.step(id), n = B.kills[id] || 0;
    if (!st) return `<div class="b-page locked"><b>???</b><p>${t('best.locked')}</p></div>`;
    const zone = zi >= 0 ? t('zone.' + CONFIG.world.zones[zi].id) : t('best.other');
    const kind = def.boss ? t('best.b.boss') : t('best.b.' + def.behavior);
    const role = def.shadowRole ? t('best.role', { role: t('role.' + def.shadowRole) }) : '';
    let how = '';
    if (st >= 2) {
      how = def.trait
        ? `<h5>${t('tip.trait.' + def.trait)}</h5><p>${t('tip.trait.' + def.trait + '.text')}</p>`
        : `<h5>${t('best.how')}</h5><p>${t('best.tip.' + (def.boss ? 'boss' : def.behavior))}</p>`;
    } else {
      how = `<p class="b-more">${t('best.moreAt', { n: B.next(id) - n })}</p>`;
    }
    const mast = st >= 3
      ? `<div class="b-mast on">${t('best.masteredText', { pct: Math.round(CONFIG.bestiary.bonus * 100) })}</div>`
      : `<div class="b-mast">${t('best.masterAt', { n: B.steps(id)[2], pct: Math.round(CONFIG.bestiary.bonus * 100) })}</div>`;
    return `<div class="b-page${def.boss ? ' boss' : ''}"><b>${t('enemy.' + id)}</b>
      <small>${zone} · ${kind}</small>
      <div class="b-kills">${t('best.kills', { n })}</div>${role ? `<small>${role}</small>` : ''}
      ${how}${mast}</div>`;
  }

  // ---- appearance ---------------------------------------------------------------
  look() {
    return `<div class="look"><p>${t('look.text')}</p>
      <button class="ap-btn big" data-act="editor"${this.locked ? ' disabled' : ''}>${t('look.open')}</button>
      ${this.locked ? `<small>${t('menu.campOnly')}</small>` : ''}</div>`;
  }

  // ---- skills -----------------------------------------------------------------
  // Left: the three equipped slots. Middle: every skill and ultimate (the ones
  // not found yet are shown locked). Right: details and where to equip it.
  skillCard(id, cls) {
    const P = this.game.player;
    const known = P.known.includes(id);
    const used = P.slots.indexOf(id);
    const def = skillDef(id), ult = !!CONFIG.ultimates[id];
    const meta = !known ? this.lockReason(id) : ult ? t('skills.ultShort') : t('skills.short', { mana: def.mana, cd: this.cd(def) });
    const badge = used >= 0 ? `<em>${used === 2 ? 'U' : used + 1}</em>` : '';
    return `<div class="k-card ${cls}${ult ? ' ult' : ''}${known ? '' : ' locked'}${this.selSkill === id ? ' sel' : ''}" data-act="skill" data-id="${id}">
      <i${known ? this.orbAttr(id) : ''}>${known ? SKILL_ICONS[id] : LOCK}</i><div><b>${t('skill.' + id)}${known ? this.tierTag(id) : ''}</b><small>${meta}</small></div>${badge}${P.newSkills.includes(id) ? `<b class="nw">${t('menu.new')}</b>` : ''}</div>`;
  }

  // why a skill is still locked and how it is found: its rank, its class quest, or the loot
  lockReason(id) {
    const g = this.game, def = CONFIG.skills[id] || CONFIG.ultimates[id], RN = CONFIG.levels.rankNames;
    if (!def) return t('skills.locked');
    if (def.unlockRank && g.rankIndex < def.unlockRank) return t('skills.lockRank', { rank: RN[def.unlockRank] });
    const G = GUARANTEED[g.mainClass];
    if (G && G.skill === id) return t('skills.lockQuest', { skill: t('skill.' + G.quest.mastery), lv: t('tier.' + TIERS[G.quest.level]), rank: RN[G.rank] });
    if (def.custom) return t('skills.locked');
    return t('skills.lockLoot');
  }

  // cooldown of a skill with the player's bonuses, as text
  cd(def) {
    return Math.round(def.cooldown * this.game.player.cdMult * 10) / 10;
  }

  skillStats(id) {
    const def = skillDef(id), ult = !!CONFIG.ultimates[id], P = this.game.player;
    const rows = [];
    const row = (k, v) => rows.push(`<div class="row"><span>${t('ks.' + k)}</span><b>${v}</b></div>`);
    if (ult) row('charge', t('skills.ultCost'));
    else { row('mana', def.mana); row('cooldown', this.cd(def) + 's'); }
    // the real damage with the current weapon and stats
    if (def.power) row('damage', fmt(Math.round(P.skillPower() * def.power)) + (def.ticks ? ' × ' + def.ticks : ''));
    if (def.vuln) row('vuln', '+' + Math.round(def.vuln * 100) + '%');
    if (def.healSelf) row('healSelf', Math.round(def.healSelf * 100) + '%');
    if (def.healArmy) row('healArmy', Math.round(def.healArmy * 100) + '%');
    if (def.speed) row('speedUp', '+' + Math.round(def.speed * 100) + '%');
    if (def.range) row('range', def.range);
    if (def.radius) row('radius', def.radius);
    if (def.arcDeg) row('cone', def.arcDeg + '°');
    if (def.width) row('width', def.width);
    if (def.stun) row('stun', def.stun + 's');
    if (def.mark) row('mark', def.mark + 's');
    if (def.pull) row('pull', '✓');
    if (def.leech) row('leech', '✓');
    if (def.shield) row('shield', Math.round(def.shield * 100) + '%');
    if (def.heal) row('heal', Math.round(def.heal * 100) + '%');
    if (def.armyDamage) row('army', '+' + Math.round(def.armyDamage * 100) + '%');
    if (def.damage) row('damageUp', '+' + Math.round(def.damage * 100) + '%');
    if (def.guard) row('guard', '-' + Math.round(def.guard * 100) + '%');
    if (def.jumps) row('jumps', def.jumps);
    if (def.arcane) row('arcane', '+' + def.arcane);
    if (def.faith) row('faith', '+' + def.faith);
    if (def.combo) row('combo', '+' + def.combo);
    if (def.finisher) row('finisher', t('ks.finisherYes'));
    if (def.rage) row('rage', '+' + def.rage);
    if (def.burn) row('burn', Math.round(def.burn * 100) + '% / ' + def.burnTime + 's');
    if (def.chain) row('chain', def.chain);
    if (def.knock) row('knock', def.knock);
    if (def.bondCost) row('bond', '-' + def.bondCost);
    if (def.aegisCost) row('aegis', '-' + def.aegisCost);
    if (def.rageOnHit) row('rage', '+' + def.rageOnHit);
    if (def.duration) row('duration', def.duration + 's');
    return rows.join('');
  }

  // the runes of a skill: the ones found can be worn, the others are unknown
  // mastery of a skill: level, progress, the perks and the pick that waits
  masteryRow(id) {
    const M = this.game.mastery, lv = M.tier(id), need = M.need(id);
    const perks = M.perkList(id).map((k) => `<span class="mp on">${t('rune.' + k)}</span>`).join('');
    let pick = '';
    if (M.pending(id) > 0) pick = `<div class="mp-pick"><small>${t('mastery.pick')}</small>${M.options(id).map((k) => `<button class="rune" data-act="mPerk" data-skill="${id}" data-k="${k}"><b>${t('rune.' + k)}</b><small>${t('rune.' + k + '.desc')}</small></button>`).join('')}</div>`;
    // what the rarity changed in the shape (from Rare on)
    const n = lv - SHAPE_FROM + 1, base = CONFIG.skills[id] || CONFIG.ultimates[id] || {}, S = SHAPE[base.aim] || {};
    const shape = n > 0 ? Object.keys(S).filter((k) => typeof base[k] === 'number').map((k) => t('mastery.shape.' + k, { v: Math.round(S[k] * n * 100) })) : [];
    const pips = TIERS.map((k, i) => `<i class="t-${k}${i <= lv ? ' on' : ''}" title="${t('tier.' + k)}"></i>`).join('');
    return `<h4 class="rune-h">${t('mastery.heading', { tier: `<span class="tier t-${TIERS[lv]}">${t('tier.' + TIERS[lv])}</span>` })}</h4>
      <div class="tier-pips">${pips}</div>
      <div class="mp-bar"><i style="width:${Math.round(M.progress(id) * 100)}%"></i></div>
      <small class="mp-note">${need ? t('mastery.need', { n: need, tier: t('tier.' + TIERS[lv + 1]) }) : t('mastery.max')} · ${t('mastery.how')}</small>
      ${shape.length ? `<small class="mp-note">${t('mastery.shape', { list: shape.join(' · ') })}</small>` : ''}
      <div class="mp-perks">${perks}</div>${pick}`;
  }

  // the circle of a skill: the colours of its school, the rim in the colour of its rarity (ui/skillArt.js)
  orbAttr(id) {
    return ` class="sk-orb" style="${orbStyle(id)};border-color:${TIER_COLORS[this.game.mastery.tier(id)]}"`;
  }

  // the rarity of a known skill, after its name
  tierTag(id) {
    const k = TIERS[this.game.mastery.tier(id)];
    return ` <span class="tier t-${k}">${t('tier.' + k)}</span>`;
  }

  // the utility skills (core/utilities.js): no slot, always at work; their rarity and what it does now
  utilityCards() {
    const U = this.game.utils;
    if (!U.owned.length) return '';
    const M = this.game.mastery;
    return `<h4 class="ut-h">${t('ut.heading')}</h4>` + U.owned.map((id) => {
      const k = U.key(id), n = U.tier(id), need = M.need(k);
      return `<div class="mp-dodge ut-card"><b>${t('ut.' + id)} <span class="tier t-${TIERS[n]}">${t('tier.' + TIERS[n])}</span></b>
        <small>${t('ut.' + id + '.now', utilVars(U, id))}${n >= 3 ? ' · ' + t('ut.' + id + '.rare') : ' · ' + t('ut.rareNext', { what: t('ut.' + id + '.rare') })}</small>
        <div class="mp-bar"><i style="width:${Math.round(M.progress(k) * 100)}%"></i></div>
        <small>${need ? t('ut.' + id + '.grow') : t('mastery.max')}</small></div>`;
    }).join('');
  }

  // the dodge grows with every dodge
  dodgeCard() {
    const M = this.game.mastery, lv = M.dodgeLevel(), n = M.dodgeNeed();
    return `<div class="mp-dodge"><b>${t('mastery.dodge', { lv })}</b><small>${t('mastery.dodgeNote', { pct: Math.round(lv * 5) })}${n ? ' · ' + t('mastery.dodgeNeed', { n }) : ''}</small></div>`;
  }

  runeRow(id) {
    const R = this.game.runes, list = runesOf(id);
    if (!list.length) return '';
    const cards = list.map((r) => R.has(id, r)
      ? `<button class="rune${R.isWorn(id, r) ? ' on' : ''}" data-act="runeWear" data-skill="${id}" data-r="${r}"><b>${t('rune.' + r)}${R.level(id, r) ? ' +' + R.level(id, r) : ''}</b><small>${t('rune.' + r + '.desc')}</small></button>`
      : `<div class="rune lock"><b>???</b></div>`).join('');
    return `<h4 class="rune-h">${t('rune.heading', { n: R.count(id), max: list.length, s: R.sockets() })}</h4><div class="rune-list">${cards}</div>`;
  }

  // the Spell Forge (Mage only): pick a form, an element and an effect, craft; fuse a spell into a new one
  forge() {
    const G = this.game, F = G.forge, fg = this.fg || (this.fg = { form: 'wave', elements: [], effects: [], from: '' });
    const from = fg.from ? F.get(fg.from) : null, L = F.limits(!!from);
    const spec = { form: fg.form, elements: fg.elements, effects: fg.effects };
    const rk = (u) => RANKS[u];
    const chip = (kind, tbl, key, on, act) => {
      const open = F.unlocked(kind, key);
      return `<button class="fg-chip${on ? ' on' : ''}" data-act="${act}" data-k="${key}"${open ? '' : ' disabled'}><b>${t('forge.' + (kind === 'form' ? 'form.' : kind === 'el' ? 'el.' : 'fx.') + key)}</b><small>${open ? t('forge.' + (kind === 'form' ? 'form.' : kind === 'el' ? 'el.' : 'fx.') + key + '.d') : t('forge.rank', { r: rk(tbl[key].unlock) })}</small></button>`;
    };
    const forms = Object.keys(FORMS).map((k) => chip('form', FORMS, k, fg.form === k, 'fgForm')).join('');
    const els = Object.keys(ELEMENTS).map((k) => chip('el', ELEMENTS, k, fg.elements.includes(k), 'fgEl')).join('');
    const fxs = Object.keys(EFFECTS).map((k) => chip('fx', EFFECTS, k, fg.effects.includes(k), 'fgFx')).join('');
    let preview = `<p class="k-hint">${t('forge.need')}</p>`;
    if (fg.elements.length && fg.effects.length) {
      const def = buildDef(spec), P = G.player;
      const rows = [['mana', def.mana], ['cooldown', def.cooldown + 's'], ['damage', fmt(Math.round(P.skillPower() * def.power))]];
      if (def.range) rows.push(['range', def.range]);
      if (def.radius) rows.push(['radius', def.radius]);
      if (def.stun) rows.push(['stun', def.stun + 's']);
      if (def.mark) rows.push(['mark', def.mark + 's']);
      if (def.pull) rows.push(['pull', '✓']);
      if (def.healSelf) rows.push(['healSelf', Math.round(def.healSelf * 100) + '%']);
      if (def.shield) rows.push(['shield', Math.round(def.shield * 100) + '%']);
      if (def.leech) rows.push(['leech', '✓']);
      if (def.ticks) rows.push(['pulses', def.ticks + ' × ' + fmt(Math.round(P.skillPower() * def.power))]);
      if (def.burn) rows.push(['burn', fmt(Math.round(P.skillPower() * def.power * def.burn)) + ' / ' + def.burnTime + 's']);
      if (def.chain) rows.push(['chain', def.chain]);
      if (def.knock) rows.push(['knock', def.knock]);
      preview = `<h3>${spellName(spec)}</h3>${rows.map(([k, v]) => `<div class="row"><span>${t('ks.' + k)}</span><b>${v}</b></div>`).join('')}`;
    }
    const err = fg.elements.length && fg.effects.length ? F.check(spec, from) : '';
    const mine = F.spells.map((s) => `<div class="fg-mine"><i${this.orbAttr(s.id)}>${SKILL_ICONS[s.id]}</i><b>${t('skill.' + s.id)}</b><button class="ap-btn small" data-act="fgFuse" data-id="${s.id}">${t('forge.fuse')}</button><button class="ap-btn small danger" data-act="fgDel" data-id="${s.id}">${this.fgSure === s.id ? t('forge.sure', { n: Math.round(F.cost(s) * 0.5) }) : t('forge.delete')}</button></div>`).join('');
    return `<div class="forge">
      <div class="k-left"><h4>${t('forge.mine')}</h4>${mine || `<p class="k-hint">${t('forge.none')}</p>`}<small class="mp-note">${t('forge.fuseHint')}</small>
        <button class="ap-btn ghost" data-act="forgeClose">${t('forge.back')}</button></div>
      <div class="k-mid" data-scroll="forge">
        ${from ? `<p class="fg-fusing">${t('forge.fusing', { name: t('skill.' + from.id) })} <button class="ap-btn small ghost" data-act="fgCancel">${t('forge.cancelFuse')}</button></p>` : ''}
        <h4>${t('forge.form')}</h4><div class="fg-row">${forms}</div>
        <h4>${t('forge.element')} (${fg.elements.length}/${L.el})</h4><div class="fg-row">${els}</div>
        <h4>${t('forge.effect')} (${fg.effects.length}/${L.fx})</h4><div class="fg-row">${fxs}</div></div>
      <div class="g-right">${preview}<div class="d-btns">
        ${err ? `<p class="k-hint">${t(err)}</p>` : ''}
        <button class="ap-btn" data-act="fgCraft"${fg.elements.length && fg.effects.length && !err ? '' : ' disabled'}>${t('forge.craft', { n: fg.elements.length && fg.effects.length ? F.cost(spec) : '-' })}</button></div></div></div>`;
  }

  skills() {
    if (this.forgeOn && this.game.forge.open) return this.forge();
    const P = this.game.player;
    if (!this.selSkill) this.selSkill = P.slots[0] || P.known[0];
    const open = P.openSlots();
    const slots = [...open, 2].map((k) => {
      const id = P.slots[k];
      if (!id) return `<div class="k-slot empty${k === 2 ? ' ult' : ''}"><i></i><div><small>${t('skills.slot' + k)}</small><b>${t('skills.none')}</b></div></div>`;
      const def = skillDef(id);
      const meta = k === 2 ? t('skills.ultShort') : t('skills.short', { mana: def.mana, cd: this.cd(def) });
      return `<div class="k-slot${k === 2 ? ' ult' : ''}${this.selSkill === id ? ' sel' : ''}" data-act="skill" data-id="${id}">
        <i${this.orbAttr(id)}>${SKILL_ICONS[id]}</i><div><small>${t('skills.slot' + k)}</small><b>${t('skill.' + id)}${this.tierTag(id)}</b><span>${meta}</span></div></div>`;
    }).join('');
    const skillIds = Object.keys(CONFIG.skills).filter((s) => skillOk(s, this.game.mainClass)), ultIds = Object.keys(CONFIG.ultimates).filter((s) => skillOk(s, this.game.mainClass));
    const count = (ids) => ids.filter((id) => P.known.includes(id)).length;
    // skills of an earlier class that this one cannot use: kept, only put away
    const away = P.known.filter((id) => !skillOk(id, this.game.mainClass)).length;
    // found ones first
    const order = (ids) => [...ids].sort((x, y) => P.known.includes(y) - P.known.includes(x));
    const list = `<h4>${t('skills.listSkills', { n: count(skillIds), max: skillIds.length })}</h4>
      <div class="k-grid">${order(skillIds).map((id) => this.skillCard(id, '')).join('')}</div>
      <h4>${t('skills.listUlts', { n: count(ultIds), max: ultIds.length })}</h4>
      <div class="k-grid">${order(ultIds).map((id) => this.skillCard(id, '')).join('')}</div>${away ? `<small class="mp-note">${t('skills.away', { n: away })}</small>` : ''}`;

    let detail = `<div class="g-none">${t('skills.select')}</div>`;
    const id = this.selSkill;
    if (id) {
      const ult = !!CONFIG.ultimates[id], known = P.known.includes(id);
      let btns = '';
      if (!known) {
        btns = `<p class="k-hint">${t('skills.findIt')}</p>`;
      } else {
        const targets = ult ? [2] : open;
        btns = targets.map((k) => {
          const cur = P.slots[k];
          const here = cur === id;
          const label = here ? t('skills.inSlot', { slot: t('skills.slot' + k) })
            : cur ? t('skills.replace', { slot: t('skills.slot' + k), name: t('skill.' + cur) })
              : t('skills.equipTo', { slot: t('skills.slot' + k) });
          return `<button class="ap-btn${here ? ' ghost' : ''}" data-act="slot" data-slot="${k}"${here || this.locked ? ' disabled' : ''}>${label}</button>`;
        }).join('');
        if (this.locked) btns += `<p class="k-hint">${t('menu.campOnly')}</p>`;
      }
      detail = `<div class="k-head${ult ? ' ult' : ''}${known ? '' : ' locked'}"><i${known ? this.orbAttr(id) : ''}>${known ? SKILL_ICONS[id] : LOCK}</i>
          <div><h3>${t('skill.' + id)}${known ? this.tierTag(id) : ''}</h3><small class="sub">${ult ? t('skills.typeUlt') : t('skills.typeSkill')}</small></div></div>
        <div class="d-rows" data-scroll="kd">${skillPicture(id, skillDef(id), SKILL_ICONS[id])}<p>${t('skill.' + id + '.desc')}</p>${this.skillStats(id)}${known ? this.masteryRow(id) + this.runeRow(id) : ''}</div>
        <div class="d-btns k-btns">${btns}</div>`;
    }
    return `<div class="skills">
      <div class="k-left"><h4>${t('skills.equipped')}</h4>${slots}${this.dodgeCard()}${this.utilityCards()}${this.game.forge.open ? `<button class="ap-btn" data-act="forgeOpen">${t('forge.open')}</button>` : ''}</div>
      <div class="k-mid" data-scroll="skills">${list}</div>
      <div class="g-right">${detail}</div></div>`;
  }

}
