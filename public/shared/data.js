// All game content and balance numbers live here. Change these to retune the game.
// One shared open world. Everyone online is in it together.
export const SERVER = { name: 'Original Server Pre Game 2026 Edition', max: 100 };
export const MAX_LEVEL = 100, MAX_SKILL = 100, GEAR_CAP = 30, SPEED = 7;

// Every class has exactly four buttons: basic, heavy, area, survival.
// mul = damage multiplier, cd = cooldown (s), cost/gain = energy.
export const CLASSES = {
  bruiser: {
    name: 'Bruiser', blurb: 'Sword and shield. Hard to kill, stuns up close.', hp: 1.25, dmg: 1, color: 0xb8412c,
    ab: [
      { name: 'Strike', icon: 'sword', cd: 0, gain: 9, mul: 1, range: 3.4, tip: 'Quick hit that builds energy.' },
      { name: 'Shield Bash', icon: 'shield', cd: 6, cost: 25, mul: 2.1, range: 3.4, stun: 1.3, tip: 'Heavy hit that stuns.' },
      { name: 'Whirl', icon: 'spin', cd: 8, cost: 30, mul: 1.4, aoe: 5, self: true, tip: 'Hits everything around you.' },
      { name: 'Hold Fast', icon: 'heart', cd: 22, heal: 0.35, guard: 6, buff: true, tip: 'Heal, and take less damage for 6 seconds.' },
    ],
  },
  slinger: {
    name: 'Slinger', blurb: 'Bow from a distance. Slows prey and outruns it.', hp: 1, dmg: 1.02, color: 0x3f7d4a,
    ab: [
      { name: 'Quick Shot', icon: 'arrow', cd: 0, gain: 9, mul: 0.92, range: 15, shot: 'arrow', tip: 'Fast arrow that builds energy.' },
      { name: 'Pinning Shot', icon: 'pin', cd: 6, cost: 25, mul: 2, range: 15, slow: 4, shot: 'arrow', tip: 'Heavy arrow that slows.' },
      { name: 'Volley', icon: 'rain', cd: 8, cost: 32, mul: 1.35, range: 15, aoe: 4.5, tip: 'Rains arrows around your target.' },
      { name: 'Windstep', icon: 'wind', cd: 20, heal: 0.22, haste: 4, buff: true, tip: 'Heal and sprint for 4 seconds.' },
    ],
  },
  hexer: {
    name: 'Hexer', blurb: 'Fire and frost. Fragile, with the biggest hits.', hp: 0.9, dmg: 1.12, color: 0x5a4a9c,
    ab: [
      { name: 'Firebolt', icon: 'flame', cd: 0, gain: 9, mul: 0.95, range: 14, shot: 'fire', tip: 'Bolt of fire that builds energy.' },
      { name: 'Ice Lance', icon: 'ice', cd: 7, cost: 25, mul: 2.2, range: 14, root: 1.8, shot: 'ice', tip: 'Heavy hit that freezes feet in place.' },
      { name: 'Meteor', icon: 'meteor', cd: 10, cost: 38, mul: 1.8, range: 14, aoe: 5, tip: 'Crashes down around your target.' },
      { name: 'Ward', icon: 'ward', cd: 20, shield: 0.4, buff: true, tip: 'Shield that soaks up damage for 8 seconds.' },
    ],
  },
};

// The two sides. Slots 3 and 4 get a side-specific name and particle look; the numbers are identical.
// Farmers start in Boondock and fight their way east. Big Business starts in the city and buys its way west.
export const TEAMS = {
  farm: { name: 'Farmers', one: 'Farmer', color: 0x7fb52e, css: '#8fce2f', motto: 'Start in a small town. Fight your way to the big city.', ab: { 2: 'Manure Storm', 3: 'Country Strong' } },
  corp: { name: 'Big Business', one: 'Suit', color: 0x3f8fe0, css: '#5aa9ff', motto: 'Start in the big city. Take over the Midwest.', ab: { 2: 'Paperwork Tornado', 3: 'Golden Parachute' } },
};
export const other = (t) => (t === 'farm' ? 'corp' : 'farm');
// side = this character has already picked. Everyone else chooses.
export const CHARS = {
  farmerjoe: { name: 'Farmer Joe', side: 'farm' }, farmerjo: { name: 'Farmer Jo', side: 'farm' }, bizman: { name: 'Businessman', side: 'corp' }, bizwoman: { name: 'Businesswoman', side: 'corp' },
  emoguy: { name: 'Emo guy' }, emogirl: { name: 'Emo girl' }, gymbro: { name: 'Gym bro' }, granny: { name: 'Biker granny' }, lunchlady: { name: 'Lunch lady' }, wizard: { name: 'Mall wizard' },
};

