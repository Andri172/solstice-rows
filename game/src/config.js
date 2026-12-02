// Solstice Rows — the numbers the whole game is tuned by: the field, the four
// crops (each paying off on its own schedule), the three seasons, and the
// weather a day can bring. Everything else reads its constants from here.

export const FIELD = { width: 1280, height: 960 };
export const STEP = 1 / 60;

/** Seconds of real time in one garden day. */
export const DAY_SECONDS = 26;
/** Days in each season; the year is three seasons long. */
export const DAYS_PER_SEASON = 7;

export const GRID = { cols: 4, rows: 3 };
export const BED = { x: 36, y: 118, w: 196, h: 218, gapX: 18, gapY: 20 };

/** Soil moisture runs 0 (bone dry) to 100 (soaked). Above GROW_MIN the crop drinks and grows. */
export const MOISTURE = { max: 100, growMin: 30, waterAdd: 55, start: 45 };
/** Moisture lost per second of daylight, before the day's weather modifier. */
export const DRY_RATE = 1.05;

/**
 * The four crops. days = wet days to ripen; seedCost buys one seed; price is
 * what one harvested crop sells for at day's end; orderPrice is what the
 * order board pays per crop delivered fresh. thirst scales how fast the
 * crop's own bed dries.
 */
export const CROPS = [
  { id: 'emberroot', name: 'Emberroot', days: 3, seedCost: 4, price: 11, orderPrice: 16, thirst: 1.0, hue: '#e8641e', leaf: '#3f9e4d' },
  { id: 'frostkale', name: 'Frostkale', days: 4, seedCost: 6, price: 17, orderPrice: 24, thirst: 0.8, hue: '#57c7b8', leaf: '#2e7d74' },
  { id: 'moonmelon', name: 'Moonmelon', days: 5, seedCost: 9, price: 27, orderPrice: 38, thirst: 1.25, hue: '#7fa8e0', leaf: '#3f7d4e' },
  { id: 'sunpetal', name: 'Sunpetal', days: 7, seedCost: 13, price: 46, orderPrice: 64, thirst: 1.1, hue: '#f2b21b', leaf: '#4c9440' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Growth stages, as a fraction of the crop's wet days: seed, sprout, leafy, budding, ripe. */
export const STAGES = ['seed', 'sprout', 'leafy', 'budding', 'ripe'];
export const STAGE_AT = [0, 0.18, 0.45, 0.72, 1];
/** Days a ripe crop can wait before it wilts and is worth nothing. */
export const RIPE_GRACE_DAYS = 2;

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#aee3f5', ground: '#69a84f', accent: '#f7d154' },
  { id: 'summer', name: 'Summer', sky: '#8fd0f2', ground: '#5d9b45', accent: '#ff9d3c' },
  { id: 'autumn', name: 'Autumn', sky: '#f2c99a', ground: '#8a9a44', accent: '#d96f2e' },
];

/** A day's weather: dryMul scales drying, rain adds moisture per second, label is shown in the HUD. */
export const WEATHERS = [
  { id: 'sun', name: 'Sunny', dryMul: 1.25, rain: 0 },
  { id: 'fair', name: 'Fair', dryMul: 1.0, rain: 0 },
  { id: 'rain', name: 'Rain', dryMul: 0.45, rain: 2.6 },
  { id: 'drought', name: 'Drought', dryMul: 1.9, rain: 0 },
];
export const WEATHER_BY_ID = Object.fromEntries(WEATHERS.map((w) => [w.id, w]));

export const START = { coins: 40, seeds: { emberroot: 4, frostkale: 3, moonmelon: 2, sunpetal: 1 } };
export const BEST_KEY = 'solstice-rows-best';
