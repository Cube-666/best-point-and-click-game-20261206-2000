// The living state of one playthrough.
//
// A single plain object holds everything that can change: which
// screen we are on, how far the puzzle has come, where Mira stands
// and where she is walking to, what is selected, and which dialogue
// is on stage. Modules read it freely; only the functions here and
// the interaction logic in main.js write to it, which keeps the
// cause of every change easy to find.

import { DIALOGUE, NIGHTFALL_SECONDS, WALK, clamp } from './config.js';
import { stageOf } from './dialogue.js';

/** Screens the game can be showing. */
export const MODE = Object.freeze({
  TITLE: 'title',
  PLAY: 'play',
  ENDING: 'ending',
});

/**
 * A fresh playthrough. `now` is the game's clock in seconds; it is
 * advanced by the main loop and never reads the wall clock, so a
 * staged screenshot can freeze it at a chosen instant.
 */
export function createState() {
  return {
    mode: MODE.TITLE,
    time: 0,
    frozen: false,

    // Puzzle flags, in the order the story earns them.
    flags: {
      hasKey: false,
      doorOpen: false,
      hasOil: false,
      lampLit: false,
    },

    // Inventory: item ids Mira carries, and the one in her hand.
    inventory: [],
    selected: null,

    // Mira's body: where she is, where she is going, and what she
    // will do when she arrives.
    mira: {
      x: 640,
      y: WALK.laneY,
      targetX: null,
      facing: 1,
      walking: false,
      walkPhase: 0,
      pending: null, // { hotspotId, itemId } to run on arrival
    },

    // Pointer and keyboard focus.
    pointer: { x: -100, y: -100, inside: false },
    hoverId: null,
    focusIndex: -1,

    // Dialogue queue with a typewriter reveal.
    dialogue: {
      queue: [],
      current: null,
      shown: 0, // characters revealed so far
      active: false,
    },

    // Presentation.
    night: 0, // 0 = dusk, 1 = full night
    muted: false,
    hintText: '',
    hintUntil: 0,
    barnabyTalks: 0,
    endingAt: 0,
    startedAt: 0,
    moves: 0,
  };
}

/** Reset a state object in place, keeping object identity stable. */
export function resetState(state) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) {
    state[key] = fresh[key];
  }
  return state;
}

/** The current puzzle stage name, for hints and Barnaby's memory. */
export function stage(state) {
  return stageOf(state.flags);
}

/** True while a dialogue beat is on screen. */
export function talking(state) {
  return state.dialogue.active;
}

/**
 * Queue a list of dialogue beats. If nothing is being said, the
 * first beat starts immediately; otherwise the beats wait their
 * turn behind the current conversation.
 */
export function say(state, beats) {
  for (const beat of beats) {
    state.dialogue.queue.push(beat);
  }
  if (!state.dialogue.active) {
    advanceDialogue(state);
  }
}

/**
 * Move to the next beat, or close the dialogue box when the queue
 * is empty. Returns true when a new beat started.
 */
export function advanceDialogue(state) {
  const next = state.dialogue.queue.shift();
  if (!next) {
    state.dialogue.current = null;
    state.dialogue.active = false;
    state.dialogue.shown = 0;
    return false;
  }
  state.dialogue.current = next;
  state.dialogue.shown = 0;
  state.dialogue.active = true;
  return true;
}

/**
 * A click during dialogue first completes the typewriter reveal,
 * and only a second click moves on. That two-step is the genre's
 * oldest courtesy: nobody loses a line to an eager mouse.
 * Returns 'completed', 'advanced' or 'closed'.
 */
export function clickDialogue(state) {
  const d = state.dialogue;
  if (!d.active || !d.current) return 'closed';
  if (d.shown < d.current.text.length) {
    d.shown = d.current.text.length;
    return 'completed';
  }
  return advanceDialogue(state) ? 'advanced' : 'closed';
}

/** Reveal dialogue characters at the configured reading speed. */
export function tickDialogue(state, dt) {
  const d = state.dialogue;
  if (!d.active || !d.current) return;
  d.shown = Math.min(
    d.current.text.length,
    d.shown + DIALOGUE.charsPerSecond * dt,
  );
}

/**
 * Send Mira walking toward `x`. `pending` describes what she will
 * do on arrival; passing null makes it a plain stroll. If she is
 * already close enough, the caller is told so and can act at once.
 */
export function walkTo(state, x, pending) {
  const target = clamp(x, WALK.minX, WALK.maxX);
  state.mira.targetX = target;
  state.mira.pending = pending;
  if (Math.abs(target - state.mira.x) <= WALK.arriveEpsilon) {
    state.mira.walking = false;
    state.mira.targetX = null;
    return true;
  }
  state.mira.walking = true;
  state.mira.facing = target > state.mira.x ? 1 : -1;
  return false;
}

/**
 * Advance Mira's walk by `dt` seconds. Returns the pending action
 * in the moment she arrives, so the main loop can run it; returns
 * null on every other tick.
 */
export function tickWalk(state, dt) {
  const mira = state.mira;
  if (!mira.walking || mira.targetX === null) return null;
  const dx = mira.targetX - mira.x;
  const step = WALK.speed * dt;
  mira.walkPhase += dt * WALK.stepRate;
  if (Math.abs(dx) <= Math.max(step, WALK.arriveEpsilon)) {
    mira.x = mira.targetX;
    mira.walking = false;
    mira.targetX = null;
    const pending = mira.pending;
    mira.pending = null;
    return pending;
  }
  mira.x += Math.sign(dx) * step;
  mira.facing = dx > 0 ? 1 : -1;
  return null;
}

/** Give Mira an item, if she does not already carry it. */
export function giveItem(state, itemId) {
  if (!state.inventory.includes(itemId)) {
    state.inventory.push(itemId);
  }
}

/** Take an item away, clearing the selection if it was in hand. */
export function removeItem(state, itemId) {
  state.inventory = state.inventory.filter((id) => id !== itemId);
  if (state.selected === itemId) state.selected = null;
}

/** Select an item, or put it away when it is already selected. */
export function toggleSelect(state, itemId) {
  state.selected = state.selected === itemId ? null : itemId;
  return state.selected;
}

/** Show a hint line for a few seconds of game time. */
export function showHint(state, text, seconds = 6) {
  state.hintText = text;
  state.hintUntil = state.time + seconds;
}

/** The hint to draw right now, or an empty string. */
export function activeHint(state) {
  return state.time < state.hintUntil ? state.hintText : '';
}

/**
 * Advance the sky toward night once the lamp is lit. Before that,
 * dusk holds still — the boats are coming, but the game is kind
 * enough not to run a real clock against the player.
 */
export function tickNight(state, dt) {
  if (!state.flags.lampLit) return;
  state.night = clamp(state.night + dt / NIGHTFALL_SECONDS, 0, 1);
}

/** A compact snapshot for debugging and automated playtests. */
export function snapshot(state) {
  return {
    mode: state.mode,
    stage: stage(state),
    flags: { ...state.flags },
    inventory: [...state.inventory],
    selected: state.selected,
    miraX: Math.round(state.mira.x),
    walking: state.mira.walking,
    talking: talking(state),
    speaker: state.dialogue.current?.speaker ?? null,
    line: state.dialogue.current?.text ?? null,
    queued: state.dialogue.queue.length,
    night: Number(state.night.toFixed(3)),
    moves: state.moves,
  };
}
