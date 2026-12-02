// Solstice Rows — the garden itself: twelve beds, their soil moisture, crops
// growing through five stages, weather, munchbug pests, the order board and
// the purse. One day is DAY_SECONDS of real time; a crop ripens after its
// count of *wet* days (days spent with moist soil), so watering is the game.
// Crops, coins and soil all carry across the three seasons of the year.

import {
  BED, CROPS, CROP_BY_ID, DAYS_PER_SEASON, DAY_SECONDS, DRY_RATE, GRID,
  MOISTURE, RIPE_GRACE_DAYS, SEASONS, START, WEATHER_BY_ID, WEATHERS,
} from './config.js';
import { intBetween, pick } from './random.js';

export const EV_NONE = 0;
export const EV_DAY = 1;
export const EV_SEASON = 2;
export const EV_YEAR = 4;
export const EV_ORDER = 8;

export const TOOL_CAN = 'can';
export const TOOL_HAND = 'hand';
export const TOOL_SEED = 'seed';

/** The on-screen rectangle of bed `index` (row-major over the grid). */
export function bedRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: BED.x + col * (BED.w + BED.gapX),
    y: BED.y + row * (BED.h + BED.gapY),
    w: BED.w,
    h: BED.h,
  };
}

/** Which growth stage a crop's progress (0..1) is showing. */
export function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.72) return 3;
  if (progress >= 0.45) return 2;
  if (progress >= 0.18) return 1;
  return 0;
}

