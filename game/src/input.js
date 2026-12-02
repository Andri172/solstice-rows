// Mouse and keyboard input. A click is mapped through the layout rectangles
// and the bed grid into a plain action object the game loop dispatches:
//   { type: 'bed', index }        a bed was clicked
//   { type: 'tool', tool, cropId } a tool-bar button was chosen
//   { type: 'buy', cropId }       a seed packet's BUY button
//   { type: 'sell' } / { type: 'deliver' }
//   { type: 'confirm' }           Enter/Space/click on a menu screen
//   { type: 'pause' } / { type: 'mute' } / { type: 'restart' }
// The arrow keys move a bed focus for keyboard-only play; Enter works the
// tool in hand on the focused bed. The mouse position is kept for the
// renderer's cursor (the tool in hand follows it over the beds).

import { CROPS, GRID } from './config.js';
import { bedRect } from './world.js';
import {
  CAN_BTN, DELIVER_BTN, HAND_BTN, SELL_BTN, buyRect, inside, seedChipRect, seedRowRect,
} from './layout.js';

export function createInput(canvas, dispatch) {
  const mouse = { x: -100, y: -100 };
  let focus = 0;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(buyRect(i), p.x, p.y)) {
        dispatch({ type: 'buy', cropId: CROPS[i].id });
        return;
      }
      if (inside(seedChipRect(i), p.x, p.y) || inside(seedRowRect(i), p.x, p.y)) {
        dispatch({ type: 'tool', tool: 'seed', cropId: CROPS[i].id });
        return;
      }
    }
    if (inside(CAN_BTN, p.x, p.y)) {
      dispatch({ type: 'tool', tool: 'can' });
      return;
    }
    if (inside(HAND_BTN, p.x, p.y)) {
      dispatch({ type: 'tool', tool: 'hand' });
      return;
    }
    if (inside(SELL_BTN, p.x, p.y)) {
      dispatch({ type: 'sell' });
      return;
    }
    if (inside(DELIVER_BTN, p.x, p.y)) {
      dispatch({ type: 'deliver' });
      return;
    }
    for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
      if (inside(bedRect(i), p.x, p.y)) {
        focus = i;
        dispatch({ type: 'bed', index: i });
        return;
      }
    }
    dispatch({ type: 'confirm' });
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'p' || key === 'P' || key === 'Escape') {
      dispatch({ type: 'pause' });
      return;
    }
    if (key === 'm' || key === 'M') {
      dispatch({ type: 'mute' });
      return;
    }
    if (key === 'r' || key === 'R') {
      dispatch({ type: 'restart' });
      return;
    }
    if (key >= '1' && key <= '4') {
      dispatch({ type: 'tool', tool: 'seed', cropId: CROPS[Number(key) - 1].id });
      return;
    }
    if (key === 'w' || key === 'W') {
      dispatch({ type: 'tool', tool: 'can' });
      return;
    }
    if (key === 'h' || key === 'H') {
      dispatch({ type: 'tool', tool: 'hand' });
      return;
    }
    if (key === 's' || key === 'S') {
      dispatch({ type: 'sell' });
      return;
    }
    if (key === 'd' || key === 'D') {
      dispatch({ type: 'deliver' });
      return;
    }
    if (key.startsWith('Arrow')) {
      const col = focus % GRID.cols;
      const row = Math.floor(focus / GRID.cols);
      if (key === 'ArrowLeft') focus = row * GRID.cols + Math.max(0, col - 1);
      if (key === 'ArrowRight') focus = row * GRID.cols + Math.min(GRID.cols - 1, col + 1);
      if (key === 'ArrowUp') focus = Math.max(0, row - 1) * GRID.cols + col;
      if (key === 'ArrowDown') focus = Math.min(GRID.rows - 1, row + 1) * GRID.cols + col;
      event.preventDefault();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      dispatch({ type: 'bedOrConfirm', index: focus });
      event.preventDefault();
    }
  });

  return {
    mouse,
    get focus() {
      return focus;
    },
  };
}
