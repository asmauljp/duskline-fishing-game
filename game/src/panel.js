// Everything that is interface rather than lake: the wooden log board on
// the right, the HUD strip in the sky, tension and power gauges, and the
// title / day-end / pause cards. Keeping it off the water is the point.

import { VIEW_W, VIEW_H, SCENE_W, PANEL_X, PANEL_W, SPOTS, clockText, phaseName, GREEN_LOW, GREEN_HIGH } from './config.js';
import { SPECIES, GEAR, GEAR_LABELS } from './species.js';
import { drawFish } from './fishart.js';
import { hash01 } from './random.js';

const INK = '#2e2118';
const PAPER = '#f3e5c8';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function coinIcon(ctx, x, y, r) {
  ctx.save(); // the cent sign sets its own font; never leak it to callers
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  g.addColorStop(0, '#ffe9a8');
  g.addColorStop(1, '#d99a1e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a86f10';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#a86f10';
  ctx.font = '900 ' + Math.round(r * 1.15) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
  ctx.restore();
}

function drawBoard(ctx, world) {
  // wooden planks with grain, a darker frame and corner nails
  const g = ctx.createLinearGradient(PANEL_X, 0, PANEL_X + PANEL_W, 0);
  g.addColorStop(0, '#7d5a38');
  g.addColorStop(0.5, '#8f6a42');
  g.addColorStop(1, '#75532f');
  ctx.fillStyle = g;
  ctx.fillRect(PANEL_X, 0, PANEL_W, VIEW_H);
  for (let i = 0; i < 5; i++) {
    const x = PANEL_X + i * 60;
    ctx.fillStyle = i % 2 ? 'rgba(255,230,190,0.05)' : 'rgba(40,24,10,0.07)';
    ctx.fillRect(x, 0, 60, VIEW_H);
    ctx.fillStyle = 'rgba(46,30,14,0.65)';
    ctx.fillRect(x, 0, 2, VIEW_H);
  }
  ctx.strokeStyle = 'rgba(80,54,26,0.5)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 42; i++) {
    const x = PANEL_X + 12 + hash01(i * 7) * (PANEL_W - 24);
    const y = hash01(i * 7 + 1) * VIEW_H;
    const len = 40 + hash01(i * 7 + 2) * 90;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y + len / 2, x, y + len);
    ctx.stroke();
  }
  ctx.strokeStyle = '#4c3418';
  ctx.lineWidth = 7;
  ctx.strokeRect(PANEL_X + 3.5, 3.5, PANEL_W - 7, VIEW_H - 7);
  ctx.fillStyle = '#3a3f45';
  for (const [nx, ny] of [[18, 18], [PANEL_W - 18, 18], [18, VIEW_H - 18], [PANEL_W - 18, VIEW_H - 18]]) {
    ctx.beginPath(); ctx.arc(PANEL_X + nx, ny, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath(); ctx.arc(PANEL_X + nx - 1.4, ny - 1.4, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3f45';
  }

  // header plate with the game's name and the day
  ctx.fillStyle = '#4c3418';
  roundRect(ctx, PANEL_X + 18, 16, PANEL_W - 36, 64, 10);
  ctx.fill();
  ctx.strokeStyle = '#c99a54';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X + 18, 16, PANEL_W - 36, 64, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 31px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DUSKLINE', PANEL_X + PANEL_W / 2, 50);
  ctx.fillStyle = '#e8d9b8';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('Day ' + world.day + ' · ' + SPOTS[world.spot].name, PANEL_X + PANEL_W / 2, 72);

  // Log / Shop tabs
  const tabs = [['log', "TODAY'S LOG"], ['shop', 'TACKLE SHOP']];
  world.uiRows = [];
  tabs.forEach(([id, label], i) => {
    const x = PANEL_X + 18 + i * 134;
    const active = world.panel === id;
    ctx.fillStyle = active ? PAPER : '#6b4c2a';
    roundRect(ctx, x, 92, 130, 34, 8);
    ctx.fill();
    ctx.fillStyle = active ? INK : '#e8d9b8';
    ctx.font = '900 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 65, 115);
    world.uiRows.push({ x, y: 92, w: 130, h: 34, action: 'panel', value: id });
  });

  if (world.panel === 'shop') drawShop(ctx, world);
  else drawLog(ctx, world);

  // footer: the day's worth, big enough to read across the room
  ctx.fillStyle = '#4c3418';
  roundRect(ctx, PANEL_X + 18, VIEW_H - 104, PANEL_W - 36, 84, 10);
  ctx.fill();
  ctx.strokeStyle = '#c99a54';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL_X + 18, VIEW_H - 104, PANEL_W - 36, 84, 10);
  ctx.stroke();
  ctx.fillStyle = '#e8d9b8';
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText("Day's worth", PANEL_X + PANEL_W / 2 - 14, VIEW_H - 72);
  coinIcon(ctx, PANEL_X + PANEL_W / 2 + 52, VIEW_H - 78, 11);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(String(world.dayWorth), PANEL_X + PANEL_W / 2, VIEW_H - 32);
}

