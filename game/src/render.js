// The lake itself: layered sky, hills and water, the dock and angler,
// rod, line, bobber and whatever is on the end of it. The log board and
// HUD live in panel.js so the interface never covers the water.

import { VIEW_H, SCENE_W, WATER_Y, DOCK_Y, ANGLER_X, PALETTE_KEYS, SPOTS } from './config.js';
import { hash01 } from './random.js';
import { drawFish } from './fishart.js';
import { rodTip } from './world.js';
import { GEAR } from './species.js';

function hexRgb(color) {
  if (color.startsWith('rgb')) return color.match(/\d+/g).map(Number);
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return 'rgb(' + ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',') + ')';
}

export function paletteAt(hour) {
  const keys = PALETTE_KEYS;
  if (hour <= keys[0].h) return { ...keys[0] };
  for (let i = 1; i < keys.length; i++) {
    if (hour <= keys[i].h) {
      const a = keys[i - 1];
      const b = keys[i];
      const t = (hour - a.h) / (b.h - a.h);
      const out = {};
      for (const k of Object.keys(a)) {
        if (k === 'h') continue;
        out[k] = typeof a[k] === 'string' ? mix(a[k], b[k], t) : a[k] + (b[k] - a[k]) * t;
      }
      return out;
    }
  }
  return { ...keys[keys.length - 1] };
}

function sunX(hour) {
  // the sun walks the sky left to right, clear of the angler at dawn and
  // sinking behind the far hills at dusk; at night the same disc is the moon
  return 350 + ((hour - 6) / 14) * 500;
}

