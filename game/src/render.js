// Solstice Rows — everything the player sees: the season-tinted garden, the
// twelve beds and their crops at every growth stage, the calendar bar with
// the year's 21 days, the shed panel (the tool in hand, seed packets, the
// harvest basket, the order board), the tool bar, and the title, pause,
// season-end and year-end screens. All drawing is canvas shapes in the
// game's own palette — no images, no fonts to load.

import {
  CROPS, CROP_BY_ID, DAYS_PER_SEASON, FIELD, GRID, MOISTURE, SEASONS, WEATHER_BY_ID,
} from './config.js';
import { bedRect, stageOf } from './world.js';
import {
  BASKET_HEAD_Y, BASKET_ROW_H, CAN_BTN, DELIVER_BTN, HAND_BOX, HAND_BTN, ORDER_BOX,
  PANEL, SEED_HEAD_Y, SELL_BTN, TOOLBAR, TOPBAR, basketRowRect, buyRect, seedChipRect, seedRowRect,
} from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SEASON = 'season';
export const SCREEN_OVER = 'over';

const INK = '#2d2118';
const PARCHMENT = '#f7ecd2';
const PARCHMENT_DARK = '#e8d5ab';
const WOOD = '#8a5a33';

/** A stable 0..1 hash of a point, for soil speckle and grass tufts that never shimmer. */
function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function text(str, x, y, size, color, align = 'left', weight = 600, font = 'Verdana, sans-serif') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function coin(x, y, r) {
    ctx.fillStyle = '#f2b21b';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b97f0e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#b97f0e';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWateringCan(x, y, scale, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    // Body.
    ctx.fillStyle = '#3f8fbf';
    rr(-26, -14, 52, 34, 7);
    ctx.fill();
    ctx.fillStyle = '#2f6f96';
    rr(-26, -14, 52, 10, 5);
    ctx.fill();
    // Spout, angled down-left, with a rose head.
    ctx.strokeStyle = '#2f6f96';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.lineTo(-44, 14);
    ctx.stroke();
    ctx.fillStyle = '#2f6f96';
    ctx.beginPath();
    ctx.ellipse(-48, 17, 9, 6, -0.6, 0, Math.PI * 2);
    ctx.fill();
    // Handle.
    ctx.strokeStyle = '#2f6f96';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(6, -20, 16, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawHand(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#e8b58a';
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-11 + i * 7.5, -16, 3.6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(16, -2, 4.5, 8, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSeedPacket(x, y, scale, crop) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = PARCHMENT;
    rr(-15, -20, 30, 40, 4);
    ctx.fill();
    ctx.strokeStyle = WOOD;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = crop.hue;
    ctx.beginPath();
    ctx.arc(0, -4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(0, -12, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLeaf(cx, cy, len, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** One crop at one growth stage, rooted at (cx, soilY) in a bed of height h. */
  function drawCrop(crop, stage, wilted, cx, soilY, h, sway) {
    const def = CROP_BY_ID[crop.id];
    const base = soilY;
    if (wilted) {
      ctx.strokeStyle = '#8a7a5c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + 8, base - h * 0.3, cx + 22, base - h * 0.18);
      ctx.stroke();
      drawLeaf(cx + 6, base - h * 0.2, 16, 2.6, '#9a8a68');
      drawLeaf(cx - 4, base - h * 0.1, 13, 2.9, '#8a7a5c');
      return;
    }
    if (stage === 0) {
      ctx.fillStyle = '#5d4028';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(cx + i * 13, base - 4, 5, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const stemH = h * (0.22 + stage * 0.17);
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4 + stage;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + sway, base - stemH * 0.6, cx + sway * 1.6, base - stemH);
    ctx.stroke();
    const topX = cx + sway * 1.6;
    const topY = base - stemH;
    const leafLen = 13 + stage * 6;
    drawLeaf(cx, base - stemH * 0.45, leafLen, -0.5 + sway * 0.02, def.leaf);
    drawLeaf(cx, base - stemH * 0.6, leafLen, Math.PI + 0.5 + sway * 0.02, def.leaf);
    if (stage >= 2) {
      drawLeaf(topX, topY + 6, leafLen * 0.9, -0.9, def.leaf);
      drawLeaf(topX, topY + 6, leafLen * 0.9, Math.PI + 0.9, def.leaf);
    }
    if (crop.id === 'frostkale' && stage >= 2) {
      // A ruffled rosette hugging the soil.
      for (let i = 0; i < 5 + stage; i += 1) {
        const a = (i / (5 + stage)) * Math.PI * 2;
        drawLeaf(cx, base - 8, 15 + stage * 5, a, i % 2 ? def.leaf : def.hue);
      }
    }
    if (stage >= 3) {
      const r = stage === 4 ? 15 : 8;
      if (crop.id === 'emberroot') {
        ctx.fillStyle = def.hue;
        ctx.beginPath();
        ctx.ellipse(cx, base - 3, r + 4, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'moonmelon') {
        ctx.fillStyle = def.hue;
        ctx.beginPath();
        ctx.arc(cx + 16, base - r * 0.7, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5b84bd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + 16, base - r * 0.7, r * 0.6, 0.4, 2.2);
        ctx.stroke();
      } else if (crop.id === 'sunpetal') {
        ctx.fillStyle = def.hue;
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(topX + Math.cos(a) * r, topY + Math.sin(a) * r, r * 0.62, r * 0.3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#8a5a33';
        ctx.beginPath();
        ctx.arc(topX, topY, r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'frostkale') {
        ctx.fillStyle = '#eafcff';
        for (let i = 0; i < 4; i += 1) {
          ctx.beginPath();
          ctx.arc(cx - 12 + i * 8, base - 14 - (i % 2) * 5, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawBug(x, y, t) {
    const wiggle = Math.sin(t * 9) * 2;
    ctx.save();
    ctx.translate(x + wiggle, y);
    ctx.strokeStyle = '#4a2436';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 6, 2);
      ctx.lineTo(i * 9, 9);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a2d4d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a2436';
    ctx.beginPath();
    ctx.arc(9, -2, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a2436';
    ctx.beginPath();
    ctx.moveTo(11, -5);
    ctx.quadraticCurveTo(16, -11, 19, -10);
    ctx.moveTo(11, -5);
    ctx.quadraticCurveTo(14, -13, 12, -15);
    ctx.stroke();
    ctx.restore();
  }

  function drawBed(state, index, now) {
    const plot = state.plots[index];
    const r = bedRect(index);
    // Wooden frame and soil; wet soil is dark, dry soil pale.
    ctx.fillStyle = WOOD;
    rr(r.x - 5, r.y - 5, r.w + 10, r.h + 10, 10);
    ctx.fill();
    const wet = plot.moisture / MOISTURE.max;
    const soilR = Math.round(122 - wet * 52);
    const soilG = Math.round(90 - wet * 36);
    const soilB = Math.round(58 - wet * 20);
    ctx.fillStyle = `rgb(${soilR},${soilG},${soilB})`;
    rr(r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let rowLine = 1; rowLine < 3; rowLine += 1) {
      ctx.fillRect(r.x + 8, r.y + (r.h / 3) * rowLine - 2, r.w - 16, 4);
    }
    for (let i = 0; i < 7; i += 1) {
      const sx = r.x + 12 + hash(index, i) * (r.w - 24);
      const sy = r.y + 12 + hash(i, index * 3) * (r.h - 24);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const crop = plot.crop;
    if (crop !== null) {
      const def = CROP_BY_ID[crop.id];
      const progress = Math.min(1, crop.wetDays / def.days);
      const stage = stageOf(progress);
      const sway = Math.sin(now * 1.4 + index * 1.7) * 2.2;
      drawCrop(crop, stage, crop.wilted, r.x + r.w / 2, r.y + r.h - 34, r.h - 64, sway);
      if (stage === 4 && !crop.wilted) {
        ctx.strokeStyle = 'rgba(255,236,160,0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + r.h / 2 - 8, 52 + Math.sin(now * 3 + index) * 3, 0, Math.PI * 2);
        ctx.stroke();
        text('RIPE', r.x + r.w / 2, r.y + 22, 15, '#ffe89a', 'center', 800);
      }
      if (plot.pest) drawBug(r.x + r.w / 2 + 30, r.y + r.h - 74, now + index);
      // Growth pips: one per wet day the crop needs.
      for (let d = 0; d < def.days; d += 1) {
        ctx.fillStyle = crop.wetDays >= d + 1 ? '#ffe89a' : 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(r.x + 16 + d * 13, r.y + r.h - 14, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Moisture gauge along the bed's foot.
    const barW = r.w - 20;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    rr(r.x + 10, r.y + r.h - 8, barW, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = plot.moisture >= MOISTURE.growMin ? '#57b6e0' : '#e06a4d';
    if (plot.moisture > 1) {
      rr(r.x + 10, r.y + r.h - 8, barW * (plot.moisture / MOISTURE.max), 5, 2.5);
      ctx.fill();
    }
    if (crop !== null && !crop.wilted && plot.moisture < MOISTURE.growMin) {
      text('DRY', r.x + r.w - 24, r.y + 20, 14, '#ffb59d', 'center', 800);
    }
  }

  function drawWeatherIcon(id, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (id === 'sun' || id === 'drought') {
      ctx.strokeStyle = id === 'sun' ? '#f2a81b' : '#d96f2e';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
        ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.stroke();
      }
      ctx.fillStyle = id === 'sun' ? '#ffd23c' : '#ffab52';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'rain') {
      ctx.fillStyle = '#cfe8f5';
      ctx.beginPath();
      ctx.ellipse(0, -3, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#57b6e0';
      ctx.lineWidth = 2.6;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 9, 8);
        ctx.lineTo(i * 9 - 3, 16);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#eef3f0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(-9, 3, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTopBar(state) {
    const season = SEASONS[state.season];
    ctx.fillStyle = '#33523a';
    ctx.fillRect(TOPBAR.x, TOPBAR.y, TOPBAR.w, TOPBAR.h);
    ctx.fillStyle = season.accent;
    ctx.fillRect(0, TOPBAR.h - 5, TOPBAR.w, 5);
    text(season.name.toUpperCase(), 36, 34, 30, '#ffffff', 'left', 800, 'Georgia, serif');
    text(`Day ${state.day} of ${DAYS_PER_SEASON}`, 38, 68, 17, '#cfe6c8');
    // The year's calendar: 21 day cells, three seasons side by side.
    const cellW = 17;
    const startX = 268;
    for (let s = 0; s < SEASONS.length; s += 1) {
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const idx = s * DAYS_PER_SEASON + d;
        const cur = state.season * DAYS_PER_SEASON + (state.day - 1);
        const x = startX + idx * (cellW + 3) + s * 10;
        ctx.fillStyle = idx < cur ? SEASONS[s].accent : idx === cur ? '#ffffff' : 'rgba(255,255,255,0.25)';
        rr(x, 30, cellW, 24, 4);
        ctx.fill();
      }
      text(SEASONS[s].name[0], startX + s * (DAYS_PER_SEASON * (cellW + 3) + 10) + 3, 70, 12, '#9fc4a4', 'left', 700);
    }
    // Weather, centre-right.
    const weather = WEATHER_BY_ID[state.weather];
    drawWeatherIcon(state.weather, 806, 40, 1.15);
    text(weather.name, 832, 34, 20, '#ffffff', 'left', 700);
    text('today', 832, 60, 13, '#cfe6c8');
    // Purse.
    coin(1012, 46, 15);
    text(String(state.coins), 1036, 46, 26, '#ffe89a', 'left', 800);
    text(`Earned ${state.stats.earned}`, 1150, 34, 16, '#cfe6c8', 'left', 700);
    text('SCORE', 1150, 60, 12, '#9fc4a4', 'left', 700);
  }

  function drawToolBar(state, ui) {
    ctx.fillStyle = 'rgba(38,30,20,0.55)';
    rr(TOOLBAR.x - 8, TOOLBAR.y - 4, TOOLBAR.w + 16, TOOLBAR.h + 8, 12);
    ctx.fill();
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = seedChipRect(i);
      const active = ui.tool === 'seed' && ui.cropId === crop.id;
      ctx.fillStyle = active ? '#ffe9b0' : PARCHMENT;
      rr(r.x, r.y, r.w, r.h, 9);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#b97f0e';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawSeedPacket(r.x + 23, r.y + r.h / 2, 0.75, crop);
      text(crop.name, r.x + 43, r.y + 26, 13, INK, 'left', 700);
      text(`seeds ×${state.seeds[crop.id]}`, r.x + 43, r.y + 51, 12, '#6d5a41');
      text(String(i + 1), r.x + r.w - 12, r.y + 14, 12, '#a68d64', 'center', 800);
    }
    const canActive = ui.tool === 'can';
    ctx.fillStyle = canActive ? '#ffe9b0' : PARCHMENT;
    rr(CAN_BTN.x, CAN_BTN.y, CAN_BTN.w, CAN_BTN.h, 9);
    ctx.fill();
    if (canActive) {
      ctx.strokeStyle = '#b97f0e';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    drawWateringCan(CAN_BTN.x + 42, CAN_BTN.y + 40, 0.7, -0.15);
    text('Water', CAN_BTN.x + 72, CAN_BTN.y + 30, 16, INK, 'left', 700);
    text('W', CAN_BTN.x + 72, CAN_BTN.y + 54, 12.5, '#6d5a41');
    const handActive = ui.tool === 'hand';
    ctx.fillStyle = handActive ? '#ffe9b0' : PARCHMENT;
    rr(HAND_BTN.x, HAND_BTN.y, HAND_BTN.w, HAND_BTN.h, 9);
    ctx.fill();
    if (handActive) {
      ctx.strokeStyle = '#b97f0e';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    drawHand(HAND_BTN.x + 36, HAND_BTN.y + 40, 1.05);
    text('Harvest', HAND_BTN.x + 64, HAND_BTN.y + 30, 16, INK, 'left', 700);
    text('H', HAND_BTN.x + 64, HAND_BTN.y + 54, 12.5, '#6d5a41');
  }

  function drawPanel(state, ui) {
    ctx.fillStyle = '#4a3421';
    rr(PANEL.x - 6, PANEL.y - 6, PANEL.w + 12, PANEL.h + 12, 14);
    ctx.fill();
    ctx.fillStyle = PARCHMENT;
    rr(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10);
    ctx.fill();

    // The tool in hand, shown big.
    ctx.fillStyle = PARCHMENT_DARK;
    rr(HAND_BOX.x, HAND_BOX.y, HAND_BOX.w, HAND_BOX.h, 9);
    ctx.fill();
    text('IN HAND', HAND_BOX.x + 14, HAND_BOX.y + 20, 13, '#8a6d3f', 'left', 800);
    if (ui.tool === 'can') {
      drawWateringCan(HAND_BOX.x + 66, HAND_BOX.y + 72, 1.15, -0.2);
      text('Watering Can', HAND_BOX.x + 118, HAND_BOX.y + 56, 21, INK, 'left', 800);
      text('Click a bed to soak its soil', HAND_BOX.x + 118, HAND_BOX.y + 82, 13.5, '#6d5a41');
    } else if (ui.tool === 'hand') {
      drawHand(HAND_BOX.x + 58, HAND_BOX.y + 64, 1.7);
      text('Harvest Hand', HAND_BOX.x + 118, HAND_BOX.y + 56, 21, INK, 'left', 800);
      text('Click a RIPE crop to pick it', HAND_BOX.x + 118, HAND_BOX.y + 82, 13.5, '#6d5a41');
    } else {
      const crop = CROP_BY_ID[ui.cropId];
      drawSeedPacket(HAND_BOX.x + 58, HAND_BOX.y + 62, 1.6, crop);
      text(`${crop.name} Seeds`, HAND_BOX.x + 118, HAND_BOX.y + 50, 21, INK, 'left', 800);
      text(`×${state.seeds[crop.id]} · ripens in ${crop.days} wet days`, HAND_BOX.x + 118, HAND_BOX.y + 76, 13.5, '#6d5a41');
      text(`sells for ${crop.price} coins`, HAND_BOX.x + 118, HAND_BOX.y + 94, 13.5, '#6d5a41');
    }

    // Seed packets for sale.
    text('SEED SHED — tap a row to hold it', PANEL.x + 16, SEED_HEAD_Y + 8, 13.5, '#8a6d3f', 'left', 800);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = seedRowRect(i);
      ctx.fillStyle = ui.tool === 'seed' && ui.cropId === crop.id ? '#ffe9b0' : '#fffaf0';
      rr(r.x, r.y, r.w, r.h, 7);
      ctx.fill();
      ctx.fillStyle = crop.hue;
      ctx.beginPath();
      ctx.arc(r.x + 18, r.y + r.h / 2, 9, 0, Math.PI * 2);
      ctx.fill();
      text(crop.name, r.x + 36, r.y + r.h / 2, 15.5, INK, 'left', 700);
      text(`×${state.seeds[crop.id]}`, r.x + 158, r.y + r.h / 2, 15, '#6d5a41', 'left', 700);
      const b = buyRect(i);
      ctx.fillStyle = state.coins >= crop.seedCost ? '#3f7d4e' : '#b8a888';
      rr(b.x, b.y, b.w, b.h, 6);
      ctx.fill();
      coin(b.x + 15, b.y + b.h / 2, 7);
      text(String(crop.seedCost), b.x + 27, b.y + b.h / 2 + 1, 14, '#ffffff', 'left', 800);
    }

    // The harvest basket.
    text('HARVEST BASKET', PANEL.x + 16, BASKET_HEAD_Y + 8, 13.5, '#8a6d3f', 'left', 800);
    let basketValue = 0;
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = basketRowRect(i);
      basketValue += state.basket[crop.id] * crop.price;
      ctx.fillStyle = crop.hue;
      ctx.beginPath();
      ctx.arc(r.x + 14, r.y + r.h / 2, 7, 0, Math.PI * 2);
      ctx.fill();
      text(crop.name, r.x + 30, r.y + r.h / 2, 14.5, INK, 'left', 600);
      text(`×${state.basket[crop.id]}`, r.x + 168, r.y + r.h / 2, 14.5, '#6d5a41', 'left', 700);
      text(`${crop.price}c each`, r.x + r.w - 8, r.y + r.h / 2, 12.5, '#a68d64', 'right');
    }
    ctx.fillStyle = basketValue > 0 ? '#b97f0e' : '#b8a888';
    rr(SELL_BTN.x, SELL_BTN.y, SELL_BTN.w, SELL_BTN.h, 8);
    ctx.fill();
    text(basketValue > 0 ? `Sell basket — ${basketValue} coins  (S)` : 'Basket is empty', SELL_BTN.x + SELL_BTN.w / 2, SELL_BTN.y + SELL_BTN.h / 2 + 1, 15.5, '#ffffff', 'center', 800);

    // The order board.
    ctx.fillStyle = '#33523a';
    rr(ORDER_BOX.x, ORDER_BOX.y, ORDER_BOX.w, ORDER_BOX.h, 9);
    ctx.fill();
    text('ORDER BOARD', ORDER_BOX.x + 14, ORDER_BOX.y + 20, 13.5, '#9fc4a4', 'left', 800);
    const order = state.order;
    if (order !== null) {
      const crop = CROP_BY_ID[order.cropId];
      ctx.fillStyle = crop.hue;
      ctx.beginPath();
      ctx.arc(ORDER_BOX.x + 26, ORDER_BOX.y + 52, 11, 0, Math.PI * 2);
      ctx.fill();
      text(`${order.need} × ${crop.name}`, ORDER_BOX.x + 48, ORDER_BOX.y + 52, 19, '#ffffff', 'left', 800);
      for (let p = 0; p < order.need; p += 1) {
        ctx.fillStyle = p < order.delivered ? '#ffe89a' : 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(ORDER_BOX.x + 22 + p * 22, ORDER_BOX.y + 84, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      text(`pays ${crop.orderPrice}c each + ${order.bonus}c bonus`, ORDER_BOX.x + 14, ORDER_BOX.y + 108, 13.5, '#cfe6c8');
      ctx.fillStyle = state.basket[order.cropId] > 0 ? '#f2b21b' : '#5d7a63';
      rr(DELIVER_BTN.x, DELIVER_BTN.y, DELIVER_BTN.w, DELIVER_BTN.h, 8);
      ctx.fill();
      text(`Deliver from basket  (D)`, DELIVER_BTN.x + DELIVER_BTN.w / 2, DELIVER_BTN.y + DELIVER_BTN.h / 2 + 1, 15, '#2d2118', 'center', 800);
    }
    text('Keys: 1–4 seeds · W can · H hand · P pause · M mute', PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 18, 12.5, '#8a6d3f', 'center', 600);
    void BASKET_ROW_H;
  }

  function drawFx(state) {
    for (const fx of state.fx) {
      const r = bedRect(fx.plot);
      const p = fx.t / fx.ttl;
      if (fx.kind === 'water') {
        ctx.fillStyle = 'rgba(120,200,245,0.85)';
        for (let i = 0; i < 9; i += 1) {
          const dx = (hash(fx.plot, i) - 0.5) * (r.w - 40);
          const dy = p * 90 * (0.7 + hash(i, fx.plot) * 0.5);
          ctx.beginPath();
          ctx.ellipse(r.x + r.w / 2 + dx, r.y + 16 + dy, 3, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (fx.kind === 'sparkle') {
        ctx.fillStyle = `rgba(255,232,154,${1 - p})`;
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2 + p * 1.5;
          const rad = 12 + p * 30;
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2 + Math.cos(a) * rad, r.y + r.h / 2 + Math.sin(a) * rad, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (fx.kind === 'squash') {
        ctx.strokeStyle = `rgba(122,45,77,${1 - p})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2 + 30, r.y + r.h - 74, 10 + p * 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawCursor(state, ui, now) {
    if (ui.screen !== SCREEN_PLAY) return;
    const { x, y } = ui.mouse;
    // Keyboard focus ring (hidden in staged scenes, which set focus to -1).
    if (ui.focus >= 0) {
      const fr = bedRect(ui.focus);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      rr(fr.x - 9, fr.y - 9, fr.w + 18, fr.h + 18, 11);
      ctx.stroke();
    }
    if (x < 0) return;
    const overBed = x >= 28 && x <= 882 && y >= 110 && y <= 820;
    if (!overBed) return;
    if (ui.tool === 'can') {
      drawWateringCan(x + 16, y - 6, 1.0, -0.35);
      ctx.fillStyle = 'rgba(120,200,245,0.7)';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x - 18 + Math.sin(now * 11 + i * 2.1) * 5, y + 22 + ((now * 130 + i * 17) % 26), 2.4, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ui.tool === 'hand') {
      drawHand(x, y, 1.15);
    } else {
      drawSeedPacket(x, y - 4, 1.0, CROP_BY_ID[ui.cropId]);
    }
  }

  function drawMessage(state) {
    if (state.messageT <= 0 || state.message === '') return;
    ctx.fillStyle = 'rgba(38,30,20,0.82)';
    const w = Math.min(800, 30 + state.message.length * 9.2);
    rr((874 - w) / 2 + 36, 786, w, 34, 17);
    ctx.fill();
    text(state.message, 36 + 874 / 2, 804, 15.5, '#ffe9b0', 'center', 700);
  }

  function panelBox(w, h, cx = FIELD.width / 2) {
    const x = cx - w / 2;
    const y = (FIELD.height - h) / 2;
    ctx.fillStyle = 'rgba(24,18,12,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PARCHMENT;
    rr(x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = WOOD;
    ctx.lineWidth = 4;
    ctx.stroke();
    return { x, y };
  }

  function drawTitle(state, best) {
    const { x, y } = panelBox(640, 380, 455);
    text('SOLSTICE ROWS', x + 320, y + 74, 52, '#33523a', 'center', 800, 'Georgia, serif');
    text('a year of small beds and long light', x + 320, y + 118, 19, '#8a6d3f', 'center', 600, 'Georgia, serif');
    text('Plant a seed. Keep its soil wet and it grows a stage', x + 320, y + 168, 17.5, INK, 'center');
    text('with every wet day. Pick it ripe, fill the order board,', x + 320, y + 194, 17.5, INK, 'center');
    text('and mind the munchbugs. Three seasons — spend them well.', x + 320, y + 220, 17.5, INK, 'center');
    ctx.fillStyle = '#3f7d4e';
    rr(x + 170, y + 258, 300, 52, 10);
    ctx.fill();
    text('Click or press Enter to begin', x + 320, y + 285, 18, '#ffffff', 'center', 800);
    if (best > 0) text(`Best year so far: ${best} coins earned`, x + 320, y + 340, 15.5, '#8a6d3f', 'center', 700);
  }

  function drawPaused() {
    const { x, y } = panelBox(420, 200);
    text('PAUSED', x + 210, y + 78, 38, '#33523a', 'center', 800, 'Georgia, serif');
    text('Press P to return to the garden', x + 210, y + 132, 16.5, INK, 'center');
  }

  function drawSeasonEnd(state) {
    const s = state.seasonSummary;
    const next = SEASONS[state.season];
    const { x, y } = panelBox(560, 330, 455);
    text(`${s.seasonName} is over`, x + 280, y + 62, 36, '#33523a', 'center', 800, 'Georgia, serif');
    text(`Harvests so far this year: ${s.harvested}`, x + 280, y + 122, 18, INK, 'center');
    text(`Orders filled: ${s.orders}`, x + 280, y + 154, 18, INK, 'center');
    text(`Coins earned so far: ${s.earned}`, x + 280, y + 186, 18, INK, 'center');
    text('Your crops stay in their beds — perennials of patience.', x + 280, y + 226, 15.5, '#8a6d3f', 'center');
    ctx.fillStyle = '#3f7d4e';
    rr(x + 130, y + 252, 300, 50, 10);
    ctx.fill();
    text(`Begin ${next.name}`, x + 280, y + 278, 18, '#ffffff', 'center', 800);
  }

  function drawYearEnd(state, best) {
    const st = state.stats;
    const { x, y } = panelBox(620, 430, 455);
    text('THE YEAR IS DONE', x + 310, y + 62, 40, '#33523a', 'center', 800, 'Georgia, serif');
    text('The last light of Autumn fades over Solstice Rows.', x + 310, y + 104, 16.5, '#8a6d3f', 'center');
    const scoreLine = `FINAL SCORE — ${st.earned} coins earned`;
    ctx.font = '800 23px Verdana, sans-serif';
    const scoreW = ctx.measureText(scoreLine).width;
    coin(x + 310 - scoreW / 2 - 28, y + 158, 15);
    text(scoreLine, x + 310, y + 158, 23, INK, 'center', 800);
    text(`Coins in purse: ${state.coins}`, x + 310, y + 208, 18, INK, 'center');
    text(`Crops planted: ${st.planted} · Harvested: ${st.harvested}`, x + 310, y + 242, 18, INK, 'center');
    text(`Orders filled: ${st.ordersFilled} · Munchbugs squashed: ${st.squashed}`, x + 310, y + 276, 18, INK, 'center');
    if (st.earned >= best && st.earned > 0) text('A new best year for this garden!', x + 310, y + 316, 17, '#b97f0e', 'center', 800);
    else if (best > 0) text(`Best year so far: ${best}`, x + 310, y + 316, 17, '#8a6d3f', 'center', 700);
    ctx.fillStyle = '#3f7d4e';
    rr(x + 160, y + 344, 300, 52, 10);
    ctx.fill();
    text('Click or press R — another year', x + 310, y + 371, 17.5, '#ffffff', 'center', 800);
  }

  function draw(state, ui, now) {
    const season = SEASONS[state.season];
    // Sky strip above the top bar is covered by the bar itself; ground first.
    ctx.fillStyle = season.ground;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 46; i += 1) {
      const gx = hash(i, 7) * FIELD.width;
      const gy = 110 + hash(3, i) * 830;
      ctx.fillRect(gx, gy, 3, 9);
    }
    if (state.weather === 'rain' && ui.screen === SCREEN_PLAY) {
      ctx.strokeStyle = 'rgba(190,225,250,0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 26; i += 1) {
        const rx = (hash(i, 21) * FIELD.width + now * 60) % FIELD.width;
        const ry = (hash(9, i) * FIELD.height + now * 340) % FIELD.height;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 15);
        ctx.stroke();
      }
    }
    for (let i = 0; i < GRID.cols * GRID.rows; i += 1) drawBed(state, i, now);
    drawPanel(state, ui);
    drawToolBar(state, ui);
    drawTopBar(state);
    drawFx(state);
    drawCursor(state, ui, now);
    drawMessage(state);
    if (ui.muted) text('MUTED', 1244, 70, 13, '#9fc4a4', 'right', 700);
    if (ui.screen === SCREEN_TITLE) drawTitle(state, ui.best);
    else if (ui.screen === SCREEN_PAUSED) drawPaused();
    else if (ui.screen === SCREEN_SEASON) drawSeasonEnd(state);
    else if (ui.screen === SCREEN_OVER) drawYearEnd(state, ui.best);
  }

  return { draw };
}