function drawLog(ctx, world) {
  const top = 140;
  const rowH = 47;
  const maxRows = 9;
  const entries = world.log.slice(-maxRows);
  if (entries.length === 0) {
    ctx.fillStyle = 'rgba(243,229,200,0.9)';
    ctx.font = 'italic 700 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('No catches yet today.', PANEL_X + PANEL_W / 2, top + 44);
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('The lake is waiting…', PANEL_X + PANEL_W / 2, top + 72);
    return;
  }
  entries.forEach((entry, i) => {
    const y = top + i * rowH;
    const sp = SPECIES[entry.species];
    ctx.fillStyle = i % 2 ? 'rgba(243,229,200,0.14)' : 'rgba(243,229,200,0.24)';
    roundRect(ctx, PANEL_X + 14, y, PANEL_W - 28, rowH - 7, 8);
    ctx.fill();
    drawFish(ctx, entry.species, PANEL_X + 56, y + (rowH - 7) / 2, 56, 0, {});
    ctx.fillStyle = PAPER;
    ctx.font = '900 16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(sp.name, PANEL_X + 92, y + 19);
    ctx.font = '700 15px Georgia, serif';
    ctx.fillStyle = '#e8d9b8';
    ctx.fillText(entry.kg.toFixed(1) + ' kg', PANEL_X + 92, y + 37);
    ctx.textAlign = 'right';
    ctx.fillStyle = entry.coins > 0 ? '#ffd98a' : '#c9b896';
    ctx.font = '900 17px Georgia, serif';
    ctx.fillText(entry.coins > 0 ? '+' + entry.coins : '—', PANEL_X + PANEL_W - 24, y + 27);
  });
  if (world.log.length > maxRows) {
    ctx.fillStyle = '#e8d9b8';
    ctx.font = 'italic 700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('+ ' + (world.log.length - maxRows) + ' earlier catches', PANEL_X + PANEL_W / 2, top + maxRows * rowH + 8);
  }
}

function drawShop(ctx, world) {
  let y = 142;
  ctx.textAlign = 'left';
  for (const shelf of ['rod', 'line', 'bait']) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 16px Georgia, serif';
    ctx.fillText(GEAR_LABELS[shelf].toUpperCase(), PANEL_X + 20, y + 4);
    y += 12;
    GEAR[shelf].forEach((tier, i) => {
      const owned = world.gear[shelf] >= i;
      const equipped = world.gear[shelf] === i;
      const next = world.gear[shelf] + 1 === i;
      const afford = world.coins >= tier.price;
      ctx.fillStyle = equipped ? 'rgba(255,217,138,0.92)' : next ? 'rgba(243,229,200,0.3)' : 'rgba(243,229,200,0.13)';
      roundRect(ctx, PANEL_X + 14, y, PANEL_W - 28, 40, 8);
      ctx.fill();
      if (next) {
        ctx.strokeStyle = afford ? '#a8e063' : 'rgba(243,229,200,0.4)';
        ctx.lineWidth = 2;
        roundRect(ctx, PANEL_X + 14, y, PANEL_W - 28, 40, 8);
        ctx.stroke();
      }
      ctx.fillStyle = equipped ? INK : PAPER;
      ctx.font = '900 16px Georgia, serif';
      ctx.fillText(tier.name, PANEL_X + 26, y + 26);
      ctx.textAlign = 'right';
      if (equipped) {
        ctx.font = '900 15px Georgia, serif';
        ctx.fillText('✓ in hand', PANEL_X + PANEL_W - 26, y + 26);
      } else if (owned) {
        ctx.font = '700 15px Georgia, serif';
        ctx.fillStyle = '#d8c9a8';
        ctx.fillText('owned', PANEL_X + PANEL_W - 26, y + 26);
      } else {
        coinIcon(ctx, PANEL_X + PANEL_W - 66, y + 20, 9);
        ctx.fillStyle = afford ? '#ffd98a' : '#c9a0a0';
        ctx.font = '900 17px Georgia, serif';
        ctx.fillText(String(tier.price), PANEL_X + PANEL_W - 26, y + 27);
      }
      ctx.textAlign = 'left';
      if (next) world.uiRows.push({ x: PANEL_X + 14, y, w: PANEL_W - 28, h: 40, action: 'buy', value: shelf });
      y += 47;
    });
    y += 8;
  }
  ctx.fillStyle = '#e8d9b8';
  ctx.font = 'italic 700 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a shelf to buy · S returns to the log', PANEL_X + PANEL_W / 2, y + 6);
}