function drawSky(ctx, world, pal, hour) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y + 2);

  if (pal.stars > 0.02) {
    for (let i = 0; i < 130; i++) {
      const x = hash01(i * 3 + 1) * SCENE_W;
      const y = hash01(i * 3 + 2) * (WATER_Y - 90);
      const tw = 0.55 + 0.45 * Math.sin(world.time * 1.6 + i);
      ctx.fillStyle = 'rgba(255,252,240,' + (pal.stars * tw * 0.9).toFixed(3) + ')';
      const r = hash01(i * 3 + 3) * 1.6 + 0.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // sun / moon with a halo that carries the mood of the hour
  const sx = sunX(hour);
  const sy = pal.sunY;
  const night = hour >= 19.35;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 240);
  halo.addColorStop(0, night ? 'rgba(220,226,255,0.5)' : 'rgba(255,205,120,' + (0.55 * pal.glow + 0.18) + ')');
  halo.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 250, sy - 250, 500, 500);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sx, sy, night ? 30 : 38, 0, Math.PI * 2); ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(180,186,214,0.55)';
    for (const [dx, dy, r] of [[-9, -5, 6], [8, 7, 4.5], [11, -11, 3.4], [-13, 10, 3]]) {
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // drifting clouds: small soft puffs, warm underneath at the day's edges
  for (let i = 0; i < 8; i++) {
    const speed = 3 + hash01(i + 40) * 6;
    const cx = ((hash01(i + 41) * 1200 + world.time * speed) % 1250) - 140;
    const cy = 108 + hash01(i + 42) * 150;
    const s = 0.42 + hash01(i + 43) * 0.5;
    ctx.fillStyle = night ? 'rgba(58,58,98,0.5)' : 'rgba(255,248,238,0.62)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 72 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 42 * s, cy + 6 * s, 44 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46 * s, cy + 5 * s, 50 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 2 * s, cy - 13 * s, 42 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 18 * s, cy - 8 * s, 30 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? 'rgba(30,30,60,0.32)' : 'rgba(226,150,120,0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 11 * s, 64 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // birds crossing at dawn and dusk
  if ((hour < 8.5 || hour > 17.4) && hour < 19.3) {
    ctx.strokeStyle = 'rgba(38,34,58,0.8)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const bx = ((world.time * 26 + i * 90) % 1300) - 160;
      const by = 96 + i * 17 + Math.sin(world.time * 2 + i * 2) * 5;
      const flap = Math.sin(world.time * 9 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap);
      ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }
}

function hillPath(ctx, baseY, amp, seed, width) {
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= width; x += 24) {
    const y = baseY
      - Math.sin(x * 0.004 + seed) * amp
      - Math.sin(x * 0.011 + seed * 2.3) * amp * 0.45
      - hash01(Math.floor(x / 24) + seed * 100) * amp * 0.22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, WATER_Y + 2);
  ctx.closePath();
}

function pineTree(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, y - 8 * s, 3.2 * s, 9 * s);
  for (let i = 0; i < 3; i++) {
    const w = (17 - i * 4.4) * s;
    const ty = y - 8 * s - i * 11 * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x, ty - 17 * s);
    ctx.lineTo(x + w / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHills(ctx, pal) {
  ctx.fillStyle = pal.hillFar;
  hillPath(ctx, 336, 52, 1.7, SCENE_W);
  ctx.fill();
  ctx.fillStyle = pal.hillNear;
  hillPath(ctx, 372, 34, 4.2, SCENE_W);
  ctx.fill();
  // pine silhouettes along the near ridge and the far shore
  for (let i = 0; i < 46; i++) {
    const x = hash01(i * 7 + 5) * SCENE_W;
    const ridge = 372 - Math.sin(x * 0.004 + 4.2) * 34 - Math.sin(x * 0.011 + 9.66) * 15;
    pineTree(ctx, x, ridge + 6, 0.55 + hash01(i * 7 + 6) * 0.8, pal.shore);
  }
  ctx.fillStyle = pal.shore;
  ctx.fillRect(0, WATER_Y - 13, SCENE_W, 15);
  for (let i = 0; i < 90; i++) {
    const x = hash01(i * 11 + 3) * SCENE_W;
    const h = 7 + hash01(i * 11 + 4) * 15;
    ctx.fillRect(x, WATER_Y - 12 - h, 2.4, h + 4);
  }
}

function drawWater(ctx, world, pal, hour) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(0.35, mix(pal.waterTop, '#123a56', 0.45));
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, SCENE_W, VIEW_H - WATER_Y);

  // sun / moon glitter path on the surface
  const sx = sunX(hour);
  const night = hour >= 19.35;
  for (let i = 0; i < 64; i++) {
    const row = i / 64;
    const y = WATER_Y + 6 + row * 250;
    const spread = 26 + row * 150;
    const wob = Math.sin(world.time * 2.4 + i * 1.93) * 14;
    const x = sx + (hash01(i * 13 + 7) - 0.5) * spread * 2 + wob;
    const w = 12 + hash01(i * 13 + 8) * 46 * (0.4 + row);
    ctx.fillStyle = night
      ? 'rgba(214,224,255,' + (0.34 - row * 0.2) + ')'
      : 'rgba(255,214,140,' + (0.5 * pal.glow + 0.12 - row * 0.3) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 1.8 + row * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // light rays slanting into the depths
  ctx.save();
  ctx.globalAlpha = 0.04 + pal.glow * 0.035;
  ctx.fillStyle = '#fff2cf';
  for (let i = 0; i < 5; i++) {
    const x = 260 + i * 170 + Math.sin(world.time * 0.24 + i * 2) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 52, WATER_Y);
    ctx.lineTo(x + 150, VIEW_H);
    ctx.lineTo(x + 30, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // lake bed: sand shelf, stones and weed beds
  ctx.fillStyle = 'rgba(24,34,44,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= SCENE_W; x += 40) {
    ctx.lineTo(x, 682 - Math.sin(x * 0.006 + 1) * 16 - hash01(x / 40 + 77) * 10);
  }
  ctx.lineTo(SCENE_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = 250 + hash01(i * 17 + 2) * 710;
    const y = 668 + hash01(i * 17 + 3) * 38;
    const r = 7 + hash01(i * 17 + 4) * 20;
    ctx.fillStyle = 'rgba(52,64,72,0.8)';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,140,140,0.35)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.28, r * 0.5, r * 0.2, -0.3, 0, Math.PI * 2); ctx.fill();
  }
  drawWeeds(ctx, world, pal);

  // ambient fish shadows cruising under the surface
  for (const f of world.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.len, 0, {
      flip: f.dir < 0, wag: f.wag, shadow: 'rgba(10,26,40,0.3)',
    });
  }

  // surface sparkle lines
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const x = (hash01(i * 19 + 1) * SCENE_W + world.time * (6 + hash01(i) * 10)) % SCENE_W;
    const y = WATER_Y + 4 + hash01(i * 19 + 2) * 60;
    const w = 14 + hash01(i * 19 + 3) * 34;
    ctx.globalAlpha = 0.16 + hash01(i * 19 + 4) * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 2.4, x + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, WATER_Y - 1, SCENE_W, 2);
}

