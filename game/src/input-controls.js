// input-controls.js — mouse and keyboard, both first-class.
// The canvas is a fixed 1280x800 stage scaled to fit the window, so pointer
// events are mapped back into stage coordinates before hit-testing tiles
// and buttons. Keyboard drives a visible tile cursor: arrows/WASD move it,
// Enter acts on it exactly like a click, Esc backs out one step.

import { LAYOUT } from './render-board.js';
import { MAP_WIDTH, MAP_HEIGHT } from './terrain-map.js';
import { getButtons } from './hud-panels.js';

export function fitCanvasToWindow(canvas) {
  const scale = Math.min(window.innerWidth / LAYOUT.width, window.innerHeight / LAYOUT.height);
  canvas.width = LAYOUT.width;
  canvas.height = LAYOUT.height;
  canvas.style.width = `${Math.floor(LAYOUT.width * scale)}px`;
  canvas.style.height = `${Math.floor(LAYOUT.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - LAYOUT.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - LAYOUT.height * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}

function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    px: ((event.clientX - rect.left) / rect.width) * LAYOUT.width,
    py: ((event.clientY - rect.top) / rect.height) * LAYOUT.height,
  };
}

export function tileAtPoint(px, py) {
  const x = Math.floor((px - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((py - LAYOUT.boardY) / LAYOUT.tile);
  if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return null;
  return { x, y };
}

function buttonAtPoint(state, px, py) {
  for (const b of getButtons(state)) {
    if (b.enabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b.id;
  }
  // Bottom-bar restart and the game-over "play again" button.
  if (px >= LAYOUT.width - 168 && px <= LAYOUT.width - 28 && py >= 730 && py <= 774) return 'restart';
  if (state.gameOver && px >= 316 && px <= 576 && py >= 436 && py <= 492) return 'restart';
  return null;
}

// handlers: { onTile(x,y), onButton(id), onCursor(x,y), onKey(action) }
export function attachInput(canvas, state, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    const { px, py } = stagePoint(canvas, event);
    const tile = tileAtPoint(px, py);
    if (tile) handlers.onCursor(tile.x, tile.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const { px, py } = stagePoint(canvas, event);
    const button = buttonAtPoint(state, px, py);
    if (button) {
      handlers.onButton(button);
      return;
    }
    const tile = tileAtPoint(px, py);
    if (tile) {
      handlers.onCursor(tile.x, tile.y);
      handlers.onTile(tile.x, tile.y);
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const cursor = state.cursor;
    const move = (dx, dy) => {
      handlers.onCursor(
        Math.max(0, Math.min(MAP_WIDTH - 1, cursor.x + dx)),
        Math.max(0, Math.min(MAP_HEIGHT - 1, cursor.y + dy)),
      );
      event.preventDefault();
    };
    if (key === 'arrowleft' || key === 'a') move(-1, 0);
    else if (key === 'arrowright' || key === 'd') move(1, 0);
    else if (key === 'arrowup' || key === 'w') move(0, -1);
    else if (key === 'arrowdown' || key === 's') move(0, 1);
    else if (key === 'enter') { handlers.onTile(cursor.x, cursor.y); event.preventDefault(); }
    else if (key === 'escape') handlers.onKey('cancel');
    else if (key === 'e') handlers.onKey('endTurn');
    else if (key === 'tab') { handlers.onKey('nextUnit'); event.preventDefault(); }
    else if (key === ' ') { handlers.onKey('wait'); event.preventDefault(); }
    else if (key === 'v') handlers.onKey('danger');
    else if (key === 'r') handlers.onKey('restart');
    else if (key === 'm') handlers.onKey('mute');
  });

  window.addEventListener('resize', () => fitCanvasToWindow(canvas));
}
