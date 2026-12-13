// Deterministic screenshot staging. Each shot starts from a fresh world,
// replays the real catch pipeline (recordCatch, hooked fish, tension) with
// a seeded stream and fixed steps, then freezes the telling moment:
// cover, bite, shop and day-end, four palettes, four compositions.

import { WATER_Y } from './config.js';
import { createWorld, recordCatch, updateWorld } from './world.js';

function settle(world, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) updateWorld(world, 1 / 60, false);
  world.events.length = 0;
  world.toast = null;
  world.messageT = 0;
}

function logDay(world, catches) {
  for (const [species, kg, coins] of catches) recordCatch(world, species, kg, coins);
}

export function stageShot(name, seed) {
  const world = createWorld(seed);
  world.screen = 'play';

  if (name === 'catch') {
    // golden dusk on the Deep Pool: six in the log, the seventh — a Moon
    // Koi — airborne on a singing line, gauge resting in the green
    world.spot = 1;
    world.minutes = 18 * 60 + 42;
    world.gear = { rod: 1, line: 1, bait: 1 };
    logDay(world, [
      ['trout', 1.4, 22],
      ['bass', 1.8, 43],
      ['catfish', 2.6, 29],
      ['trout', 0.9, 14],
      ['bass', 1.1, 26],
      ['koi', 1.5, 50],
    ]);
    world.caught = 7; // the koi on the line is the seventh of the day
    world.phase = 'reel';
    world.hooked = { species: 'koi', kg: 3.1, coins: 105, dist: 628, depth: WATER_Y + 70 };
    world.tension = 0.58;
    world.leap = 1;
    world.bobber.x = 628;
    for (let i = 0; i < 34; i++) {
      world.particles.push({
        x: 628 + (world.rng() - 0.5) * 190,
        y: WATER_Y - world.rng() * 70,
        vx: (world.rng() - 0.5) * 130,
        vy: -world.rng() * 190,
        life: 0.9, t: world.rng() * 0.3, r: 1.8 + world.rng() * 3.4,
      });
    }
    world.rings.push({ x: 628, y: WATER_Y + 4, r: 58, t: 0.2, life: 1.4 });
    world.rings.push({ x: 628, y: WATER_Y + 4, r: 104, t: 0.45, life: 1.4 });
    world.time = 41.3;
  } else if (name === 'bite') {
    // pink dawn in the Reed Shallows, the bobber diving under a bold mark
    world.spot = 0;
    world.minutes = 6 * 60 + 38;
    logDay(world, [
      ['perch', 0.5, 7],
      ['perch', 0.7, 10],
    ]);
    world.phase = 'bite';
    world.phaseT = 0.3;
    world.bobber.x = 664;
    world.bobber.dip = 16;
    world.approaching = { species: 'trout', kg: 1.2, coins: 19, x: 640, y: WATER_Y + 64, wag: 2.1 };
    world.rings.push({ x: 664, y: WATER_Y + 4, r: 40, t: 0.15, life: 1.3 });
    world.time = 17.8;
  } else if (name === 'shop') {
    // bright midday at Rocky Point, tackle shelves open, line already out
    world.spot = 2;
    world.minutes = 12 * 60 + 24;
    world.gear = { rod: 0, line: 1, bait: 1 };
    logDay(world, [
      ['pike', 1.6, 35],
      ['bass', 1.3, 31],
      ['trout', 1.1, 18],
      ['perch', 0.6, 8],
      ['bass', 0.9, 22],
      ['can', 0.2, 0],
    ]);
    world.coins = 96;
    world.panel = 'shop';
    world.phase = 'wait';
    world.bobber.x = 716;
    world.bobber.dip = 1.5;
    world.approaching = { species: 'pike', kg: 2.0, coins: 44, x: 560, y: WATER_Y + 92, wag: 1.2 };
    world.time = 23.5;
  } else if (name === 'dayend') {
    // early night: moon up, stars out, the day tallied over a full log
    world.spot = 1;
    world.minutes = 19 * 60 + 58;
    world.gear = { rod: 1, line: 1, bait: 2 };
    logDay(world, [
      ['trout', 1.4, 22],
      ['bass', 1.8, 43],
      ['catfish', 2.6, 29],
      ['trout', 0.9, 14],
      ['bass', 1.1, 26],
      ['koi', 1.5, 50],
      ['catfish', 1.9, 21],
      ['trout', 1.0, 16],
      ['can', 0.2, 0],
    ]);
    world.dayWorth = 231;
    world.coins = 231;
    world.best = { species: 'koi', kg: 3.1, coins: 105 };
    world.screen = 'dayend';
    world.phase = 'aim';
    world.aimX = 700;
    world.time = 58.2;
  } else {
    // unknown shot name: a calm dusk title-free scene
    world.minutes = 18 * 60 + 20;
    world.time = 9.4;
  }

  // advance ambient life a touch so shadows and ripples sit naturally,
  // without letting the staged moment drift
  const frozen = {
    phase: world.phase, minutes: world.minutes, tension: world.tension,
    leap: world.leap, caught: world.caught, screen: world.screen,
    bobberX: world.bobber.x, dip: world.bobber.dip,
    approaching: world.approaching ? { ...world.approaching } : null,
    hooked: world.hooked ? { ...world.hooked } : null,
  };
  settle(world, 0.5);
  Object.assign(world, frozen);
  world.phaseT = name === 'bite' ? 0.3 : 0;
  world.toast = null;
  world.messageT = 0;
  world.events.length = 0;
  return world;
}
