// The rules of a day on the lake: casting, reading a bite, fighting the
// tension gauge, tallying the log and spending coins in the tackle shop.
// Rendering reads this state; input calls these verbs; nothing here draws.

import {
  WATER_Y, DOCK_Y, ANGLER_X, DAY_START_MIN, DAY_END_MIN, MIN_PER_SECOND,
  CHARGE_SECONDS, BITE_WINDOW, NIBBLE_SECONDS, SNAP_GRACE, SPOTS,
} from './config.js';
import { makeRng, range, pickWeighted } from './random.js';
import { SPECIES, catchTable, valueOf, GEAR } from './species.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    time: 0, // seconds of animation time, drives ripples and sway
    screen: 'title', // title | play | dayend
    paused: false,
    panel: 'log', // log | shop
    day: 1,
    minutes: DAY_START_MIN,
    spot: 1, // start on the Deep Pool
    coins: 0,
    gear: { rod: 0, line: 0, bait: 0 },
    log: [], // { species, kg, coins }
    caught: 0,
    dayWorth: 0,
    best: null, // best catch of the day { species, kg, coins }
    phase: 'aim', // aim charge cast wait nibble bite reel caught snapped
    phaseT: 0,
    aimX: 660, // where the player is aiming the cast
    power: 0,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, dip: 0 },
    castFrom: { x: 0, y: 0 },
    castTo: { x: 0, y: 0 },
    hooked: null, // { species, kg, coins, dist, depth }
    tension: 0,
    overTensionT: 0,
    surgeT: 0,
    leap: 0, // 0 underwater .. 1 fully airborne on the line
    waitT: 0,
    approaching: null, // shadow fish swimming to the bobber
    ambient: [], // background fish shadows
    particles: [], // splash droplets
    rings: [], // expanding ripple rings
    toast: null, // { title, sub, t }
    message: '',
    messageT: 0,
    events: [], // sound cues drained by main
    reelTickT: 0,
    uiRows: [], // clickable shop rows filled by the panel renderer
  };
  for (let i = 0; i < 7; i++) world.ambient.push(spawnAmbient(world, true));
  return world;
}

function spawnAmbient(world, anywhere) {
  const ids = ['perch', 'trout', 'bass', 'catfish', 'pike'];
  return {
    species: ids[Math.floor(world.rng() * ids.length)],
    x: anywhere ? range(world.rng, 300, 940) : (world.rng() < 0.5 ? 290 : 950),
    y: range(world.rng, WATER_Y + 46, 668),
    dir: world.rng() < 0.5 ? 1 : -1,
    speed: range(world.rng, 14, 34),
    len: range(world.rng, 52, 104),
    wag: range(world.rng, 0, 6),
  };
}

export function rodTip(world) {
  const rod = GEAR.rod[world.gear.rod];
  const bend = world.phase === 'reel' || world.phase === 'caught'
    ? world.tension * 0.55
    : world.phase === 'charge' ? -world.power * 0.35 : 0.08;
  const handX = ANGLER_X + 34;
  const handY = DOCK_Y - 104;
  const angle = -0.72 + bend * 0.85; // a fighting fish drags the tip down
  return {
    handX, handY,
    x: handX + Math.cos(angle) * rod.length,
    y: handY + Math.sin(angle) * rod.length,
    bend,
    length: rod.length,
    color: rod.color,
  };
}

function say(world, text) {
  world.message = text;
  world.messageT = 2.6;
}

function splash(world, x, y, count, power) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x, y,
      vx: range(world.rng, -70, 70) * power,
      vy: range(world.rng, -260, -60) * power,
      life: range(world.rng, 0.35, 0.8),
      t: 0,
      r: range(world.rng, 1.6, 4.2),
    });
  }
  world.rings.push({ x, y: WATER_Y + 3, r: 6, t: 0, life: 1.1 });
  world.rings.push({ x, y: WATER_Y + 3, r: 2, t: -0.16, life: 1.2 });
}

function setPhase(world, phase) {
  world.phase = phase;
  world.phaseT = 0;
}

// --- player verbs -----------------------------------------------------------

export function pressAction(world) {
  if (world.screen === 'title') {
    world.screen = 'play';
    say(world, 'Hold to charge your cast');
    return;
  }
  if (world.screen === 'dayend') {
    nextDay(world);
    return;
  }
  if (world.paused) return;
  if (world.phase === 'aim') {
    setPhase(world, 'charge');
    world.power = 0;
  } else if (world.phase === 'nibble') {
    // struck at a nibble: the fish spooks and the wait starts over
    world.events.push('plop');
    splash(world, world.bobber.x, WATER_Y, 10, 0.7);
    say(world, 'Too soon — that was only a nibble');
    world.approaching = null;
    scheduleBite(world);
    setPhase(world, 'wait');
  } else if (world.phase === 'bite') {
    hookFish(world);
  }
}

export function releaseAction(world) {
  if (world.screen !== 'play' || world.paused) return;
  if (world.phase === 'charge') castLine(world);
}

export function setAim(world, x) {
  world.aimX = Math.max(360, Math.min(940, x));
}

