// render-units.js — every fighter drawn from shapes, no image assets.
// Silhouette is identity: the blade's shield, the lancer's long spear and
// plume, the archer's bow, the mage's pointed hat and ember orb, the
// mender's white robe and cross staff; the Ashen Company answers with a
// horned brute, hooded stalker, hex brand, and the captain's gold circlet.
// A ring under each unit says whose side it is on; the bar says its health.

import { tileCenter, LAYOUT } from './render-board.js';
import { classOf, isAlive } from './unit-classes.js';

function drawShadow(ctx, px, py) {
  ctx.fillStyle = 'rgba(20,30,16,0.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + 24, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSideRing(ctx, unit, px, py) {
  ctx.strokeStyle = unit.side === 'player' ? '#57b6ff' : '#ff6a55';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(px, py + 23, 24, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBody(ctx, unit, px, py) {
  const { cloak, trim, skin } = classOf(unit).colors;
  const bob = unit.acted ? 0 : Math.sin((px + py) / 9) * 0.8;
  const top = py - 6 + bob;
  // Cloak / robe: a tapered body with a trim hem.
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(px - 15, py + 24);
  ctx.quadraticCurveTo(px - 13, top + 4, px - 7, top);
  ctx.lineTo(px + 7, top);
  ctx.quadraticCurveTo(px + 13, top + 4, px + 15, py + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(px - 15, py + 20, 30, 4);
  // Belt
  ctx.fillStyle = 'rgba(30,22,16,0.55)';
  ctx.fillRect(px - 11, py + 8, 22, 4);
  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(px, top - 8, 9, 0, Math.PI * 2);
  ctx.fill();
  // Eyes, facing the enemy side.
  const look = unit.side === 'player' ? 2.5 : -2.5;
  ctx.fillStyle = '#26201a';
  ctx.beginPath();
  ctx.arc(px - 3 + look, top - 8, 1.4, 0, Math.PI * 2);
  ctx.arc(px + 3 + look, top - 8, 1.4, 0, Math.PI * 2);
  ctx.fill();
  return top;
}

function drawWeapon(ctx, unit, px, py, top) {
  const facing = unit.side === 'player' ? 1 : -1;
  ctx.lineCap = 'round';
  switch (unit.classKey) {
    case 'blade':
    case 'captain': {
      // Sword raised on the facing side.
      ctx.strokeStyle = '#dfe6ee';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px + facing * 13, py + 6);
      ctx.lineTo(px + facing * 24, py - 18);
      ctx.stroke();
      ctx.strokeStyle = '#8a6a35';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px + facing * 9, py + 2);
      ctx.lineTo(px + facing * 17, py + 9);
      ctx.stroke();
      if (unit.classKey === 'blade') {
        // Kite shield with a gold boss.
        ctx.fillStyle = '#2e6fb7';
        ctx.beginPath();
        ctx.moveTo(px - facing * 10, py - 4);
        ctx.lineTo(px - facing * 22, py - 1);
        ctx.lineTo(px - facing * 20, py + 16);
        ctx.lineTo(px - facing * 11, py + 22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f2c14e';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#f2c14e';
        ctx.beginPath();
        ctx.arc(px - facing * 16, py + 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Captain: gold circlet + dark cape sweep.
        ctx.strokeStyle = '#f2c14e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, top - 11, 9, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        ctx.fillStyle = 'rgba(20,20,28,0.75)';
        ctx.beginPath();
        ctx.moveTo(px - facing * 8, top);
        ctx.lineTo(px - facing * 26, py + 24);
        ctx.lineTo(px - facing * 10, py + 24);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'lancer': {
      // Long ash lance couched forward, pennant under the tip, plume helm.
      ctx.strokeStyle = '#7a5a38';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(px - facing * 16, py + 14);
      ctx.lineTo(px + facing * 30, py - 14);
      ctx.stroke();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath();
      ctx.moveTo(px + facing * 30, py - 14);
      ctx.lineTo(px + facing * 38, py - 19);
      ctx.lineTo(px + facing * 33, py - 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2f9e6e';
      ctx.beginPath();
      ctx.moveTo(px + facing * 26, py - 11);
      ctx.lineTo(px + facing * 14, py - 6);
      ctx.lineTo(px + facing * 25, py - 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8f2e4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px - 2, top - 16);
      ctx.quadraticCurveTo(px - facing * 10, top - 22, px - facing * 14, top - 12);
      ctx.stroke();
      break;
    }
    case 'archer':
    case 'bowman': {
      // Bow arc + string + nocked arrow.
      ctx.strokeStyle = '#6e4a2a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(px + facing * 14, py + 2, 17, -Math.PI * 0.62, Math.PI * 0.62, facing < 0);
      ctx.stroke();
      const tipX = px + facing * (14 + 17 * Math.cos(Math.PI * 0.62));
      ctx.strokeStyle = 'rgba(240,240,240,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tipX, py + 2 - 15);
      ctx.lineTo(px + facing * 4, py + 2);
      ctx.lineTo(tipX, py + 2 + 15);
      ctx.stroke();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + facing * 4, py + 2);
      ctx.lineTo(px + facing * 30, py + 2);
      ctx.stroke();
      // Hood / cap
      ctx.fillStyle = classOf(unit).colors.cloak;
      ctx.beginPath();
      ctx.arc(px, top - 9, 10, Math.PI, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mage':
    case 'hexer': {
      // Staff with a glowing orb; mage wears the tall pointed hat.
      ctx.strokeStyle = '#5a4030';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(px + facing * 15, py + 22);
      ctx.lineTo(px + facing * 18, py - 16);
      ctx.stroke();
      const orbColor = unit.classKey === 'mage' ? '#ffb84d' : '#ff7d9c';
      const glow = ctx.createRadialGradient(px + facing * 18, py - 20, 1, px + facing * 18, py - 20, 13);
      glow.addColorStop(0, orbColor);
      glow.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px + facing * 18, py - 20, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = orbColor;
      ctx.beginPath();
      ctx.arc(px + facing * 18, py - 20, 5.5, 0, Math.PI * 2);
      ctx.fill();
      if (unit.classKey === 'mage') {
        ctx.fillStyle = '#a03d20';
        ctx.beginPath();
        ctx.moveTo(px - 13, top - 12);
        ctx.lineTo(px + 13, top - 12);
        ctx.lineTo(px + 3, top - 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffe3a3';
        ctx.fillRect(px - 13, top - 14, 26, 4);
      } else {
        ctx.fillStyle = '#6e2b3a';
        ctx.beginPath();
        ctx.arc(px, top - 8, 11, Math.PI * 0.95, Math.PI * 2.05);
        ctx.lineTo(px + 10, top + 2);
        ctx.lineTo(px - 10, top + 2);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'healer': {
      // White robe (body), cross-topped staff, red sash.
      ctx.strokeStyle = '#8a6a45';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(px + 15, py + 22);
      ctx.lineTo(px + 15, py - 18);
      ctx.stroke();
      ctx.strokeStyle = '#c4502e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px + 15, py - 26);
      ctx.lineTo(px + 15, py - 12);
      ctx.moveTo(px + 8, py - 21);
      ctx.lineTo(px + 22, py - 21);
      ctx.stroke();
      ctx.strokeStyle = '#c4502e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px - 9, top + 2);
      ctx.lineTo(px + 9, py + 14);
      ctx.stroke();
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath();
      ctx.arc(px, top - 10, 10, Math.PI, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'brute': {
      // Huge cinder axe + horned helm.
      ctx.strokeStyle = '#5a4030';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px - 14, py + 16);
      ctx.lineTo(px - 22, py - 14);
      ctx.stroke();
      ctx.fillStyle = '#b9c2cc';
      ctx.beginPath();
      ctx.moveTo(px - 22, py - 20);
      ctx.quadraticCurveTo(px - 38, py - 12, px - 34, py + 2);
      ctx.quadraticCurveTo(px - 27, py - 4, px - 21, py - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d8cdb4';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(px - 8, top - 13);
      ctx.quadraticCurveTo(px - 17, top - 18, px - 18, top - 9);
      ctx.moveTo(px + 8, top - 13);
      ctx.quadraticCurveTo(px + 17, top - 18, px + 18, top - 9);
      ctx.stroke();
      ctx.fillStyle = '#4a4a55';
      ctx.beginPath();
      ctx.arc(px, top - 10, 10, Math.PI, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stalker': {
      // Hood + twin glass daggers, crouched low.
      ctx.fillStyle = '#26333e';
      ctx.beginPath();
      ctx.arc(px, top - 8, 11.5, Math.PI * 0.9, Math.PI * 2.1);
      ctx.lineTo(px + 11, top + 4);
      ctx.lineTo(px - 11, top + 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#bfe8e2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px - 14, py + 10);
      ctx.lineTo(px - 24, py + 2);
      ctx.moveTo(px + 14, py + 12);
      ctx.lineTo(px + 24, py + 5);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
}

function drawHealthBar(ctx, unit, px, py) {
  const w = 46;
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(18,18,18,0.72)';
  ctx.fillRect(px - w / 2 - 1, py + 29, w + 2, 9);
  ctx.fillStyle = frac > 0.5 ? '#5ec95e' : frac > 0.25 ? '#f2c14e' : '#e84c3d';
  ctx.fillRect(px - w / 2, py + 30, w * frac, 7);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}`, px, py + 37.5);
}

function drawNameTag(ctx, unit, px, py) {
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = unit.name;
  const w = ctx.measureText(label).width + 10;
  ctx.fillStyle = unit.side === 'player' ? 'rgba(24,58,96,0.85)' : 'rgba(96,30,24,0.85)';
  ctx.beginPath();
  ctx.roundRect(px - w / 2, py - 48, w, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, px, py - 37);
}

export function drawUnits(ctx, state, time) {
  // Paint back rows first so front units overlap naturally.
  const ordered = [...state.units].filter(isAlive).sort((a, b) => a.y - b.y);
  for (const unit of ordered) {
    const { px, py } = tileCenter(unit.x, unit.y);
    const drawY = py - 4;
    drawShadow(ctx, px, drawY);
    drawSideRing(ctx, unit, px, drawY);
    ctx.save();
    if (unit.acted && state.phase === 'player' && unit.side === 'player') {
      ctx.globalAlpha = 0.55; // spent for this turn
    }
    const top = drawBody(ctx, unit, px, drawY);
    drawWeapon(ctx, unit, px, drawY, top);
    ctx.restore();
    if (unit.acted && unit.side === 'player' && state.phase === 'player') {
      ctx.fillStyle = '#dfe6ee';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', px + 20, drawY - 26);
    }
    drawNameTag(ctx, unit, px, drawY);
    drawHealthBar(ctx, unit, px, drawY);

    // Floating combat text: damage, MISS, +heal.
    if (unit.flashText && time < unit.flashUntil) {
      const rise = (unit.flashUntil - time) / 1400;
      ctx.font = 'bold 21px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20,14,10,0.85)';
      const fy = drawY - 58 - (1 - rise) * 22;
      ctx.strokeText(unit.flashText, px, fy);
      ctx.fillStyle = unit.flashColor;
      ctx.fillText(unit.flashText, px, fy);
    }
  }
}

export { LAYOUT };
