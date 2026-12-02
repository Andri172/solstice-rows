// Solstice Rows — boot and the one loop. The world advances in fixed 1/60 s
// steps while the screen is 'play'; title, pause, season-end and year-end
// screens freeze it. Input arrives as plain actions (see input.js) and is
// answered here with the world's rules and a sound per outcome.
//
// ?seed=N fixes the weather and pest dice. ?shot=start|play|late|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EV_ORDER, EV_SEASON, EV_YEAR } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SEASON, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);

let world = createWorld(createRandom(seed));
const ui = {
  screen: SCREEN_TITLE,
  tool: 'seed',
  cropId: 'emberroot',
  mouse: { x: -100, y: -100 },
  focus: 0,
  best: readBest(),
  muted: false,
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best year then lasts this visit only.
  }
}

// A small handle for the screenshot and smoke-test scripts: the live world
// (whichever one is in play) and the UI state, readable from the page.
Object.defineProperty(window, '__solstice', {
  value: {
    ui,
    get world() {
      return world;
    },
  },
});

function freshWorld() {
  world = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
  ui.tool = 'seed';
  ui.cropId = 'emberroot';
}

function startPlaying() {
  freshWorld();
  ui.screen = SCREEN_PLAY;
  audio.unlock();
}

function applyBed(index) {
  const result = world.toolAt(index, ui.tool, ui.cropId);
  if (result === 'plant') audio.plant();
  else if (result === 'water') audio.water();
  else if (result === 'harvest') audio.harvest();
  else if (result === 'squash') audio.squash();
  else audio.deny();
}

function dispatch(action) {
  audio.unlock();
  switch (action.type) {
    case 'confirm':
      if (ui.screen === SCREEN_TITLE || ui.screen === SCREEN_OVER) startPlaying();
      else if (ui.screen === SCREEN_SEASON) ui.screen = SCREEN_PLAY;
      break;
    case 'bed':
      if (ui.screen === SCREEN_PLAY) applyBed(action.index);
      else if (ui.screen !== SCREEN_PAUSED) dispatch({ type: 'confirm' });
      break;
    case 'bedOrConfirm':
      if (ui.screen === SCREEN_PLAY) applyBed(action.index);
      else dispatch({ type: 'confirm' });
      break;
    case 'tool':
      ui.tool = action.tool;
      if (action.cropId !== undefined) ui.cropId = action.cropId;
      break;
    case 'buy':
      if (ui.screen === SCREEN_PLAY) {
        if (world.buySeed(action.cropId)) audio.coin();
        else audio.deny();
      }
      break;
    case 'sell':
      if (ui.screen === SCREEN_PLAY) {
        if (world.sellBasket() > 0) audio.coin();
        else audio.deny();
      }
      break;
    case 'deliver':
      if (ui.screen === SCREEN_PLAY) {
        const before = world.state.stats.earned;
        world.deliverOrder();
        if (world.state.stats.earned > before) audio.coin();
        else audio.deny();
      }
      break;
    case 'pause':
      if (ui.screen === SCREEN_PLAY) ui.screen = SCREEN_PAUSED;
      else if (ui.screen === SCREEN_PAUSED) ui.screen = SCREEN_PLAY;
      break;
    case 'mute':
      ui.muted = audio.toggleMute();
      break;
    case 'restart':
      if (ui.screen === SCREEN_OVER || ui.screen === SCREEN_TITLE) startPlaying();
      break;
    default:
      break;
  }
}

function announce() {
  const s = world.state;
  status.textContent = `${ui.screen}: season ${s.season + 1}, day ${s.day}, ${s.coins} coins, ${s.stats.earned} earned`;
}

function runShot(name) {
  const scene = stageShot(name, world);
  ui.screen = scene.screen;
  ui.tool = scene.tool;
  ui.cropId = scene.cropId;
  ui.mouse = scene.mouse;
  ui.focus = -1;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, ui, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, dispatch);
  ui.mouse = input.mouse;
  let accumulator = 0;
  let last = performance.now();
  let announcedAt = 0;

  function frame(nowMs) {
    const now = nowMs / 1000;
    let elapsed = Math.min(MAX_FRAME, (nowMs - last) / 1000);
    last = nowMs;
    if (ui.screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        const events = world.step(STEP);
        accumulator -= STEP;
        if (events & EV_YEAR) {
          ui.screen = SCREEN_OVER;
          if (world.state.stats.earned > ui.best) {
            ui.best = world.state.stats.earned;
            saveBest(ui.best);
          }
          audio.dayEnd();
          break;
        }
        if (events & EV_SEASON) {
          ui.screen = SCREEN_SEASON;
          audio.dayEnd();
          break;
        }
        if (events & EV_ORDER) audio.coin();
      }
    } else {
      elapsed = 0;
    }
    ui.focus = input.focus;
    renderer.draw(world.state, ui, now);
    if (now - announcedAt > 0.5) {
      announcedAt = now;
      announce();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
