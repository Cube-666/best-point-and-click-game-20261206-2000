// Shared measurements and colours for The Last Light of Gull Rock.
//
// Everything that more than one module needs to agree on lives here:
// the size of the stage, where the ground is, how fast Mira walks,
// how the dialogue typewriter ticks, and the dusk-to-night palette
// the painters blend between. Keeping these numbers in one place is
// what stops the hotspot rectangles, the painted scenery and the
// walking character from quietly drifting apart.

export const VIEW = Object.freeze({
  width: 1280,
  height: 720,
});

/** The painted scene occupies everything above the inventory strip. */
export const SCENE = Object.freeze({
  horizonY: 438,
  shoreY: 560,
  groundY: 618,
  inventoryTop: 648,
});

/** Mira walks along one gentle lane in front of the scenery. */
export const WALK = Object.freeze({
  laneY: 618,
  minX: 110,
  maxX: 1165,
  speed: 265, // pixels per second
  arriveEpsilon: 3,
  stepBobPixels: 3.2,
  stepRate: 9.5, // steps per second while moving
});

export const DIALOGUE = Object.freeze({
  boxX: 92,
  boxY: 512,
  boxWidth: 1096,
  boxHeight: 118,
  padX: 28,
  nameY: 546,
  textY: 578,
  lineHeight: 27,
  charsPerSecond: 46,
  maxCharsPerLine: 88,
});

export const INVENTORY = Object.freeze({
  stripTop: 648,
  stripHeight: 72,
  slotSize: 56,
  slotGap: 14,
  firstSlotX: 92,
  slotY: 656,
  labelX: 248,
});

export const HUD = Object.freeze({
  verbY: 42,
  verbPadX: 18,
  hintY: 690,
});

/** How long the sky takes to fall fully dark once the lamp is lit. */
export const NIGHTFALL_SECONDS = 3.2;

/** Seconds the ending card waits before it can be dismissed. */
export const ENDING_HOLD_SECONDS = 1.4;

/**
 * Two palettes, dusk and night. The painters ask for a colour by
 * name and a night factor between 0 and 1, and receive a blend, so
 * the whole island darkens together instead of piece by piece.
 */
export const PALETTE = Object.freeze({
  skyTop: ['#2e3a67', '#070d24'],
  skyMid: ['#7a4a72', '#16224a'],
  skyLow: ['#e8845c', '#2b3358'],
  sun: ['#ffd9a0', '#3a4470'],
  cloudDark: ['#4a3560', '#0d1734'],
  cloudLit: ['#f2a56b', '#31406e'],
  seaFar: ['#31527a', '#0a1836'],
  seaNear: ['#1d3a5f', '#060f28'],
  foam: ['#cfe3ee', '#7d94b8'],
  rockDark: ['#33304a', '#12101f'],
  rockMid: ['#4c4767', '#1e1b30'],
  rockLit: ['#7a6a86', '#35304e'],
  ground: ['#3d3a55', '#171426'],
  groundLit: ['#8a6a72', '#3c3554'],
  grass: ['#4d6b57', '#1d3329'],
  towerStripeA: ['#e8e0d2', '#9aa3bd'],
  towerStripeB: ['#b03a3a', '#5e2233'],
  towerRoof: ['#2b2b3d', '#0c0c18'],
  wood: ['#6e4a30', '#33241c'],
  woodDark: ['#4c3220', '#201612'],
  brass: ['#d9a441', '#a87c2e'],
  lampGlass: ['#ffe9b0', '#fff3c4'],
  ink: ['#171426', '#0a0817'],
  paper: ['#f4ead8', '#e9e2cf'],
  miraCoat: ['#c8553d', '#8f3a2e'],
  miraScarf: ['#e9c46a', '#b8934a'],
  miraSkin: ['#e8b08a', '#c98f68'],
  miraHair: ['#3a2a24', '#241a16'],
  gullBody: ['#f2f0ea', '#c9cede'],
  gullWing: ['#b9c2cc', '#7e8aa0'],
  gullBeak: ['#e9a13b', '#c07f2a'],
});

/** Parse a #rrggbb colour into its three channels. */
function channels(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

/**
 * Blend two hex colours. `t` is clamped so callers can pass an
 * eased night factor without worrying about overshoot.
 */
export function mixHex(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  const ca = channels(a);
  const cb = channels(b);
  const mixed = ca.map((value, i) => Math.round(value + (cb[i] - value) * k));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

/** The palette colour `name`, blended toward night by `night`. */
export function paint(name, night) {
  const pair = PALETTE[name];
  if (!pair) throw new Error(`unknown palette colour: ${name}`);
  return mixHex(pair[0], pair[1], night);
}

/** Linear interpolation, the workhorse of every small animation. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Clamp `value` into the inclusive range [lo, hi]. */
export function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

/** Smoothstep easing: slow at both ends, honest in the middle. */
export function smooth(t) {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
}