// Attack rhythm. Every attack takes one swing. Press the next one right as the swing ends to chain:
// each link makes the next swing faster and harder. Mashing early breaks the chain.
export const BEAT = { swing: 800, early: 130, perfect: 130, good: 320, max: 5, fast: 0.06, dmg: 0.05 };
export const swingMs = (combo) => BEAT.swing * (1 - BEAT.fast * combo);
/** d = milliseconds after the swing ended (negative = before). */
export const judge = (d, fumbled) => (d < (fumbled ? 0 : -BEAT.early) ? 'early' : fumbled || d > BEAT.good ? 'late' : d <= BEAT.perfect ? 'perfect' : 'good');
export const nextCombo = (c, q) => (q === 'perfect' ? Math.min(BEAT.max, c + 1) : q === 'good' ? c : 0);
export const WAR = { pk: 25, boss: 10, quest: 5, chest: 2, kill: 1, throne: 1, turf: 20 };
// Who holds each stretch of road. +100 = all Farmers, -100 = all Big Business. Beating monsters there pushes it your way.
export const TURF0 = { meadow: 100, gloam: 50, cinder: 0, frost: -50, march: -100 };
export const turfPush = (d) => (d.boss ? 4 : 0.2 + d.lvl / 200);
export const holder = (v) => (v > 5 ? 'farm' : v < -5 ? 'corp' : '');
export const TURF_XP = 0.1;