function drawHud(ctx, world) {
  // translucent strip across the sky: clock, spot, catches, coins
  ctx.fillStyle = 'rgba(18,20,38,0.62)';
  roundRect(ctx, 16, 14, SCENE_W - 32, 54, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.35)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, 16, 14, SCENE_W - 32, 54, 14);
  ctx.stroke();

  const hour = world.minutes / 60;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText(clockText(world.minutes), 36, 52);
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(phaseName(hour), 140, 51);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText(SPOTS[world.spot].name, SCENE_W / 2, 40);
  ctx.font = '700 14px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,224,0.8)';
  ctx.fillText('spots 1 · 2 · 3', SCENE_W / 2, 60);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 25px Georgia, serif';
  ctx.fillText('Caught ' + world.caught, SCENE_W - 168, 52);
  coinIcon(ctx, SCENE_W - 128, 42, 13);
  ctx.fillText(String(world.coins), SCENE_W - 36, 52);

  // day progress ribbon under the strip
  const t = (world.minutes - 360) / (1200 - 360);
  ctx.fillStyle = 'rgba(18,20,38,0.45)';
  roundRect(ctx, 16, 74, SCENE_W - 32, 8, 4);
  ctx.fill();
  const g = ctx.createLinearGradient(16, 0, SCENE_W - 16, 0);
  g.addColorStop(0, '#ffb37a');
  g.addColorStop(0.5, '#ffe9a8');
  g.addColorStop(1, '#ff9e57');
  ctx.fillStyle = g;
  if (t > 0.005) {
    roundRect(ctx, 16, 74, (SCENE_W - 32) * Math.min(1, t), 8, 4);
    ctx.fill();
  }
}

function drawGauges(ctx, world) {
  if (world.phase === 'charge') {
    const x = SCENE_W / 2 - 190;
    const y = 108;
    ctx.fillStyle = 'rgba(18,20,38,0.66)';
    roundRect(ctx, x - 14, y - 30, 408, 62, 12);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.font = '900 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAST POWER', SCENE_W / 2, y - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundRect(ctx, x, y + 2, 380, 18, 9);
    ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + 380, 0);
    g.addColorStop(0, '#7ec850');
    g.addColorStop(0.7, '#f2c14e');
    g.addColorStop(1, '#e8643a');
    ctx.fillStyle = g;
    if (world.power > 0.01) {
      roundRect(ctx, x, y + 2, 380 * world.power, 18, 9);
      ctx.fill();
    }
  }
  if (world.phase === 'reel') {
    const x = SCENE_W / 2 - 220;
    const y = 108;
    ctx.fillStyle = 'rgba(18,20,38,0.7)';
    roundRect(ctx, x - 14, y - 40, 468, 74, 12);
    ctx.fill();
    ctx.strokeStyle = world.overTensionT > 0 ? 'rgba(255,90,70,0.95)' : 'rgba(255,230,190,0.3)';
    ctx.lineWidth = 2.2;
    roundRect(ctx, x - 14, y - 40, 468, 74, 12);
    ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.font = '900 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.overTensionT > 0 ? 'LINE ABOUT TO SNAP — LET GO!' : 'LINE TENSION', SCENE_W / 2, y - 18);
    // track with the green sweet spot painted in
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, x, y, 440, 20, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(110,205,90,0.85)';
    ctx.fillRect(x + 440 * GREEN_LOW, y, 440 * (GREEN_HIGH - GREEN_LOW), 20);
    ctx.fillStyle = 'rgba(232,80,50,0.9)';
    ctx.fillRect(x + 440 * 0.86, y, 440 * 0.14, 20);
    const tx = x + 440 * Math.min(1, world.tension);
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.moveTo(tx, y - 5);
    ctx.lineTo(tx - 8, y - 16);
    ctx.lineTo(tx + 8, y - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tx - 2.5, y - 2, 5, 24);
  }
}

