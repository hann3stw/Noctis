// ---------------------------------------------------------------------------
// NOCTIS – all balancing values live in this file.
// Distances are world units (the player is ~2 units tall), times are seconds.
// ---------------------------------------------------------------------------

export const CONFIG = {
  world: {
    campRadius: 20, // safe zone around the camp (the middle of the start island, at 0, 0)
    chunkSize: 32, // decoration is streamed in square chunks of this size
    decorLoadRadius: 64, // decoration chunks are kept loaded within this distance
    // the water around and between the islands (render: world.js buildGround)
    water: { color: 0x1d4a6e, opacity: 0.84, level: -0.18, depth: 2.6, bed: 0x10283c, sand: 0xc2ae84, cliff: 0x2c2828, path: 0x9c8460 },
    groundTile: 120, // the ground is drawn in square tiles of this size
    groundCell: 8, // colour resolution of the ground
    // The zones, one per rank (E, D, C, B, A, S, SS, SSS, L, M). Where they lie is decided by the world map
    // (src/world/mapgen.js: an archipelago, E and D share the start island). Their levels come from
    // levels.rankLevels (see below).
    //   packs, champions, chests  how many of each per million square units of the zone's land
    //   decor      average decoration pieces per chunk
    //   light      sky, ground and sun colour while the player is in the zone; haze = colour of the
    //              distance haze, exposure = brightness of the tone mapping (render/atmosphere.js)
    //   motes      the mood particles of the zone (render/motes.js): colour, drift per second [x, y, z],
    //              wobble, blink (0..1), size, height of the layer, share (of the preset's count), glow
    zones: [
      {
        id: 'meadow',
        packs: 277, champions: 20.8, chests: 90, // per million square units of the zone's land
        groundColors: [0x3c7a3a, 0x4a8c42, 0x58963c],
        decor: { grass: 34, flower: 9, bush: 3, rock: 1.6, tree: 2.2 },
        enemyTypes: ['gloomfang', 'thornspitter', 'tuskboar'],
        boss: 'thornmaw', gateColor: 0x8a4dff,
        light: { sky: 0xb9c4ff, ground: 0x2a2238, sun: 0xfff0d8, sky_i: 1.5, haze: 0x2c3448, exposure: 1.05 },
        motes: { color: 0xd8ff70, vel: [0.15, 0.05, 0.1], wobble: 0.9, blink: 1, size: 0.17, height: 3, glow: 1.2 },
      },
      {
        id: 'forest',
        packs: 240, champions: 14.1, chests: 60, // per million square units of the zone's land
        groundColors: [0x2c5e2e, 0x356a32, 0x2a5428],
        decor: { grass: 16, fern: 9, mushroom: 2, bush: 3, rock: 1.2, tree: 3, pine: 6 },
        enemyTypes: ['mossback', 'hollowArcher', 'antlerstag'],
        boss: 'barkhide', gateColor: 0x40e080,
        light: { sky: 0xa8d0b0, ground: 0x1e2a1e, sun: 0xf0f0c8, sky_i: 1.35, haze: 0x1a2e26, exposure: 1.0 },
        motes: { color: 0x9aff9a, vel: [0.1, 0.04, 0.12], wobble: 0.8, blink: 1, size: 0.2, height: 3.5, glow: 1.1 },
      },
      {
        id: 'swamp',
        packs: 212, champions: 11.5, chests: 50, // per million square units of the zone's land
        groundColors: [0x3e4a2c, 0x46512e, 0x35402a, 0x4a4630],
        decor: { reed: 16, puddle: 3, deadTree: 2.5, glowShroom: 3, bush: 1.5, rock: 0.8 },
        enemyTypes: ['bogshambler', 'sporemother', 'mirecrawler'],
        boss: 'mireMatriarch', gateColor: 0x9ad040,
        light: { sky: 0xa0b890, ground: 0x24281a, sun: 0xd8e0b0, sky_i: 1.25, haze: 0x26301e, exposure: 0.95 },
        motes: { color: 0x9adf70, vel: [0.12, 0.12, -0.06], wobble: 0.6, blink: 0.4, size: 0.18, height: 3 },
      },
      {
        id: 'ruins',
        packs: 192, champions: 9.6, chests: 42, // per million square units of the zone's land
        groundColors: [0x8a7d62, 0x7c7058, 0x948468],
        decor: { dryGrass: 18, rubble: 5, pillar: 1.6, wall: 1.1, rock: 1.2, deadTree: 0.8 },
        enemyTypes: ['sentinel', 'acolyte', 'ruinhound'],
        boss: 'hollowKing', gateColor: 0xffc030,
        light: { sky: 0xffd8b0, ground: 0x3a2a24, sun: 0xffc890, sky_i: 1.4, haze: 0x3a2e28, exposure: 1.0 },
        motes: { color: 0xd8c0a0, vel: [0.6, 0.02, 0.25], wobble: 0.3, size: 0.13, height: 4, share: 0.8, glow: 0.7 },
      },
      {
        id: 'ice',
        packs: 176, champions: 8.6, chests: 38, // per million square units of the zone's land
        groundColors: [0xd8e4ee, 0xc4d6e6, 0xe6eef6],
        decor: { snowMound: 6, snowPine: 4, crystal: 2, iceRock: 1.6 },
        enemyTypes: ['frostTroll', 'iceWisp', 'snowram'],
        boss: 'rimeclaw', gateColor: 0x30d0ff,
        light: { sky: 0xc8e0ff, ground: 0x506070, sun: 0xffffff, sky_i: 1.1, haze: 0x56687e, exposure: 0.95 },
        motes: { color: 0xffffff, vel: [0.35, -0.9, 0.15], wobble: 0.4, size: 0.16, height: 9, share: 1.3, glow: 0.85 },
      },
      {
        id: 'volcano',
        packs: 166, champions: 7.9, chests: 34, // per million square units of the zone's land
        groundColors: [0x463634, 0x523c34, 0x3c302e, 0x5c4034],
        decor: { ash: 8, basalt: 2.2, lavaPool: 1.6, charredTree: 1.8, emberCrystal: 1.2 },
        enemyTypes: ['magmaBrute', 'emberImp', 'cinderhound'],
        boss: 'pyrelord', gateColor: 0xff4050,
        light: { sky: 0xffa880, ground: 0x402018, sun: 0xffb890, sky_i: 1.6, haze: 0x3a1410, exposure: 1.05 },
        motes: { color: 0xff7a30, vel: [0.15, 0.8, 0.1], wobble: 0.5, blink: 0.5, size: 0.17, height: 7, glow: 1.3 },
      },
      {
        id: 'shardwaste',
        packs: 148, champions: 7.1, chests: 30, // per million square units of the zone's land
        groundColors: [0x6a5a7c, 0x5e5070, 0x786888],
        decor: { crystalTuft: 10, shardCrystal: 2, rock: 1, rubble: 3 },
        enemyTypes: ['shardGolem', 'prismWisp', 'glassStalker'],
        boss: 'crystalTyrant', gateColor: 0xd080ff,
        light: { sky: 0xe0c8ff, ground: 0x3a2a48, sun: 0xffe8ff, sky_i: 1.4, haze: 0x30264a, exposure: 1.0 },
        motes: { color: 0xff9ae0, vel: [0.1, 0.15, 0.1], wobble: 0.5, blink: 1, size: 0.16, height: 4 },
      },
      {
        id: 'stormspire',
        packs: 135, champions: 6.5, chests: 27, // per million square units of the zone's land
        groundColors: [0x4a5464, 0x424c5a, 0x56606e],
        decor: { dryGrass: 8, stormRock: 1.5, pylon: 0.7, rubble: 2.5, deadTree: 0.8 },
        enemyTypes: ['stormBrute', 'voltWisp', 'thunderhorn'],
        boss: 'stormcaller', gateColor: 0x50d0ff,
        light: { sky: 0xa8c0e8, ground: 0x1e2430, sun: 0xd8e8ff, sky_i: 1.25, haze: 0x1e2638, exposure: 1.0 },
        motes: { color: 0x9ad8ff, vel: [0.9, 0.05, 0.4], wobble: 0.3, blink: 0.8, size: 0.14, height: 5 },
      },
      {
        id: 'bonefield',
        packs: 125, champions: 6.0, chests: 24, // per million square units of the zone's land
        groundColors: [0x5a5e4e, 0x52564a, 0x64685a],
        decor: { boneShard: 6, ribs: 0.6, skull: 0.5, deadTree: 1.4, ash: 5 },
        enemyTypes: ['boneColossus', 'gravePriest', 'ribHound'],
        boss: 'titanLich', gateColor: 0x80ff90,
        light: { sky: 0xc8d8c0, ground: 0x2a2e24, sun: 0xe8f0d8, sky_i: 1.2, haze: 0x2a2a24, exposure: 1.0 },
        motes: { color: 0xc8c8b0, vel: [0.3, 0.05, 0.2], wobble: 0.4, size: 0.13, height: 4, share: 0.8, glow: 0.6 },
      },
      {
        id: 'voidthrone',
        packs: 116, champions: 5.6, chests: 22, // per million square units of the zone's land
        groundColors: [0x3a3048, 0x42364e, 0x342a40],
        decor: { ash: 6, voidCrystal: 2, voidSpire: 1, basalt: 0.8 },
        enemyTypes: ['voidKnight', 'voidEye', 'nightmare'],
        boss: 'voidSovereign', gateColor: 0xb070ff,
        light: { sky: 0xb8a0ff, ground: 0x1a1028, sun: 0xe0d0ff, sky_i: 1.5, haze: 0x1a0f2c, exposure: 1.05 },
        motes: { color: 0xb070ff, vel: [0.05, 0.35, 0.05], wobble: 0.6, blink: 0.6, size: 0.2, height: 6, glow: 1.2 },
      },
    ],
  },

  // Safe outposts: 4 per zone (north, east, south, west), half way through the
  // ring. Like the camp: no enemies, healing, equipment can be changed. The last
  // one visited is where you come back after dying; you can travel between
  // the ones you have found.
  // Outposts start in enemy hands: a guard pack (one elite + guards) holds
  // each one. Stand in the circle with no enemy inside for captureTime
  // seconds to take it; then its chest opens.
  outposts: {
    radius: 10,
    captureTime: 6,
    guards: 5, // enemies guarding an outpost (the first one is an elite)
    chestItems: 3,
    chestMinRarity: 2, // at least rare
  },

  // Difficulty of a world: chosen when it is made, it cannot be changed later
  // (the settings only show it). Every enemy (bosses too) gets this much health and
  // damage; luck = a little better loot on the harder ones.
  difficulty: {
    levels: {
      easy: { enemyHp: 0.7, enemyDamage: 0.6, luck: 0 },
      normal: { enemyHp: 1, enemyDamage: 1.1, luck: 0 },
      hard: { enemyHp: 1.5, enemyDamage: 1.75, luck: 0.15 },
      extreme: { enemyHp: 2.4, enemyDamage: 2.8, luck: 0.4, early: { until: 10, enemyHp: 1.6, enemyDamage: 1.8 } },
    },
    // early = gentler numbers for enemies below level `until` (rank E): Extreme as a first world was close to
    // unplayable there (play data: 60 deaths per hour in rank E against 3 on Normal); from rank D on it is full force
    default: 'normal', // new worlds
    oldSaves: 'hard', // worlds made before there was a choice
  },

  camera: {
    fov: 38,
    height: 24,
    back: 17,
    followSpeed: 9, // higher = camera sticks closer to the player
  },

  player: {
    radius: 0.6,
    travelSpeed: 0.05, // +5 % walking speed per rank out of a fight (the islands grow with the ranks)
    baseHp: 100,
    baseSpeed: 7.5,
    baseMana: 100,
    manaRegen: 3, // mana per second, everywhere
    campManaRegenPerSec: 25, // extra mana per second inside the camp
    campRegen: 0.15, // share of max health per second inside the camp or an outpost
    respawnDelay: 2.5,
    hurtInvuln: 0.0, // extra invulnerability after being hit
    startWeapon: 'sword',
    charges: {
      max: 3, // the reload time per charge comes from the weapon
    },
    startSkills: ['shadowWave'], // skills known at the start (slot 1, slot 2)
    startUltimate: 'nightfall',
    dodge: {
      distance: 6.5,
      duration: 0.2,
      invuln: 0.38,
      cooldown: 2.5,
    },
    // Shadow Step: out of combat the dodge button also starts a sprint, for
    // walking across the world. A hit, an attack or a skill ends it.
    shadowStep: {
      calm: 3, // seconds without a hit, attack or skill before it can start
      speed: 1.5, // x the normal speed ...
      perAgi: 0.004, // ... + this per Agility point (100 points: x1.9)
      maxBonus: 1, // the Agility part stops at +1 (x2.5 in all)
      maxSpeed: 42, // units per second at most
      idle: 1.5, // ends after standing still this long
    },
    autoAimExtraRange: 3, // quick tap targets enemies up to weapon range + this
  },

  combat: {
    damageVariance: 0.12, // +-12 %
    knockback: 0.9, // units an enemy is pushed per hit
  },

  // ---- levels, ranks and power ---------------------------------------------
  // The rank (grade) comes from the level and every grade is one zone (one island):
  //   F = level 1-24, E = 25-99, D = 100-199, C = 200-349, B = 350-499, A = 500-749, S = 750-999,
  //   divine circles I = 1000-1099, II = 1100-1199, III = 1200-1300.
  // Inside a zone the enemy level rises the deeper one goes into its island.
  levels: {
    // The grades of the System (like the Primal Hunter books): F, E, D, C, B, A, S, then the three divine
    // circles (I, II, III). One grade per island. rankLevels = first level of each.
    rankLevels: [1, 25, 100, 200, 350, 500, 750, 1000, 1100, 1200],
    rankNames: ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'I', 'II', 'III'],
    maxLevel: 1300,
    // the stages of a grade (first level of early, mid, late, peak); F and the divine circles have none.
    // The peak of S is the demigod.
    stages: [null, [25, 50, 75, 95], [100, 130, 160, 190], [200, 250, 300, 340], [350, 400, 450, 490], [500, 600, 700, 740], [750, 850, 950, 990], null, null, null],
    enemyRank: 10, // enemies (health, damage, XP) and their shadows: x10 per rank
    zoneSpread: 0.8, // inside a zone enemies grow up to x10^0.8 (about x6) towards the outer edge
    // Extra health of normal enemies per rank (bosses keep theirs). Gear,
    // stat points and rarity grow faster than x6 per rank, so without this
    // everything died to one hit later on. With it a normal enemy of your
    // level takes about 2-3 hits with good gear from rank A on, about one with
    // perfect gear; early ranks stay quick. Kills give sqrt(this) more XP and
    // shadows deal sqrt(this) more damage, so they keep up.
    enemyHpRank: [1, 1.3, 1.8, 2.6, 3.6, 4.6, 4.4, 5, 4.8, 4.4],
    // XP for a level x this, per rank E ... M: the early ranks take longer, so the class, the Path and the
    // first gear have time to matter (the last ranks keep their pace).
    // (the grades have many more levels than the old ranks: these keep the kills per grade as before)
    xpRank: [0.362, 0.331, 0.339, 0.347, 0.559, 0.283, 0.353, 1.199, 1.407, 1.16],
    // The hunter from levels alone: damage x6 and health x8 per rank. Enemies
    // grow x10, so gear, stat points and the army must close the gap.
    playerRank: 6,
    playerHpRank: 8,
    itemRank: 1.27, // damage / defence of items: x1.27 per rank of the item level
    levelsPerRankAbove: 150, // Abyss items above the last level: one more rank per this many levels
    tierLevel: [0, 0.1, 0.2, 0.4], // extra levels of elites, champions, bosses (share of the zone's levels)
  },

  // ---- experience and stat points -------------------------------------------
  progression: {
    // XP for the next level = xpBase * enemy power at your level * (1 + xpPerLevel * (level - 1)):
    // about 14 kills of enemies at your level early on, about 28 at level 200.
    // Enemies above your level give more, a higher rank gives 10x.
    xpBase: 150,
    xpPerLevel: 0.005,
    // Stats like in the books: every level brings stats of the race (on all five), of the class (on its main
    // stats, classStats) and free points to spend, more in every grade. Only the spent free points are stored.
    // The numbers grow large, so what a point does is measured against the old scale (legacy: the free points
    // a hunter had at the same place before): the effect stays the same, see core/levels.js statUnit.
    pointsPerLevel: [2, 3, 4, 6, 8, 10, 12, 14, 16, 18], // free points per level in grade F ... III
    raceStats: [1, 1, 1, 2, 2, 3, 3, 4, 4, 5], // on each of the five stats per level (small: they come to every stat)
    classStatsPerLevel: [3, 5, 8, 12, 18, 26, 36, 46, 56, 66], // per level, shared by the class's main stats
    rankPoints: [0, 10, 12, 15, 18, 20, 22, 25, 28, 30], // free points for reaching grade E, D, C, B, A, S, I, II, III
    legacy: { rankLevels: [1, 10, 25, 50, 100, 200, 300, 450, 650, 850], maxLevel: 1000, pointsPerLevel: [3, 2, 1, 1, 0.5, 0.5, 1 / 3, 1 / 3, 1 / 3, 1 / 3], rankPoints: [0, 10, 12, 15, 18, 20, 22, 25, 28, 30] },
    // the main stats of the base classes (their children use their base's)
    classStats: {
      warrior: { str: 0.6, vit: 0.4 }, rogue: { agi: 0.5, per: 0.3, str: 0.2 }, mage: { int: 0.6, per: 0.4 },
      cleric: { vit: 0.4, int: 0.4, per: 0.2 }, ranger: { per: 0.5, agi: 0.5 }, necromancer: { int: 0.7, vit: 0.3 },
    },
    armyKillXp: 0.5, // share of the XP you get when one of your shadows lands the kill
    // What one stat point does. The stats decide the play style:
    //   Strength      hard hitting hunter
    //   Agility       fast, quick reloads and dodges
    //   Vitality      tough, regenerates health
    //   Intelligence  lots of mana; Necromancer: big army, better chance to raise shadows; Mage: shorter skill cooldowns
    //   Perception    critical hits and loot
    stats: {
      str: { damage: 0.03 }, // +3 % damage per point (adds up: 100 points = x4)
      agi: { speed: 0.008, reload: 0.015, dodge: 0.01 }, // +0.8 % speed, 1.5 % faster reload, 1 % shorter dodge cooldown
      vit: { hp: 0.04, regen: 0.0005 }, // +4 % health per point (adds up), regenerates 0.05 % of max health per second
      // Intelligence: mana for everyone, and one bonus of the class line (game.intRole):
      //   army: +1 army slot per 2 points and +0.4 % arise chance; mage: skill cooldowns +0.4 % quicker;
      //   warrior: +0.6 % Rage gained; rogue: Combo Points last +0.03 s longer; cleric: +0.6 % Faith gained;
      //   ranger: the companion +0.6 % damage and health; no class yet: only mana
      int: { mana: 8, manaRegen: 0.2, slots: 0.5, arise: 0.004, mageCooldown: 0.004, rageGain: 0.006, comboTime: 0.03, faithGain: 0.006, companion: 0.006 },
      per: { crit: 0.008, critDamage: 0.015, drop: 0.02, armyRange: 0.25 }, // +0.8 % crit, +1.5 % crit damage, +2 % drops, +0.25 army hunt range
    },
    baseCrit: 0.05,
    critMax: 0.6, // crit chance never goes above 60 %
    critDamage: 1.8,
    // Perception's luck (better rarities) counts only up to this; its extra
    // drop chance keeps growing
    perLuckCap: 1,
    // Enemies above your level give more XP, but less than their power: one
    // rank above (x10 power) gives x10^xpAbove = about x4 XP.
    xpAbove: 0.6,
    defenseK: 90, // damage taken = K / (K + defence); K grows with the zone level like armour does
    ultCharge: { perHit: 3, max: 100 }, // every enemy hit charges the ultimate
    dismissXpShare: 0.5, // share of a dismissed shadow's XP that goes to the player
  },

  // cooldown = minimum time between two attacks, reload = seconds per charge.
  // Every weapon deals about the same damage per second on one enemy
  // (damage / reload = 16-21); what differs is how you fight with it:
  //   daggers   very fast: most hits, so the ultimate charges quickest
  //   sword     wide slash, the all-rounder
  //   spear     long thrust through every enemy in a line
  //   hammer    slow, heavy slam in front of you that stuns
  //   scythe    full circle: weakest on one enemy, best in a crowd
  //   bow       longest range, highest single hit, only the first enemy
  //   staff     ranged area blast after a short delay
  //   grimoire  bolt that finds its target and jumps to enemies nearby
  weapons: {
    // group: melee / ranged / magic: the main class gets mostly the weapons of its group (items.js)
    daggers: { group: 'melee', shape: 'arc', damage: 10, range: 3.2, arcDeg: 80, cooldown: 0.12, reload: 0.6 },
    sword: { group: 'melee', shape: 'arc', damage: 22, range: 4.6, arcDeg: 110, cooldown: 0.3, reload: 1.3 },
    spear: { group: 'melee', shape: 'thrust', damage: 23, range: 7.5, width: 1.5, cooldown: 0.3, reload: 1.25 },
    hammer: { group: 'melee', shape: 'slam', damage: 38, range: 3, radius: 3.3, stun: 0.5, cooldown: 0.55, reload: 2.2 },
    scythe: { group: 'melee', shape: 'circle', damage: 19, range: 4.4, cooldown: 0.4, reload: 1.5 },
    bow: { group: 'ranged', shape: 'line', damage: 31, range: 17, width: 0.7, speed: 40, cooldown: 0.35, reload: 1.5 },
    // crossbow: the hardest and slowest shot, the longest range; javelin: thrown, short range, quick
    crossbow: { group: 'ranged', shape: 'line', damage: 46, range: 19, width: 0.6, speed: 46, cooldown: 0.5, reload: 2.2 },
    javelin: { group: 'ranged', shape: 'line', damage: 24, range: 12, width: 1.1, speed: 30, cooldown: 0.3, reload: 1.15 },
    staff: { group: 'magic', shape: 'blast', damage: 26, range: 11, radius: 3, delay: 0.35, cooldown: 0.4, reload: 1.7 },
    // jumps: how often the bolt jumps on, each time with jumpDamage of the hit before
    // wand: quick bolts; orb: a pulse of power around you
    wand: { group: 'magic', shape: 'line', damage: 12, range: 13, width: 0.6, speed: 50, cooldown: 0.18, reload: 0.7 },
    orb: { group: 'magic', shape: 'circle', damage: 18, range: 5, cooldown: 0.35, reload: 1.2 },
    grimoire: { group: 'magic', shape: 'chain', damage: 19, range: 12, coneDeg: 50, jumps: 3, jumpRange: 6.5, jumpDamage: 0.7, cooldown: 0.35, reload: 1.3 },
  },

  // ---- items ----------------------------------------------------------------
  items: {
    // Seven rarities: common, uncommon, rare, epic, legendary, mythic, exotic.
    // Which ones drop depends on the rank of the item level: early ranks give
    // mostly common and uncommon items, legendary items start in rank D,
    // mythic ones in rank B, exotic ones in rank SSS. A 0 means: not in this rank.
    rarityWeights: [
      [62, 30, 8, 0, 0, 0, 0], // E (rare is the best: epic starts in D)
      [42, 34, 17, 6, 1, 0, 0], // D
      [30, 32, 23, 11, 4, 0, 0], // C
      [20, 27, 26, 17, 8, 2, 0], // B
      [12, 21, 27, 22, 13, 5, 0], // A
      [7, 15, 24, 27, 18, 9, 0], // S
      [5, 12, 22, 28, 21, 12, 0], // SS
      [4, 10, 20, 28, 23, 13, 2], // SSS
      [3, 8, 18, 27, 25, 15, 4], // L
      [2, 6, 15, 26, 27, 18, 6], // M
    ],
    // luck (elites, chests, gates, Perception) multiplies the weight of
    // rarity r by (1 + luck) ^ (r * luckStep)
    luckStep: 0.4,
    // The best rarity a rank can drop is rarer than its weight says, except
    // from gate bosses: you work towards it over the whole rank.
    topChance: 0.1,
    bossTopChance: 0.7,
    // Rarity counts more than the item level: a rarer item is nearly always
    // better than a more common one from the next zone.
    // index 7 = unique: never rolled by chance, only from the Abyss (see abyss.unique)
    rarityStat: [1, 1.2, 1.5, 2, 2.7, 3.6, 4.8, 6.5], // stat factor per rarity
    upgradeBonus: 0.1, // +10 % stats per upgrade
    maxUpgrade: 5,
    upgradeCost: [2, 3, 5, 8, 14, 24, 40, 70], // essence per rarity, times (upgrade + 1) ...
    upgradeLevel: 60, upgradeExp: 1.3, // ... times (1 + (item level / upgradeLevel) ^ upgradeExp): late items cost a lot
    dismantle: [1, 2, 4, 8, 18, 40, 90, 250], // essence per rarity
    inventorySize: 80,
    armor: { helmet: { defense: 5 }, chest: { defense: 9 }, gloves: { defense: 4 }, boots: { defense: 4 } },
    // one bonus per armour piece: value x (1 + bonusRarity x rarity), so a
    // legendary piece has x2.6, a mythic one x3
    bonuses: { hp: 0.05, speed: 0.025, mana: 0.06, crit: 0.02, reload: 0.04, skillDamage: 0.04, ultCharge: 0.05 }, // all as shares (0.05 = +5 %)
    bonusRarity: 0.4,
    // Six sets, one per class. 2 and 4 pieces of a set give its bonuses. The drops lean towards
    // the set of your class (setPick; classSet says which; a hybrid uses the set of its base).
    //   stalker      Rogue: crits and raw damage
    //   bulwark      Warrior: health and less damage taken
    //   gravecaller  Necromancer: a bigger, stronger army
    //   tempest      Ranger: faster reload, speed and a fourth attack charge
    //   arcanist     Mage: mana, stronger skills, shorter cooldowns
    //   bloodreaver  Cleric: kills and hits heal you, stronger skills
    // hitHeal / killHeal are shares of max health per hit / per kill.
    sets: {
      stalker: { 2: { crit: 0.08 }, 4: { damage: 0.2 } },
      bulwark: { 2: { hp: 0.15 }, 4: { damageTaken: -0.15 } },
      gravecaller: { 2: { armyDamage: 0.15 }, 4: { armyHp: 0.25, armySlots: 2 } },
      tempest: { 2: { reload: 0.12 }, 4: { speed: 0.08, charges: 1 } },
      arcanist: { 2: { mana: 0.3 }, 4: { skillDamage: 0.3, cooldown: 0.2 } },
      bloodreaver: { 2: { killHeal: 0.04 }, 4: { skillDamage: 0.2, hitHeal: 0.004 } },
    },
    classSet: { necromancer: 'gravecaller', warrior: 'bulwark', mage: 'arcanist', rogue: 'stalker', ranger: 'tempest', cleric: 'bloodreaver' },
    setPick: 0.6, // chance that an armour drop is of the set of your class
  },

  // ---- after the last level --------------------------------------------------
  // XP beyond level 1000 fills mastery levels; each gives a mastery point.
  // XP for the next mastery level = XP of the last level x (1 + growth x mastery level).
  mastery: {
    growth: 0.04,
    // what one point gives (no limit; crit stays under progression.critMax)
    perPoint: { damage: 0.01, hp: 0.01, armyDamage: 0.01, armyHp: 0.01, loot: 0.01, crit: 0.005 },
  },

  // The Abyss: an endless gate in the camp, open from the last level on.
  // Every floor has waves of enemies from all zones, every bossEvery-th
  // floor a boss of a zone. Floor 1 = enemies of the last level; every floor
  // makes them floorPower times stronger. Clearing a boss floor makes the
  // next floor a start point for later runs.
  abyss: {
    unlockLevel: 1000,
    pos: { x: 11.5, z: 11.5 }, // the portal in the camp
    pool: 24, // enemy slots kept for the Abyss (waves and boss helpers)
    floorPower: 1.07,
    bossEvery: 5,
    waves: 2,
    waveSize: [8, 18], // enemies per wave on floor 1; +1 every third floor up to the second number
    eliteChance: 0.15,
    bossHp: 0.6, // abyss bosses: boss.hp x this (they come often)
    dropChance: 0.12, // per normal enemy (elites x3)
    clearItems: 1, // items for every cleared floor
    bossItems: 3, // items of a boss
    itemLevelPerFloor: 5, // abyss items have level 1000 + floor x this
    luckPerFloor: 0.03,
    essencePerFloor: 30,
    // Unique items drop only here: one chance per cleared floor (chance on a
    // normal floor, bossChance on a boss floor), a little more on deep floors
    // and with modifiers, never above max / bossMax.
    unique: { chance: 0.002, bossChance: 0.01, perFloor: 0.04, perModifier: 0.25, max: 0.03, bossMax: 0.06 },
  },

  // Gate modifiers: up to max at a time, chosen before entering a gate or the
  // Abyss. Every modifier gives luck (better loot) and more XP.
  modifiers: {
    minRank: 4, // only from rank A on (normal gates; the Abyss is later anyway)
    max: 3,
    luck: 0.25,
    xp: 0.25,
    list: {
      explode: { radius: 3, delay: 0.7, damage: 1.2 }, // enemies explode when they die
      noHeal: {}, // no healing at all
      timeLimit: { gate: 150, perStage: 50, floor: 90 }, // seconds for a gate (+ per stage) / for an Abyss floor
      swift: { speed: 1.3 }, // faster enemies
      weakArmy: { damage: 0.5 }, // your shadows deal half damage
      elites: { chance: 0.45 }, // many more elites (gate helpers are all elites)
      tough: { hp: 1.5 }, // enemies have more health
      manaCurse: { cost: 2 }, // skills cost twice the mana
      brutal: { damage: 1.35 }, // enemies hit 35 % harder
      glass: { taken: 1.5 }, // you take 50 % more damage
    },
  },

  // Gate Contracts (unlocked by the Delver core): gate modifiers from the first rank on, extra
  // modifiers at a time (gates only, not the Abyss), a loot bonus of luck times what a modifier
  // gives, and seals Soul Seals per modifier when a gate is cleared (rounded down).
  contracts: { extra: 2, luck: 1.5, seals: 0.5 },

  // Unique items: one fixed special effect each. A weapon gets one of the
  // weapon effects, a piece of armour the effect of its slot.
  uniques: {
    // Attune (in the camp): a unique item is raised to the item level of the
    // deepest Abyss floor cleared. Essence: this x the sum of the floors gained
    // (from floor 40 to 45: 3 x (41 + ... + 45) = 645). Upgrades are kept.
    attune: 3,
    weapon: {
      echo: { every: 5, power: 1.5, range: 9, arcDeg: 80 }, // every 5th attack also sends a shadow wave (x skill damage)
      storm: { chance: 0.25, jumps: 2, damage: 0.4, range: 6 }, // a hit may zap 2 enemies nearby for 40 %
      reaper: { heal: 0.03 }, // kills heal 3 % and give an attack charge back
      execute: { below: 0.3, damage: 0.8 }, // +80 % damage on enemies below 30 % health
      sunder: { damage: 0.6 }, // +60 % damage on elites and bosses
      leech: { heal: 0.002 }, // every hit heals 0.2 % of the maximum health
    },
    armor: {
      helmet: {
        insight: { critDamage: 0.5 }, // +50 % crit damage
        focus: { manaRegen: 0.5, cooldown: 0.1 }, // +50 % mana regeneration, skills 10 % faster
      },
      chest: {
        bastion: { shield: 0.15, time: 4, cooldown: 8 }, // when hit: a shield of 15 % max health
        titan: { hp: 0.3 }, // +30 % maximum health
      },
      gloves: {
        frenzy: { perHit: 0.03, max: 0.3, time: 4 }, // every hit: 3 % faster reload for 4 s (up to 30 %)
        precision: { crit: 0.12 }, // +12 % critical chance
      },
      boots: {
        voidstep: { power: 3, radius: 3.5, delay: 0.4 }, // dodging leaves an explosion behind (x skill damage)
        windrunner: { speed: 0.2 }, // +20 % movement speed
      },
    },
  },

  loot: {
    dropChance: [0.035, 0.6, 1, 1], // normal enemy, elite, champion, boss
    weights: { weapon: 30, armor: 50, skill: 10 },
    // how many skills (with the ultimates) a hunter can have found by the end of each rank E ... M: from then on
    // the drops are gear only until the next rank, so the skills come over the whole game, not in the first hour
    skillCap: [4, 6, 8, 10, 12, 14, 16, 18, 99, 99],
    pickupRange: 1.8,
    chest: { items: [1, 2], respawn: 240, openRange: 2.4 }, // count per zone: see zones
  },

  // ---- skills ---------------------------------------------------------------
  // power = damage as a multiple of the skill base. The skill base is the
  // damage of a weapon with skillBase damage and the level, rarity and
  // upgrades of the equipped weapon, so skills are equally strong with every
  // weapon type. aim: arc | line | point | self
  skillBase: 22,
  skills: {
    // damage
    shadowWave: { mana: 20, cooldown: 6, aim: 'arc', range: 9, arcDeg: 70, power: 2.4 },
    nightLance: { mana: 18, cooldown: 6, aim: 'line', range: 18, width: 1.4, power: 2.6 },
    daggerRain: { mana: 25, cooldown: 9, aim: 'point', range: 11, radius: 4, power: 0.7, ticks: 5, interval: 0.3 },
    bladeDance: { mana: 20, cooldown: 8, aim: 'self', radius: 4.5, power: 0.8, ticks: 4, interval: 0.25 },
    // one enemy only: jumps to the enemy nearest to the target point
    phantomStrike: { mana: 22, cooldown: 7, aim: 'point', range: 10, radius: 4, power: 4 },
    // movement and control
    shadowStep: { mana: 15, cooldown: 5, aim: 'point', range: 10, radius: 3, power: 1.2 },
    rulersGrasp: { mana: 25, cooldown: 10, aim: 'point', range: 11, radius: 6, power: 0.8, stun: 1.4 },
    blackFrost: { mana: 25, cooldown: 12, aim: 'self', radius: 7, power: 1, stun: 2.2 },
    // marked enemies take more damage from you and your shadows
    huntersMark: { mana: 20, cooldown: 16, aim: 'point', range: 12, radius: 5, vuln: 0.25, duration: 8 },
    // survival
    umbralShield: { mana: 20, cooldown: 14, aim: 'self', radius: 2, shield: 0.4, duration: 6 },
    lifeLeech: { mana: 20, cooldown: 8, aim: 'arc', range: 6, arcDeg: 120, power: 1.5, heal: 0.5 },
    darkMend: { for: ['necromancer'], mana: 30, cooldown: 16, aim: 'self', radius: 12, healSelf: 0.22, healArmy: 0.35 },
    // buffs
    warCry: { for: ['necromancer'], mana: 30, cooldown: 20, aim: 'self', radius: 12, armyDamage: 0.4, duration: 8 },
    bloodRage: { mana: 25, cooldown: 18, aim: 'self', radius: 3, damage: 0.3, speed: 0.15, duration: 7 },
    // Warrior (for = the classes that can use it; rage = Rage it gives; guard = damage taken less while duration runs)
    shieldBash: { for: ['warrior'], mana: 14, cooldown: 6, aim: 'arc', range: 5, arcDeg: 100, power: 1.8, stun: 1.2, rage: 12 },
    cleave: { for: ['warrior'], mana: 18, cooldown: 5, aim: 'arc', range: 6.5, arcDeg: 170, power: 2.3 },
    groundSlam: { for: ['warrior'], mana: 22, cooldown: 9, aim: 'self', radius: 5.5, power: 2, stun: 1.6 },
    shieldRush: { for: ['warrior'], mana: 20, cooldown: 8, aim: 'point', range: 11, radius: 2.5, width: 2.4, power: 2.2 },
    challengingRoar: { for: ['warrior'], mana: 25, cooldown: 14, aim: 'self', radius: 9, power: 0.6, guard: 0.3, duration: 6, rage: 25 },
    ironWill: { for: ['warrior'], mana: 22, cooldown: 16, aim: 'self', radius: 2, shield: 0.3, guard: 0.35, healSelf: 0.15, duration: 6 },
    // Mage (arcane = Arcane Charges it gives; jumps / jumpRange = a bolt that leaps from enemy to enemy)
    arcaneBolt: { for: ['mage'], mana: 10, cooldown: 3, aim: 'line', range: 16, width: 1.2, power: 2 },
    fireball: { for: ['mage'], mana: 22, cooldown: 7, aim: 'point', range: 12, radius: 4, power: 3.4 },
    frostNova: { for: ['mage'], mana: 20, cooldown: 11, aim: 'self', radius: 6.5, power: 1.2, stun: 1.8 },
    chainLightning: { for: ['mage'], mana: 24, cooldown: 8, aim: 'point', range: 11, radius: 4, power: 1.6, jumps: 5, jumpRange: 6 },
    meteor: { for: ['mage'], mana: 35, cooldown: 14, aim: 'point', range: 12, radius: 5, power: 6, stun: 0.8 },
    arcaneSurge: { for: ['mage'], mana: 0, cooldown: 24, aim: 'self', radius: 3, duration: 6, arcane: 3 }, // for duration your skills cost no mana
    // Cleric (faith = Faith it gives; healSelf = share of your health healed; a skill with ticks and healSelf heals over duration)
    smite: { for: ['cleric'], mana: 12, cooldown: 3.5, aim: 'point', range: 11, radius: 3, power: 2.6, healSelf: 0.02 },
    holyNova: { for: ['cleric'], mana: 22, cooldown: 9, aim: 'self', radius: 6, power: 1.8, healSelf: 0.06 },
    consecration: { for: ['cleric'], mana: 26, cooldown: 12, aim: 'self', radius: 5, power: 0.7, ticks: 6, interval: 0.8, healSelf: 0.1, duration: 5, faith: 10 },
    mend: { for: ['cleric'], mana: 25, cooldown: 12, aim: 'self', radius: 3, healSelf: 0.2, faith: 12 },
    divineShield: { for: ['cleric'], mana: 24, cooldown: 15, aim: 'self', radius: 2, shield: 0.4, guard: 0.2, duration: 6 },
    judgement: { for: ['cleric'], mana: 30, cooldown: 11, aim: 'point', range: 11, radius: 3.5, power: 4.2, stun: 0.8 },
    // Rogue (combo = Combo Points it gives; finisher = spends all Combo Points for more damage)
    backstab: { for: ['rogue'], mana: 12, cooldown: 4, aim: 'arc', range: 3.5, arcDeg: 80, power: 2.8, combo: 2 },
    fanOfKnives: { for: ['rogue'], mana: 18, cooldown: 7, aim: 'self', radius: 7, power: 1.6, combo: 1 },
    eviscerate: { for: ['rogue'], mana: 20, cooldown: 6, aim: 'point', range: 7, radius: 3.5, power: 3.5, finisher: true },
    rupture: { for: ['rogue'], mana: 24, cooldown: 10, aim: 'point', range: 8, radius: 4, power: 0.9, ticks: 5, interval: 0.4, finisher: true },
    smokeBomb: { for: ['rogue'], mana: 22, cooldown: 14, aim: 'self', radius: 5, stun: 1.6, duration: 4 }, // duration = how long your next hit is an Ambush
    evasion: { for: ['rogue'], mana: 18, cooldown: 16, aim: 'self', radius: 2, duration: 2.5 }, // untouchable for duration, then an Ambush
    // Ranger (trap = it is laid on the ground and goes off when an enemy comes near; the army skills work on the companion)
    piercingShot: { for: ['ranger'], mana: 10, cooldown: 3, aim: 'line', range: 20, width: 1, power: 2.4 },
    multiShot: { for: ['ranger'], mana: 18, cooldown: 6, aim: 'arc', range: 11, arcDeg: 70, power: 2 },
    bearTrap: { for: ['ranger'], mana: 16, cooldown: 8, aim: 'point', range: 9, radius: 2.5, power: 2.6, stun: 2.5, trap: true },
    explosiveTrap: { for: ['ranger'], mana: 22, cooldown: 12, aim: 'point', range: 9, radius: 4.5, power: 5, trap: true },
    huntersFocus: { for: ['ranger'], mana: 20, cooldown: 18, aim: 'self', radius: 2, damage: 0.25, duration: 8 },
    beastCommand: { for: ['ranger'], mana: 25, cooldown: 20, aim: 'self', radius: 10, armyDamage: 0.6, healArmy: 0.4, duration: 8 }, // for your companion
    // Evolution classes: these run on the behaviour blocks of combat/abilities.js (behaviors, in order).
    // unlockRank = the rank index from which the skill can drop.
    // Berserker (rageOnHit = Rage when at least one enemy is hit; momentumBonus = more damage per Momentum stack)
    frenzyCleave: { for: ['berserker'], unlockRank: 2, mana: 18, cooldown: 6, aim: 'arc', range: 6, arcDeg: 150, power: 2.3, rageOnHit: 18, momentumBonus: 0.08, melee: true, color: 0xff4a3a, behaviors: ['arcHit', 'rageOnHit'] },
    recklessCharge: { for: ['berserker'], unlockRank: 2, mana: 20, cooldown: 9, aim: 'point', range: 11, width: 2.4, radius: 3.5, power: 1.6, endPower: 1.2, rageOnHit: 12, eliteStun: 0.6, melee: true, color: 0xff4a3a, behaviors: ['dashStrike', 'rageOnHit'] },
    // Stormcaller (lightning = Storm Overload makes it jump; jumps / jumpRange = its own jumps)
    thunderLance: { for: ['stormcaller'], unlockRank: 2, mana: 16, cooldown: 5, aim: 'line', range: 16, width: 1.2, power: 2.8, jumps: 0, jumpRange: 6, lightning: true, color: 0xfff07a, behaviors: ['lineHit', 'chainHit'] },
    stormfield: { for: ['stormcaller'], unlockRank: 2, mana: 26, cooldown: 12, aim: 'point', range: 12, radius: 4.5, power: 0.55, ticks: 8, interval: 0.5, stun: 0.25, single: true, color: 0xfff07a, behaviors: ['areaTicks'] },
    // Beastmaster (companionDamage = more damage of the companion on marked enemies; bondCost = Bond spent, more effect at full Bond)
    preyMark: { for: ['beastmaster'], unlockRank: 2, mana: 16, cooldown: 10, aim: 'point', range: 13, radius: 3, duration: 8, companionDamage: 0.4, color: 0xff8a3a, behaviors: ['mark', 'companionBuff'] },
    packAssault: { for: ['beastmaster'], unlockRank: 2, mana: 20, cooldown: 14, aim: 'self', radius: 10, armyDamage: 0.5, healArmy: 0.5, duration: 6, bondCost: 30, fullBond: 1.8, color: 0xff8a3a, behaviors: ['companionCommand'] },
    // Sentinel (aegisShield = the shield and guard make Aegis; healPerHit / healCap = healing per enemy hit; aegisCost = Aegis it can spend)
    aegisOath: { for: ['sentinel'], unlockRank: 2, mana: 20, cooldown: 14, aim: 'self', radius: 3, shield: 0.3, guard: 0.25, duration: 6, aegisShield: true, highAegis: 0.25, color: 0xffd86a, behaviors: ['shield', 'guard'] },
    radiantSweep: { for: ['sentinel'], unlockRank: 2, mana: 18, cooldown: 6, aim: 'arc', range: 6, arcDeg: 160, power: 2, healPerHit: 0.015, healCap: 0.08, aegisCost: 25, aegisGuard: 0.2, melee: true, color: 0xffd86a, behaviors: ['arcHit', 'healOnHit'] },
  },

  // The ultimate charges with every enemy hit. While an ultimate with a
  // duration is active, hits do not charge the next one.
  ultimates: {
    nightfall: { aim: 'self', radius: 10, power: 9, stun: 2 },
    legionsCall: { for: ['necromancer'], aim: 'self', radius: 12, armyDamage: 0.6, duration: 12 }, // also revives every fallen shadow
    eclipse: { aim: 'self', radius: 3, duration: 5, damage: 0.2 }, // +20 % damage, attacks cost no charges
    voidStorm: { aim: 'point', range: 10, radius: 6.5, power: 1, ticks: 12, interval: 0.5 },
    umbralAegis: { aim: 'self', radius: 6, healSelf: 0.4, shield: 0.8, duration: 10, stun: 1.5 },
    oblivionRay: { aim: 'line', range: 24, width: 3, power: 16 },
    earthshatter: { for: ['warrior'], aim: 'self', radius: 12, power: 10, stun: 2.5 },
    unbreakable: { for: ['warrior'], aim: 'self', radius: 5, duration: 10, guard: 0.5, damage: 0.3, healSelf: 0.3 }, // damage = the bonus of Blood Rage
    cataclysm: { for: ['mage'], aim: 'point', range: 12, radius: 8, power: 14, stun: 2 },
    timeStop: { for: ['mage'], aim: 'self', radius: 14, stun: 4.5, duration: 5 }, // everything close is frozen; your skills cost no mana meanwhile
    divineIntervention: { for: ['cleric'], aim: 'self', radius: 8, power: 6, healSelf: 0.6, shield: 0.5, duration: 8, stun: 1.5, faith: 40 },
    sunburst: { for: ['cleric'], aim: 'line', range: 22, width: 4, power: 14, healSelf: 0.25 },
    deathBlossom: { for: ['rogue'], aim: 'self', radius: 9, power: 1.5, ticks: 10, interval: 0.2 },
    assassinate: { for: ['rogue'], aim: 'point', range: 10, radius: 4, power: 20, finisher: true },
    arrowStorm: { for: ['ranger'], aim: 'point', range: 12, radius: 7, power: 1.1, ticks: 14, interval: 0.4 },
    primalFury: { for: ['ranger'], aim: 'self', radius: 12, armyDamage: 1, damage: 0.3, duration: 12 }, // you and your companion
    // Evolution classes (combat/abilities.js)
    bloodstorm: { for: ['berserker'], unlockRank: 2, aim: 'self', radius: 7, power: 1.8, ticks: 6, interval: 0.3, rageBonus: 0.5, melee: true, color: 0xff3040, behaviors: ['whirl'] }, // up to +50 % at full Rage
    tempestAscension: { for: ['stormcaller'], unlockRank: 2, aim: 'point', range: 12, radius: 8, power: 3, ticks: 4, interval: 0.6, stun: 0.5, jumps: 3, jumpRange: 7, lightning: true, color: 0xfff07a, behaviors: ['areaTicks', 'chainHit'] },
    primalApex: { for: ['beastmaster'], unlockRank: 2, aim: 'self', radius: 10, armyDamage: 1, armyGuard: 0.5, damage: 0.15, duration: 12, color: 0xff8a3a, behaviors: ['companionApex', 'damageBuff'] }, // armyGuard = less damage taken by the companion
    lastBastion: { for: ['sentinel'], unlockRank: 2, aim: 'self', radius: 8, power: 3, stun: 1.5, shield: 0.6, guard: 0.45, duration: 8, aegisShield: true, aegisCost: 50, color: 0xffd86a, behaviors: ['selfNova', 'shield', 'guard'] }, // spent Aegis makes the shield up to 50 % bigger
  },

  // behavior: melee (bites up close), ranged (keeps distance and shoots),
  // charger (telegraphs, then rams in a straight line). trait: an extra
  // behaviour on top (see traits), one new one in every zone after the first. shadowRole decides what
  // the enemy becomes when it rises as a shadow. Stats are for the meadow and
  // are multiplied by the zone values (hp, dmg, xp) and the tier values.
  enemies: {
    packSize: [3, 6],
    packSpacing: 22, // minimum distance between two pack centres
    roamRadius: 5,
    leash: 38, // enemies give up when this far from their pack centre
    targetRange: 16, // enemies look for shadows to attack within this distance
    eliteChance: 0.14, // chance that a pack is led by an elite
    // normal, elite, champion, boss
    tiers: [
      { hp: 1, dmg: 1, scale: 1, xp: 1 },
      { hp: 4, dmg: 1.5, scale: 1.3, xp: 5 },
      { hp: 10, dmg: 2, scale: 1.6, xp: 14 },
      { hp: 1, dmg: 1, scale: 1, xp: 1 }, // bosses: their own base stats
    ],
    types: {
      // ---- meadow
      gloomfang: { behavior: 'melee', shadowRole: 'melee', xp: 10, hp: 46, damage: 6, speed: 5.4, radius: 0.75, scale: 1, aggroRange: 11, attackRange: 1.9, attackWindup: 0.45, attackCooldown: 1.3 },
      thornspitter: { behavior: 'ranged', shadowRole: 'ranged', xp: 10, hp: 32, damage: 5, speed: 3.4, radius: 0.7, scale: 1, aggroRange: 13, attackRange: 10, attackWindup: 0.6, attackCooldown: 2.2, shotSpeed: 14, shotColor: 0x9ad040 },
      tuskboar: { behavior: 'charger', shadowRole: 'melee', xp: 12, hp: 60, damage: 9, speed: 4.2, radius: 0.85, scale: 1, aggroRange: 12, attackRange: 1.9, attackWindup: 0.75, attackCooldown: 3.2, chargeRange: 12, chargeSpeed: 20, chargeTime: 0.65 },
      // ---- forest
      mossback: { trait: 'shield', behavior: 'melee', shadowRole: 'tank', xp: 12, hp: 70, damage: 8, speed: 4.4, radius: 0.95, scale: 1.1, aggroRange: 11, attackRange: 2.1, attackWindup: 0.55, attackCooldown: 1.6 },
      hollowArcher: { behavior: 'ranged', shadowRole: 'ranged', xp: 11, hp: 36, damage: 7, speed: 4, radius: 0.6, scale: 1, aggroRange: 15, attackRange: 13, attackWindup: 0.55, attackCooldown: 2, shotSpeed: 20, shotColor: 0xd8f0a0 },
      antlerstag: { behavior: 'charger', shadowRole: 'melee', xp: 12, hp: 52, damage: 10, speed: 5, radius: 0.85, scale: 1.05, aggroRange: 13, attackRange: 2, attackWindup: 0.7, attackCooldown: 3, chargeRange: 13, chargeSpeed: 22, chargeTime: 0.6 },
      // ---- swamp
      bogshambler: { behavior: 'melee', shadowRole: 'tank', xp: 12, hp: 80, damage: 8, speed: 3.6, radius: 0.95, scale: 1.1, aggroRange: 10, attackRange: 2.1, attackWindup: 0.6, attackCooldown: 1.7 },
      sporemother: { trait: 'healer', behavior: 'ranged', shadowRole: 'healer', xp: 12, hp: 40, damage: 6, speed: 3, radius: 0.8, scale: 1, aggroRange: 13, attackRange: 11, attackWindup: 0.7, attackCooldown: 2.4, shotSpeed: 12, shotColor: 0xd070ff },
      mirecrawler: { behavior: 'charger', shadowRole: 'melee', xp: 12, hp: 50, damage: 9, speed: 4.6, radius: 0.8, scale: 1, aggroRange: 12, attackRange: 1.9, attackWindup: 0.65, attackCooldown: 2.8, chargeRange: 11, chargeSpeed: 21, chargeTime: 0.6 },
      // ---- ruins
      sentinel: { behavior: 'melee', shadowRole: 'tank', xp: 13, hp: 85, damage: 9, speed: 3.8, radius: 0.9, scale: 1.1, aggroRange: 10, attackRange: 2.2, attackWindup: 0.6, attackCooldown: 1.7 },
      acolyte: { trait: 'rally', behavior: 'ranged', shadowRole: 'healer', xp: 12, hp: 38, damage: 7, speed: 4, radius: 0.6, scale: 1, aggroRange: 14, attackRange: 12, attackWindup: 0.6, attackCooldown: 2.1, shotSpeed: 15, shotColor: 0xffc030 },
      ruinhound: { behavior: 'charger', shadowRole: 'melee', xp: 12, hp: 50, damage: 10, speed: 5.4, radius: 0.8, scale: 1, aggroRange: 13, attackRange: 1.9, attackWindup: 0.6, attackCooldown: 2.8, chargeRange: 13, chargeSpeed: 24, chargeTime: 0.55 },
      // ---- ice
      frostTroll: { behavior: 'melee', shadowRole: 'tank', xp: 14, hp: 90, damage: 10, speed: 3.8, radius: 1, scale: 1.15, aggroRange: 10, attackRange: 2.3, attackWindup: 0.65, attackCooldown: 1.8 },
      iceWisp: { trait: 'chill', behavior: 'ranged', shadowRole: 'ranged', xp: 12, hp: 34, damage: 8, speed: 4.6, radius: 0.6, scale: 1, aggroRange: 15, attackRange: 13, attackWindup: 0.5, attackCooldown: 1.9, shotSpeed: 18, shotColor: 0x80e0ff },
      snowram: { behavior: 'charger', shadowRole: 'melee', xp: 13, hp: 58, damage: 11, speed: 4.8, radius: 0.85, scale: 1.05, aggroRange: 13, attackRange: 2, attackWindup: 0.7, attackCooldown: 3, chargeRange: 13, chargeSpeed: 23, chargeTime: 0.6 },
      // ---- volcano
      magmaBrute: { behavior: 'melee', shadowRole: 'tank', xp: 15, hp: 95, damage: 11, speed: 3.9, radius: 1, scale: 1.15, aggroRange: 10, attackRange: 2.3, attackWindup: 0.6, attackCooldown: 1.7 },
      emberImp: { behavior: 'ranged', shadowRole: 'ranged', xp: 13, hp: 36, damage: 8, speed: 5, radius: 0.55, scale: 1, aggroRange: 15, attackRange: 12, attackWindup: 0.45, attackCooldown: 1.7, shotSpeed: 19, shotColor: 0xff7020 },
      cinderhound: { trait: 'volatile', behavior: 'charger', shadowRole: 'melee', xp: 13, hp: 52, damage: 12, speed: 5.6, radius: 0.8, scale: 1, aggroRange: 14, attackRange: 1.9, attackWindup: 0.55, attackCooldown: 2.6, chargeRange: 14, chargeSpeed: 25, chargeTime: 0.55 },
      // ---- shattered expanse (SS)
      shardGolem: { trait: 'split', behavior: 'melee', shadowRole: 'tank', xp: 15, hp: 100, damage: 11, speed: 3.8, radius: 1, scale: 1.15, aggroRange: 10, attackRange: 2.3, attackWindup: 0.6, attackCooldown: 1.7 },
      prismWisp: { behavior: 'ranged', shadowRole: 'ranged', xp: 14, hp: 38, damage: 9, speed: 4.6, radius: 0.6, scale: 1, aggroRange: 15, attackRange: 13, attackWindup: 0.5, attackCooldown: 1.8, shotSpeed: 20, shotColor: 0xd080ff },
      glassStalker: { behavior: 'charger', shadowRole: 'melee', xp: 14, hp: 55, damage: 12, speed: 5.6, radius: 0.8, scale: 1.05, aggroRange: 14, attackRange: 1.9, attackWindup: 0.55, attackCooldown: 2.6, chargeRange: 14, chargeSpeed: 26, chargeTime: 0.55 },
      // ---- stormspire highlands (SSS)
      stormBrute: { behavior: 'melee', shadowRole: 'tank', xp: 15, hp: 105, damage: 12, speed: 3.9, radius: 1, scale: 1.2, aggroRange: 10, attackRange: 2.4, attackWindup: 0.6, attackCooldown: 1.7 },
      voltWisp: { trait: 'artillery', behavior: 'ranged', shadowRole: 'ranged', xp: 14, hp: 36, damage: 10, speed: 5, radius: 0.6, scale: 1, aggroRange: 16, attackRange: 13, attackWindup: 0.45, attackCooldown: 1.6, shotSpeed: 24, shotColor: 0x60d0ff },
      thunderhorn: { behavior: 'charger', shadowRole: 'melee', xp: 15, hp: 60, damage: 13, speed: 5.4, radius: 0.85, scale: 1.1, aggroRange: 14, attackRange: 2, attackWindup: 0.6, attackCooldown: 2.6, chargeRange: 15, chargeSpeed: 27, chargeTime: 0.55 },
      // ---- titans' graveyard (L)
      boneColossus: { behavior: 'melee', shadowRole: 'tank', xp: 16, hp: 115, damage: 12, speed: 3.6, radius: 1.05, scale: 1.25, aggroRange: 10, attackRange: 2.5, attackWindup: 0.65, attackCooldown: 1.8 },
      gravePriest: { trait: 'necro', behavior: 'ranged', shadowRole: 'healer', xp: 15, hp: 42, damage: 10, speed: 4, radius: 0.6, scale: 1, aggroRange: 14, attackRange: 12, attackWindup: 0.6, attackCooldown: 2, shotSpeed: 16, shotColor: 0x80ff90 },
      ribHound: { behavior: 'charger', shadowRole: 'melee', xp: 15, hp: 56, damage: 13, speed: 5.8, radius: 0.8, scale: 1, aggroRange: 14, attackRange: 1.9, attackWindup: 0.55, attackCooldown: 2.5, chargeRange: 14, chargeSpeed: 26, chargeTime: 0.55 },
      // ---- throne of the void (M)
      voidKnight: { trait: 'hunter', behavior: 'melee', shadowRole: 'melee', xp: 17, hp: 95, damage: 14, speed: 4.4, radius: 0.9, scale: 1.15, aggroRange: 12, attackRange: 2.4, attackWindup: 0.5, attackCooldown: 1.4 },
      voidEye: { behavior: 'ranged', shadowRole: 'ranged', xp: 16, hp: 40, damage: 11, speed: 4.8, radius: 0.65, scale: 1, aggroRange: 16, attackRange: 14, attackWindup: 0.45, attackCooldown: 1.6, shotSpeed: 22, shotColor: 0xb070ff },
      nightmare: { trait: 'blink', behavior: 'charger', shadowRole: 'melee', xp: 16, hp: 60, damage: 14, speed: 6, radius: 0.85, scale: 1.1, aggroRange: 15, attackRange: 2, attackWindup: 0.5, attackCooldown: 2.4, chargeRange: 15, chargeSpeed: 28, chargeTime: 0.55 },

      // ---- gate bosses (meadow values, multiplied by their zone like everything else)
      // patterns: see bossPatterns. shadowBase = stats of the boss as a shadow.
      thornmaw: { boss: true, behavior: 'boss', shadowRole: 'melee', xp: 200, hp: 900, damage: 12, speed: 4.6, radius: 1.8, scale: 2.4, aggroRange: 40, attackRange: 3.4, attackWindup: 0.6, attackCooldown: 1.4, patterns: ['slam', 'charge', 'summon'], patterns2: ['fissure'], adds: 'gloomfang', shadowBase: { hp: 90, damage: 11 } },
      barkhide: { boss: true, behavior: 'boss', shadowRole: 'tank', xp: 200, hp: 1000, damage: 12, speed: 3.6, radius: 2, scale: 2.2, aggroRange: 40, attackRange: 3.6, attackWindup: 0.7, attackCooldown: 1.6, patterns: ['slam', 'eruption', 'summon'], patterns2: ['fissure'], adds: 'mossback', shadowBase: { hp: 130, damage: 13 } },
      mireMatriarch: { boss: true, behavior: 'boss', shadowRole: 'healer', xp: 200, hp: 950, damage: 11, speed: 3, radius: 2, scale: 2.4, aggroRange: 40, attackRange: 3.4, attackWindup: 0.7, attackCooldown: 1.6, patterns: ['nova', 'eruption', 'summon'], patterns2: ['meteor'], adds: 'mirecrawler', shadowBase: { hp: 110, damage: 10 } },
      hollowKing: { boss: true, behavior: 'boss', shadowRole: 'melee', xp: 200, hp: 1000, damage: 13, speed: 4.2, radius: 1.8, scale: 2.3, aggroRange: 40, attackRange: 3.6, attackWindup: 0.6, attackCooldown: 1.4, patterns: ['charge', 'slam', 'volley'], patterns2: ['fissure'], adds: 'sentinel', shadowBase: { hp: 140, damage: 16 } },
      rimeclaw: { boss: true, behavior: 'boss', shadowRole: 'tank', xp: 200, hp: 1100, damage: 13, speed: 4, radius: 2, scale: 2.4, aggroRange: 40, attackRange: 3.8, attackWindup: 0.65, attackCooldown: 1.5, patterns: ['nova', 'slam', 'charge'], patterns2: ['meteor'], adds: 'snowram', shadowBase: { hp: 170, damage: 15 } },
      pyrelord: { boss: true, behavior: 'boss', shadowRole: 'ranged', xp: 200, hp: 1200, damage: 14, speed: 3.8, radius: 1.9, scale: 2.5, aggroRange: 40, attackRange: 3.6, attackWindup: 0.6, attackCooldown: 1.4, patterns: ['eruption', 'nova', 'volley', 'summon'], patterns2: ['meteor'], adds: 'emberImp', shadowBase: { hp: 150, damage: 20 } },
      crystalTyrant: { boss: true, behavior: 'boss', shadowRole: 'tank', xp: 200, hp: 1300, damage: 15, speed: 3.8, radius: 2, scale: 2.4, aggroRange: 40, attackRange: 3.8, attackWindup: 0.65, attackCooldown: 1.5, patterns: ['nova', 'slam', 'volley', 'summon'], patterns2: ['fissure'], adds: 'shardGolem', shadowBase: { hp: 180, damage: 17 } },
      stormcaller: { boss: true, behavior: 'boss', shadowRole: 'ranged', xp: 200, hp: 1300, damage: 16, speed: 4.2, radius: 1.9, scale: 2.4, aggroRange: 40, attackRange: 3.6, attackWindup: 0.6, attackCooldown: 1.4, patterns: ['volley', 'charge', 'nova', 'summon'], patterns2: ['meteor'], adds: 'voltWisp', shadowBase: { hp: 160, damage: 22 } },
      titanLich: { boss: true, behavior: 'boss', shadowRole: 'healer', xp: 200, hp: 1450, damage: 16, speed: 3.4, radius: 2.1, scale: 2.6, aggroRange: 40, attackRange: 3.8, attackWindup: 0.7, attackCooldown: 1.5, patterns: ['eruption', 'slam', 'summon', 'nova'], patterns2: ['meteor'], adds: 'boneColossus', shadowBase: { hp: 190, damage: 15 } },
      voidSovereign: { boss: true, behavior: 'boss', shadowRole: 'melee', xp: 200, hp: 1600, damage: 18, speed: 4.4, radius: 2, scale: 2.6, aggroRange: 40, attackRange: 3.8, attackWindup: 0.55, attackCooldown: 1.3, patterns: ['eruption', 'nova', 'volley', 'charge', 'summon'], patterns2: ['fissure', 'meteor'], adds: 'voidKnight', shadowBase: { hp: 200, damage: 24 } },
    },
  },

  // Extra behaviours of enemy types, one new one per zone (see enemies.types):
  //   shield     blocks hits from the front (not while it attacks): takes this share
  //   healer     heals the wounded around it every few seconds
  //   rally      makes the others around it stronger and faster for a while
  //   chill      its shots slow you down
  //   volatile   explodes when it dies (a red circle: step out)
  //   split      breaks into smaller copies when it dies
  //   artillery  every second attack is a strike from above where you stand
  //   necro      raises fallen monsters of its pack again
  //   blink      teleports behind its target, then strikes
  //   hunter     goes for your shadows first and hits them harder
  traits: {
    shield: { front: 0.35, taken: 0.25 },
    healer: { every: 5, radius: 8, heal: 0.18 },
    rally: { every: 7, radius: 8, time: 5, damage: 0.35, speed: 0.3 },
    chill: { time: 1.6, slow: 0.4 },
    volatile: { radius: 3.2, delay: 0.85, damage: 1.5 },
    split: { count: 2, hp: 0.35, scale: 0.62, damage: 0.55, xp: 0.3 },
    artillery: { every: 2, radius: 2.8, delay: 1.1, damage: 1.6 },
    necro: { every: 8, radius: 11, hp: 0.5, max: 2, within: 25 },
    blink: { cooldown: 5, behind: 2.2, minDist: 5 },
    hunter: { damage: 1.6 },
  },

  // Boss attacks. damage = multiple of the boss damage.
  bossPatterns: {
    slam: { windup: 1, radius: 5.5, damage: 1.6 },
    charge: { windup: 0.8, speed: 26, time: 0.7, damage: 1.4 },
    nova: { windup: 0.8, shots: 16, speed: 12, damage: 0.8 },
    volley: { windup: 0.6, shots: 5, spreadDeg: 40, speed: 18, damage: 0.9 },
    eruption: { windup: 1.1, count: 5, radius: 3, spread: 9, damage: 1.3 },
    summon: { count: 3, maxAdds: 6 },
    // phase-2 attacks (see the bosses' patterns2)
    fissure: { windup: 0.7, count: 6, radius: 2.2, step: 2.6, delay: 0.12, damage: 1.4 },
    meteor: { windup: 1.2, count: 10, radius: 2.6, spread: 18, delay: 0.08, damage: 1.3 },
  },
  boss: {
    // Gate bosses have hp x boss.hp x their gate's difficulty. With good gear
    // a boss of your level takes about 1-1.5 min alone with ordinary gear,
    // 10-30 s with the best legendary gear; the army helps.
    hp: 8,
    // Gate bosses get this share (as a power) of the extra health normal
    // enemies have in later ranks (levels.enemyHpRank): x2.1 instead of x4.4
    // in the last ranks, so late bosses stay a real fight. Not in the Abyss.
    rankHp: 0.5,
    pause: 1.4, // seconds between two attacks
    enrageAt: 0.5, // below this share of health the boss gets faster
    enrageSpeed: 1.35,
    stunResist: 0.5, // bosses are stunned for this share of the time
    shotRadius: 0.5,
    // Phases: at these shares of health the boss roars (a shockwave around it:
    // step out), learns its patterns2 and attacks in combos. Deadly gates and
    // the Abyss also have the third phase.
    phases: [0.5, 0.2],
    roar: { time: 1.4, radius: 7, damage: 1 },
    combo: [0, 0.35, 0.7], // chance to chain a second attack, per phase
    // after a charge or a slam the boss is exhausted for a moment and takes
    // more damage
    tired: { time: 1.5, damage: 0.5, patterns: ['charge', 'slam'] },
  },

  // Gates are about loot and strong shadows. A gate has stages before its
  // boss: wave (monsters of the zone), survive (they keep coming for a while,
  // then defeat the rest) and guard (champions with escorts). Every cleared
  // stage drops an item. Only the zone you are in has
  // gates: one of each difficulty. A gate closes once you enter it (win or
  // lose) and opens again later at another spot of the zone, but only while
  // you are in that zone. After the boss you leave with the Leave button.
  gates: {
    enterRange: 4, // the Enter button appears within this distance
    arenaRadius: 26,
    sitesPerZone: 8, // places per zone where a gate can open
    respawn: [150, 300], // seconds of play until a closed gate opens again elsewhere
    //   level        boss level: zone's first level + this share of its levels
    //   hp, damage   extra for the boss and its helpers
    //   items, minRarity, luck   the reward (luck: higher = more legendaries)
    //   eliteAdds    the boss's helpers are elites (elite shadows)
    difficulties: [
      // minRarity: 2 = rare, 3 = epic (never above what the rank can drop)
      { id: 'normal', level: 0.35, hp: 1, damage: 1, items: 3, minRarity: 2, luck: 1, eliteAdds: false, color: 0xffffff, stages: ['wave', 'wave', 'guard'], wave: 7, elite: 0.08, survive: 20, guards: 1 },
      { id: 'hard', level: 0.5, hp: 1.6, damage: 1.25, items: 4, minRarity: 2, luck: 1.8, eliteAdds: true, color: 0xffb040, stages: ['wave', 'survive', 'guard'], wave: 9, elite: 0.15, survive: 25, guards: 1 },
      { id: 'deadly', level: 0.85, hp: 2.6, damage: 1.5, items: 5, minRarity: 3, luck: 3, eliteAdds: true, color: 0xff3050, stages: ['wave', 'survive', 'wave', 'guard'], wave: 11, elite: 0.25, survive: 30, guards: 2 },
    ],
    pool: 16, // enemy slots for the stages of the gate the player is in
    surviveAlive: 7, // monsters at once while you hold out
    surviveEvery: 0.7, // seconds between two of them
    escorts: 3, // per champion of a guard stage
    stagePause: 2.5, // seconds between two stages
    stageLuck: 0.5, // luck of the item of a stage
    bossAriseFactor: 0.85, // a gate boss is raised with 85 % of the normal chance
  },

  // Gate tiers: clearing the deadly gate of a zone makes the next deadly gate
  // of that zone one tier harder (Deadly +1, +2 ... up to max). Per tier the
  // gate's monsters and boss get hp / damage times stronger, the boss items
  // more luck and a better chance for the rank's top rarity (topChance on top
  // of items.bossTopChance), and the essence grows.
  gateTiers: { max: 10, hp: 1.3, damage: 1.12, luck: 0.3, topChance: 0.03, essence: 0.25 },

  // Warrior: Rage grows with every hit you deal (rageHit) and take (rageHurt + the share of your health
  // times rageHurtScale), and fades after calm seconds without a fight (decay per second). Every point
  // gives damage and less damage taken.
  warrior: { rageMax: 100, rageHit: 2, rageHurt: 3, rageHurtScale: 60, decay: 6, calm: 4, damage: 0.005, reduction: 0.0015 },

  // Mage: every skill you cast gives an Arcane Charge (up to arcaneMax); each adds arcaneDamage
  // to your skill damage. All charges are lost after arcaneTime seconds without a cast.
  mage: { arcaneMax: 5, arcaneTime: 6, arcaneDamage: 0.08 },

  // Cleric: Faith grows with every hit you deal (faithHit) and fades after calm seconds without a
  // fight (decay per second). Every point gives damage, and every hit heals you by hitHeal of your
  // health per point. The Cleric heals itself, so it plays well alone; in a team the same skills will help the others.
  cleric: { faithMax: 100, faithHit: 2, decay: 5, calm: 4, damage: 0.002, hitHeal: 0.00006, healGap: 0.3 },

  // Rogue: every hit you deal gives a Combo Point (up to cpMax, at most one per 0.2 s); they are lost after
  // cpTime seconds without a hit. Each adds critPerPoint crit chance. A finisher skill spends them all
  // for finisher more damage per point. An Ambush (after Smoke Bomb or Evasion) makes your next hit a
  // critical one with ambush more damage.
  rogue: { cpMax: 5, cpTime: 4, critPerPoint: 0.04, finisher: 0.3, ambush: 0.6 },

  // Ranger: damage grows with the distance to the enemy, by rangeBonus at rangeTo and farther (nothing
  // up to rangeFrom). companions = how many companions (one shadow of the army machinery, of companionType
  // and companionTier); traps = how many traps lie on the ground at most, each for trapLife seconds.
  ranger: { rangeBonus: 0.35, rangeFrom: 4, rangeTo: 14, companions: 1, companionType: 'gloomfang', companionTier: 1, traps: 4, trapLife: 25 },

  // Mechanics of the evolution classes (core/classMechanics.js). They come on top of the mechanic of the base class
  // (Rage, Arcane Charges, the companion, Faith), which keeps working as before.
  //  Berserker Momentum: from minRage Rage on, every melee hit (at most one per gap s) gives a stack (up to max).
  //   Each stack gives perStack more damage to the next melee skill, which spends them. After calm s without a
  //   fight one stack is lost every decay s.
  //  Storm Overload (Stormcaller): a lightning skill cast with at least at[0] Arcane Charges jumps to one more enemy,
  //   with at[1] to two more (range = extra jump range); the charges it used are spent.
  //  Companion Bond (Beastmaster): 0..max, hit / kill = points per hit and kill of the companion, at most perSec
  //   per second; fades by decay per second after calm s without a fight.
  //  Aegis (Sentinel): 0..max, grows with the damage the Sentinel's own shields and guards prevent (perHp = Aegis
  //   for prevented damage of one whole health bar, at most perHit for one hit); fades by decay after calm s.
  mechanics: {
    berserkerMomentum: { minRage: 50, max: 3, perStack: 0.04, gap: 0.5, calm: 4, decay: 2 },
    stormOverload: { at: [3, 5], jumps: [1, 2], range: 2, damage: 0.6 },
    companionBond: { max: 100, hit: 1, kill: 4, perSec: 5, calm: 8, decay: 1.5, guard: 0, revive: 1 }, // guard = less damage taken by the companion, revive = its time to stand up again (x)
    aegis: { max: 100, perHp: 120, perHit: 18, calm: 6, decay: 2 },
  },

  // Main classes: chosen at the rank-up to rank index choiceRank (D); before that everyone
  // is a neutral hunter. role = what the class does in a team (for the co-op gates later);
  // army = the class has the shadow army (Arise, the Army tab); ready = it can be chosen (the
  // others are shown as coming soon); cores = the Path cores its classes get.
  classes: {
    choiceRank: 0,
    // The first choice (rank D) is one of four groups; the group brings its first class and mostly the weapons of
    // its kind. At rank specRank the class can turn into its sibling (spec). Later: by the way you play (core/style.js).
    groups: {
      fighter: { class: 'warrior' },
      ranged: { class: 'ranger' },
      mage: { class: 'mage' },
      necromancer: { class: 'necromancer' },
    },
    specRank: 1,
    // The second choice (rank C): the classes that can be offered to a class. The first ones of the list are the
    // plain classes (always offered), the other ones (hybrid: true) only when the way you play fits them (fit >= min).
    // base = the class whose mechanic it uses (Rage, Arcane Charges, Faith, Combo Points, the companion, the army);
    // skillFrom = the classes whose skills it can use.
    spec: {
      warrior: ['warrior', 'rogue', 'spellblade', 'paladin'],
      mage: ['mage', 'cleric', 'spellblade', 'arcaneArcher'],
      ranger: ['ranger', 'arcaneArcher', 'skirmisher'],
      necromancer: ['necromancer', 'deathKnight', 'boneArcher', 'warlock', 'commander'],
    },
    minFit: 0.42,
    // (since the Awakening the offers of rank C come from the affinities: `needs` of each class; a hybrid is open when
    // its needs are met or it was held before. The weights below are kept for older tools.)
    // how well a class fits the way you play: weights of the measures of core/style.js (sum 1)
    fit: {
      warrior: { melee: 0.5, tank: 0.3, calm: 0.2 },
      rogue: { melee: 0.4, dodge: 0.3, crit: 0.3 },
      mage: { magic: 0.5, caster: 0.5 },
      cleric: { magic: 0.3, caster: 0.3, heal: 0.4 },
      ranger: { ranged: 0.7, dodge: 0.3 },
      spellblade: { melee: 0.3, magic: 0.3, caster: 0.4 },
      paladin: { melee: 0.35, heal: 0.4, tank: 0.25 },
      arcaneArcher: { ranged: 0.4, magic: 0.3, caster: 0.3 },
      skirmisher: { ranged: 0.4, melee: 0.3, dodge: 0.3 },
      deathKnight: { army: 0.35, melee: 0.45, tank: 0.2 },
      boneArcher: { army: 0.35, ranged: 0.45, dodge: 0.2 },
      warlock: { army: 0.35, magic: 0.35, caster: 0.3 },
      commander: { army: 0.9, calm: 0.1 },
    },
    weaponPick: 0.7, // chance that a weapon drop is of the weapons of the class group
    list: {
      necromancer: { needs: { dominion: 30 }, group: 'necromancer', weapons: '', role: 'summoner', ready: true, army: true, bonus: { damage: 0.15, armyDamage: 0.2, armySlots: 2, armyHp: 0.15 }, cores: ['blade', 'commander', 'mage', 'tank', 'slayer', 'delver', 'blood', 'sanctum', 'fortune', 'void'] },
      warrior: { needs: { might: 30 }, group: 'fighter', weapons: 'melee', role: 'tank', ready: true, army: false, startSkills: ['shieldBash'], startUltimate: 'earthshatter', bonus: { damage: 0.25, hp: 0.15 }, cores: ['tank', 'blade', 'slayer', 'delver', 'blood', 'flow', 'fortune', 'void'] },
      mage: { needs: { arcana: 30 }, group: 'mage', weapons: 'magic', role: 'ranged', ready: true, army: false, spellForge: true, startSkills: ['arcaneBolt'], startUltimate: 'cataclysm', bonus: { mana: 0.3, skillDamage: 0.5, cooldown: 0.15 }, cores: ['mage', 'slayer', 'delver', 'tank', 'elemental', 'flow', 'fortune', 'void'] },
      rogue: { needs: { agility: 25, precision: 20 }, group: 'fighter', weapons: 'melee', role: 'melee', ready: true, army: false, startSkills: ['backstab'], startUltimate: 'deathBlossom', bonus: { crit: 0.1, speed: 0.08, damage: 0.1 }, cores: ['blade', 'slayer', 'delver', 'mage', 'predator', 'blood', 'flow', 'fortune', 'void'] },
      ranger: { needs: { precision: 30 }, group: 'ranged', weapons: 'ranged', role: 'ranged', ready: true, army: false, startSkills: ['piercingShot'], startUltimate: 'arrowStorm', bonus: { speed: 0.1, crit: 0.06, damage: 0.18 }, cores: ['slayer', 'delver', 'blade', 'tank', 'predator', 'flow', 'fortune', 'void'] },
      cleric: { needs: { resilience: 25, arcana: 20 }, group: 'mage', weapons: 'magic', role: 'support', ready: true, army: false, startSkills: ['smite'], startUltimate: 'divineIntervention', bonus: { hp: 0.12, skillDamage: 0.1 }, cores: ['mage', 'tank', 'delver', 'slayer', 'sanctum', 'elemental', 'fortune', 'void'] },
      // hybrids: a class that grows from the way you play (the second choice)
      spellblade: { needs: { might: 30, arcana: 30 }, hybrid: true, group: 'fighter', base: 'warrior', skillFrom: ['warrior', 'mage'], weapons: 'melee', role: 'melee', ready: true, army: false, startSkills: ['arcaneBolt'], bonus: { damage: 0.15, skillDamage: 0.25, hp: 0.1 }, cores: ['blade', 'mage', 'tank', 'slayer', 'blood', 'elemental', 'flow', 'fortune', 'void'] },
      paladin: { needs: { might: 25, resilience: 30 }, hybrid: true, group: 'fighter', base: 'cleric', skillFrom: ['cleric', 'warrior'], weapons: 'melee', role: 'support', ready: true, army: false, startSkills: ['shieldBash'], bonus: { hp: 0.2, damage: 0.15 }, cores: ['tank', 'mage', 'delver', 'slayer', 'sanctum', 'blood', 'fortune', 'void'] },
      arcaneArcher: { needs: { precision: 30, arcana: 25 }, hybrid: true, group: 'ranged', base: 'ranger', skillFrom: ['ranger', 'mage'], weapons: 'ranged', role: 'ranged', ready: true, army: false, startSkills: ['arcaneBolt'], bonus: { damage: 0.15, skillDamage: 0.25, speed: 0.05 }, cores: ['slayer', 'mage', 'delver', 'blade', 'predator', 'elemental', 'fortune', 'void'] },
      skirmisher: { needs: { agility: 35, precision: 25 }, hybrid: true, group: 'ranged', base: 'rogue', skillFrom: ['rogue', 'ranger'], weapons: 'ranged', role: 'melee', ready: true, army: false, startSkills: ['piercingShot'], bonus: { crit: 0.1, speed: 0.1, damage: 0.1 }, cores: ['blade', 'slayer', 'delver', 'tank', 'predator', 'flow', 'fortune', 'void'] },
      // the Necromancer's ways: the army stays, the way you fight decides what is added
      deathKnight: { needs: { dominion: 30, might: 35 }, hybrid: true, group: 'necromancer', base: 'necromancer', skillFrom: ['necromancer', 'warrior'], weapons: 'melee', role: 'summoner', ready: true, army: true, bonus: { damage: 0.25, hp: 0.2, armyDamage: 0.1 }, cores: ['blade', 'tank', 'commander', 'slayer', 'delver', 'blood', 'fortune', 'void'] },
      boneArcher: { needs: { dominion: 30, precision: 30 }, hybrid: true, group: 'necromancer', base: 'necromancer', skillFrom: ['necromancer', 'ranger'], weapons: 'ranged', role: 'summoner', ready: true, army: true, bonus: { damage: 0.25, crit: 0.08, armyHp: 0.1 }, cores: ['slayer', 'blade', 'commander', 'delver', 'tank', 'predator', 'fortune', 'void'] },
      warlock: { needs: { dominion: 30, arcana: 35 }, hybrid: true, group: 'necromancer', base: 'necromancer', skillFrom: ['necromancer', 'mage'], weapons: 'magic', role: 'summoner', ready: true, army: true, bonus: { skillDamage: 0.4, mana: 0.25, armyDamage: 0.1 }, cores: ['mage', 'commander', 'slayer', 'delver', 'tank', 'elemental', 'blood', 'fortune', 'void'] },
      commander: { needs: { dominion: 55 }, hybrid: true, group: 'necromancer', base: 'necromancer', skillFrom: ['necromancer'], weapons: '', role: 'summoner', ready: true, army: true, minFit: 0.5, bonus: { armyDamage: 0.35, armySlots: 4, armyHp: 0.3 }, cores: ['commander', 'tank', 'delver', 'slayer', 'mage', 'blade', 'sanctum', 'fortune', 'void'] },
      // Class evolutions (rank B, core/awakening.js): built from the blocks of core/classComponents.js, which fill
      // in weapons, army, companion, spellForge, cores and bonus. parents = the classes it grows from (their skills
      // stay usable); base = the class whose mechanic infrastructure it uses; mechanic = its own mechanic on top;
      // rank = the rank index it can be reached at; needs = the affinities it asks for (core/affinities.js).
      berserker: { evolution: true, family: 'vanguard', parents: ['warrior'], base: 'warrior', mechanic: 'berserkerMomentum', group: 'fighter', role: 'melee', ready: true, rank: 2, needs: { might: 50, resilience: 25 },
        startSkills: ['frenzyCleave'], startUltimate: 'bloodstorm',
        components: { weapon: 'melee', passive: ['berserkerFury'], skillPackage: 'berserker', ultimate: 'bloodstorm', capabilities: [], pathAccess: ['blade', 'tank', 'slayer', 'delver', 'blood', 'flow', 'fortune', 'void'] } },
      stormcaller: { evolution: true, family: 'arcanist', parents: ['mage'], base: 'mage', mechanic: 'stormOverload', group: 'mage', role: 'ranged', ready: true, rank: 2, needs: { arcana: 50, control: 25 },
        startSkills: ['thunderLance'], startUltimate: 'tempestAscension',
        components: { weapon: 'magic', passive: ['stormAttunement'], skillPackage: 'stormcaller', ultimate: 'tempestAscension', capabilities: ['spellForgeAccess'], pathAccess: ['mage', 'slayer', 'delver', 'tank', 'elemental', 'flow', 'fortune', 'void'] } },
      beastmaster: { evolution: true, family: 'warden', parents: ['ranger'], base: 'ranger', mechanic: 'companionBond', group: 'ranged', role: 'ranged', ready: true, rank: 2, needs: { dominion: 40, instinct: 35 },
        startSkills: ['preyMark'], startUltimate: 'primalApex',
        components: { weapon: 'ranged', passive: ['packInstinct'], skillPackage: 'beastmaster', ultimate: 'primalApex', capabilities: ['companionAccess'], pathAccess: ['slayer', 'delver', 'blade', 'tank', 'predator', 'flow', 'fortune', 'void'] } },
      sentinel: { evolution: true, family: 'vanguard', families: ['vanguard', 'warden'], parents: ['cleric', 'paladin'], base: 'cleric', mechanic: 'aegis', group: 'fighter', role: 'support', ready: true, rank: 2, needs: { resilience: 45, might: 20 },
        startSkills: ['aegisOath'], startUltimate: 'lastBastion',
        components: { weapon: 'melee', passive: ['bulwarkFaith'], skillPackage: 'sentinel', ultimate: 'lastBastion', capabilities: [], pathAccess: ['tank', 'mage', 'delver', 'slayer', 'sanctum', 'blood', 'fortune', 'void'] } },
      // prepared evolution targets: not playable yet (ready: false), never offered and their skills never drop
      assassin: { evolution: true, family: 'predator', parents: ['rogue'], base: 'rogue', group: 'fighter', role: 'melee', ready: false, rank: 3, needs: { precision: 55, agility: 35 }, components: { weapon: 'melee', passive: [], skillPackage: '', ultimate: '', capabilities: [], pathAccess: ['blade', 'slayer', 'delver'] } },
      phantomDuelist: { evolution: true, family: 'predator', parents: ['rogue', 'spellblade'], base: 'rogue', group: 'fighter', role: 'melee', ready: false, rank: 3, needs: { agility: 55, might: 30 }, components: { weapon: 'melee', passive: [], skillPackage: '', ultimate: '', capabilities: [], pathAccess: ['blade', 'slayer', 'mage'] } },
      elementalist: { evolution: true, family: 'arcanist', parents: ['mage', 'stormcaller'], base: 'mage', group: 'mage', role: 'ranged', ready: false, rank: 3, needs: { arcana: 65, control: 30 }, components: { weapon: 'magic', passive: [], skillPackage: '', ultimate: '', capabilities: ['spellForgeAccess'], pathAccess: ['mage', 'slayer', 'delver'] } },
      huntmaster: { evolution: true, family: 'warden', parents: ['ranger', 'beastmaster'], base: 'ranger', group: 'ranged', role: 'ranged', ready: false, rank: 3, needs: { instinct: 50, control: 30 }, components: { weapon: 'ranged', passive: [], skillPackage: '', ultimate: '', capabilities: ['companionAccess'], pathAccess: ['slayer', 'delver', 'blade'] } },
      riftwalker: { evolution: true, family: 'abyssal', parents: ['spellblade', 'arcaneArcher'], base: 'mage', group: 'mage', role: 'melee', ready: false, rank: 4, needs: { arcana: 50, agility: 45 }, components: { weapon: 'magic', passive: [], skillPackage: '', ultimate: '', capabilities: [], pathAccess: ['mage', 'blade', 'delver'] } },
      voidReaver: { evolution: true, family: 'abyssal', parents: ['deathKnight', 'spellblade'], base: 'warrior', group: 'fighter', role: 'melee', ready: false, rank: 4, needs: { might: 55, control: 35 }, components: { weapon: 'melee', passive: [], skillPackage: '', ultimate: '', capabilities: [], pathAccess: ['blade', 'tank', 'slayer'] } },
      gravityWeaver: { evolution: true, family: 'arcanist', families: ['arcanist', 'abyssal'], parents: ['mage', 'stormcaller'], base: 'mage', group: 'mage', role: 'ranged', ready: false, rank: 4, needs: { control: 60, arcana: 45 }, components: { weapon: 'magic', passive: [], skillPackage: '', ultimate: '', capabilities: ['spellForgeAccess'], pathAccess: ['mage', 'tank', 'delver'] } },
    },
    evolveRank: 2, // grade index (D) from which class evolutions are offered
  },

  // Paths (the class tree of the Necromancer): at every rank from D to M the
  // System offers three classes, made from the way you play (core/paths.js).
  // A class = a core (the style it comes from), maybe a second core (the mod:
  // it gives modShare of that package) and a rarity. Its bonuses grow with the
  // stage and the rarity. Every class is an upgrade (no drawbacks), the packages
  // of all earlier picks stay, and every pick adds pickBonus. A core has
  //   bonus    one package per stage (the same names as item bonuses)
  //   rule     rules per stage, summed (armyKillXp = more XP from kills by your shadows,
  //            killMana = share of your mana per kill, slotCapPlus = more army slots at most,
  //            selfXp, reviveCostMult, hpRegenMult, manaRegenMult)
  //   like     how it fits a style: -1 .. 1 per measure (army, hunter, caster, dodger, deaths,
  //            lossy, elite, gates, sprint, officers, critty, tank)
  //   skill    the class skill of the last pick; value / time / cooldown per level (I-III)
  //   unlocks  mechanics a class of this core brings from that stage on
  // live = the unlocks that exist in the game so far.
  paths: {
    stages: [1, 2, 3, 4, 5, 6, 7, 8, 9], // (older worlds) one pick per grade index from E on
    // The skill selections, like in the books: the levels at which a pick of the Path (with a skill) is due.
    // F every 5, E every 10, D every 20, C and B every 30, A every 40, S every 50, the divine circles every 30.
    // Each pick weighs 1 / (picks of its grade), so the Path is as strong per grade as it was with one pick per
    // grade (F: 0.25 each); keystones, combos and sockets count the weights.
    selections: [5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 120, 140, 160, 180, 230, 260, 290, 320, 380, 410, 440, 470, 540, 580, 620, 660, 700, 800, 850, 900, 950, 1030, 1060, 1130, 1160, 1230, 1260, 1290],
    firstWeight: 0.25, // weight of a pick in grade F (there was none before)
    utilityChance: 0.3, // chance that the last card of a selection offers a utility skill instead of a skill (core/utilities.js)
    stageScale: 0.06, // a later stage is stronger: 1 + stageScale x (stage - 1)
    rarityMult: [1, 1.15, 1.3, 1.5, 1.8], // Common .. Legendary
    modShare: 0.5,
    pickBonus: { damage: 0.02, hp: 0.02 }, // on top of every pick
    sockets: [3, 6], // picks needed for the 2nd and the 3rd rune socket
    skillStep: 3, // the class skill levels up (I-III) every this many picks of its core
    reroll: 150, // essence x (rank + 1) to roll the offer of a stage anew (once per stage)
    respecAll: 2, // Respec Tokens to take every pick back (one token takes back the last pick)
    // Keystones: the 2nd, 4th, 6th and 8th pick of a core bring something the core does not give otherwise
    // (an attack charge, healing per hit, army slots ...): [picks of the core, bonus, rule]
    keystones: {
      tank: [[2, { hitHeal: 0.0006 }], [4, { charges: 1 }], [6, { damageTaken: -0.03 }, { hpRegenMult: 0.1 }], [8, { hp: 0.15, killHeal: 0.01 }]],
      blade: [[2, { reload: 0.05 }], [4, { charges: 1 }], [6, { crit: 0.03 }], [8, { damage: 0.12, speed: 0.03 }]],
      commander: [[2, { armySlots: 1 }], [4, {}, { reviveCostMult: -0.15 }], [6, { armyHp: 0.15 }], [8, { armyDamage: 0.2, armySlots: 2 }]],
      mage: [[2, {}, { killMana: 0.01 }], [4, { cooldown: 0.05 }], [6, { ultCharge: 0.1 }], [8, { skillDamage: 0.15, mana: 0.2 }]],
      slayer: [[2, { ultCharge: 0.06 }], [4, { crit: 0.02, damage: 0.04 }], [6, {}, { selfXp: 0.05 }], [8, { damage: 0.15 }]],
      delver: [[2, {}, { manaRegenMult: 0.08 }], [4, { speed: 0.03 }], [6, { hp: 0.08, damage: 0.05 }], [8, { killHeal: 0.01, charges: 1 }]],
      predator: [[2, { speed: 0.02 }], [4, { companionDamage: 0.15, crit: 0.01 }], [6, {}, { selfXp: 0.05 }], [8, { damage: 0.12, crit: 0.02 }]],
      blood: [[2, { killHeal: 0.006 }], [4, { hitHeal: 0.0008 }], [6, { damage: 0.08 }], [8, { hp: 0.12, damage: 0.08 }]],
      elemental: [[2, {}, { killMana: 0.008 }], [4, { skillDamage: 0.08 }], [6, { cooldown: 0.05 }], [8, { skillDamage: 0.15, ultCharge: 0.08 }]],
      flow: [[2, { reload: 0.05 }], [4, { charges: 1 }], [6, { speed: 0.04, cooldown: 0.04 }], [8, { crit: 0.03, reload: 0.08 }]],
      sanctum: [[2, {}, { hpRegenMult: 0.1 }], [4, { damageTaken: -0.03 }], [6, { killHeal: 0.006 }], [8, { hp: 0.15, hitHeal: 0.0006 }]],
      fortune: [[2, {}, { selfXp: 0.05 }], [4, { ultCharge: 0.05 }], [6, {}, { selfXp: 0.05 }], [8, { damage: 0.08, hp: 0.08 }]],
      void: [[2, { skillDamage: 0.05 }], [4, {}, { manaRegenMult: 0.08 }], [6, { damage: 0.1, damageTaken: 0.02 }], [8, { damage: 0.15, skillDamage: 0.1 }]],
    },
    // Special cards: the Wildcard of an offer may carry one (each can be taken once). The card keeps its core.
    //  pact:    a strong bonus with a real cost (negative values), from rank C on
    //  class:   changes the core mechanic of the class line (key = the class mechanic or the base class);
    //           add / mul are numbers in CONFIG, like the class progression steps
    //  synergy: grows with the picks of another core (per = bonus per pick of `from`)
    specials: {
      chance: 0.6, // chance that the Wildcard is a special card (from the second offer on)
      pacts: {
        berserkPact: { bonus: { damage: 0.35, damageTaken: 0.15 } },
        arcaneDebt: { bonus: { skillDamage: 0.4, mana: -0.25 } },
        swiftBargain: { bonus: { speed: 0.08, reload: 0.1, hp: -0.12 } },
        ironOath: { bonus: { hp: 0.3, damage: -0.1 } },
        soulTithe: { army: true, bonus: { armyDamage: 0.4, hp: -0.1 } },
        glassCannon: { bonus: { crit: 0.08, damage: 0.15, damageTaken: 0.2 } },
      },
      classCards: {
        rage: { id: 'ragingSoul', add: { 'warrior.rageHit': 1 }, mul: { 'warrior.decay': 0.7 } },
        arcane: { id: 'arcaneFlood', add: { 'mage.arcaneMax': 1, 'mage.arcaneTime': 2 } },
        combo: { id: 'shadowFlurry', add: { 'rogue.cpMax': 1, 'rogue.critPerPoint': 0.01 } },
        faith: { id: 'radiantFaith', add: { 'cleric.faithHit': 1, 'cleric.faithMax': 20 } },
        rangerCompanion: { id: 'eagleEye', add: { 'ranger.rangeBonus': 0.15, 'ranger.trapLife': 10 } },
        shadowArmy: { id: 'soulTide', add: { 'shadows.baseSlots': 2 }, mul: { 'shadows.revive.cooldown': 0.85 } },
        berserkerMomentum: { id: 'relentless', add: { 'mechanics.berserkerMomentum.max': 1 } },
        stormOverload: { id: 'stormSurge', add: { 'mechanics.stormOverload.range': 1, 'mechanics.stormOverload.damage': 0.1 } },
        companionBond: { id: 'kindredSpirit', add: { 'mechanics.companionBond.perSec': 2 } },
        aegis: { id: 'unyieldingAegis', add: { 'mechanics.aegis.perHit': 4 } },
      },
      synergies: {
        ironEdge: { from: 'tank', per: { damage: 0.01 } },
        arcaneBlade: { from: 'mage', per: { reload: 0.02 } },
        bloodFlow: { from: 'blood', per: { speed: 0.01 } },
        deepHunt: { from: 'delver', per: { crit: 0.01 } },
        fortunesFavour: { from: 'fortune', per: { ultCharge: 0.02 } },
        stalkersEdge: { from: 'predator', per: { damage: 0.012 } },
        sanctifiedArms: { from: 'sanctum', per: { hp: 0.015 } },
        stormHeart: { from: 'elemental', per: { skillDamage: 0.012 } },
      },
    },
    // Combos: two picks or more of both cores give this bonus on top (like the armour sets)
    combos: {
      executioner: { cores: ['blade', 'slayer'], bonus: { crit: 0.04, damage: 0.05 } },
      juggernaut: { cores: ['tank', 'blood'], bonus: { hp: 0.1, killHeal: 0.005 } },
      spellsword: { cores: ['blade', 'mage'], bonus: { skillDamage: 0.06, reload: 0.04 } },
      warlord: { cores: ['commander', 'tank'], bonus: { armyHp: 0.12, hp: 0.05 } },
      stormbringer: { cores: ['elemental', 'mage'], bonus: { skillDamage: 0.1, cooldown: 0.03 } },
      windwalker: { cores: ['flow', 'predator'], bonus: { speed: 0.04, crit: 0.02 } },
      pilgrim: { cores: ['sanctum', 'delver'], bonus: { hp: 0.08, killHeal: 0.004 } },
      treasureHunter: { cores: ['fortune', 'delver'], bonus: { ultCharge: 0.05, damage: 0.04 } },
      abyssWalker: { cores: ['void', 'delver'], bonus: { damage: 0.08, skillDamage: 0.05 } },
      bloodHunter: { cores: ['blood', 'predator'], bonus: { damage: 0.06, killHeal: 0.004 } },
    },
    live: ['thirdSlot', 'barracks', 'expeditions', 'duelArena', 'runeWorkshop', 'fortify', 'huntBoard', 'contracts'],
    cores: {
      blade: {
        bonus: { damage: 0.1, crit: 0.012, reload: 0.02, killHeal: 0.003 },
        rule: { selfXp: 0.05 },
        like: { hunter: 0.5, critty: 0.25, dodger: 0.25 },
        skill: { id: 'afterimage', value: [0.25, 0.5, 0.8], time: 4 }, // value = extra crit damage; time = seconds after a dodge
        unlocks: [{ id: 'duelArena', stage: 3 }],
      },
      commander: {
        bonus: { armySlots: 1.1, armyHp: 0.08, armyDamage: 0.04 },
        rule: { slotCapPlus: 1.5, armyKillXp: 0.15, reviveCostMult: -0.03 },
        like: { army: 0.6, hunter: -0.25, officers: 0.15 },
        skill: { id: 'rally', value: [0.15, 0.25, 0.4], time: [5, 7, 9], cooldown: 8 }, // value = army damage after an elite or boss kill
        unlocks: [{ id: 'barracks', stage: 3 }, { id: 'expeditions', stage: 5 }],
      },
      mage: {
        bonus: { mana: 0.1, skillDamage: 0.09, cooldown: 0.02, ultCharge: 0.04 },
        rule: { killMana: 0.01 },
        like: { caster: 1 },
        skill: { id: 'overflow', value: [0.15, 0.25, 0.4] }, // value = share of the mana of a skill that comes back
        unlocks: [{ id: 'thirdSlot', stage: 3 }, { id: 'runeWorkshop', stage: 5 }],
      },
      tank: {
        bonus: { hp: 0.08, damageTaken: -0.015, damage: 0.03 },
        rule: { hpRegenMult: 0.04 },
        like: { tank: 0.7, deaths: -0.3 },
        skill: { id: 'bulwark', value: [0.06, 0.1, 0.15], time: 4, cooldown: 12 }, // value = shield, share of max health
        unlocks: [{ id: 'fortify', stage: 3 }],
      },
      slayer: {
        bonus: { damage: 0.07, ultCharge: 0.04, skillDamage: 0.03 },
        rule: {},
        like: { elite: 1 },
        skill: { id: 'execute', value: [0.12, 0.22, 0.35] }, // value = extra damage on elites and bosses
        unlocks: [{ id: 'huntBoard', stage: 3 }],
      },
      delver: {
        bonus: { damage: 0.05, hp: 0.05, speed: 0.01, reload: 0.01 },
        rule: { manaRegenMult: 0.03 },
        like: { gates: 1 },
        skill: { id: 'resolve', value: [0.15, 0.25, 0.4] }, // value = share of max health healed per gate stage cleared
        unlocks: [{ id: 'contracts', stage: 3 }],
      },
      // ---- the cores that open later (minRank = the rank index from which they are offered). Their `like`
      // weights read the affinities (core/affinities.js, 0..1), the older ones the play measures of metrics().
      predator: {
        minRank: 2,
        bonus: { damage: 0.05, crit: 0.01, speed: 0.01, companionDamage: 0.06 },
        rule: { selfXp: 0.02 },
        like: { instinct: 0.6, precision: 0.4 },
        skill: { id: 'huntersInstinct', value: [0.25, 0.25, 0.25], time: [3, 5, 7] }, // time = seconds an enemy stays marked after your first hit (marked: value more damage taken)
        unlocks: [],
      },
      blood: {
        minRank: 2,
        bonus: { damage: 0.06, hp: 0.04, killHeal: 0.004 },
        rule: {},
        like: { might: 0.6, instinct: 0.2, resilience: 0.2 },
        skill: { id: 'bloodPact', value: [0.2, 0.35, 0.5], below: 0.35, leech: 0.03 }, // more damage below `below` health; hits heal `leech` of the damage
        unlocks: [],
      },
      elemental: {
        minRank: 2,
        bonus: { skillDamage: 0.08, damage: 0.03, mana: 0.05 },
        rule: { killMana: 0.005 },
        like: { arcana: 0.6, control: 0.4 },
        skill: { id: 'elementalSurge', value: [0.1, 0.15, 0.22], power: 0.4 }, // value = chance per hit of a burn, frost or shock (power = its share of the hit)
        unlocks: [],
      },
      flow: {
        minRank: 3,
        bonus: { speed: 0.02, reload: 0.03, cooldown: 0.02, crit: 0.005 },
        rule: {},
        like: { agility: 0.7, precision: 0.3 },
        skill: { id: 'flowState', value: [0, 0, 0], time: [0.4, 0.7, 1] }, // time = seconds taken off every skill cooldown by each of your kills
        unlocks: [],
      },
      sanctum: {
        minRank: 3,
        bonus: { hp: 0.06, damageTaken: -0.012, killHeal: 0.002 },
        rule: { hpRegenMult: 0.05 },
        like: { resilience: 0.8, arcana: 0.2 },
        skill: { id: 'sanctuary', value: [0.06, 0.1, 0.15], time: 3, cooldown: 6 }, // value = share of max health healed over `time` s after a skill
        unlocks: [],
      },
      fortune: {
        minRank: 3,
        bonus: { damage: 0.03, hp: 0.03, ultCharge: 0.02 },
        rule: { selfXp: 0.04 },
        like: { discovery: 1 },
        skill: { id: 'luckyStrike', value: [0.08, 0.12, 0.18], essence: 6 }, // value = chance per kill of bonus essence (essence x (zone + 1))
        unlocks: [],
      },
      void: {
        minRank: 5,
        bonus: { damage: 0.07, skillDamage: 0.05, damageTaken: 0.01 },
        rule: { manaRegenMult: 0.03 },
        like: { gates: 0.5, discovery: 0.25, might: 0.25 },
        skill: { id: 'abyssalHunger', value: [0.15, 0.25, 0.4] }, // value = more damage inside a gate or the Abyss
        unlocks: [],
      },
    },
  },

  // The Barracks (unlocked by the Commander core): stationed shadows train with real
  // time; a level costs essence. Expeditions (a later Commander class) send stationed
  // shadows away for time seconds. essence is times (zone + 1).
  barracks: {
    maxLevel: 10,
    baseSlots: 3, slotsPerLevel: 2, // shadows that can be stationed
    upgradeCost: 400, upgradeGrowth: 1.7, // essence for level n + 1 = upgradeCost x upgradeGrowth ^ (n - 1)
    trainRate: 0.3, trainPerLevel: 0.05, // levels of XP per hour of a stationed shadow
    trainCap: 12, // hours that count at most between two visits
    expeditions: {
      scout: { time: 1800, party: 2, essence: 40, items: 0, seals: 0, injury: 0.05 },
      raid: { time: 7200, party: 4, essence: 160, items: 1, rarity: 2, seals: 1, injury: 0.12 },
      siege: { time: 21600, party: 6, essence: 520, items: 2, rarity: 3, seals: 3, injury: 0.2 },
    },
  },

  // The Duel Arena (unlocked by the Blade core): the deadly gate of your zone, fought
  // without your army. cost = essence x (zone + 1); tier = tiers harder; items = more
  // items; essence = more essence (a share); seals = Soul Seals for a win.
  duel: { cost: 150, tier: 2, items: 2, essence: 0.5, seals: 2 },

  // The Rune Workshop (unlocked by the Mage core): essence makes runes stronger (a rune
  // level adds levelBonus of its effect, up to max) or crafts a rune that was not found.
  // Costs are times (rank + 1): infuse per level, craft for a rune.
  runeWorkshop: { max: 3, levelBonus: 0.15, infuse: [300, 900, 2700], craft: 1500 },

  // Fortified Outposts (unlocked by the Tank core): cost = essence per level, times
  // (zone of the outpost + 1). regen = share of max health and mana per second inside;
  // reduction = damage taken less for time seconds after leaving.
  fortify: { max: 3, cost: [500, 1500, 4500], regen: [0.03, 0.05, 0.08], reduction: [0.1, 0.2, 0.3], time: 180 },

  // The Hunt Board (unlocked by the Slayer core): call a hunted monster at once, with a
  // contract (cost = call x factor x (zone + 1) essence; hp / damage = how much tougher; items,
  // rarity = more and better loot; essence = factor; seals = Soul Seals). Every kind of monster
  // hunted down leaves a trophy: each kind gives the bonuses of trophy.
  huntBoard: {
    call: 100,
    contracts: [
      { id: 'normal', cost: 1, hp: 1, damage: 1, items: 0, rarity: 0, essence: 1, seals: 0 },
      { id: 'fierce', cost: 2.5, hp: 1.6, damage: 1.3, items: 1, rarity: 0, essence: 1.6, seals: 1 },
      { id: 'mythic', cost: 6, hp: 2.6, damage: 1.7, items: 2, rarity: 1, essence: 3, seals: 3 },
    ],
    trophy: { damage: 0.004, hp: 0.004 },
  },

  // Rank trial: the last level of a rank is the gate to the next one. Its XP
  // fills up but the level stays until the trial is passed: a golden gate in
  // the camp with the boss of the next zone (at the last level of your rank)
  // and two stages before it. Passing it gives the level, the new rank and its
  // stat points. Dying costs nothing; you can try again. Same fields as a gate
  // difficulty (see gates.difficulties).
  trial: {
    id: 'trial', pos: { x: -11.5, z: 11.5 },
    hp: 2.6, damage: 1.5, items: 3, minRarity: 3, luck: 2.5, eliteAdds: true, color: 0xffd24a,
    stages: ['wave', 'guard'], wave: 10, elite: 0.2, survive: 25, guards: 2,
    essence: 60, // times (rank + 1)
  },

  // The first trial (rank E to D) comes right at the start, so it is much gentler:
  // fewer enemies, weaker hits, a shorter fight.
  trialFirst: {
    id: 'trial', pos: { x: -11.5, z: 11.5 },
    hp: 1.2, damage: 0.7, items: 3, minRarity: 3, luck: 2.5, eliteAdds: false, color: 0xffd24a,
    stages: ['wave', 'guard'], wave: 5, elite: 0.05, survive: 15, guards: 1,
    essence: 60,
  },

  // Hunted monsters: now and then a named champion shows up in the zone you
  // are in, marked on the map (and with a beam) until it is slain or it
  // leaves after ttl seconds. It is much tougher and drops good items.
  hunts: {
    first: 240, // seconds of play in the open before the first one
    every: [420, 720], // seconds until the next one
    ttl: 600, // it leaves after this long
    dist: [60, 150], // how far from the hunter it shows up
    hp: 5, damage: 1.25, xp: 6, // on top of a champion
    items: 2, minRarity: 3, luck: 1.5, essence: 30, // essence times (zone + 1)
  },

  minimap: {
    localRadius: 110, // world units shown around the player (tap for the big map)
    refresh: 0.1, // seconds between two redraws
  },

  // Daily quests: three a day (easy, medium, hard), new ones at midnight. They
  // are about the zone of your rank. n = how many, per difficulty.
  //   essence   per difficulty, times (zone + 1)
  //   rarity    the least rarity of the item, per difficulty
  //   bonus     the least rarity of the extra item when all three are done
  quests: {
    essence: [20, 45, 90],
    rarity: [1, 2, 3],
    bonus: 3,
    // Every claimed quest gives Soul Seals and a choice of one of three rewards:
    // essence, an item, Soul Seals, or a Soul Stone (raises a shadow of a monster
    // kind you pick: tier 0 = normal, 1 = elite, 2 = champion). Per difficulty.
    seals: [1, 2, 3], // always, per quest
    sealBonus: [4, 8, 14], // the Soul Seals option
    stoneTier: [0, 1, 2],
    bonusSeals: 5, // for all three
    // Day streak (a day with a claimed quest; one missed day is forgiven):
    // the reward comes the day the streak reaches the number
    streak: [
      { days: 3, seals: 6 },
      { days: 7, seals: 15, item: 3, xp: 1 },
      { days: 14, seals: 30, stone: 2, key: 1, respec: 1 },
      { days: 30, seals: 60, item: 5, stone: 2, key: 1, xp: 2 },
    ],
    // Double XP Token: for xpBoost.time seconds of play the hunter gets xpBoost.mult times the XP
    // from kills. A Gate Key opens the deadly gate of your zone at keyGate.tier tiers harder
    // than it is now, with keyGate.items more items. At most `max` of each are kept.
    xpBoost: { time: 1800, mult: 2, max: 5 },
    keyGate: { tier: 2, items: 2, max: 5 },
    respec: { max: 5 }, // Respec Tokens: take every Path pick back, no essence needed
    // The Soul Seal shop: seals cost, max per day (0 = unlimited)
    shop: [
      { id: 'stone1', cost: 8, max: 2, tier: 1 },
      { id: 'stone2', cost: 20, max: 1, tier: 2 },
      { id: 'essence', cost: 5, max: 3 }, // essence = 100 x (zone + 1)
      { id: 'revive', cost: 3, max: 0 }, // every fallen shadow stands up
      { id: 'xp', cost: 10, max: 2 }, // a Double XP Token
      { id: 'key', cost: 25, max: 1 }, // a Gate Key
      { id: 'rune', cost: 12, max: 2 }, // a skill rune (one you have not found)
      { id: 'respec', cost: 14, max: 1 }, // a Respec Token
    ],
    kinds: {
      kill: { n: [25, 50, 100] }, // monsters of the zone
      type: { n: [10, 20, 40] }, // one kind of monster of the zone
      elite: { n: [3, 6, 12] }, // elites and champions anywhere
      arise: { n: [3, 6, 12] }, // shadows raised
      chest: { n: [2, 4, 6] }, // chests opened
      stage: { n: [3, 6, 10] }, // gate stages cleared
      gate: { n: [1, 1, 1] }, // a gate of the given difficulty or harder
      outpost: { n: [1, 1, 1] }, // an outpost captured
    },
    pools: [
      ['kill', 'type', 'arise', 'chest'],
      ['type', 'elite', 'stage', 'outpost', 'gate'],
      ['gate', 'elite', 'stage', 'kill'],
    ],
  },

  // Bestiary: every kind of monster gets a page that fills with kills (yours
  // and your army's). steps = kills for name, behaviour, mastered; a mastered
  // kind takes bonus more damage from you and your army.
  // Goals for the middle of the game (core/goals.js). Achievements: stat = what is counted, tiers = the numbers
  // that give a tier, paid in Soul Seals (sealsPerTier by tier number). Weekly: three goals a week from the
  // pools (one per difficulty), numbers grow with the rank when scale is on, claimed for seals and essence
  // (x zone number + 1); all three give a Gate Key, an item and bonus seals.
  goals: {
    sealsPerTier: [2, 3, 4, 6, 8, 12, 16, 20, 25, 30],
    achievements: [
      { id: 'kills', stat: 'kills', tiers: [100, 1000, 5000, 25000, 100000, 300000] },
      { id: 'elites', stat: 'elites', tiers: [10, 100, 500, 2000, 5000] },
      { id: 'bosses', stat: 'bosses', tiers: [1, 10, 50, 200] },
      { id: 'gates', stat: 'gates', tiers: [1, 10, 50, 200, 500] },
      { id: 'stages', stat: 'stages', tiers: [10, 100, 500, 2000] },
      { id: 'hunts', stat: 'hunts', tiers: [1, 5, 15, 50] },
      { id: 'chests', stat: 'chests', tiers: [5, 50, 250, 1000] },
      { id: 'outposts', stat: 'outposts', tiers: [1, 5, 15, 30] },
      { id: 'raised', stat: 'raised', tiers: [10, 100, 500, 2000, 10000] },
      { id: 'casts', stat: 'casts', tiers: [50, 500, 5000, 25000] },
      { id: 'dodges', stat: 'dodges', tiers: [50, 500, 5000, 25000] },
      { id: 'level', stat: 'level', tiers: [10, 25, 50, 100, 200, 300, 450, 650, 850, 1000] },
      { id: 'floor', stat: 'floor', tiers: [1, 10, 25, 50, 100] },
      { id: 'tier', stat: 'tier', tiers: [1, 3, 5, 8, 10] },
      { id: 'mastered', stat: 'mastered', tiers: [1, 10, 25, 50] },
      { id: 'hours', stat: 'hours', tiers: [1, 5, 10, 25, 50, 100] },
      { id: 'streak', stat: 'streak', tiers: [3, 7, 14, 30] },
      { id: 'duels', stat: 'duels', tiers: [1, 10, 50] },
      { id: 'spells', stat: 'spells', tiers: [1, 3, 6, 12] },
    ],
    weekly: {
      rankScale: 0.35,
      seals: [6, 12, 20],
      essence: [60, 120, 240],
      bonusSeals: 10,
      bonusRarity: 3,
      kinds: {
        kills: { n: [300, 700, 1500], scale: true },
        chests: { n: [6, 12, 20] },
        casts: { n: [100, 250, 500] },
        raised: { n: [30, 60, 120], scale: true },
        elites: { n: [12, 25, 50], scale: true },
        stages: { n: [8, 16, 28] },
        gates: { n: [2, 4, 7] },
        bosses: { n: [1, 3, 5] },
      },
      pools: [
        ['kills', 'chests', 'casts', 'raised'],
        ['elites', 'stages', 'gates', 'kills'],
        ['gates', 'stages', 'bosses', 'elites'],
      ],
    },
  },

  bestiary: {
    steps: [1, 25, 100],
    bossSteps: [1, 3, 5],
    bonus: 0.03,
  },

  // ---- shadow army --------------------------------------------------------
  souls: {
    duration: 9, // seconds a soul stays after an enemy dies (elites and bosses: longer)
    tierDuration: 6, // extra seconds per tier
    ariseRange: 6.5, // the Arise button appears within this distance
  },

  arise: {
    cost: [10, 25, 45, 80], // mana per try: normal, elite, champion, boss
    // Chance that a try works. Every soul allows a few tries, then it fades.
    // Enemies below your level always rise. Otherwise:
    // chance[tier] * rankFalloff ^ (ranks the enemy is above you), so one
    // rank above you (e.g. level 10 vs 25) leaves only 7 %.
    chance: [0.9, 0.8, 0.7, 0.6], // at the same level: normal, elite, champion, boss
    rankFalloff: 0.07,
    minChance: 0.01,
    tries: 3,
  },

  shadows: {
    baseSlots: 5, // army slots without Intelligence (each point adds progression.stats.int.slots)
    maxSlots: 40,
    summonCooldown: 2, // seconds between summoning and recalling the army
    tierFactor: [1, 1.8, 2.6, 4], // stat factor: normal, elite, champion, boss

    hpFactor: 0.84, // shadow stats relative to the enemy it was raised from (rank Normal)
    damageFactor: 0.9,
    scale: 0.95,
    followSpeed: 10.5,
    combatSpeedFactor: 1.25, // relative to the enemy's own speed
    teleportDist: 30, // shadows this far from the player are pulled back

    attackRange: 14, // "Attack": hunts enemies this far around the player (+ Perception, see progression.stats.per)
    attackRangeMax: 26,
    guardRange: 9, // "Protect": only fights enemies this close to the player
    // Shadows spread over the enemies: every shadow already on an enemy makes
    // it look this much further away (melee / ranged), so a big army does not
    // pile up on one enemy while others are free.
    crowd: { melee: 1.8, ranged: 0.6 },
    // a melee shadow that cannot get closer (others in the way) strikes from
    // the second row after this many seconds, up to this far past its reach
    blockedTime: 0.3,
    blockedReach: 1.6,

    riseTime: 0.8,
    campRegen: 0.25, // share of max health per second inside the camp
    formation: { firstRadius: 2.8, ringGap: 1.8, firstCount: 6, countStep: 4 },

    xpShare: 0.3, // share of the kill XP for shadows that did not land the kill
    // XP for the next level = xpBase * power of its zone * xpGrowth ^ (level - 1)
    xpBase: 40,
    xpGrowth: 1.12,
    maxLevel: 40,
    levelGrowth: 1.06, // health per shadow level (x10 at level 40)
    // Shadows draw their damage from the hunter (the Shadow Monarch): his
    // weapon, level, Strength and damage bonuses, times share and the
    // shadow's own role, tier, evolution, rank and level. So better gear makes
    // the army stronger too, and a full army deals about as much as the hunter
    // himself. Shadows raised from enemies far below your level get weaker
    // (fresh: (their power / power at your level) ^ freshPower, within
    // freshMin ... freshMax); officers follow your level.
    monarch: { share: 0.055, levelBonus: 0.025, freshPower: 0.25, freshMin: 0.3, freshMax: 1.25 },
    evolveLevels: [5, 12, 22], // shadows evolve at these levels
    evolveScale: 0.18, // size gain per evolution
    evolveBonus: 0.25, // stat gain per evolution

    revive: { cooldown: 12, cooldownPerLevel: 1, cost: 6, costPerLevel: 2 },

    // Ranks of shadows, given in the army tab. mult = health and damage
    // (Elite Knight is about as strong as shadows were before ranks).
    // Every rank above Normal has a limited number (max) and needs a shadow
    // level; a rank can be taken away again. Officers (General and above)
    // carry a name, have no level cap and level up like the hunter: their
    // strength then comes from their own level on the hunter's scale.
    // color = glowing outline on the field (Elite Knight faint, officers bright) and in the army tab.
    ranks: [
      { id: 'normal', mult: 1, color: 0xb8b8c8 },
      { id: 'knight', mult: 1.35, level: 8, max: 10, color: 0x7fb8ff },
      { id: 'eliteKnight', mult: 1.7, level: 16, max: 5, color: 0x5cf0c8 },
      { id: 'general', mult: 2.2, level: 24, max: 3, officer: true, color: 0xffd870 },
      { id: 'commander', mult: 2.7, level: 30, max: 2, officer: true, color: 0xffa040 },
      { id: 'marshal', mult: 3.4, level: 36, max: 1, officer: true, color: 0xff6a8a },
      { id: 'grandMarshal', mult: 4.2, level: 40, max: 1, officer: true, color: 0xe8a0ff },
    ],
    nameMaxLength: 20,

    // Elite, champion and boss shadows get an ability of their role.
    // power grows with the tier: x (1 + tierPower * (tier - 1)).
    tierPower: 0.5,
    abilities: {
      tank: { name: 'taunt', cooldown: 9, radius: 9, duration: 3, reduction: 0.5 },
      melee: { name: 'cleave', cooldown: 6, radius: 3.5, power: 2.5 },
      ranged: { name: 'volley', cooldown: 7, shots: 5, power: 1.2 },
      healer: { name: 'mend', cooldown: 10, radius: 10, heal: 0.25 },
    },

    roles: {
      tank: { hp: 2.2, damage: 0.7, range: 1.9, windup: 0.35, cooldown: 1.4, threat: 2.5 },
      melee: { hp: 1.0, damage: 1.0, range: 1.9, windup: 0.3, cooldown: 1.1, threat: 1 },
      ranged: { hp: 0.7, damage: 0.9, range: 11, windup: 0.35, cooldown: 1.5, threat: 0.8, projectileSpeed: 22 },
      // healers do not attack; heal = health restored per cast
      // healers heal first and shoot weak bolts when nobody needs healing
      healer: { hp: 0.8, damage: 0.5, range: 9, windup: 0, cooldown: 2.5, threat: 0.6, heal: 0.1, projectileSpeed: 20 }, // heal = share of the target's max health
    },
  },

  sim: {
    maxEnemies: 26000,
    maxPacks: 5500,
    activeRadius: 55, // enemies further away are not simulated
    respawnTime: 40,
    respawnMinPlayerDist: 45, // packs only respawn when the player is away
  },

  input: {
    moveDeadzone: 0.14,
    aimDeadzone: 0.28, // attack stick must be dragged this far to aim
  },

  // pixelRatio = upper limit of the render resolution, particles = share of
  // effect particles, decorRadius = view distance of plants and rocks,
  // renderRadius = enemies and shadows further away are not drawn,
  // shadows = soft shadows under characters
  graphics: {
    // "Auto" measures the frame rate while playing and steps down when it
    // stays below lowFps, or up again when it stays above highFps.
    // Before a preset is dropped, the render resolution steps down (scales: share of
    // the preset's resolution); a preset is only dropped once the lowest scale is
    // too slow too. The first 'warm' measurements are shorter, so a new device
    // finds its level quickly.
    auto: { measure: 3, warmMeasure: 1.5, warmRuns: 4, lowFps: 50, highFps: 58, upAfter: 5, scales: [1, 0.85, 0.72, 0.6],
      scaleGain: 1.12, // a step down of the resolution must make it at least this much faster, else the processor is the limit
    },
    bloom: 0.7, // strength of the glow on "ultra"
    // distance haze (render/atmosphere.js): starts 'near' units from the camera, full at 'far'. The camera
    // sees the ground from about 25 (bottom of the screen) to 45 units (top), so the haze tints the top.
    bigLight: 12, // flashes of light reaching this far take a real light; smaller ones glow on the ground (render/effects.js)
    rim: { color: 0xb8b0ff, strength: 0.28 }, // light along the outline of the characters (render/atmosphere.js)
    motes: { color: 0xffffff, vel: [0.2, 0.05, 0.1], wobble: 0.5, size: 0.15, height: 4 }, // zones without their own
    haze: { near: 30, far: 82, color: 0x0d0a16, exposure: 1, tone: 'soft', knee: 0.72, saturation: 1.1 }, // exposure: times the zone's; knee / saturation: of 'soft'
    presets: {
      // lights = flashes of real light at once; shadowMap / shadowRange = size
      // and area of the sun's shadow map; bloom = glowing effects shine; tone = filmic tone mapping,
      // haze = distance haze in the zone's colour, wind = plants sway, rim = light on the outline of the
      // characters (render/atmosphere.js), motes = mood particles of the zone (render/motes.js);
      // bloom 'lite' = the glow from a smaller image (cheaper); lights = only big flashes, small ones glow on the ground
      low: { pixelRatio: 1, particles: 0.4, decorRadius: 44, renderRadius: 30, shadows: true, lights: 1, tone: true, haze: true, wind: false, rim: true, motes: 0 },
      medium: { pixelRatio: 1.25, particles: 0.7, decorRadius: 56, renderRadius: 34, shadows: true, lights: 2, tone: true, haze: true, wind: true, rim: true, motes: 40 },
      high: { pixelRatio: 1.75, particles: 1, decorRadius: 64, renderRadius: 38, shadows: true, realShadows: true, shadowMap: 1536, shadowRange: 26, lights: 3, bloom: 'lite', tone: true, haze: true, wind: true, rim: true, motes: 70 },
      ultra: { pixelRatio: 3, particles: 1.6, decorRadius: 76, renderRadius: 46, shadows: true, realShadows: true, shadowMap: 3072, shadowRange: 34, lights: 5, bloom: true, tone: true, haze: true, wind: true, rim: true, motes: 110 },
    },
  },

  // Kill streak: kills of the hunter within "window" seconds of each other.
  // From "show" kills on it is shown; every tier gives more XP per kill.
  streak: { window: 2.5, show: 3, tiers: [[10, 0.1], [25, 0.2], [50, 0.35], [100, 0.5]] },

  // Automatic backups of every world (IndexedDB): one a day per slot, the
  // newest "perWorld" of each world are kept, "max" per slot in total.
  backups: { every: 20 * 3600 * 1000, perWorld: 2, max: 5 },

  save: {
    autosaveInterval: 60, // seconds of play between two autosaves
    nameMaxLength: 18,
  },

  // Fixed colour palettes of the skin editor (tap to pick).
  palettes: {
    skin: [0xf6d5b8, 0xe2b48c, 0xc99668, 0xa8744a, 0x7c5232, 0x553620, 0xd8c6e8, 0x9fb8c8],
    hair: [0x1b1b26, 0x4a3020, 0x8a5a2b, 0xd8b058, 0xe8e0d0, 0xb03030, 0x3a5ad8, 0x7a3ad8, 0x2aa878, 0xe070b0],
    eyes: [0x9f6bff, 0x4aa3ff, 0x30e8ff, 0x50ff90, 0xffd24a, 0xff5050, 0xff60d0, 0xffffff],
    clothes: [0x23233a, 0x101014, 0x3a2a5a, 0x1e3a5a, 0x1e4a3a, 0x5a2020, 0x6a5a40, 0x8a8a9a, 0xd8d8e0, 0x4a1e4a],
    cape: [0x34205c, 0x101014, 0x5a1020, 0x1e2e6a, 0x1e5a3a, 0xa87a20, 0xe0e0e8, 0x6a2a8a, 0x2a5a8a, 0x8a2a5a],
    aura: [0x8a4dff, 0x4a7bff, 0x30d0ff, 0x40e080, 0xffc030, 0xff4050, 0xff50c0, 0xe8e8ff],
    // second colour of the clothes (collar, cuffs, trim, paint)
    accent: [0x16162a, 0x3a2a5a, 0x5a1a2a, 0xc9a24a, 0xb8c0d0, 0x1e5a6a, 0x2a6a3a, 0x8a4dff, 0xd06030, 0xe8e0d0],
    pants: [0x16162a, 0x101014, 0x2a2238, 0x1e2a40, 0x2a3a2a, 0x4a3020, 0x5a5a68, 0xc8c0b0, 0x3a1a2a, 0x6a4a30],
    leather: [0x18161f, 0x2e1e14, 0x4a3020, 0x6a4a2a, 0x2a2a34, 0x5a1a20, 0x1e2a3a, 0xd8d0c0],
  },

  defaultAppearance: {
    skin: 0xe2b48c,
    hair: 0x1b1b26,
    hairStyle: 0,
    eyes: 0x9f6bff,
    clothes: 0x23233a,
    cape: true,
    capeColor: 0x34205c,
    aura: 0x8a4dff,
  },
};

// Every zone covers the levels of its rank.
CONFIG.world.zones.forEach((z, i) => {
  const L = CONFIG.levels;
  z.level = L.rankLevels[i];
  z.rank = L.rankNames[i];
  z.levelTo = (L.rankLevels[i + 1] || L.maxLevel + 1) - 1;
});