export function chooseSpot(world, index) {
  if (index < 0 || index >= SPOTS.length || index === world.spot) return;
  if (world.phase === 'reel' || world.phase === 'caught') return;
  world.spot = index;
  setPhase(world, 'aim');
  world.approaching = null;
  say(world, SPOTS[index].name + ' — ' + SPOTS[index].note);
}

export function toggleShop(world) {
  world.panel = world.panel === 'shop' ? 'log' : 'shop';
}

export function buyGear(world, shelf) {
  const tiers = GEAR[shelf];
  const next = world.gear[shelf] + 1;
  if (next >= tiers.length) {
    say(world, 'Best ' + shelf + ' already owned');
    world.events.push('denied');
    return false;
  }
  const price = tiers[next].price;
  if (world.coins < price) {
    say(world, 'Need ' + price + ' coins for the ' + tiers[next].name);
    world.events.push('denied');
    return false;
  }
  world.coins -= price;
  world.gear[shelf] = next;
  say(world, tiers[next].name + ' equipped');
  world.events.push('buy');
  return true;
}

// --- the fishing pipeline ---------------------------------------------------

function castLine(world) {
  const rod = GEAR.rod[world.gear.rod];
  const reach = 300 + world.power * (rod.cast - 300);
  const targetX = Math.max(360, Math.min(940, ANGLER_X + reach * (world.aimX / 940)));
  const tip = rodTip(world);
  world.castFrom = { x: tip.x, y: tip.y };
  world.castTo = { x: targetX, y: WATER_Y };
  world.bobber.x = tip.x;
  world.bobber.y = tip.y;
  setPhase(world, 'cast');
  world.events.push('cast');
}

function scheduleBite(world) {
  const spot = SPOTS[world.spot];
  world.waitT = range(world.rng, spot.wait[0], spot.wait[1]);
  const hour = world.minutes / 60;
  const chosen = pickWeighted(world.rng, catchTable(spot.id, hour, world.gear.bait)).species;
  const kg = Math.round(range(world.rng, chosen.kg[0], chosen.kg[1]) * 10) / 10;
  world.approaching = {
    species: chosen.id,
    kg,
    coins: valueOf(chosen, kg),
    x: world.bobber.x + (world.rng() < 0.5 ? -260 : 260),
    y: WATER_Y + 40 + spot.depth * 90,
    wag: 0,
  };
  world.hooked = null;
}

function hookFish(world) {
  const a = world.approaching;
  if (!a) return;
  world.hooked = {
    species: a.species, kg: a.kg, coins: a.coins,
    dist: world.bobber.x, depth: a.y,
  };
  world.approaching = null;
  world.tension = 0.42;
  world.overTensionT = 0;
  world.surgeT = range(world.rng, 0.8, 1.6);
  world.leap = 0;
  setPhase(world, 'reel');
  world.events.push('hook');
  splash(world, world.bobber.x, WATER_Y, 26, 1.1);
  const sp = SPECIES[a.species];
  say(world, sp.coinsPerKg === 0 ? 'Something heavy and useless…' : 'Hooked! Hold to reel, ease off in the red');
}

export function recordCatch(world, speciesId, kg, coins) {
  const entry = { species: speciesId, kg, coins };
  world.log.push(entry);
  world.caught += 1;
  world.dayWorth += coins;
  world.coins += coins;
  if (!world.best || coins > world.best.coins) world.best = entry;
  return entry;
}

function landFish(world) {
  const h = world.hooked;
  const sp = SPECIES[h.species];
  recordCatch(world, h.species, h.kg, h.coins);
  world.toast = {
    title: sp.name,
    sub: h.coins > 0 ? h.kg.toFixed(1) + ' kg · ' + h.coins + ' coins' : 'worth nothing, still logged',
    species: h.species,
    t: 0,
  };
  world.events.push(sp.coinsPerKg === 0 ? 'trash' : 'caught');
  splash(world, ANGLER_X + 150, WATER_Y, 30, 1.2);
  setPhase(world, 'caught');
}

function snapLine(world) {
  world.events.push('snap');
  splash(world, world.hooked.dist, WATER_Y, 22, 1);
  say(world, 'The line snapped! Ease off when tension runs red');
  world.hooked = null;
  world.tension = 0;
  setPhase(world, 'snapped');
}

function endDay(world) {
  world.screen = 'dayend';
  world.events.push('dayEnd');
  try {
    const prev = Number(localStorage.getItem('duskline-best') || 0);
    if (world.dayWorth > prev) localStorage.setItem('duskline-best', String(world.dayWorth));
  } catch {
    // private browsing: the day still counts without a record book
  }
}

export function nextDay(world) {
  world.day += 1;
  world.minutes = DAY_START_MIN;
  world.log = [];
  world.caught = 0;
  world.dayWorth = 0;
  world.best = null;
  world.hooked = null;
  world.approaching = null;
  world.panel = 'log';
  world.screen = 'play';
  setPhase(world, 'aim');
  say(world, 'Day ' + world.day + ' — dawn on the lake');
}

// --- per-frame update ---------------------------------------------------------

