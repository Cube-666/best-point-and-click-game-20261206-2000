// The Last Light of Gull Rock — boot, loop and puzzle logic.
//
// This module ties the island together. It owns the canvas, runs
// the frame loop, and decides what every click means: walking to a
// hotspot, searching the boat, arguing with a gull, unlocking the
// door, and finally feeding the lamp. The puzzle is a kind chain
// of three steps — key, door, oil — and every wrong turn answers
// with a line that points back toward the right one, so the story
// can stall for charm but never for confusion.

import { GullRockAudio } from './audio.js';
import { drawBarnaby, drawMira } from './characters.js';
import {
  BARNABY_TALKS,
  BOAT_AGAIN,
  BOAT_FIND_KEY,
  DOOR_AGAIN,
  DOOR_LOCKED_HAS_KEY,
  DOOR_LOCKED_NO_KEY,
  DOOR_TAKE_OIL,
  DOOR_UNLOCK,
  HINTS,
  INTRO,
  LAMP_DRY,
  LAMP_HAS_OIL,
  LAMP_LIT,
  WRONG_USE,
} from './dialogue.js';
import { hotspotAt, hotspotById, tabHotspot } from './hotspots.js';
import { bindKeyboard, bindPointer, fitCanvas } from './input.js';
import { paintScene, paintVignette } from './paint.js';
import { drawInterface } from './render.js';
import { requestedShot, stageShot } from './shots.js';
import {
  MODE,
  clickDialogue,
  createState,
  giveItem,
  removeItem,
  resetState,
  say,
  showHint,
  snapshot,
  stage,
  talking,
  tickDialogue,
  tickNight,
  tickWalk,
  toggleSelect,
  walkTo,
} from './state.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const state = createState();
const audio = new GullRockAudio();
let pixelScale = fitCanvas(canvas);

/** Keep the backing store matched to the display density. */
window.addEventListener('resize', () => {
  pixelScale = fitCanvas(canvas);
});

// A staged screenshot, if the URL asked for one.
const shot = requestedShot(window.location.search);
if (shot) stageShot(state, shot);

/** Begin the story from the title screen. */
function beginStory() {
  audio.ensure();
  audio.click();
  state.mode = MODE.PLAY;
  state.startedAt = state.time;
  say(state, INTRO);
}

/** Restart to a fresh dusk, keeping the player's mute choice. */
function restart() {
  const wasMuted = state.muted;
  audio.stopLampHum();
  resetState(state);
  state.muted = wasMuted;
  audio.setMuted(wasMuted);
  state.mode = MODE.PLAY;
  state.startedAt = state.time;
  say(state, INTRO);
}

/**
 * Talk to Barnaby. His memory follows the puzzle stage, and each
 * stage rotates through its exchanges so repeat visits stay fresh.
 * A squawk marks the start of the conversation.
 */
function talkToBarnaby() {
  const talks = BARNABY_TALKS[stage(state)];
  const exchange = talks[state.barnabyTalks % talks.length];
  state.barnabyTalks += 1;
  audio.squawk();
  say(state, exchange);
}

/** Search the rowboat: the key the first time, charm after that. */
function searchBoat() {
  if (!state.flags.hasKey && !state.flags.doorOpen) {
    state.flags.hasKey = true;
    giveItem(state, 'brass-key');
    state.selected = 'brass-key';
    audio.pickupKey();
    say(state, BOAT_FIND_KEY);
  } else {
    audio.click();
    say(state, BOAT_AGAIN);
  }
}

/**
 * Use the door with empty hands. Locked doors explain themselves;
 * an open door gives up its oil can exactly once.
 */
function useDoorBareHanded() {
  const f = state.flags;
  if (!f.doorOpen) {
    audio.knock();
    say(state, f.hasKey ? DOOR_LOCKED_HAS_KEY : DOOR_LOCKED_NO_KEY);
  } else if (!f.hasOil && !f.lampLit) {
    f.hasOil = true;
    giveItem(state, 'oil-can');
    state.selected = 'oil-can';
    audio.pickupOil();
    say(state, DOOR_TAKE_OIL);
  } else {
    audio.click();
    say(state, DOOR_AGAIN);
  }
}