export const ZONES = { town: { name: 'Boondock' }, meadow: { name: 'The Cornfields' }, gloam: { name: 'The Northwoods' }, cinder: { name: 'The Rust Belt' }, frost: { name: 'Lake Effect' }, march: { name: 'The Turnpike' }, city: { name: 'The Big City' } };
/** The road west to east. Farmers level up in this order, Big Business in reverse. */
export const ROAD = ['meadow', 'gloam', 'cinder', 'frost', 'march'];
export const zoneStep = (z, team) => (team === 'corp' ? 4 - ROAD.indexOf(z) : ROAD.indexOf(z));
export function zoneSub(z, team) { if (z === 'town') return team === 'corp' ? 'Acquisition target' : 'Population: you'; if (z === 'city') return team === 'corp' ? 'Head office' : 'You made it out'; const i = zoneStep(z, team); return `Levels ${i * 20 || 1} to ${i * 20 + 20}`; }
// shape + colours drive the procedural models in js/models.js; band = how far along the road (x) they live.
// side = whose route they are on: they only pick fights with that side, but anyone may hit them.
export const MOBS = {
  mudling: { name: 'Mud Nugget', lvl: 1, zone: 'meadow', side: 'farm', band: [-326, -250], n: 16, shape: 'slime', c: [0x7a6a3a, 0xa9b04a], size: 1 },
  goose: { name: 'Angry Goose', lvl: 4, zone: 'meadow', side: 'farm', band: [-276, -235], n: 11, shape: 'bird', c: [0xf4f0e6, 0xff8a1a], size: 0.95, aggro: 5, fast: 1.1 },
  boar: { name: 'Sweaty Hog', lvl: 8, zone: 'meadow', side: 'farm', band: [-262, -218], n: 12, shape: 'beast', c: [0x8a5a48, 0xf0c8b0], size: 1, tusk: 1 },
  bandit: { name: 'Sock Bandit', lvl: 13, zone: 'meadow', side: 'farm', band: [-240, -202], n: 11, shape: 'human', c: [0x6d3b2e, 0x3a2d28], size: 1, aggro: 8 },
  scarecrow: { name: 'Sad Scarecrow', lvl: 18, zone: 'meadow', side: 'farm', band: [-226, -200], n: 9, shape: 'human', c: [0xb08a3a, 0x4a5a8a], size: 1.05, aggro: 7 },
  wolf: { name: 'Unwashed Wolf', lvl: 23, zone: 'gloam', side: 'farm', band: [-200, -150], n: 13, shape: 'beast', c: [0x4b5563, 0x9aa6b2], size: 1, aggro: 9, fast: 1.2 },
  spider: { name: 'Armpit Spider', lvl: 29, zone: 'gloam', side: 'farm', band: [-165, -115], n: 13, shape: 'spider', c: [0x3b2c3f, 0xb04ad0], size: 1, aggro: 8 },
  wight: { name: 'Night Shift Zombie', lvl: 35, zone: 'gloam', side: 'farm', band: [-135, -92], n: 12, shape: 'human', c: [0x5f7a6d, 0x9fe0c0], size: 1.1, aggro: 9 },
  imp: { name: 'Hot Sauce Imp', lvl: 43, zone: 'cinder', side: 'farm', band: [-90, -40], n: 14, shape: 'human', c: [0xc2431f, 0x401510], size: 0.75, horns: 1, aggro: 8, fast: 1.1 },
  golem: { name: 'Pothole Golem', lvl: 49, zone: 'cinder', side: 'farm', band: [-55, -5], n: 12, shape: 'golem', c: [0x4a4240, 0xff7a2a], size: 1.4, aggro: 7, fast: 0.8 },
  robot: { name: 'Laid-off Robot', lvl: 55, zone: 'cinder', side: 'farm', band: [-25, 20], n: 11, shape: 'golem', c: [0x8a6a52, 0x5ae0ff], size: 1.1, aggro: 9 },
  stalker: { name: 'Frosty Stray', lvl: 63, zone: 'frost', side: 'farm', band: [20, 70], n: 13, shape: 'beast', c: [0xc7dbe6, 0x5a90b5], size: 1.2, aggro: 9, fast: 1.2 },
  revenant: { name: 'Frozen Intern', lvl: 69, zone: 'frost', side: 'farm', band: [55, 105], n: 12, shape: 'human', c: [0x7fa3b8, 0xd8f4ff], size: 1.15, aggro: 9 },
  yeti: { name: 'Lake Effect Yeti', lvl: 75, zone: 'frost', side: 'farm', band: [85, 130], n: 10, shape: 'golem', c: [0xeaf4fa, 0x4a90d0], size: 1.5, aggro: 8, fast: 0.9 },
  raider: { name: 'Toll Booth Bandit', lvl: 83, zone: 'march', side: 'farm', band: [130, 175], n: 13, shape: 'human', c: [0x5a2024, 0x2a2226], size: 1.1, aggro: 9 },
  knight: { name: 'Road Rage Knight', lvl: 89, zone: 'march', side: 'farm', band: [160, 205], n: 12, shape: 'human', c: [0x33363f, 0xc23a3a], size: 1.25, horns: 1, aggro: 9 },
  rat: { name: 'Pizza Rat', lvl: 95, zone: 'march', side: 'farm', band: [185, 220], n: 11, shape: 'beast', c: [0x5a5048, 0xe8a8a0], size: 1.35, aggro: 9, fast: 1.2 },
  cob: { name: 'Colonel Cob', lvl: 20, zone: 'meadow', side: 'farm', at: [-216, -76], shape: 'human', c: [0xf2c832, 0x4f8a2a], size: 2, crown: 1, aggro: 9, boss: 1, hpx: 6, dmgx: 1.2 },
  antlerjaw: { name: 'Big Buck Randy', lvl: 40, zone: 'gloam', side: 'farm', at: [-106, -74], shape: 'beast', c: [0x4a3a2c, 0xd8cba0], size: 2.1, antlers: 1, aggro: 9, boss: 1, hpx: 7, dmgx: 1.25 },
  drake: { name: 'Taco Tuesday Dragon', lvl: 60, zone: 'cinder', side: 'farm', at: [-66, -78], shape: 'beast', c: [0x7a2418, 0xf0a040], size: 2.3, wings: 1, aggro: 10, boss: 1, hpx: 9, dmgx: 1.35 },
  queen: { name: 'The Ice Queen of HR', lvl: 80, zone: 'frost', side: 'farm', at: [112, -78], shape: 'human', c: [0x9cc9e6, 0xf4fbff], size: 2, robe: 1, crown: 1, aggro: 10, boss: 1, hpx: 11, dmgx: 1.45 },
  morgrave: { name: 'Lord Skidmark', lvl: 100, zone: 'march', side: 'farm', at: [204, -78], shape: 'human', c: [0x23252b, 0x8fe04a], size: 2.6, horns: 1, crown: 1, aggro: 11, boss: 1, hpx: 14, dmgx: 1.5 },
  // Big Business route, east to west
  spam: { name: 'Spam Blob', lvl: 1, zone: 'march', side: 'corp', band: [192, 221], n: 14, shape: 'slime', c: [0xe07a9a, 0xffd0dc], size: 1 },
  pigeon: { name: 'Rude Pigeon', lvl: 4, zone: 'march', side: 'corp', band: [178, 214], n: 10, shape: 'bird', c: [0x7a8494, 0xff8a5a], size: 0.85, aggro: 5, fast: 1.1 },
  raccoon: { name: 'Raccoon Intern', lvl: 8, zone: 'march', side: 'corp', band: [163, 200], n: 11, shape: 'beast', c: [0x6a6a72, 0xd8d8de], size: 0.85, fast: 1.1 },
  cop: { name: 'Parking Cop', lvl: 13, zone: 'march', side: 'corp', band: [146, 182], n: 10, shape: 'human', as: 'wight', c: [0x2a3a6a, 0x1c2238], size: 1, aggro: 8 },
  toll: { name: 'Toll Robot', lvl: 18, zone: 'march', side: 'corp', band: [130, 160], n: 9, shape: 'golem', c: [0xe0b030, 0xff4a3a], size: 0.95, aggro: 7 },
  hockey: { name: 'Loose Hockey Player', lvl: 23, zone: 'frost', side: 'corp', band: [92, 130], n: 11, shape: 'human', as: 'knight', c: [0xc8323a, 0xf0f0f0], size: 1.1, aggro: 9, fast: 1.2 },
  icefish: { name: 'Bitter Ice Fisher', lvl: 29, zone: 'frost', side: 'corp', band: [58, 100], n: 11, shape: 'human', as: 'revenant', c: [0x3f6a5a, 0x4a3a30], size: 1.05, aggro: 8 },
  slush: { name: 'Slush Golem', lvl: 35, zone: 'frost', side: 'corp', band: [20, 66], n: 10, shape: 'golem', c: [0x9ab0be, 0x6a4a3a], size: 1.3, aggro: 8, fast: 0.9 },
  rustdog: { name: 'Junkyard Dog', lvl: 43, zone: 'cinder', side: 'corp', band: [-18, 20], n: 11, shape: 'beast', c: [0x8a4a2a, 0xc8a080], size: 1.15, aggro: 9, fast: 1.2 },
  overtime: { name: 'Overtime Zombie', lvl: 49, zone: 'cinder', side: 'corp', band: [-56, -8], n: 11, shape: 'human', as: 'wight', c: [0xd07a2a, 0x3a4250], size: 1.1, aggro: 8 },
  forklift: { name: 'Haunted Forklift', lvl: 53, zone: 'cinder', side: 'corp', band: [-90, -45], n: 10, shape: 'golem', c: [0xe8a020, 0x9fe04f], size: 1.35, aggro: 8 },
  lumber: { name: 'Lumberjack, No Shirt', lvl: 63, zone: 'gloam', side: 'corp', band: [-130, -90], n: 11, shape: 'human', as: 'morgrave', c: [0xb83a2a, 0x3a4a6a], size: 1.2, aggro: 9 },
  moose: { name: 'Moose With a Grudge', lvl: 69, zone: 'gloam', side: 'corp', band: [-165, -118], n: 11, shape: 'beast', c: [0x5a4030, 0xb09a78], size: 1.5, antlers: 1, aggro: 9, fast: 1.1 },
  webber: { name: 'Cabin Spider', lvl: 72, zone: 'gloam', side: 'corp', band: [-200, -152], n: 10, shape: 'spider', c: [0x6a4a2a, 0xff5a3a], size: 1.4, aggro: 9 },
  stalk: { name: 'Corn Stalker', lvl: 83, zone: 'meadow', side: 'corp', band: [-235, -200], n: 11, shape: 'human', as: 'scarecrow', c: [0x8aa03a, 0x5a4a2a], size: 1.2, aggro: 9 },
  fork: { name: 'Pitchfork Phantom', lvl: 89, zone: 'meadow', side: 'corp', band: [-272, -226], n: 11, shape: 'human', as: 'revenant', c: [0x4a5a6a, 0xc8d8e0], size: 1.2, aggro: 9 },
  tractor: { name: 'Runaway Tractor', lvl: 95, zone: 'meadow', side: 'corp', band: [-326, -258], n: 11, shape: 'golem', c: [0x2f8a3a, 0xffd21f], size: 1.6, aggro: 9, fast: 1.1 },
  tollmaster: { name: 'The Toll Master', lvl: 20, zone: 'march', side: 'corp', at: [204, 78], shape: 'human', as: 'raider', c: [0xd8a020, 0x3a3a44], size: 2, crown: 1, aggro: 9, boss: 1, hpx: 6, dmgx: 1.2 },
  zamboni: { name: 'Zamboni Zeke', lvl: 40, zone: 'frost', side: 'corp', at: [112, 80], shape: 'golem', c: [0x4a90d0, 0xffffff], size: 2.1, aggro: 9, boss: 1, hpx: 7, dmgx: 1.25 },
  foreman: { name: 'Foreman Frank', lvl: 60, zone: 'cinder', side: 'corp', at: [-6, 78], shape: 'human', as: 'morgrave', c: [0xe8801a, 0x3a3a44], size: 2.2, crown: 1, aggro: 10, boss: 1, hpx: 9, dmgx: 1.35 },
  bigfoot: { name: 'Bigfoot, Landlord', lvl: 80, zone: 'gloam', side: 'corp', at: [-178, 78], shape: 'golem', c: [0x5a4028, 0xffb04a], size: 2.3, aggro: 10, boss: 1, hpx: 11, dmgx: 1.45 },
  mabarley: { name: 'Ma Barley', lvl: 100, zone: 'meadow', side: 'corp', at: [-222, 80], shape: 'human', as: 'queen', c: [0xc8443a, 0xf2c832], size: 2.4, robe: 1, crown: 1, aggro: 11, boss: 1, hpx: 14, dmgx: 1.5 },
};
export const BOSSES = Object.keys(MOBS).filter((k) => MOBS[k].boss);