function drawToastAndMessage(ctx, world) {
  if (world.toast) {
    const t = world.toast;
    const pop = Math.min(1, t.t / 0.22);
    const scale = 0.7 + pop * 0.3;
    ctx.save();
    ctx.translate(SCENE_W / 2, 196);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(30,24,16,0.88)';
    roundRect(ctx, -215, -52, 430, 104, 16);
    ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 3;
    roundRect(ctx, -215, -52, 430, 104, 16);
    ctx.stroke();
    drawFish(ctx, t.species, -138, 0, 118, 0, {});
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.title, -62, -2);
    ctx.fillStyle = '#fff6e0';
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText(t.sub, -62, 32);
    ctx.restore();
  } else if (world.messageT > 0 && world.message && world.screen === 'play') {
    ctx.font = '900 21px Georgia, serif';
    const w = ctx.measureText(world.message).width + 44;
    ctx.fillStyle = 'rgba(18,20,38,0.68)';
    roundRect(ctx, SCENE_W / 2 - w / 2, 150, w, 42, 12);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, SCENE_W / 2, 178);
  }
}

function card(ctx, w, h) {
  const x = SCENE_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  ctx.fillStyle = 'rgba(12,12,30,0.42)';
  ctx.fillRect(0, 0, SCENE_W, VIEW_H);
  ctx.fillStyle = 'rgba(38,29,18,0.94)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = '#c99a54';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, world) {
  const { x, y } = card(ctx, 560, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 72px Georgia, serif';
  ctx.fillText('DUSKLINE', SCENE_W / 2, y + 96);
  ctx.fillStyle = '#f3e5c8';
  ctx.font = 'italic 700 20px Georgia, serif';
  ctx.fillText('One day of fishing, dawn to dusk', SCENE_W / 2, y + 132);
  drawFish(ctx, 'koi', SCENE_W / 2, y + 196, 230, -0.08, { wag: Math.sin(world.time * 3) });
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 19px Georgia, serif';
  const lines = [
    'Aim with the mouse or ← → · hold Space to charge, release to cast',
    'Nibbles lie — strike only when the bobber dives with a !',
    'Hold to reel, ease off when the tension runs red',
    'Spots 1 2 3 · Shop S · Pause P · Sound M',
  ];
  lines.forEach((line, i) => ctx.fillText(line, SCENE_W / 2, y + 268 + i * 30));
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText('Press Space to cast off', SCENE_W / 2, y + 404);
  void x;
}

function drawDayEnd(ctx, world) {
  const { y } = card(ctx, 440, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('Day ' + world.day + ' — dusk', SCENE_W / 2, y + 70);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(world.caught + (world.caught === 1 ? ' fish' : ' fish') + ' caught', SCENE_W / 2, y + 122);
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('worth ' + world.dayWorth + ' coins', SCENE_W / 2, y + 170);
  if (world.best) {
    drawFish(ctx, world.best.species, SCENE_W / 2, y + 228, 170, 0, { wag: Math.sin(world.time * 3) });
    ctx.fillStyle = '#f3e5c8';
    ctx.font = 'italic 700 20px Georgia, serif';
    ctx.fillText('best: ' + SPECIES[world.best.species].name + ' · ' + world.best.kg.toFixed(1) + ' kg', SCENE_W / 2, y + 282);
  } else {
    ctx.fillStyle = '#f3e5c8';
    ctx.font = 'italic 700 20px Georgia, serif';
    ctx.fillText('The lake kept its secrets today.', SCENE_W / 2, y + 240);
  }
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 22px Georgia, serif';
  ctx.fillText('Press Space for tomorrow', SCENE_W / 2, y + 330);
}

function drawPaused(ctx) {
  const { y } = card(ctx, 380, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText('Paused', SCENE_W / 2, y + 84);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('P or Esc to return to the lake', SCENE_W / 2, y + 130);
}

export function drawInterface(ctx, world) {
  drawBoard(ctx, world);
  drawHud(ctx, world);
  drawGauges(ctx, world);
  drawToastAndMessage(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'dayend') drawDayEnd(ctx, world);
  else if (world.paused) drawPaused(ctx);
  void VIEW_W;
}
