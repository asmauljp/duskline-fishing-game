// Keyboard and mouse, translated into the verbs world.js understands.
// Holding Space (or the mouse) charges and reels; releasing casts and
// eases the line. The same hold therefore reads the whole game.

export function attachInput(canvas, world, actions) {
  const state = { holding: false, keys: new Set() };

  function press() {
    if (state.holding) return;
    state.holding = true;
    actions.onFirstInput();
    actions.press();
  }
  function release() {
    if (!state.holding) return;
    state.holding = false;
    actions.release();
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (event.repeat) return;
    state.keys.add(key);
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      press();
    } else if (key === '1' || key === '2' || key === '3') {
      actions.chooseSpot(Number(key) - 1);
    } else if (key === 's') {
      actions.toggleShop();
    } else if (key === 'p' || key === 'escape') {
      actions.togglePause();
    } else if (key === 'm') {
      actions.toggleMute();
    } else if (key === 'r') {
      actions.buy('rod');
    } else if (key === 'l') {
      actions.buy('line');
    } else if (key === 'b') {
      actions.buy('bait');
    }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    state.keys.delete(key);
    if (key === ' ' || key === 'enter') release();
  });

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    if (pos.x < 980) actions.aim(pos.x);
  });
  canvas.addEventListener('mousedown', (event) => {
    const pos = canvasPos(event);
    actions.onFirstInput();
    // clicks on the board work the tabs and shop shelves, not the rod
    for (const row of world.uiRows) {
      if (pos.x >= row.x && pos.x <= row.x + row.w && pos.y >= row.y && pos.y <= row.y + row.h) {
        if (row.action === 'panel') actions.setPanel(row.value);
        else if (row.action === 'buy') actions.buy(row.value);
        return;
      }
    }
    if (pos.x < 980) {
      actions.aim(pos.x);
      press();
    }
  });
  window.addEventListener('mouseup', release);
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const touch = event.changedTouches[0];
    const pos = canvasPos(touch);
    actions.onFirstInput();
    if (pos.x < 980) {
      actions.aim(pos.x);
      press();
    }
  }, { passive: false });
  canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
    release();
  }, { passive: false });

  return {
    get holding() { return state.holding; },
    aimStep() {
      let step = 0;
      if (state.keys.has('arrowleft')) step -= 7;
      if (state.keys.has('arrowright')) step += 7;
      return step;
    },
  };
}