/** Unlock the door with the brass key, which stays in the lock. */
function unlockDoor() {
  state.flags.doorOpen = true;
  removeItem(state, 'brass-key');
  audio.unlock();
  say(state, DOOR_UNLOCK);
}

/** Look at the dark lamp and learn what it is thirsty for. */
function inspectLamp() {
  audio.click();
  say(state, state.flags.hasOil ? LAMP_HAS_OIL : LAMP_DRY);
}

/**
 * The ending: oil, flame, beam, night. The mode flips only after
 * the lighting lines finish, which the frame loop watches for.
 */
function lightLamp() {
  state.flags.lampLit = true;
  removeItem(state, 'oil-can');
  audio.lightLamp();
  say(state, LAMP_LIT);
}

/**
 * Run one hotspot interaction, with whatever Mira is holding.
 * Every combination has an answer; the three correct ones advance
 * the story and the rest explain, kindly, why they do not.
 */
function interact(hotspotId, itemId) {
  state.moves += 1;
  const f = state.flags;
  if (itemId === 'brass-key') {
    if (hotspotId === 'door' && !f.doorOpen) return unlockDoor();
    if (hotspotId === 'door') return useDoorBareHanded();
    audio.knock();
    if (hotspotId === 'rowboat') return say(state, WRONG_USE.keyOnBoat);
    if (hotspotId === 'barnaby') return say(state, WRONG_USE.keyOnBarnaby);
    return say(state, WRONG_USE.keyOnLamp);
  }
  if (itemId === 'oil-can') {
    if (hotspotId === 'lamp' && !f.lampLit) return lightLamp();
    audio.knock();
    if (hotspotId === 'rowboat') return say(state, WRONG_USE.oilOnBoat);
    if (hotspotId === 'barnaby') return say(state, WRONG_USE.oilOnBarnaby);
    return say(state, WRONG_USE.oilOnDoor);
  }
  if (hotspotId === 'rowboat') return searchBoat();
  if (hotspotId === 'barnaby') return talkToBarnaby();
  if (hotspotId === 'door') return useDoorBareHanded();
  if (hotspotId === 'lamp') return inspectLamp();
  return undefined;
}

/**
 * Send Mira to a hotspot and act when she arrives — or act at once
 * if she is already standing there. The held item is captured now,
 * so changing selection mid-walk cannot rewrite her intention.
 */
function goAndInteract(hotspotId) {
  const hotspot = hotspotById(hotspotId);
  const pending = { hotspotId, itemId: state.selected };
  const arrived = walkTo(state, hotspot.walkX, pending);
  state.mira.facing = hotspot.face;
  if (arrived) {
    state.mira.pending = null;
    interact(hotspotId, pending.itemId);
  }
}

/** A click on open ground: stroll there, unless talking. */
function strollTo(x) {
  if (talking(state)) return;
  walkTo(state, x, null);
}

/**
 * The one click handler for the whole game. Its order is the
 * game's manners: title first, then dialogue, then the ending
 * card, then inventory, then hotspots, then open ground.
 */
function handleClick(point, hotspotId, itemId) {
  audio.ensure();
  if (state.frozen) return;
  if (state.mode === MODE.TITLE) {
    beginStory();
    return;
  }
  if (talking(state)) {
    const result = clickDialogue(state);
    if (result !== 'closed') audio.blip();
    return;
  }
  if (state.mode === MODE.ENDING) {
    if (state.time - state.endingAt > 1.4) restart();
    return;
  }
  if (itemId) {
    toggleSelect(state, itemId);
    audio.click();
    return;
  }
  if (hotspotId) {
    goAndInteract(hotspotId);
    return;
  }
  if (point.y < 648) strollTo(point.x);
}

