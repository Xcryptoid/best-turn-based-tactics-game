// render-board.js — drawing the battlefield itself: terrain you can read at
// a glance, movement/attack highlights that tint without hiding the board,
// the keyboard cursor, and the danger zone. Layout constants live here so
// input mapping and the HUD agree on where everything is.

import { MAP_WIDTH, MAP_HEIGHT } from './terrain-map.js';

export const LAYOUT = {
  width: 1280,
  height: 800,
  boardX: 28,
  boardY: 96,
  tile: 76,
  panelX: 888,
  panelW: 364,
};

export function tileCenter(x, y) {
  return {
    px: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
    py: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2,
  };
}

export function tileRect(x, y) {
  return {
    px: LAYOUT.boardX + x * LAYOUT.tile,
    py: LAYOUT.boardY + y * LAYOUT.tile,
    size: LAYOUT.tile,
  };
}

// Deterministic per-tile variation so the meadow is not flat, but identical
// on every frame and every screenshot.
function tileNoise(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function drawMeadow(ctx, x, y, px, py, size) {
  const light = (x + y) % 2 === 0;
  ctx.fillStyle = light ? '#7fa653' : '#74994a';
  ctx.fillRect(px, py, size, size);
  ctx.strokeStyle = 'rgba(46,74,32,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const gx = px + 8 + tileNoise(x * 7 + i, y) * (size - 16);
    const gy = py + 10 + tileNoise(x, y * 7 + i) * (size - 18);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 2, gy - 6);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 5, gy - 7);
    ctx.stroke();
  }
}

function drawPine(ctx, cx, cy, scale, tone) {
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(cx - 2 * scale, cy + 8 * scale, 4 * scale, 7 * scale);
  ctx.fillStyle = tone;
  for (let tier = 0; tier < 3; tier++) {
    const w = (15 - tier * 3.5) * scale;
    const top = cy - (16 - tier * 8) * scale;
    ctx.beginPath();
    ctx.moveTo(cx - w, top + 13 * scale);
    ctx.lineTo(cx, top);
    ctx.lineTo(cx + w, top + 13 * scale);
    ctx.closePath();
    ctx.fill();
  }
}

function drawForest(ctx, x, y, px, py, size) {
  drawMeadow(ctx, x, y, px, py, size);
  ctx.fillStyle = 'rgba(34,66,38,0.35)';
  ctx.fillRect(px, py, size, size);
  drawPine(ctx, px + 20, py + 30, 1.05, '#2c5c34');
  drawPine(ctx, px + 52, py + 24, 0.9, '#35703f');
  drawPine(ctx, px + 38, py + 52, 1.15, '#26502c');
  drawPine(ctx, px + 62, py + 56, 0.8, '#2c5c34');
}

function drawHill(ctx, x, y, px, py, size) {
  drawMeadow(ctx, x, y, px, py, size);
  ctx.fillStyle = '#b39b62';
  ctx.beginPath();
  ctx.ellipse(px + size / 2, py + size * 0.68, size * 0.44, size * 0.3, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c4ab72';
  ctx.beginPath();
  ctx.ellipse(px + size / 2, py + size * 0.62, size * 0.32, size * 0.24, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d6bf8a';
  ctx.beginPath();
  ctx.ellipse(px + size / 2, py + size * 0.56, size * 0.18, size * 0.15, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,72,40,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 18, py + 58);
  ctx.lineTo(px + 30, py + 44);
  ctx.lineTo(px + 40, py + 52);
  ctx.stroke();
}

function drawRiver(ctx, x, y, px, py, size, time) {
  const grad = ctx.createLinearGradient(px, py, px + size, py);
  grad.addColorStop(0, '#2e6f9e');
  grad.addColorStop(0.5, '#3f8fc0');
  grad.addColorStop(1, '#2e6f9e');
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, size, size);
  ctx.strokeStyle = 'rgba(220,242,255,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wy = py + 16 + i * 22 + Math.sin(time / 700 + x + i * 2) * 2;
    ctx.beginPath();
    ctx.moveTo(px + 8, wy);
    ctx.quadraticCurveTo(px + size / 2, wy - 6, px + size - 8, wy);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,220,190,0.8)';
  ctx.fillRect(px, py, 4, size);
  ctx.fillRect(px + size - 4, py, 4, size);
}

function drawBridge(ctx, px, py, size) {
  ctx.fillStyle = '#3f8fc0';
  ctx.fillRect(px, py, size, size);
  ctx.fillStyle = '#9a8f7d';
  ctx.fillRect(px, py + 12, size, size - 24);
  ctx.fillStyle = '#b3a78f';
  for (let i = 0; i < 4; i++) ctx.fillRect(px + i * 19 + 1, py + 14, 17, size - 28);
  ctx.strokeStyle = 'rgba(70,60,45,0.6)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(px + i * 19, py + 12);
    ctx.lineTo(px + i * 19, py + size - 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#6e6250';
  ctx.fillRect(px, py + 8, size, 6);
  ctx.fillRect(px, py + size - 14, size, 6);
}

function drawFort(ctx, x, y, px, py, size) {
  drawMeadow(ctx, x, y, px, py, size);
  ctx.fillStyle = '#8d8574';
  ctx.fillRect(px + 8, py + 22, size - 16, size - 30);
  ctx.fillStyle = '#a29a86';
  for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 16, py + 14, 10, 12);
  ctx.fillStyle = '#5e5747';
  ctx.fillRect(px + size / 2 - 8, py + 42, 16, size - 50);
  ctx.strokeStyle = 'rgba(60,54,42,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 8, py + 22, size - 16, size - 30);
  // Banner pole with a gold pennant: this tile is worth holding.
  ctx.strokeStyle = '#4a3b28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + size / 2, py + 40);
  ctx.lineTo(px + size / 2, py + 6);
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(px + size / 2, py + 6);
  ctx.lineTo(px + size / 2 + 18, py + 11);
  ctx.lineTo(px + size / 2, py + 16);
  ctx.closePath();
  ctx.fill();
}