export function updateWorld(world, dt, holding) {
  world.time += dt;
  world.phaseT += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.toast) {
    world.toast.t += dt;
    if (world.toast.t > 3.2) world.toast = null;
  }
  for (const p of world.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
  }
  world.particles = world.particles.filter((p) => p.t < p.life);
  for (const r of world.rings) {
    r.t += dt;
    if (r.t > 0) r.r += 46 * dt;
  }
  world.rings = world.rings.filter((r) => r.t < r.life);

  for (const f of world.ambient) {
    f.x += f.dir * f.speed * dt;
    f.wag += dt * 6;
    if (f.x < 270) f.dir = 1;
    if (f.x > 960) f.dir = -1;
  }

  if (world.screen !== 'play' || world.paused) return;

  world.minutes += MIN_PER_SECOND * dt;
  if (world.minutes >= DAY_END_MIN) {
    world.minutes = DAY_END_MIN;
    endDay(world);
    return;
  }

  const bob = world.bobber;
  switch (world.phase) {
    case 'charge':
      world.power = Math.min(1, world.phaseT / CHARGE_SECONDS);
      break;
    case 'cast': {
      const t = Math.min(1, world.phaseT / 0.85);
      bob.x = world.castFrom.x + (world.castTo.x - world.castFrom.x) * t;
      const arc = Math.sin(t * Math.PI) * 190;
      bob.y = world.castFrom.y + (world.castTo.y - world.castFrom.y) * t - arc;
      if (t >= 1) {
        bob.y = WATER_Y;
        bob.dip = 0;
        splash(world, bob.x, WATER_Y, 12, 0.7);
        world.events.push('plop');
        scheduleBite(world);
        setPhase(world, 'wait');
      }
      break;
    }
    case 'wait': {
      bob.dip = Math.sin(world.time * 2.2) * 2;
      driftApproach(world, dt, 46);
      world.waitT -= dt;
      if (world.waitT <= 0) {
        setPhase(world, 'nibble');
        world.events.push('nibble');
      }
      break;
    }
    case 'nibble': {
      // two small dips: the tell that this is not yet the moment
      const t = world.phaseT;
      bob.dip = Math.max(0, Math.sin(t * Math.PI * 2 / NIBBLE_SECONDS * 2)) * 7;
      driftApproach(world, dt, 30);
      if (t >= NIBBLE_SECONDS) {
        setPhase(world, 'bite');
        world.events.push('bite');
        splash(world, bob.x, WATER_Y, 16, 0.9);
      }
      break;
    }
    case 'bite': {
      bob.dip = 16;
      driftApproach(world, dt, 12);
      if (world.phaseT >= BITE_WINDOW) {
        say(world, 'It slipped away — strike on the big dive');
        world.approaching = null;
        setPhase(world, 'aim');
      }
      break;
    }
    case 'reel': {
      const h = world.hooked;
      const sp = SPECIES[h.species];
      const rod = GEAR.rod[world.gear.rod];
      const cap = GEAR.line[world.gear.line].tensionCap;
      world.surgeT -= dt;
      const surging = world.surgeT < 0.55 && world.surgeT > 0;
      if (world.surgeT <= 0) world.surgeT = range(world.rng, 1.1, 2.2);
      if (holding) {
        h.dist -= rod.reel * dt * (surging ? 0.35 : 1);
        world.tension += dt * (0.34 + sp.fight * 0.3 + (surging ? 0.4 : 0));
        world.reelTickT -= dt;
        if (world.reelTickT <= 0) {
          world.events.push('reelTick');
          world.reelTickT = 0.09;
        }
      } else {
        h.dist += dt * (26 + sp.fight * 44) * (surging ? 2.1 : 1);
        world.tension -= dt * 0.85;
      }
      h.dist = Math.min(940, h.dist);
      world.tension = Math.max(0.08, Math.min(1, world.tension));
      // the fish breaks the surface when close and the line is singing
      const nearDock = h.dist < 470;
      const wantLeap = nearDock && world.tension > 0.45 ? 1 : 0;
      world.leap += (wantLeap - world.leap) * Math.min(1, dt * 3.2);
      if (world.tension >= cap) {
        world.overTensionT += dt;
        if (world.overTensionT >= SNAP_GRACE) {
          snapLine(world);
          break;
        }
      } else {
        world.overTensionT = Math.max(0, world.overTensionT - dt * 2);
      }
      if (h.dist <= ANGLER_X + 150) landFish(world);
      break;
    }
    case 'caught':
      world.leap = Math.max(0, 1 - world.phaseT / 1.1);
      if (world.phaseT >= 1.25) {
        world.hooked = null;
        world.tension = 0;
        setPhase(world, 'aim');
      }
      break;
    case 'snapped':
      if (world.phaseT >= 1.1) setPhase(world, 'aim');
      break;
    default:
      break;
  }
}

function driftApproach(world, dt, speed) {
  const a = world.approaching;
  if (!a) return;
  const dx = world.bobber.x - a.x;
  const step = Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
  a.x += step;
  a.wag += dt * 7;
  a.y += Math.sin(world.time * 1.7 + a.x * 0.01) * 6 * dt;
}
