// game-state.js — the conductor. Owns the battle state and the turn state
// machine (select → move → act → forecast → resolve, then the enemy phase),
// and wires the single-job modules together: terrain, classes, ranges,
// combat, AI, rendering, HUD, input, sound. Everything the player can do
// flows through the handlers at the bottom.

import {
  buildTerrainGrid, PLAYER_DEPLOYMENT, ENEMY_DEPLOYMENT, terrainAt,
} from './terrain-map.js';
import { createUnit, classOf, isAlive, canAttack, canHeal } from './unit-classes.js';
import {
  computeMovementRange, movementEntryAt, unitAt, attackableEnemiesFrom,
  healableAlliesFrom, computeDangerZone, computeAttackTiles,
} from './pathfinding-ranges.js';
import {
  forecastExchange, resolveExchange, resolveHeal, applyFortHealing,
} from './combat-resolution.js';
import { planEnemyActivation, enemyActivationOrder } from './enemy-ai.js';
import { drawBoard, LAYOUT } from './render-board.js';
import { drawUnits } from './render-units.js';
import {
  drawHeader, drawSidePanel, drawBottomBar, drawPhaseBanner, drawGameOver,
} from './hud-panels.js';
import { attachInput, fitCanvasToWindow } from './input-controls.js';
import { sfx, toggleMuted } from './sound-effects.js';
import { applyDemoState } from './demo-states.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const state = {
  grid: buildTerrainGrid(),
  units: [],
  phase: 'player', // 'player' | 'enemy'
  turn: 1,
  mode: 'idle', // 'idle' | 'select' | 'act'
  selected: null,
  inspected: null,
  moveRange: null,
  attackTiles: [],
  healTiles: [],
  forecast: null,
  cursor: { x: 3, y: 3 },
  dangerOn: false,
  danger: null,
  log: [],
  message: '',
  bannerText: '',
  bannerColor: '#f2c14e',
  bannerUntil: 0,
  gameOver: null,
  preMove: null,
  busy: false,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function logEvent(text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

function setMessage(text) {
  state.message = text;
  statusLine.textContent = text;
}

function showBanner(text, color) {
  state.bannerText = text;
  state.bannerColor = color;
  state.bannerUntil = performance.now() + 1400;
}

function flashEvent(event) {
  const unit = event.unit;
  unit.flashText = event.kind === 'miss' ? 'MISS'
    : event.kind === 'heal' ? `+${event.amount}`
      : `-${event.amount}`;
  unit.flashColor = event.kind === 'miss' ? '#cfd8e3'
    : event.kind === 'heal' ? '#7de8a8' : '#ff8a75';
  unit.flashUntil = performance.now() + 1400;
  if (event.kind === 'hit' || event.kind === 'counter') sfx.hit();
  else if (event.kind === 'splash') sfx.splash();
  else if (event.kind === 'miss') sfx.miss();
  else if (event.kind === 'heal') sfx.heal();
}

function refreshDanger() {
  state.danger = computeDangerZone(state.grid, state.units);
}

function clearSelection() {
  state.selected = null;
  state.mode = 'idle';
  state.moveRange = null;
  state.attackTiles = [];
  state.healTiles = [];
  state.forecast = null;
  state.preMove = null;
}

// In select mode the red/green tiles are foes/allies already in weapon
// range from where the unit stands, so attacking without moving is one
// click. In act mode (after moving) they are the full reachable targets.
function refreshTargetTiles() {
  const unit = state.selected;
  if (!unit) {
    state.attackTiles = [];
    state.healTiles = [];
    return;
  }
  state.attackTiles = canAttack(unit)
    ? attackableEnemiesFrom(state.units, unit).map((u) => ({ x: u.x, y: u.y }))
    : [];
  state.healTiles = canHeal(unit)
    ? healableAlliesFrom(state.units, unit).map((u) => ({ x: u.x, y: u.y }))
    : [];
}

function selectUnit(unit) {
  state.selected = unit;
  state.inspected = unit;
  state.mode = 'select';
  state.forecast = null;
  state.preMove = null;
  state.moveRange = computeMovementRange(state.grid, state.units, unit);
  refreshTargetTiles();
  state.cursor = { x: unit.x, y: unit.y };
  const cls = classOf(unit);
  setMessage(
    `${unit.name} (${cls.title}): click a blue tile to move`
    + (state.attackTiles.length ? ', or a red enemy to attack now' : '')
    + (state.healTiles.length ? ', or a green ally to mend' : '')
    + '. Esc cancels.',
  );
  sfx.select();
}

function moveSelectedTo(entry) {
  const unit = state.selected;
  state.preMove = { x: unit.x, y: unit.y };
  unit.x = entry.x;
  unit.y = entry.y;
  unit.movedTiles = entry.path.length - 1;
  state.mode = 'act';
  state.moveRange = null;
  refreshTargetTiles();
  const terrain = terrainAt(state.grid, unit.x, unit.y);
  const options = [];
  if (state.attackTiles.length) options.push('click a red enemy to attack');
  if (state.healTiles.length) options.push('click a green ally to mend');
  options.push('Space to wait');
  setMessage(`${unit.name} moves to ${terrain.name}. ${options.join(', ')}. Esc undoes the move.`);
  sfx.move();
}

function openForecast(target) {
  const attacker = state.selected;
  if (canHeal(attacker) && target.side === 'player') {
    state.forecast = {
      attacker,
      defender: target,
      heal: true,
      healAmount: Math.min(classOf(attacker).healPower, target.maxHp - target.hp),
    };
    setMessage(`Mend ${target.name}? Enter confirms, Esc cancels.`);
  } else {
    state.forecast = {
      attacker,
      defender: target,
      heal: false,
      exchange: forecastExchange(state.grid, state.units, attacker, target),
    };
    const { strike } = state.forecast.exchange;
    setMessage(
      `${attacker.name} → ${target.name}: ${strike.damage} damage at ${strike.hit}%`
      + (strike.lethal ? ' — lethal!' : '') + ' Enter confirms, Esc cancels.',
    );
  }
  state.cursor = { x: target.x, y: target.y };
}

function finishActivation(unit) {
  unit.acted = true;
  unit.movedTiles = 0;
  clearSelection();
  refreshDanger();
  checkGameEnd();
  if (!state.gameOver) {
    const remaining = state.units.filter(
      (u) => isAlive(u) && u.side === 'player' && !u.acted,
    ).length;
    setMessage(remaining > 0
      ? `${remaining} unit${remaining === 1 ? '' : 's'} still to act. Tab jumps to the next; E ends your turn.`
      : 'All units have acted — press E to end your turn.');
  }
}

async function confirmForecast() {
  const f = state.forecast;
  if (!f || state.busy) return;
  state.busy = true;
  state.forecast = null;
  if (f.heal) {
    const event = resolveHeal(f.attacker, f.defender);
    logEvent(event.text);
    flashEvent(event);
    await sleep(650);
  } else {
    const events = resolveExchange(state.grid, state.units, f.attacker, f.defender, Math.random);
    for (const event of events) {
      logEvent(event.text);
      flashEvent(event);
      await sleep(650);
    }
  }
  state.busy = false;
  finishActivation(f.attacker);
}

function checkGameEnd() {
  const playersAlive = state.units.some((u) => isAlive(u) && u.side === 'player');
  const enemiesAlive = state.units.some((u) => isAlive(u) && u.side === 'enemy');
  if (!enemiesAlive && playersAlive) {
    state.gameOver = { win: true };
    showBanner('VICTORY', '#f2c14e');
    setMessage('Victory — the Ashen Company breaks. Press R to play again.');
    sfx.victory();
  } else if (!playersAlive) {
    state.gameOver = { win: false };
    showBanner('DEFEAT', '#ff8a75');
    setMessage('Defeat — the banner falls. Press R to try again.');
    sfx.defeat();
  }
}

async function runEnemyPhase() {
  state.phase = 'enemy';
  clearSelection();
  showBanner('ENEMY TURN', '#ff9d8a');
  sfx.enemyTurn();
  logEvent(`Turn ${state.turn} — the Ashen Company moves…`);
  setMessage('Enemy turn — watch where they commit.');
  await sleep(900);

  for (const event of applyFortHealing(state.grid, state.units, 'enemy')) {
    logEvent(event.text);
    flashEvent(event);
  }

  for (const enemy of enemyActivationOrder(state.units)) {
    if (state.gameOver) break;
    if (!isAlive(enemy)) continue;
    state.selected = enemy;
    state.inspected = enemy;
    state.moveRange = computeMovementRange(state.grid, state.units, enemy);
    state.attackTiles = computeAttackTiles(enemy)
      .filter((t) => {
        const occupant = unitAt(state.units, t.x, t.y);
        return occupant && occupant.side === 'player';
      });
    const plan = planEnemyActivation(state.grid, state.units, enemy);
    await sleep(420);
    // Walk the path tile by tile so the player can follow the threat.
    for (const step of plan.path.slice(1)) {
      enemy.x = step.x;
      enemy.y = step.y;
      state.cursor = { x: enemy.x, y: enemy.y };
      sfx.move();
      await sleep(170);
    }
    enemy.movedTiles = plan.path.length - 1;
    state.moveRange = null;
    state.attackTiles = [];
    if (plan.target && isAlive(plan.target)) {
      setMessage(`${enemy.name} attacks ${plan.target.name}!`);
      await sleep(380);
      const events = resolveExchange(state.grid, state.units, enemy, plan.target, Math.random);
      for (const event of events) {
        logEvent(event.text);
        flashEvent(event);
        await sleep(650);
      }
    } else {
      logEvent(`${enemy.name} advances toward the banner.`);
    }
    enemy.movedTiles = 0;
    enemy.acted = true;
    checkGameEnd();
    await sleep(260);
  }

  state.selected = null;
  if (state.gameOver) return;
  state.turn += 1;
  state.phase = 'player';
  for (const unit of state.units) {
    if (unit.side === 'player') unit.acted = false;
  }
  for (const event of applyFortHealing(state.grid, state.units, 'player')) {
    logEvent(event.text);
    flashEvent(event);
  }
  refreshDanger();
  showBanner(`TURN ${state.turn} — YOUR MOVE`, '#8fd0ff');
  sfx.turn();
  logEvent(`Turn ${state.turn} — your move.`);
  setMessage('Your move. Click a unit, or Tab to the next one ready.');
}

function endPlayerTurn() {
  if (state.phase !== 'player' || state.gameOver || state.busy) return;
  clearSelection();
  runEnemyPhase();
}

function cancelStep() {
  if (state.forecast) {
    state.forecast = null;
    refreshTargetTiles();
    setMessage('Forecast closed. Pick a target, or Esc again to step back.');
    return;
  }
  if (state.mode === 'act' && state.selected && state.preMove) {
    // Undo the move: back to the start tile, ranges restored.
    const unit = state.selected;
    unit.x = state.preMove.x;
    unit.y = state.preMove.y;
    unit.movedTiles = 0;
    selectUnit(unit);
    return;
  }
  if (state.mode === 'select') {
    clearSelection();
    setMessage('Selection cleared. Click a unit to command it.');
  }
}

function handleTile(x, y) {
  if (state.gameOver || state.busy || state.phase !== 'player') return;
  const clicked = unitAt(state.units, x, y);

  if (state.forecast) {
    if (clicked && clicked.id === state.forecast.defender.id) confirmForecast();
    else cancelStep();
    return;
  }

  if (state.mode === 'idle') {
    if (clicked) {
      state.inspected = clicked;
      if (clicked.side === 'player' && !clicked.acted) selectUnit(clicked);
      else setMessage(clicked.side === 'player'
        ? `${clicked.name} has already acted this turn.`
        : `${clicked.name} (${clicked.title}) — ${clicked.hp}/${clicked.maxHp} HP.`);
    }
    return;
  }

  const unit = state.selected;
  if (state.mode === 'select') {
    if (clicked && clicked.side === 'player' && clicked.id !== unit.id && !clicked.acted) {
      selectUnit(clicked);
      return;
    }
    if (clicked && clicked.side === 'enemy'
        && state.attackTiles.some((t) => t.x === x && t.y === y)) {
      openForecast(clicked);
      return;
    }
    if (clicked && clicked.side === 'player'
        && state.healTiles.some((t) => t.x === x && t.y === y)) {
      openForecast(clicked);
      return;
    }
    const entry = movementEntryAt(state.moveRange, x, y);
    if (entry) {
      moveSelectedTo(entry);
      return;
    }
    if (clicked) state.inspected = clicked;
    return;
  }

  if (state.mode === 'act') {
    if (clicked && clicked.side === 'enemy'
        && state.attackTiles.some((t) => t.x === x && t.y === y)) {
      openForecast(clicked);
      return;
    }
    if (clicked && clicked.side === 'player'
        && state.healTiles.some((t) => t.x === x && t.y === y)) {
      openForecast(clicked);
      return;
    }
    if (clicked && clicked.id === unit.id) {
      logEvent(`${unit.name} waits.`);
      finishActivation(unit);
      return;
    }
    setMessage('Pick a highlighted target, Space to wait, or Esc to undo the move.');
  }
}

function handleButton(id) {
  if (id === 'restart') restartBattle();
  else if (id === 'confirm') confirmForecast();
  else if (id === 'cancel') cancelStep();
  else if (id === 'wait' && state.selected && state.mode === 'act') {
    logEvent(`${state.selected.name} waits.`);
    finishActivation(state.selected);
  } else if (id === 'endTurn') endPlayerTurn();
  else if (id === 'danger') {
    state.dangerOn = !state.dangerOn;
    refreshDanger();
    setMessage(state.dangerOn
      ? 'Danger zone on: red-washed tiles are where enemies can strike next turn.'
      : 'Danger zone off.');
  }
}

function handleKey(action) {
  if (action === 'cancel') cancelStep();
  else if (action === 'endTurn') endPlayerTurn();
  else if (action === 'restart') restartBattle();
  else if (action === 'danger') handleButton('danger');
  else if (action === 'mute') setMessage(toggleMuted() ? 'Sound muted.' : 'Sound on.');
  else if (action === 'wait') handleButton('wait');
  else if (action === 'nextUnit' && state.phase === 'player' && !state.gameOver) {
    const ready = state.units.filter(
      (u) => isAlive(u) && u.side === 'player' && !u.acted,
    );
    if (ready.length === 0) {
      setMessage('Everyone has acted — press E to end your turn.');
      return;
    }
    const currentIndex = ready.findIndex((u) => state.selected && u.id === state.selected.id);
    selectUnit(ready[(currentIndex + 1) % ready.length]);
  }
}

function restartBattle() {
  state.units = [
    ...PLAYER_DEPLOYMENT.map((d) => createUnit(d.classKey, d.name, d.x, d.y)),
    ...ENEMY_DEPLOYMENT.map((d) => createUnit(d.classKey, d.name, d.x, d.y)),
  ];
  state.phase = 'player';
  state.turn = 1;
  state.gameOver = null;
  state.busy = false;
  state.log = [
    'The Ashen Company holds the east bank.',
    'Cross the bridge, hold the fort and hills, rout all six.',
  ];
  clearSelection();
  state.inspected = state.units[0];
  state.cursor = { x: 3, y: 3 };
  refreshDanger();
  showBanner('TURN 1 — YOUR MOVE', '#8fd0ff');
  setMessage('Your move. Click Serin or press Tab — blue tiles move, red tiles strike.');
}

function render(time) {
  ctx.fillStyle = '#171310';
  ctx.fillRect(0, 0, LAYOUT.width, LAYOUT.height);
  drawHeader(ctx, state);
  drawBoard(ctx, state, time);
  drawUnits(ctx, state, time);
  drawSidePanel(ctx, state);
  drawBottomBar(ctx, state);
  drawPhaseBanner(ctx, state, time);
  drawGameOver(ctx, state);
  requestAnimationFrame(render);
}

// Boot: fresh battle, then an optional deterministic demo state for shots.
fitCanvasToWindow(canvas);
restartBattle();
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  const instructions = applyDemoState(state, shot);
  if (instructions?.cursor) state.cursor = instructions.cursor;
  if (instructions?.select) {
    const unit = state.units.find((u) => u.name === instructions.select);
    if (instructions.enemyPreview) {
      state.selected = unit;
      state.inspected = unit;
      state.moveRange = computeMovementRange(state.grid, state.units, unit);
      state.attackTiles = computeAttackTiles(unit)
        .filter((t) => {
          const occupant = unitAt(state.units, t.x, t.y);
          return occupant && occupant.side === 'player';
        });
      // Show the captain's full weapon band so the threat reads clearly.
      if (state.attackTiles.length === 0) state.attackTiles = computeAttackTiles(unit);
    } else {
      selectUnit(unit);
      if (instructions.forecastTarget) {
        const target = state.units.find((u) => u.name === instructions.forecastTarget);
        openForecast(target);
      }
    }
  }
  refreshDanger();
  // Demo states are frozen moments: no banner fade, no AI, no timers.
  if (shot !== 'enemy') state.bannerUntil = 0;
}
attachInput(canvas, state, {
  onTile: handleTile,
  onButton: handleButton,
  onCursor: (x, y) => { state.cursor = { x, y }; },
  onKey: handleKey,
});
requestAnimationFrame(render);
