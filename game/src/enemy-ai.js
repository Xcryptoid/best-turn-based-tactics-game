// enemy-ai.js — how the Ashen Company thinks. Each enemy scores every tile
// it can reach against every target it could strike from there: expected
// damage and kills are good, eating a counter or standing in the open is
// bad, and fragile banner units (the mender, the archer) are tempting.
// With nobody in reach, it advances on the nearest banner unit, preferring
// cover on the way. It plans with the same forecast the player sees.

import { terrainAt, manhattanDistance } from './terrain-map.js';
import { isAlive, canAttack } from './unit-classes.js';
import { computeMovementRange, attackableEnemiesFrom } from './pathfinding-ranges.js';
import { forecastExchange } from './combat-resolution.js';

function scoreAttackOption(grid, units, enemy, entry, target) {
  // Temporarily stand on the candidate tile so the forecast is exact.
  const home = { x: enemy.x, y: enemy.y, movedTiles: enemy.movedTiles };
  enemy.x = entry.x;
  enemy.y = entry.y;
  enemy.movedTiles = entry.path.length - 1;
  const { strike, counter } = forecastExchange(grid, units, enemy, target);
  enemy.x = home.x;
  enemy.y = home.y;
  enemy.movedTiles = home.movedTiles;

  let score = (strike.damage * strike.hit) / 100; // expected damage
  if (strike.lethal) score += 14; // finishing a unit is worth a lot
  if (target.classKey === 'healer' || target.classKey === 'archer' || target.classKey === 'mage') score += 2.5;
  if (counter) score -= (counter.damage * counter.hit) / 160; // fear the reply
  const terrain = terrainAt(grid, entry.x, entry.y);
  score += terrain.evadeBonus / 12 + terrain.defenseBonus; // end in cover
  return score;
}

function scoreAdvanceTile(grid, units, enemy, entry) {
  const targets = units.filter((u) => isAlive(u) && u.side !== enemy.side);
  if (targets.length === 0) return -Infinity;
  const nearest = Math.min(...targets.map((t) => manhattanDistance(entry, t)));
  const terrain = terrainAt(grid, entry.x, entry.y);
  // Close the distance, but end the move somewhere defensible.
  return -nearest * 2 + terrain.evadeBonus / 10 + terrain.defenseBonus * 1.5;
}

// Plan one enemy's whole activation: { path, target|null }.
export function planEnemyActivation(grid, units, enemy) {
  const range = computeMovementRange(grid, units, enemy);
  let best = null;

  for (const entry of range.values()) {
    if (canAttack(enemy)) {
      for (const target of attackableEnemiesFrom(units, enemy, entry.x, entry.y)) {
        const score = scoreAttackOption(grid, units, enemy, entry, target);
        if (!best || score > best.score) best = { score, entry, target };
      }
    }
  }
  if (best) return { path: best.entry.path, target: best.target };

  // Nobody reachable: advance toward the banner, hugging cover.
  let bestAdvance = null;
  for (const entry of range.values()) {
    const score = scoreAdvanceTile(grid, units, enemy, entry);
    if (!bestAdvance || score > bestAdvance.score) bestAdvance = { score, entry };
  }
  return { path: bestAdvance.entry.path, target: null };
}

// Enemies act in a readable order: captain last, so the player sees the
// company commit before its leader moves.
export function enemyActivationOrder(units) {
  const rank = { stalker: 0, brute: 1, bowman: 2, hexer: 3, captain: 4 };
  return units
    .filter((u) => isAlive(u) && u.side === 'enemy')
    .sort((a, b) => (rank[a.classKey] ?? 9) - (rank[b.classKey] ?? 9) || a.id - b.id);
}
