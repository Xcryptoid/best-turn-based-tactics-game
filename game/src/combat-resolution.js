// combat-resolution.js — one honest set of numbers, used twice: first to
// show the player a forecast (damage, hit chance, counterattack, and *why*),
// then to resolve the blow with exactly those numbers. No hidden modifiers.

import { terrainAt, manhattanDistance } from './terrain-map.js';
import { classOf, isAlive } from './unit-classes.js';
import { isInWeaponRange } from './pathfinding-ranges.js';

const clampPercent = (v) => Math.max(5, Math.min(100, Math.round(v)));

// The blade's Shieldwall: +3 defense shoulder-to-shoulder with an ally.
export function shieldwallBonus(units, unit) {
  if (unit.classKey !== 'blade') return 0;
  const besideAlly = units.some(
    (u) => isAlive(u) && u.side === unit.side && u.id !== unit.id
      && manhattanDistance(u, unit) === 1,
  );
  return besideAlly ? 3 : 0;
}

export function effectiveDefense(grid, units, unit) {
  const terrain = terrainAt(grid, unit.x, unit.y);
  return classOf(unit).defense + terrain.defenseBonus + shieldwallBonus(units, unit);
}

// Forecast one strike from `attacker` (standing where it stands) onto
// `defender`, listing every modifier so the panel can explain itself.
export function forecastStrike(grid, units, attacker, defender) {
  const atk = classOf(attacker);
  const def = classOf(defender);
  const atkTerrain = terrainAt(grid, attacker.x, attacker.y);
  const defTerrain = terrainAt(grid, defender.x, defender.y);
  const notes = [];

  let damage = atk.attack - effectiveDefense(grid, units, defender);
  if (attacker.classKey === 'lancer' && attacker.movedTiles >= 3) {
    damage += 4;
    notes.push('Charge +4 (moved 3+ tiles)');
  }
  if (defTerrain.defenseBonus > 0) notes.push(`${defTerrain.name} +${defTerrain.defenseBonus} defense`);
  if (shieldwallBonus(units, defender) > 0) notes.push('Shieldwall +3 defense');
  damage = Math.max(0, damage);

  let hit = atk.skill - def.evade;
  if (atkTerrain.hitBonus > 0) {
    hit += atkTerrain.hitBonus;
    notes.push(`${atkTerrain.name} +${atkTerrain.hitBonus} hit`);
  }
  if (defTerrain.evadeBonus > 0) {
    hit -= defTerrain.evadeBonus;
    notes.push(`${defTerrain.name} cover -${defTerrain.evadeBonus} hit`);
  }
  hit = clampPercent(hit);

  // Emberburst splash: other enemies beside the target take half.
  const splash = attacker.classKey === 'mage'
    ? units.filter((u) => isAlive(u) && u.side === defender.side
        && u.id !== defender.id && manhattanDistance(u, defender) === 1)
    : [];
  if (splash.length > 0) notes.push(`Emberburst splashes ${splash.map((u) => u.name).join(', ')}`);

  return { damage, hit, notes, splash, lethal: damage >= defender.hp };
}

// The whole exchange: the attack, plus the counter if the defender survives
// and the attacker stands inside the defender's weapon band.
export function forecastExchange(grid, units, attacker, defender) {
  const strike = forecastStrike(grid, units, attacker, defender);
  const defenderSurvives = defender.hp - strike.damage > 0;
  const canCounter = defenderSurvives
    && classOf(defender).attack > 0
    && isInWeaponRange(defender, attacker);
  const counter = canCounter ? forecastStrike(grid, units, defender, attacker) : null;
  return { strike, counter, canCounter };
}

// Resolve an exchange for real. `roll` is injected so demo states can be
// deterministic; normal play passes Math.random-based rolls.
export function resolveExchange(grid, units, attacker, defender, roll) {
  const events = [];
  const { strike } = forecastExchange(grid, units, attacker, defender);

  if (roll() * 100 < strike.hit) {
    defender.hp = Math.max(0, defender.hp - strike.damage);
    events.push({
      kind: 'hit', unit: defender, amount: strike.damage,
      text: `${attacker.name} hits ${defender.name} for ${strike.damage}`
        + (defender.hp === 0 ? ` — ${defender.name} falls!` : ` (${defender.hp}/${defender.maxHp} HP left)`),
    });
    for (const splashed of strike.splash) {
      const splashDamage = Math.ceil(strike.damage / 2);
      splashed.hp = Math.max(0, splashed.hp - splashDamage);
      events.push({
        kind: 'splash', unit: splashed, amount: splashDamage,
        text: `Emberburst splashes ${splashed.name} for ${splashDamage}`
          + (splashed.hp === 0 ? ` — ${splashed.name} falls!` : ''),
      });
    }
  } else {
    events.push({
      kind: 'miss', unit: defender, amount: 0,
      text: `${attacker.name} misses ${defender.name} (${strike.hit}% to hit)`
        + (strike.notes.length ? ` — ${strike.notes.join('; ')}` : ''),
    });
  }

  // Counterattack, only if the defender is still standing and in band.
  if (isAlive(defender) && isAlive(attacker)
      && classOf(defender).attack > 0 && isInWeaponRange(defender, attacker)) {
    const counter = forecastStrike(grid, units, defender, attacker);
    if (roll() * 100 < counter.hit) {
      attacker.hp = Math.max(0, attacker.hp - counter.damage);
      events.push({
        kind: 'counter', unit: attacker, amount: counter.damage,
        text: `${defender.name} counters ${attacker.name} for ${counter.damage}`
          + (attacker.hp === 0 ? ` — ${attacker.name} falls!` : ''),
      });
    } else {
      events.push({
        kind: 'miss', unit: attacker, amount: 0,
        text: `${defender.name}'s counter misses ${attacker.name} (${counter.hit}% to hit)`,
      });
    }
  }
  return events;
}

export function resolveHeal(healer, ally) {
  const amount = Math.min(classOf(healer).healPower, ally.maxHp - ally.hp);
  ally.hp += amount;
  return {
    kind: 'heal', unit: ally, amount,
    text: `${healer.name} mends ${ally.name} for ${amount} HP (${ally.hp}/${ally.maxHp})`,
  };
}

// Forts mend their occupant at the start of that side's turn.
export function applyFortHealing(grid, units, side) {
  const events = [];
  for (const unit of units) {
    if (!isAlive(unit) || unit.side !== side) continue;
    const terrain = terrainAt(grid, unit.x, unit.y);
    if (terrain.heals > 0 && unit.hp < unit.maxHp) {
      const amount = Math.min(terrain.heals, unit.maxHp - unit.hp);
      unit.hp += amount;
      events.push({
        kind: 'heal', unit, amount,
        text: `${unit.name} rests in the Old Fort (+${amount} HP)`,
      });
    }
  }
  return events;
}