const WEATHER_WEIGHTS = [
  ['fair', 'fair', 'rain', 'sun', 'rain'], // spring
  ['sun', 'sun', 'fair', 'drought', 'sun'], // summer
  ['fair', 'rain', 'fair', 'sun', 'rain'], // autumn
];

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    plots.push({ crop: null, moisture: MOISTURE.start, pest: false, pestAge: 0 });
  }

  const state = {
    season: 0,
    day: 1,
    dayTime: 0,
    weather: 'fair',
    coins: START.coins,
    seeds: { ...START.seeds },
    basket: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    order: null,
    fx: [],
    message: '',
    messageT: 0,
    over: false,
    seasonSummary: null,
    stats: { planted: 0, harvested: 0, ordersFilled: 0, earned: 0, squashed: 0 },
  };

  function say(text, seconds = 3.2) {
    state.message = text;
    state.messageT = seconds;
  }

  function rollWeather() {
    state.weather = pick(random, WEATHER_WEIGHTS[state.season]);
  }

  function newOrder() {
    const crop = pick(random, CROPS);
    const need = intBetween(random, 3, 5) + state.season;
    state.order = {
      cropId: crop.id,
      need,
      delivered: 0,
      bonus: 12 + state.season * 10,
      done: false,
    };
  }

  function addFx(kind, plot) {
    state.fx.push({ kind, plot, t: 0, ttl: kind === 'water' ? 0.55 : 0.7 });
  }

  function plantAt(index, cropId) {
    const plot = state.plots[index];
    if (plot === undefined || plot.crop !== null) return false;
    if ((state.seeds[cropId] ?? 0) <= 0) {
      say(`No ${CROP_BY_ID[cropId].name} seeds left — buy a packet in the shed panel.`);
      return false;
    }
    state.seeds[cropId] -= 1;
    plot.crop = { id: cropId, wetDays: 0, ripeDays: 0, wilted: false };
    plot.pest = false;
    state.stats.planted += 1;
    addFx('sparkle', index);
    return true;
  }

  function waterAt(index) {
    const plot = state.plots[index];
    if (plot === undefined) return false;
    plot.moisture = Math.min(MOISTURE.max, plot.moisture + MOISTURE.waterAdd);
    addFx('water', index);
    return true;
  }

  function harvestAt(index) {
    const plot = state.plots[index];
    if (plot === undefined || plot.crop === null) return false;
    const crop = plot.crop;
    if (crop.wilted) {
      plot.crop = null;
      say('Cleared the wilted plant away.');
      return true;
    }
    if (crop.wetDays < CROP_BY_ID[crop.id].days) return false;
    state.basket[crop.id] += 1;
    state.stats.harvested += 1;
    plot.crop = null;
    plot.pest = false;
    addFx('sparkle', index);
    return true;
  }

  function squashAt(index) {
    const plot = state.plots[index];
    if (plot === undefined || !plot.pest) return false;
    plot.pest = false;
    plot.pestAge = 0;
    state.stats.squashed += 1;
    addFx('squash', index);
    say('Munchbug squashed!');
    return true;
  }

  /** Click a bed with the tool in hand. A munchbug is always squashed first — nobody waters a bug. */
  function toolAt(index, tool, cropId) {
    const plot = state.plots[index];
    if (plot === undefined) return 'none';
    if (plot.pest && plot.crop !== null) {
      squashAt(index);
      return 'squash';
    }
    if (tool === TOOL_CAN) return waterAt(index) ? 'water' : 'none';
    if (tool === TOOL_HAND) return harvestAt(index) ? 'harvest' : 'none';
    return plantAt(index, cropId) ? 'plant' : 'none';
  }

  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (state.coins < crop.seedCost) {
      say(`A ${crop.name} packet costs ${crop.seedCost} coins — sell a harvest first.`);
      return false;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    return true;
  }

  /** Sell everything in the basket at the market price. Returns the coins gained. */
  function sellBasket() {
    let gained = 0;
    for (const crop of CROPS) {
      gained += state.basket[crop.id] * crop.price;
      state.basket[crop.id] = 0;
    }
    if (gained > 0) {
      state.coins += gained;
      state.stats.earned += gained;
    }
    return gained;
  }

  /** Hand the order board what the basket holds of its crop. Returns an EV_ORDER flag when it completes. */
  function deliverOrder() {
    const order = state.order;
    if (order === null || order.done) return EV_NONE;
    const crop = CROP_BY_ID[order.cropId];
    const give = Math.min(state.basket[order.cropId], order.need - order.delivered);
    if (give <= 0) {
      say(`The board wants ${crop.name} — your basket holds none.`);
      return EV_NONE;
    }
    state.basket[order.cropId] -= give;
    order.delivered += give;
    const paid = give * crop.orderPrice;
    state.coins += paid;
    state.stats.earned += paid;
    if (order.delivered >= order.need) {
      order.done = true;
      state.coins += order.bonus;
      state.stats.earned += order.bonus;
      state.stats.ordersFilled += 1;
      say(`Order filled! ${paid} coins plus a ${order.bonus} coin bonus.`, 4);
      newOrder();
      return EV_ORDER;
    }
    say(`Delivered ${give} ${crop.name} for ${paid} coins.`);
    return EV_NONE;
  }

  function endDay() {
    let events = EV_DAY;
    const sold = sellBasket();
    if (sold > 0) say(`The dusk wagon sold your basket for ${sold} coins.`, 3.6);
    // Pests creep in overnight, more as the year warms up.
    for (const plot of state.plots) {
      if (plot.crop !== null && !plot.crop.wilted && !plot.pest && random() < 0.05 + state.season * 0.045) {
        plot.pest = true;
        plot.pestAge = 0;
      }
    }
    if (state.day >= DAYS_PER_SEASON) {
      state.seasonSummary = {
        seasonName: SEASONS[state.season].name,
        earned: state.stats.earned,
        harvested: state.stats.harvested,
        orders: state.stats.ordersFilled,
      };
      if (state.season >= SEASONS.length - 1) {
        state.over = true;
        return events | EV_YEAR;
      }
      state.season += 1;
      state.day = 1;
      newOrder();
      events |= EV_SEASON;
    } else {
      state.day += 1;
    }
    state.dayTime = 0;
    rollWeather();
    return events;
  }

  function step(dt) {
    if (state.over) return EV_NONE;
    let events = EV_NONE;
    state.dayTime += dt;
    if (state.messageT > 0) state.messageT = Math.max(0, state.messageT - dt);
    const weather = WEATHER_BY_ID[state.weather];
    for (const plot of state.plots) {
      const thirst = plot.crop === null ? 0.7 : CROP_BY_ID[plot.crop.id].thirst;
      plot.moisture = Math.max(0, Math.min(MOISTURE.max,
        plot.moisture - DRY_RATE * weather.dryMul * thirst * dt + weather.rain * dt));
      const crop = plot.crop;
      if (crop !== null && !crop.wilted) {
        if (plot.pest) {
          plot.pestAge += dt / DAY_SECONDS;
          if (plot.pestAge > 1.6) {
            crop.wilted = true;
            plot.pest = false;
            say('A munchbug ate a crop down to the stalk!');
          }
        } else if (plot.moisture >= MOISTURE.growMin && crop.wetDays < CROP_BY_ID[crop.id].days) {
          crop.wetDays += (dt / DAY_SECONDS) * (plot.moisture >= 70 ? 1.15 : 1);
          if (crop.wetDays >= CROP_BY_ID[crop.id].days) say(`${CROP_BY_ID[crop.id].name} is ripe — harvest it!`, 2.6);
        } else if (crop.wetDays >= CROP_BY_ID[crop.id].days) {
          crop.ripeDays += dt / DAY_SECONDS;
          if (crop.ripeDays > RIPE_GRACE_DAYS) {
            crop.wilted = true;
            say('A ripe crop wilted on the stalk.');
          }
        }
      }
    }
    for (const fx of state.fx) fx.t += dt;
    state.fx = state.fx.filter((fx) => fx.t < fx.ttl);
    if (state.dayTime >= DAY_SECONDS) events |= endDay();
    return events;
  }

  rollWeather();
  newOrder();

  return { state, step, plantAt, waterAt, harvestAt, squashAt, toolAt, buySeed, sellBasket, deliverOrder };
}
