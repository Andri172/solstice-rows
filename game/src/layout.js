// Where everything sits on the 1280x960 field: the top calendar bar, the shed
// panel on the right (in-hand box, seed packets, basket, order board) and the
// tool bar under the beds. The renderer draws by these rectangles and the
// input maps clicks back through them, so the two never disagree.

export const TOPBAR = { x: 0, y: 0, w: 1280, h: 92 };

export const PANEL = { x: 892, y: 118, w: 352, h: 806 };
const PAD = 16;
const INNER_X = PANEL.x + PAD;
const INNER_W = PANEL.w - PAD * 2;

export const HAND_BOX = { x: INNER_X, y: PANEL.y + PAD, w: INNER_W, h: 108 };

export const SEED_HEAD_Y = HAND_BOX.y + HAND_BOX.h + 14;
export const SEED_ROW_H = 47;
export function seedRowRect(i) {
  return { x: INNER_X, y: SEED_HEAD_Y + 26 + i * SEED_ROW_H, w: INNER_W, h: SEED_ROW_H - 7 };
}
export function buyRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 74, y: row.y + 5, w: 68, h: row.h - 10 };
}

export const BASKET_HEAD_Y = SEED_HEAD_Y + 26 + 4 * SEED_ROW_H + 12;
export const BASKET_ROW_H = 34;
export function basketRowRect(i) {
  return { x: INNER_X, y: BASKET_HEAD_Y + 26 + i * BASKET_ROW_H, w: INNER_W, h: BASKET_ROW_H - 5 };
}
export const SELL_BTN = {
  x: INNER_X,
  y: BASKET_HEAD_Y + 26 + 4 * BASKET_ROW_H + 6,
  w: INNER_W,
  h: 38,
};

export const ORDER_BOX = { x: INNER_X, y: SELL_BTN.y + SELL_BTN.h + 18, w: INNER_W, h: 168 };
export const DELIVER_BTN = { x: ORDER_BOX.x + 12, y: ORDER_BOX.y + ORDER_BOX.h - 48, w: ORDER_BOX.w - 24, h: 38 };

/** The tool bar under the beds: four seed chips, then the can and the hand. */
export const TOOLBAR = { x: 36, y: 828, w: 838, h: 96 };
export function seedChipRect(i) {
  return { x: TOOLBAR.x + i * 128, y: TOOLBAR.y + 10, w: 118, h: 76 };
}
export const CAN_BTN = { x: TOOLBAR.x + 4 * 128 + 12, y: TOOLBAR.y + 10, w: 140, h: 76 };
export const HAND_BTN = { x: CAN_BTN.x + CAN_BTN.w + 12, y: TOOLBAR.y + 10, w: 140, h: 76 };

export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