function drawWall(ctx, x, y, px, py, size) {
  drawMeadow(ctx, x, y, px, py, size);
  ctx.fillStyle = '#7d7666';
  ctx.fillRect(px + 6, py + 18, size - 12, 30);
  ctx.fillStyle = '#948c78';
  ctx.fillRect(px + 6, py + 18, 26, 14);
  ctx.fillRect(px + 40, py + 32, 24, 16);
  ctx.strokeStyle = 'rgba(52,48,38,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 6, py + 18, size - 12, 30);
  ctx.beginPath();
  ctx.moveTo(px + 32, py + 18);
  ctx.lineTo(px + 32, py + 48);
  ctx.moveTo(px + 6, py + 33);
  ctx.lineTo(px + size - 6, py + 33);
  ctx.stroke();
}

const TERRAIN_PAINTERS = {
  plain: drawMeadow,
  forest: drawForest,
  hill: drawHill,
  river: drawRiver,
  bridge: (ctx, x, y, px, py, size) => drawBridge(ctx, px, py, size),
  fort: drawFort,
  wall: drawWall,
};

export function drawBoard(ctx, state, time) {
  const { boardX, boardY, tile } = LAYOUT;
  // Wooden frame around the field.
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(boardX - 10, boardY - 10, MAP_WIDTH * tile + 20, MAP_HEIGHT * tile + 20);
  ctx.fillStyle = '#54402a';
  ctx.fillRect(boardX - 6, boardY - 6, MAP_WIDTH * tile + 12, MAP_HEIGHT * tile + 12);

  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const { px, py, size } = tileRect(x, y);
      TERRAIN_PAINTERS[state.grid[y][x].key](ctx, x, y, px, py, size, time);
    }
  }

  // Danger zone (toggled): where enemies can strike next turn.
  if (state.dangerOn && state.danger) {
    ctx.fillStyle = 'rgba(196,60,40,0.28)';
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (!state.danger.has(`${x},${y}`)) continue;
        const { px, py, size } = tileRect(x, y);
        ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
      }
    }
  }

  // Movement range: blue wash with a bright rim, board still readable.
  if (state.moveRange) {
    for (const entry of state.moveRange.values()) {
      const { px, py, size } = tileRect(entry.x, entry.y);
      ctx.fillStyle = 'rgba(64,140,255,0.30)';
      ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
      ctx.strokeStyle = 'rgba(150,200,255,0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, size - 6, size - 6);
    }
  }

  // Attack / heal reach from the tile the unit now stands on.
  const paintReach = (tiles, fill, rim) => {
    for (const t of tiles ?? []) {
      const { px, py, size } = tileRect(t.x, t.y);
      ctx.fillStyle = fill;
      ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, size - 6, size - 6);
    }
  };
  paintReach(state.attackTiles, 'rgba(230,60,40,0.55)', 'rgba(255,140,110,0.95)');
  paintReach(state.healTiles, 'rgba(70,220,140,0.42)', 'rgba(160,255,200,0.95)');

  // Grid lines on top of tints.
  ctx.strokeStyle = 'rgba(30,40,24,0.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= MAP_WIDTH; x++) {
    ctx.beginPath();
    ctx.moveTo(boardX + x * tile, boardY);
    ctx.lineTo(boardX + x * tile, boardY + MAP_HEIGHT * tile);
    ctx.stroke();
  }
  for (let y = 0; y <= MAP_HEIGHT; y++) {
    ctx.beginPath();
    ctx.moveTo(boardX, boardY + y * tile);
    ctx.lineTo(boardX + MAP_WIDTH * tile, boardY + y * tile);
    ctx.stroke();
  }

  // Selected unit ring + forecast target reticle.
  if (state.selected) {
    const { px, py } = tileCenter(state.selected.x, state.selected.y);
    const pulse = 30 + Math.sin(time / 220) * 2;
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py + 22, pulse, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.forecastTarget) {
    const { px, py, size } = tileRect(state.forecastTarget.x, state.forecastTarget.y);
    ctx.strokeStyle = '#ffdf4d';
    ctx.lineWidth = 3;
    const c = 14;
    for (const [cx, cy, dx, dy] of [
      [px + 3, py + 3, 1, 1], [px + size - 3, py + 3, -1, 1],
      [px + 3, py + size - 3, 1, -1], [px + size - 3, py + size - 3, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * c, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * c);
      ctx.stroke();
    }
  }

  // Keyboard cursor: corner brackets, always visible.
  if (state.cursor) {
    const { px, py, size } = tileRect(state.cursor.x, state.cursor.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    const c = 16;
    for (const [cx, cy, dx, dy] of [
      [px + 2, py + 2, 1, 1], [px + size - 2, py + 2, -1, 1],
      [px + 2, py + size - 2, 1, -1], [px + size - 2, py + size - 2, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * c, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * c);
      ctx.stroke();
    }
  }
}