/** Pointer movement only updates hover and the custom cursor. */
function handleMove(point, hotspotId) {
  state.pointer.x = point.x;
  state.pointer.y = point.y;
  state.pointer.inside = true;
  state.hoverId = state.mode === MODE.PLAY && !talking(state) ? hotspotId : null;
  canvas.style.cursor = 'none';
}

/** Show the hint for the current stage. */
function handleHint() {
  if (state.mode === MODE.TITLE) return;
  showHint(state, HINTS[stage(state)]);
  audio.blip();
}

/** Toggle sound, remembering the choice across restarts. */
function handleMute() {
  state.muted = !state.muted;
  audio.ensure();
  audio.setMuted(state.muted);
  if (!state.muted) audio.click();
}

bindPointer(canvas, state, {
  onMove: handleMove,
  onClick: handleClick,
  onLeave: () => {
    state.pointer.inside = false;
    state.hoverId = null;
  },
});

bindKeyboard(canvas, {
  onTab: (direction) => {
    if (state.mode !== MODE.PLAY || talking(state)) return;
    const orderLength = 4;
    state.focusIndex = state.focusIndex < 0
      ? (direction > 0 ? 0 : orderLength - 1)
      : (state.focusIndex + direction + orderLength) % orderLength;
    audio.blip();
  },
  onActivate: () => {
    audio.ensure();
    if (state.frozen) return;
    if (state.mode === MODE.TITLE) return beginStory();
    if (talking(state)) return clickDialogue(state);
    if (state.mode === MODE.ENDING) {
      if (state.time - state.endingAt > 1.4) restart();
      return undefined;
    }
    if (state.focusIndex >= 0) {
      goAndInteract(tabHotspot(state.focusIndex).id);
    }
    return undefined;
  },
  onSelectSlot: (index) => {
    const id = state.inventory[index];
    if (id && state.mode === MODE.PLAY && !talking(state)) {
      toggleSelect(state, id);
      audio.click();
    }
  },
  onHint: handleHint,
  onMute: handleMute,
  onRestart: () => {
    if (state.mode !== MODE.TITLE && !state.frozen) restart();
  },
  onEscape: () => {
    state.selected = null;
    state.focusIndex = -1;
  },
});

/**
 * One frame: advance the clock and every small system, run any
 * interaction Mira has just walked to, flip to the ending card
 * when the lighting lines are done, then paint back to front.
 */
let lastTimestamp = null;
function frame(timestamp) {
  const dt = lastTimestamp === null
    ? 0
    : Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;

  if (!state.frozen) {
    state.time += dt;
    tickDialogue(state, dt);
    const arrived = tickWalk(state, dt);
    if (arrived) interact(arrived.hotspotId, arrived.itemId);
    tickNight(state, dt);
    if (
      state.flags.lampLit
      && state.mode === MODE.PLAY
      && !talking(state)
    ) {
      state.mode = MODE.ENDING;
      state.endingAt = state.time;
    }
  }

  ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
  paintScene(ctx, state);
  drawBarnaby(ctx, state);
  drawMira(ctx, state);
  paintVignette(ctx, state.night);
  drawInterface(ctx, state);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
canvas.focus();

// A small, honest window for automated playtests: read the state,
// and drive the same click path a player uses. It cannot cheat —
// every action goes through handleClick and the real puzzle logic.
window.__gullRock = Object.freeze({
  snapshot: () => snapshot(state),
  click: (x, y) => {
    const hotspot = hotspotAt(x, y);
    const hotspotId = hotspot ? hotspot.id : null;
    handleMove({ x, y }, hotspotId);
    handleClick({ x, y }, hotspotId, null);
  },
  clickHotspot: (id) => {
    const r = hotspotById(id).rect;
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    handleMove({ x, y }, id);
    handleClick({ x, y }, id, null);
  },
  clickItem: (id) => {
    const index = state.inventory.indexOf(id);
    if (index < 0) return false;
    handleClick({ x: 0, y: 0 }, null, id);
    return true;
  },
  advance: () => clickDialogue(state),
});