export const SKILLS = {
  wood: { name: 'Woodcutting', verb: 'Chopping' }, mine: { name: 'Mining', verb: 'Mining' }, fish: { name: 'Fishing', verb: 'Fishing' },
  smith: { name: 'Smithing', verb: 'Forging' }, cook: { name: 'Cooking', verb: 'Cooking' },
};
export const TIER_SKILL = [1, 15, 30, 50, 70];
export const TIER_LEVEL = [1, 20, 40, 60, 80];
export const TIER_XP = [20, 45, 90, 160, 260];
export const tierZone = (t, team) => ROAD[team === 'corp' ? 5 - t : t - 1];
export const WOODS = ['Oak', 'Mulletpine', 'Charwood', 'Rimepine', 'Blackthorn'];
export const ORES = ['Copper', 'Iron', 'Cinderite', 'Coldsilver', 'Skidsteel'];
export const ORE_COLORS = [0xc97a45, 0x9aa3ad, 0xff6a2a, 0x9fd8f5, 0x9be04f];
export const FISH = ['Minnow', 'Brown Trout', 'Lavafin', 'Ice Pike', 'Black Eel'];
export const NODE_KIND = { tree: { skill: 'wood', mat: 'w', names: WOODS, tail: '' }, rock: { skill: 'mine', mat: 'o', names: ORES, tail: ' vein' }, pool: { skill: 'fish', mat: 'f', names: FISH, tail: ' shoal' } };
export function matName(m) {
  const t = m.slice(1) - 1;
  return { w: WOODS[t] + ' logs', o: ORES[t] + ' ore', f: 'Raw ' + FISH[t].toLowerCase(), m: 'Cooked ' + FISH[t].toLowerCase() }[m[0]];
}
export const matValue = (m) => ({ w: 2, o: 3, f: 3, m: 6 })[m[0]] * [1, 2, 4, 7, 11][m.slice(1) - 1];
export const mealHeal = (t) => [120, 380, 750, 1200, 1800][t - 1];
export const tierFor = (lvl) => Math.min(5, 1 + Math.floor(lvl / 20));

