// terrain-map.js — the battlefield: an 11x8 grid, what each tile does, and
// where both forces deploy. Terrain is a tactical choice, not decoration:
// forest hides you, hills steady your aim, the river splits the map, and the
// old fort patches wounds at the start of your turn.

export const MAP_WIDTH = 11;
export const MAP_HEIGHT = 8;

// Legend: . plain   F forest   H hill   ~ river   B bridge   + fort   # wall
const MAP_ROWS = [
  '..F...~..F.',
  '.H..F.~.H..',
  '...F..~..#.',
  '..+...B..F.',
  '.F..H.~....',
  '....F.~.H..',
  '..H...~..F.',
  '...F..~....',
];

export const TERRAIN = {
  plain:  { key: 'plain',  name: 'Meadow',    moveCost: 1,        evadeBonus: 0,  hitBonus: 0,  defenseBonus: 0, heals: 0, blurb: 'Open ground. No bonus.' },
  forest: { key: 'forest', name: 'Pinewood',  moveCost: 2,        evadeBonus: 20, hitBonus: 0,  defenseBonus: 1, heals: 0, blurb: '+20 evade, +1 defense. Slow to cross.' },
  hill:   { key: 'hill',   name: 'High Hill', moveCost: 2,        evadeBonus: 10, hitBonus: 15, defenseBonus: 1, heals: 0, blurb: '+15 hit, +10 evade, +1 defense. Slow to climb.' },
  river:  { key: 'river',  name: 'Ember River', moveCost: Infinity, evadeBonus: 0, hitBonus: 0,  defenseBonus: 0, heals: 0, blurb: 'Impassable. Cross at the bridge.' },
  bridge: { key: 'bridge', name: 'Stone Bridge', moveCost: 1,     evadeBonus: 0,  hitBonus: 0,  defenseBonus: 0, heals: 0, blurb: 'The only way across the river.' },
  fort:   { key: 'fort',   name: 'Old Fort',  moveCost: 1,        evadeBonus: 15, hitBonus: 0,  defenseBonus: 2, heals: 5, blurb: '+15 evade, +2 defense, heals 5 each turn.' },
  wall:   { key: 'wall',   name: 'Ruined Wall', moveCost: Infinity, evadeBonus: 0, hitBonus: 0, defenseBonus: 0, heals: 0, blurb: 'Broken stone. Blocks movement.' },
};

const GLYPH_TO_TERRAIN = {
  '.': 'plain', F: 'forest', H: 'hill', '~': 'river',
  B: 'bridge', '+': 'fort', '#': 'wall',
};

export function buildTerrainGrid() {
  return MAP_ROWS.map((row) =>
    [...row].map((glyph) => TERRAIN[GLYPH_TO_TERRAIN[glyph]]),
  );
}

export function terrainAt(grid, x, y) {
  if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return null;
  return grid[y][x];
}

export function isInsideMap(x, y) {
  return x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT;
}

export function manhattanDistance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

// Where each named unit starts. The banner force holds the west bank; the
// Ashen Company comes over the bridge from the east.
export const PLAYER_DEPLOYMENT = [
  { classKey: 'blade',  name: 'Serin',  x: 3, y: 3 },
  { classKey: 'lancer', name: 'Tova',   x: 2, y: 5 },
  { classKey: 'archer', name: 'Wren',   x: 1, y: 2 },
  { classKey: 'mage',   name: 'Ilya',   x: 1, y: 4 },
  { classKey: 'healer', name: 'Maren',  x: 0, y: 3 },
];

export const ENEMY_DEPLOYMENT = [
  { classKey: 'brute',   name: 'Ghor',    x: 8, y: 3 },
  { classKey: 'stalker', name: 'Vess',    x: 9, y: 5 },
  { classKey: 'hexer',   name: 'Ondine',  x: 10, y: 2 },
  { classKey: 'bowman',  name: 'Rook',    x: 10, y: 4 },
  { classKey: 'brute',   name: 'Bramm',   x: 9, y: 1 },
  { classKey: 'captain', name: 'Captain Sable', x: 10, y: 6 },
];

export const OBJECTIVE_TEXT = 'Rout the Ashen Company — defeat all 6 enemy units. If your whole banner falls, the ford is lost.';
