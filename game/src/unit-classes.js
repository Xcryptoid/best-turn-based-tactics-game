// unit-classes.js — who fights, and how each class bends the rules.
// Every class has its own silhouette, movement, attack range band, and a
// signature trick the others cannot copy, so positioning choices matter:
// the archer cannot shoot point-blank, the lancer wants a running start,
// the mage splashes clustered enemies, and the healer never attacks.

export const UNIT_CLASSES = {
  // ---- The banner force (player) ----
  blade: {
    key: 'blade', title: 'Banner Blade', side: 'player',
    maxHp: 26, attack: 10, defense: 5, skill: 88, evade: 12,
    move: 5, minRange: 1, maxRange: 1, weapon: 'Oath Sword',
    ability: 'Shieldwall: +3 defense when standing beside an ally.',
    colors: { cloak: '#2e6fb7', trim: '#f2c14e', skin: '#f0c8a0' },
  },
  lancer: {
    key: 'lancer', title: 'Ford Lancer', side: 'player',
    maxHp: 24, attack: 10, defense: 4, skill: 84, evade: 16,
    move: 7, minRange: 1, maxRange: 1, weapon: 'Ash Lance',
    ability: 'Charge: +4 damage after moving 3 or more tiles.',
    colors: { cloak: '#2f9e6e', trim: '#e8f2e4', skin: '#c98a5a' },
  },
  archer: {
    key: 'archer', title: 'Hill Archer', side: 'player',
    maxHp: 19, attack: 9, defense: 2, skill: 92, evade: 20,
    move: 5, minRange: 2, maxRange: 3, weapon: 'Yew Longbow',
    ability: 'Deadeye: range 2-3, cannot shoot adjacent foes. Hills steady her aim.',
    colors: { cloak: '#7a4fb0', trim: '#ffd9ec', skin: '#f0c8a0' },
  },
  mage: {
    key: 'mage', title: 'Ember Mage', side: 'player',
    maxHp: 18, attack: 12, defense: 1, skill: 86, evade: 14,
    move: 4, minRange: 1, maxRange: 2, weapon: 'Cinder Tome',
    ability: 'Emberburst: enemies beside the target take half damage.',
    colors: { cloak: '#c4502e', trim: '#ffe3a3', skin: '#8a5a3b' },
  },
  healer: {
    key: 'healer', title: 'Field Mender', side: 'player',
    maxHp: 20, attack: 0, defense: 2, skill: 100, evade: 18,
    move: 5, minRange: 1, maxRange: 2, weapon: 'Mending Staff',
    ability: 'Mend: restore 13 HP to an ally at range 1-2. Cannot attack.',
    healPower: 13,
    colors: { cloak: '#e8e2d4', trim: '#c4502e', skin: '#f0c8a0' },
  },
  // ---- The Ashen Company (enemy) ----
  brute: {
    key: 'brute', title: 'Ash Brute', side: 'enemy',
    maxHp: 28, attack: 11, defense: 4, skill: 78, evade: 6,
    move: 4, minRange: 1, maxRange: 1, weapon: 'Cinder Axe',
    ability: 'Slow, heavy, and hard to move.',
    colors: { cloak: '#5a3b47', trim: '#d98a4b', skin: '#c98a5a' },
  },
  stalker: {
    key: 'stalker', title: 'River Stalker', side: 'enemy',
    maxHp: 20, attack: 9, defense: 2, skill: 90, evade: 26,
    move: 6, minRange: 1, maxRange: 1, weapon: 'Glass Dagger',
    ability: 'Fast and slippery — hard to hit in the open.',
    colors: { cloak: '#33424f', trim: '#9fd8d2', skin: '#f0c8a0' },
  },
  hexer: {
    key: 'hexer', title: 'Ash Hexer', side: 'enemy',
    maxHp: 18, attack: 11, defense: 1, skill: 84, evade: 12,
    move: 4, minRange: 1, maxRange: 2, weapon: 'Hex Brand',
    ability: 'Burns from two tiles away.',
    colors: { cloak: '#6e2b3a', trim: '#ffb3c2', skin: '#8a5a3b' },
  },
  bowman: {
    key: 'bowman', title: 'Ash Bowman', side: 'enemy',
    maxHp: 19, attack: 8, defense: 2, skill: 88, evade: 16,
    move: 5, minRange: 2, maxRange: 3, weapon: 'Short Bow',
    ability: 'Shoots over the river; helpless up close.',
    colors: { cloak: '#4a4a55', trim: '#c9c9d6', skin: '#c98a5a' },
  },
  captain: {
    key: 'captain', title: 'Company Captain', side: 'enemy',
    maxHp: 30, attack: 12, defense: 5, skill: 90, evade: 14,
    move: 5, minRange: 1, maxRange: 1, weapon: 'Sable Blade',
    ability: 'The company breaks when she falls — rout them all.',
    colors: { cloak: '#23232e', trim: '#f2c14e', skin: '#f0c8a0' },
  },
};

let nextUnitId = 1;

export function createUnit(classKey, name, x, y) {
  const cls = UNIT_CLASSES[classKey];
  return {
    id: nextUnitId++,
    classKey,
    title: cls.title,
    name,
    side: cls.side,
    x, y,
    hp: cls.maxHp,
    maxHp: cls.maxHp,
    acted: false,
    movedTiles: 0,
    flashUntil: 0,
    flashText: '',
    flashColor: '#ffffff',
  };
}

export function classOf(unit) {
  return UNIT_CLASSES[unit.classKey];
}

export function isAlive(unit) {
  return unit.hp > 0;
}

export function canAttack(unit) {
  return classOf(unit).attack > 0;
}

export function canHeal(unit) {
  return (classOf(unit).healPower ?? 0) > 0;
}