export const RARITY = [
  { name: 'Common', mul: 1, w: 62 }, { name: 'Fine', mul: 1.13, w: 25 }, { name: 'Rare', mul: 1.28, w: 9.5 },
  { name: 'Epic', mul: 1.45, w: 3 }, { name: 'Legendary', mul: 1.68, w: 0.5 },
];
export const SLOTS = { weapon: { name: 'Weapon', base: [6, 45, 100, 170, 250] }, armor: { name: 'Armor', base: [5, 30, 65, 110, 165] }, charm: { name: 'Charm', base: [2, 4, 6, 9, 12] } };
const GEAR_NAMES = {
  weapon: { bruiser: 'Blade', slinger: 'Bow', hexer: 'Staff' }, armor: { bruiser: 'Plate', slinger: 'Leathers', hexer: 'Robes' }, charm: { bruiser: 'Signet', slinger: 'Talisman', hexer: 'Focus' },
};
export const gearName = (g, cls) => `${ORES[g.t - 1]} ${GEAR_NAMES[g.s][cls]}${g.u ? ' +' + g.u : ''}`;
export const gearPower = (g) => (g ? Math.round(SLOTS[g.s].base[g.t - 1] * RARITY[g.r].mul * (1 + 0.05 * (g.u || 0)) * 10) / 10 : 0);
export const gearValue = (g) => Math.round([8, 40, 110, 240, 480][g.t - 1] * [1, 1.6, 3, 7, 20][g.r]);
export const craftCost = (s, t) => ({ ['o' + t]: { weapon: 6, armor: 8, charm: 4 }[s], ['w' + t]: { weapon: 3, armor: 2, charm: 4 }[s] });
export const upgradeCost = (g) => ({ gold: Math.round(20 * g.t * g.t * (1 + (g.u || 0)) ** 1.6), ore: 2 + (g.u || 0) });
export const MAX_UPGRADE = 10;

