// pathfinding-ranges.js — where a unit can walk, and what it can reach.
// Movement is Dijkstra over terrain costs: forest and hills are slow, the
// river and ruined wall block outright, enemies block their tile, allies
// can be passed through but never stacked on. Attack reach is a Manhattan
// band, so the archer's dead zone up close is real.

import { MAP_WIDTH, MAP_HEIGHT, terrainAt, isInsideMap, manhattanDistance } from './terrain-map.js';
import { classOf, isAlive } from './unit-classes.js';

export function unitAt(units, x, y) {
  return units.find((u) => isAlive(u) && u.x === x && u.y === y) ?? null;
}

const tileKey = (x, y) => `${x},${y}`;

// Every tile `unit` can end its move on, with the cheapest cost to get
// there and the path taken (the path length feeds the lancer's Charge).
export function computeMovementRange(grid, units, unit) {
  const budget = classOf(unit).move;
  const best = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] }];
  best.set(tileKey(unit.x, unit.y), queue[0]);

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift();
    if (best.get(tileKey(current.x, current.y)).cost < current.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      if (!isInsideMap(nx, ny)) continue;
      const terrain = terrainAt(grid, nx, ny);
      if (!Number.isFinite(terrain.moveCost)) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue; // enemies block
      const cost = current.cost + terrain.moveCost;
      if (cost > budget) continue;
      const known = best.get(tileKey(nx, ny));
      if (known && known.cost <= cost) continue;
      const entry = { x: nx, y: ny, cost, path: [...current.path, { x: nx, y: ny }] };
      best.set(tileKey(nx, ny), entry);
      queue.push(entry);
    }
  }

  // Drop tiles another living unit already stands on (pass-through only),
  // but keep the unit's own tile so "stay and act" is always an option.
  for (const [key, entry] of best) {
    const occupant = unitAt(units, entry.x, entry.y);
    if (occupant && occupant.id !== unit.id) best.delete(key);
  }
  return best;
}

export function movementEntryAt(range, x, y) {
  return range.get(tileKey(x, y)) ?? null;
}

// Tiles a unit standing at (fromX, fromY) could strike: its weapon band.
export function computeAttackTiles(unit, fromX = unit.x, fromY = unit.y) {
  const cls = classOf(unit);
  const tiles = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const d = manhattanDistance({ x: fromX, y: fromY }, { x, y });
      if (d >= cls.minRange && d <= cls.maxRange) tiles.push({ x, y });
    }
  }
  return tiles;
}

export function isInWeaponRange(attacker, target, fromX = attacker.x, fromY = attacker.y) {
  const cls = classOf(attacker);
  const d = manhattanDistance({ x: fromX, y: fromY }, target);
  return d >= cls.minRange && d <= cls.maxRange;
}

// Enemies `unit` could attack if it stood on (fromX, fromY) — used both for
// the red highlights after moving and by the enemy AI to plan its turn.
export function attackableEnemiesFrom(units, unit, fromX = unit.x, fromY = unit.y) {
  return units.filter(
    (u) => isAlive(u) && u.side !== unit.side && isInWeaponRange(unit, u, fromX, fromY),
  );
}

export function healableAlliesFrom(units, unit, fromX = unit.x, fromY = unit.y) {
  return units.filter(
    (u) => isAlive(u) && u.side === unit.side && u.id !== unit.id
      && u.hp < u.maxHp && isInWeaponRange(unit, u, fromX, fromY),
  );
}

// The full danger zone: every tile any living enemy could strike next turn
// (move, then attack). Shown when the player asks "where is it safe?".
export function computeDangerZone(grid, units) {
  const danger = new Set();
  for (const enemy of units) {
    if (!isAlive(enemy) || enemy.side !== 'enemy') continue;
    const range = computeMovementRange(grid, units, enemy);
    for (const entry of range.values()) {
      for (const tile of computeAttackTiles(enemy, entry.x, entry.y)) {
        danger.add(tileKey(tile.x, tile.y));
      }
    }
  }
  return danger;
}

export function isDangerTile(danger, x, y) {
  return danger.has(tileKey(x, y));
}
