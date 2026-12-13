// Boot and frame loop. Normal play runs on requestAnimationFrame with a
// clamped step; a ?shot=…&seed=… visit stages a frozen deterministic
// moment instead and raises window.__shotReady once it is painted.

import { createWorld, updateWorld, pressAction, releaseAction, setAim, chooseSpot, toggleShop, buyGear } from './world.js';
import { drawScene } from './render.js';
import { drawInterface } from './panel.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted, startAmbience } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 20261213) >>> 0;

function paint(world) {
  drawScene(ctx, world);
  drawInterface(ctx, world);
}

function drainEvents(world) {
  for (const name of world.events) {
    if (sfx[name]) sfx[name]();
  }
  world.events.length = 0;
}

if (shotName) {
  document.body.classList.add('shot');
  const world = stageShot(shotName, seed);
  paint(world);
  paint(world); // second paint settles any first-frame font metrics
  window.__shotReady = true;
} else {
  const world = createWorld(seed);
  let audioStarted = false;
  const input = attachInput(canvas, world, {
    onFirstInput() {
      if (!audioStarted) {
        audioStarted = true;
        startAmbience();
      }
    },
    press() { pressAction(world); },
    release() { releaseAction(world); },
    aim(x) { setAim(world, x); },
    chooseSpot(i) { chooseSpot(world, i); },
    toggleShop() { toggleShop(world); },
    setPanel(id) { world.panel = id; },
    buy(shelf) { buyGear(world, shelf); },
    togglePause() {
      if (world.screen === 'play') world.paused = !world.paused;
    },
    toggleMute() { setMuted(!isMuted()); },
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const step = input.aimStep();
    if (step !== 0) setAim(world, world.aimX + step);
    updateWorld(world, dt, input.holding);
    drainEvents(world);
    paint(world);
    requestAnimationFrame(frame);
  }
  paint(world);
  requestAnimationFrame(frame);
}