export const xpAt = (l) => Math.round(45 * (l - 1) ** 2.4);
export const skillXpAt = (l) => Math.round(30 * (l - 1) ** 2);
const levelFrom = (xp, f, max) => { let l = 1; while (l < max && xp >= f(l + 1)) l++; return l; };
export const levelOf = (xp) => levelFrom(xp, xpAt, MAX_LEVEL);
export const skillLevelOf = (xp) => levelFrom(xp, skillXpAt, MAX_SKILL);
export const totalXp = (s) => s.xp + Object.values(s.skills).reduce((a, b) => a + b, 0);
/** Your level counting every kind of experience. This is what decides player fights, not gear. */
export const totalLvl = (s) => levelOf(totalXp(s));
/** 0.8% per level of difference, never more than 30% either way: rhythm can beat a modest level gap. */
export const pvpEdge = (a, b) => Math.min(1.3, Math.max(0.7, 1 + (a - b) * 0.008));
export const PVP_HIT = 0.06; // a plain hit takes this share of an equal player's health
export const mobHp = (d) => Math.round((58 + d.lvl * 30 + d.lvl * d.lvl * 0.35) * (d.hpx || 1));
export const mobDmg = (d) => (5 + d.lvl * 3.4) * (d.dmgx || 1);
export const mobXp = (d) => Math.round((14 + d.lvl * 9) * (d.boss ? 9 : 1));

// Your home base in the Big City. Each step up: 10 more bag slots, 2% more experience, and free rides home.
export const HOMES = [{ name: 'Couch on 3rd Street', cost: 2000, lvl: 1 }, { name: 'Studio facing a wall', cost: 9000, lvl: 40 }, { name: 'Loft above the pizza place', cost: 30000, lvl: 70 }, { name: 'Penthouse', cost: 90000, lvl: 100 }, { name: 'The whole building', cost: 300000, lvl: 100 }];
export const bagCap = (s) => GEAR_CAP + (s.home || 0) * 10;
export const CLAN_COST = 1000, CLAN_MAX = 30;
export const clanLevel = (pts) => 1 + Math.floor(Math.sqrt(pts / 150));
export const EMOTES = ['wave', 'cheer', 'bow', 'dance'];
