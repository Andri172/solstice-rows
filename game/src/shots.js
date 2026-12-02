// The screenshot scenes behind ?shot=start|play|late|end. Each one arranges a
// real garden state — crops planted through the world's own rules, growth
// set in wet days, the basket and order board filled as play would fill
// them — so the frame is a moment the game itself can reach, and the same
// seed always grows the same frame.

import { bedRect } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function plant(state, index, id, wetDays, moisture, extra = {}) {
  state.plots[index].crop = { id, wetDays, ripeDays: 0, wilted: false, ...extra };
  state.plots[index].moisture = moisture;
}

function waterFx(state, index) {
  state.fx.push({ kind: 'water', plot: index, t: 0.22, ttl: 0.55 });
}

function overBed(index, dx = 0.5, dy = 0.42) {
  const r = bedRect(index);
  return { x: r.x + r.w * dx, y: r.y + r.h * dy };
}

function stageStart(world) {
  const s = world.state;
  s.day = 2;
  s.weather = 'fair';
  plant(s, 0, 'emberroot', 3, 62); // ripe
  plant(s, 1, 'frostkale', 2.1, 74);
  plant(s, 2, 'moonmelon', 0.9, 48);
  plant(s, 5, 'sunpetal', 3.6, 81);
  plant(s, 6, 'emberroot', 0.3, 38);
  s.basket.emberroot = 2;
  s.basket.moonmelon = 1;
  s.coins = 57;
  s.stats.earned = 46;
  s.stats.planted = 9;
  s.stats.harvested = 3;
  return { screen: SCREEN_TITLE, tool: 'seed', cropId: 'emberroot', mouse: { x: -100, y: -100 } };
}

function stagePlay(world) {
  const s = world.state;
  s.day = 3;
  s.weather = 'sun';
  plant(s, 0, 'emberroot', 3, 58); // ripe
  plant(s, 1, 'moonmelon', 2.4, 66);
  plant(s, 2, 'frostkale', 0.6, 71);
  plant(s, 4, 'sunpetal', 5.1, 77);
  plant(s, 5, 'moonmelon', 1.2, 34); // dry — the can is on its way
  plant(s, 6, 'emberroot', 1.5, 52);
  plant(s, 9, 'frostkale', 3.9, 69);
  waterFx(s, 5);
  s.basket.emberroot = 2;
  s.basket.frostkale = 1;
  s.coins = 86;
  s.stats.earned = 128;
  s.stats.planted = 14;
  s.stats.harvested = 5;
  s.order.delivered = 1;
  return { screen: SCREEN_PLAY, tool: 'can', cropId: 'emberroot', mouse: overBed(5) };
}

function stageLate(world) {
  const s = world.state;
  s.season = 1;
  s.day = 5;
  s.weather = 'drought';
  plant(s, 0, 'moonmelon', 5, 44); // ripe
  plant(s, 1, 'sunpetal', 6.8, 63);
  plant(s, 2, 'emberroot', 2.2, 27); // dry in the drought
  plant(s, 3, 'frostkale', 3.4, 71);
  s.plots[3].pest = true; // a munchbug, mid-munch
  plant(s, 4, 'emberroot', 3, 55); // ripe
  plant(s, 5, 'moonmelon', 3.1, 49);
  plant(s, 6, 'sunpetal', 2.6, 84);
  plant(s, 7, 'frostkale', 4, 66); // ripe
  plant(s, 8, 'moonmelon', 0.8, 58);
  plant(s, 9, 'emberroot', 3, 40, { wilted: true }); // left too long
  plant(s, 10, 'sunpetal', 4.9, 73);
  waterFx(s, 2);
  s.basket.moonmelon = 2;
  s.basket.sunpetal = 1;
  s.basket.emberroot = 3;
  s.coins = 214;
  s.stats.earned = 402;
  s.stats.planted = 26;
  s.stats.harvested = 17;
  s.stats.squashed = 3;
  s.order = { cropId: 'moonmelon', need: 6, delivered: 3, bonus: 22, done: false };
  s.message = 'Drought! The beds are drying twice as fast.';
  s.messageT = 99;
  return { screen: SCREEN_PLAY, tool: 'can', cropId: 'emberroot', mouse: overBed(2) };
}

function stageEnd(world) {
  const s = world.state;
  s.season = 2;
  s.day = 7;
  s.weather = 'fair';
  plant(s, 0, 'sunpetal', 7, 60); // ripe
  plant(s, 1, 'frostkale', 2.8, 70);
  plant(s, 5, 'moonmelon', 4.4, 52);
  plant(s, 6, 'emberroot', 3, 47); // ripe
  plant(s, 10, 'sunpetal', 3.3, 77);
  s.coins = 148;
  s.stats.planted = 34;
  s.stats.harvested = 27;
  s.stats.ordersFilled = 4;
  s.stats.squashed = 5;
  s.stats.earned = 612;
  s.over = true;
  return { screen: SCREEN_OVER, tool: 'hand', cropId: 'emberroot', mouse: { x: -100, y: -100 } };
}

/**
 * Set `world` to the named scene (start, play, late or end; any other name is
 * start) and return the screen to draw over it plus the tool and cursor the
 * renderer should show.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'late') return stageLate(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