function drawWeeds(ctx, world, pal) {
  const spot = SPOTS[world.spot].id;
  const beds = spot === 'shallows' ? [330, 470, 610, 770, 890] : spot === 'deep' ? [420, 700, 900] : [520, 830];
  ctx.lineCap = 'round';
  for (const bx of beds) {
    for (let i = 0; i < 9; i++) {
      const x = bx + (hash01(bx + i * 3) - 0.5) * 64;
      const h = 74 + hash01(bx + i * 5) * 96;
      const sway = Math.sin(world.time * 1.1 + i * 1.3 + bx) * 13;
      ctx.strokeStyle = i % 3 ? 'rgba(38,96,64,0.75)' : 'rgba(64,128,78,0.8)';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(x, VIEW_H - 8);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW_H - h * 0.6, x + sway, VIEW_H - h);
      ctx.stroke();
    }
  }
  // foreground reeds framing the shallows, rocks at the point
  if (spot === 'shallows') {
    for (let i = 0; i < 30; i++) {
      const side = i < 15 ? 0 : 1;
      const x = side ? SCENE_W - hash01(i * 23) * 120 : 250 + hash01(i * 23) * 90;
      const h = 120 + hash01(i * 23 + 1) * 130;
      const sway = Math.sin(world.time * 0.9 + i) * 7;
      ctx.strokeStyle = i % 4 ? 'rgba(52,92,54,0.95)' : 'rgba(96,124,62,0.95)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, VIEW_H);
      ctx.quadraticCurveTo(x + sway * 0.3, VIEW_H - h * 0.6, x + sway, VIEW_H - h);
      ctx.stroke();
      if (i % 5 === 0) {
        ctx.fillStyle = '#6e4a2c';
        ctx.beginPath();
        ctx.ellipse(x + sway, VIEW_H - h - 12, 5, 17, sway * 0.01, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (spot === 'rocky') {
    for (const [x, y, r] of [[896, 640, 96], [820, 682, 66], [948, 700, 80], [330, 700, 54]]) {
      const g = ctx.createLinearGradient(x, y - r, x, y + r * 0.4);
      g.addColorStop(0, '#7d8894');
      g.addColorStop(1, '#3d454f');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - r, y + r * 0.35);
      ctx.lineTo(x - r * 0.55, y - r * 0.55);
      ctx.lineTo(x + r * 0.1, y - r * 0.85);
      ctx.lineTo(x + r * 0.72, y - r * 0.3);
      ctx.lineTo(x + r, y + r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,240,245,0.35)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.55, y - r * 0.55);
      ctx.lineTo(x + r * 0.1, y - r * 0.85);
      ctx.lineTo(x + r * 0.72, y - r * 0.3);
      ctx.stroke();
    }
  }
  void pal;
}

function drawDock(ctx, world, pal) {
  // posts into the water with soft reflections
  for (const px of [36, 150, 264]) {
    ctx.fillStyle = 'rgba(30,24,20,0.35)';
    ctx.fillRect(px - 3, DOCK_Y + 26, 17, 96);
    ctx.fillStyle = '#4c3826';
    ctx.fillRect(px, DOCK_Y - 4, 15, 120);
    ctx.fillStyle = '#64492f';
    ctx.fillRect(px, DOCK_Y - 4, 5, 120);
  }
  // planks
  for (let i = 0; i < 8; i++) {
    const x = -6 + i * 42;
    const g = ctx.createLinearGradient(x, DOCK_Y - 14, x, DOCK_Y + 16);
    g.addColorStop(0, i % 2 ? '#8a6544' : '#966f4a');
    g.addColorStop(1, '#5d422a');
    ctx.fillStyle = g;
    ctx.fillRect(x, DOCK_Y - 14, 40, 30);
    ctx.strokeStyle = 'rgba(40,26,14,0.55)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x + 0.7, DOCK_Y - 13.3, 38.6, 28.6);
    ctx.strokeStyle = 'rgba(70,48,26,0.5)';
    ctx.beginPath();
    ctx.moveTo(x + 4, DOCK_Y - 4 + hash01(i * 3) * 8);
    ctx.lineTo(x + 36, DOCK_Y - 4 + hash01(i * 3 + 1) * 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(0, DOCK_Y + 14, 332, 9);

  // tackle box, bucket and a lantern that wakes at dusk
  ctx.fillStyle = '#a53f31';
  ctx.fillRect(58, DOCK_Y - 44, 56, 30);
  ctx.fillStyle = '#c2513f';
  ctx.fillRect(58, DOCK_Y - 50, 56, 9);
  ctx.fillStyle = '#e8c86a';
  ctx.fillRect(80, DOCK_Y - 44, 12, 8);
  ctx.fillStyle = '#7d8894';
  ctx.beginPath();
  ctx.moveTo(126, DOCK_Y - 40); ctx.lineTo(158, DOCK_Y - 40);
  ctx.lineTo(152, DOCK_Y - 13); ctx.lineTo(132, DOCK_Y - 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fb2bd';
  ctx.fillRect(124, DOCK_Y - 44, 36, 6);

  const hour = world.minutes / 60;
  const lit = hour > 17.6 || hour < 7;
  if (lit) {
    const glow = ctx.createRadialGradient(308, DOCK_Y - 66, 4, 308, DOCK_Y - 66, 130);
    glow.addColorStop(0, 'rgba(255,196,96,0.55)');
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(170, DOCK_Y - 200, 276, 270);
  }
  ctx.fillStyle = '#33302c';
  ctx.fillRect(303, DOCK_Y - 58, 4, 44);
  ctx.fillRect(296, DOCK_Y - 84, 18, 5);
  ctx.fillStyle = lit ? '#ffd98a' : '#b8c4c9';
  ctx.fillRect(298, DOCK_Y - 79, 14, 20);
  ctx.strokeStyle = '#33302c';
  ctx.lineWidth = 2;
  ctx.strokeRect(298, DOCK_Y - 79, 14, 20);
  void pal;
}

function drawAngler(ctx, world) {
  const x = ANGLER_X;
  const feetY = DOCK_Y - 14;
  const bob = Math.sin(world.time * 1.8) * 1.6;
  const hipY = feetY - 58 + bob;
  const shoulderY = feetY - 104 + bob;
  // soft shadow on the planks
  ctx.fillStyle = 'rgba(24,16,8,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 6, feetY + 4, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
  // legs and boots
  ctx.strokeStyle = '#3d4a5a';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, feetY - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 20, feetY - 8); ctx.stroke();
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(x - 26, feetY - 10, 26, 10);
  ctx.fillRect(x + 8, feetY - 10, 28, 10);
  // torso: vest over a shirt
  ctx.fillStyle = '#c25e3a';
  ctx.beginPath();
  ctx.moveTo(x - 19, shoulderY);
  ctx.quadraticCurveTo(x + 2, shoulderY - 10, x + 21, shoulderY + 2);
  ctx.lineTo(x + 16, hipY + 6);
  ctx.lineTo(x - 15, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6e46';
  ctx.beginPath();
  ctx.moveTo(x - 19, shoulderY);
  ctx.lineTo(x - 2, shoulderY - 4);
  ctx.lineTo(x - 4, hipY + 6);
  ctx.lineTo(x - 15, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 21, shoulderY + 2);
  ctx.lineTo(x + 6, shoulderY - 4);
  ctx.lineTo(x + 4, hipY + 6);
  ctx.lineTo(x + 16, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  ctx.fillRect(x - 13, shoulderY + 22, 10, 9);
  ctx.fillRect(x + 6, shoulderY + 22, 10, 9);
  // head, beard and a wide hat
  const headY = shoulderY - 22;
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(x + 3, headY, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e4a2c';
  ctx.beginPath();
  ctx.arc(x + 7, headY + 8, 12, 0.15 * Math.PI, 0.95 * Math.PI);
  ctx.quadraticCurveTo(x + 2, headY + 26, x - 6, headY + 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#14181e';
  ctx.beginPath(); ctx.arc(x + 11, headY - 2, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a84e';
  ctx.beginPath(); ctx.ellipse(x + 2, headY - 13, 30, 7.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c2913a';
  ctx.beginPath();
  ctx.moveTo(x - 15, headY - 13);
  ctx.quadraticCurveTo(x + 2, headY - 36, x + 19, headY - 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(x - 15, headY - 17, 34, 5);
  // arms reaching to the rod grip
  const tip = rodTip(world);
  ctx.strokeStyle = '#c25e3a';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(x + 14, shoulderY + 8);
  ctx.quadraticCurveTo(x + 34, shoulderY + 22, tip.handX + 6, tip.handY + 8);
  ctx.stroke();
  ctx.strokeStyle = '#a84f30';
  ctx.beginPath();
  ctx.moveTo(x + 6, shoulderY + 12);
  ctx.quadraticCurveTo(x + 24, shoulderY + 34, tip.handX - 8, tip.handY + 16);
  ctx.stroke();
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(tip.handX + 6, tip.handY + 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(tip.handX - 8, tip.handY + 16, 6.5, 0, Math.PI * 2); ctx.fill();
}

function lineEnd(world) {
  const bob = world.bobber;
  if (world.phase === 'reel' || world.phase === 'caught') {
    const h = world.hooked;
    if (!h) return { x: bob.x, y: WATER_Y };
    const pos = hookedFishPos(world);
    // the fish is drawn flipped to face the dock, so its mouth sits on the
    // dock side of its centre, rotated by the leap angle
    return {
      x: pos.x - Math.cos(pos.angle) * pos.len * 0.48,
      y: pos.y - Math.sin(pos.angle) * pos.len * 0.48,
    };
  }
  if (world.phase === 'cast') return { x: bob.x, y: bob.y };
  if (['wait', 'nibble', 'bite'].includes(world.phase)) return { x: bob.x, y: WATER_Y + bob.dip };
  return null;
}

export function hookedFishPos(world) {
  const h = world.hooked;
  const big = ['koi', 'carp', 'catfish'].includes(h.species);
  const trash = h.species === 'boot' || h.species === 'can';
  const len = trash ? 92 : (big ? 205 : 150) + h.kg * 14;
  if (world.phase === 'caught') {
    const t = Math.min(1, world.phaseT / 1.1);
    const x = (ANGLER_X + 150) + (ANGLER_X + 70 - (ANGLER_X + 150)) * t;
    const y = WATER_Y - Math.sin(t * Math.PI) * 150 - 30;
    return { x, y, len, angle: -0.5 + t * 1.1 };
  }
  const leapY = WATER_Y - 96;
  const swimY = WATER_Y + 66 + Math.sin(world.time * 2.6) * 10;
  const y = swimY + (leapY - swimY) * world.leap;
  const angle = (-0.62 * world.leap) + Math.sin(world.time * 7) * 0.07;
  return { x: h.dist, y, len, angle };
}

function drawRodAndLine(ctx, world) {
  const tip = rodTip(world);
  const end = lineEnd(world);
  // line first, under the rod
  if (end) {
    const taut = world.phase === 'reel' || world.phase === 'caught';
    const sag = taut ? 3 : world.phase === 'cast' ? 20 : 30;
    const hot = taut && world.tension > 0.78;
    ctx.strokeStyle = hot ? 'rgba(255,120,90,0.95)' : 'rgba(245,248,250,0.9)';
    ctx.lineWidth = taut ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    ctx.stroke();
  } else if (world.phase === 'aim' || world.phase === 'charge') {
    // lure dangling from the tip while aiming
    const sway = Math.sin(world.time * 2) * 6;
    ctx.strokeStyle = 'rgba(245,248,250,0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + 14 + sway, tip.y + 74);
    ctx.stroke();
    ctx.fillStyle = GEAR.bait[world.gear.bait].color;
    ctx.beginPath(); ctx.arc(tip.x + 14 + sway, tip.y + 80, 6, 0, Math.PI * 2); ctx.fill();
    // aim marker on the water
    ctx.strokeStyle = 'rgba(255,240,190,0.75)';
    ctx.lineWidth = 2.4;
    const ax = world.aimX;
    ctx.beginPath(); ctx.ellipse(ax, WATER_Y + 8, 34 + Math.sin(world.time * 3) * 4, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(ax, WATER_Y + 8, 15, 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // the rod itself, bent by the fight
  const bendX = tip.handX + Math.cos(-0.72) * tip.length * 0.52;
  const bendY = tip.handY + Math.sin(-0.72) * tip.length * 0.52 - tip.bend * 34;
  ctx.strokeStyle = tip.color;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 16, tip.handY + 18);
  ctx.quadraticCurveTo(bendX, bendY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 16, tip.handY + 15);
  ctx.quadraticCurveTo(bendX, bendY - 3, tip.x, tip.y - 1);
  ctx.stroke();
  // grip and reel
  ctx.strokeStyle = '#4c3826';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(tip.handX - 20, tip.handY + 22);
  ctx.lineTo(tip.handX + 12, tip.handY - 2);
  ctx.stroke();
  ctx.fillStyle = '#39424c';
  ctx.beginPath(); ctx.arc(tip.handX + 2, tip.handY + 18, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d2da';
  ctx.beginPath(); ctx.arc(tip.handX + 2, tip.handY + 18, 5.5, 0, Math.PI * 2); ctx.fill();
  const crank = world.phase === 'reel' ? world.time * 9 : 0.7;
  ctx.strokeStyle = '#39424c';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(tip.handX + 2, tip.handY + 18);
  ctx.lineTo(tip.handX + 2 + Math.cos(crank) * 15, tip.handY + 18 + Math.sin(crank) * 15);
  ctx.stroke();
}

function drawBobberAndFish(ctx, world) {
  const bob = world.bobber;
  // the approaching shadow, closing on the bait
  if (world.approaching && ['wait', 'nibble', 'bite'].includes(world.phase)) {
    const a = world.approaching;
    const flip = a.x > bob.x;
    const len = a.species === 'boot' || a.species === 'can' ? 72 : 118;
    drawFish(ctx, a.species, a.x, a.y, len, 0, {
      flip, wag: a.wag, shadow: 'rgba(8,22,36,0.55)',
    });
  }
  if (world.phase === 'reel' || world.phase === 'caught') {
    const pos = hookedFishPos(world);
    // shadow on the water under a leaping fish, then the fish itself
    if (world.leap > 0.25 || world.phase === 'caught') {
      ctx.fillStyle = 'rgba(10,24,38,0.4)';
      ctx.beginPath();
      ctx.ellipse(pos.x, WATER_Y + 16, pos.len * 0.42, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const wag = Math.sin(world.time * 11) * 1.4;
    if (world.leap < 0.55 && world.phase === 'reel') {
      drawFish(ctx, world.hooked.species, pos.x, pos.y, pos.len, pos.angle, {
        flip: true, wag, shadow: 'rgba(8,22,36,0.6)',
      });
    } else {
      // spray halo so the leap reads against sky and water alike
      ctx.fillStyle = 'rgba(255,246,225,0.16)';
      ctx.beginPath(); ctx.arc(pos.x, pos.y, pos.len * 0.52, 0, Math.PI * 2); ctx.fill();
      drawFish(ctx, world.hooked.species, pos.x, pos.y, pos.len, pos.angle, {
        flip: true, wag,
      });
    }
  }
  if (['cast', 'wait', 'nibble', 'bite'].includes(world.phase)) {
    const y = world.phase === 'cast' ? bob.y : WATER_Y + bob.dip;
    const tilt = world.phase === 'bite' ? 0.7 : Math.sin(world.time * 2.2) * 0.14;
    ctx.save();
    ctx.translate(bob.x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.arc(0, 3, 11, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d63a2e';
    ctx.beginPath(); ctx.arc(0, 3, 11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4efe4';
    ctx.fillRect(-1.8, -26, 3.6, 18);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(0, -29, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (world.phase === 'bite') {
      // the strike signal: a bold mark and radiating rings
      ctx.font = '900 74px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 9;
      ctx.strokeStyle = 'rgba(90,20,10,0.9)';
      ctx.strokeText('!', bob.x + 34, WATER_Y - 56);
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('!', bob.x + 34, WATER_Y - 56);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const r = 26 + i * 24 + Math.sin(world.time * 8 + i) * 3;
        ctx.beginPath();
        ctx.ellipse(bob.x, WATER_Y + 6, r, r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

function drawParticles(ctx, world) {
  for (const r of world.rings) {
    if (r.t < 0) continue;
    const a = Math.max(0, 0.55 * (1 - r.t / r.life));
    ctx.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.27, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of world.particles) {
    const a = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = 'rgba(235,248,255,' + (a * 0.95).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  // fireflies once the light goes
  const hour = world.minutes / 60;
  if (hour > 18.4) {
    for (let i = 0; i < 26; i++) {
      const x = 120 + hash01(i * 29) * 820 + Math.sin(world.time * 0.7 + i * 2.1) * 26;
      const y = 300 + hash01(i * 29 + 1) * 220 + Math.cos(world.time * 0.9 + i) * 16;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 1.8 + i * 1.3));
      ctx.fillStyle = 'rgba(255,226,140,' + (tw * 0.9).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,226,140,' + (tw * 0.22).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawScene(ctx, world) {
  const hour = world.minutes / 60;
  const pal = paletteAt(hour);
  drawSky(ctx, world, pal, hour);
  drawHills(ctx, pal);
  drawWater(ctx, world, pal, hour);
  drawDock(ctx, world, pal);
  drawBobberAndFish(ctx, world);
  drawAngler(ctx, world);
  drawRodAndLine(ctx, world);
  drawParticles(ctx, world);
  // gentle vignette to seat the scene
  const v = ctx.createRadialGradient(490, 360, 330, 490, 360, 780);
  v.addColorStop(0, 'rgba(10,10,26,0)');
  v.addColorStop(1, 'rgba(10,10,26,0.3)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, SCENE_W, VIEW_H);
}
