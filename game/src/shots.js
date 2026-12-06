// Staged scenes for the four screenshots.
//
// A query such as ?shot=boat puts the game into a composed moment —
// the right flags, Mira in the right place, the right line on
// screen — and freezes the clock, so the screenshot shows the game
// exactly as a player would meet it at that point in the story.
// Nothing here is reachable in normal play; without the query the
// game simply starts at the title.

import { MODE } from './state.js';

/** The four staged moments, in story order. */
export const SHOT_NAMES = Object.freeze(['cover', 'boat', 'door', 'ending']);

/** Read the requested shot from the page URL, or null for play. */
export function requestedShot(search) {
  const params = new URLSearchParams(search);
  const name = params.get('shot');
  return SHOT_NAMES.includes(name) ? name : null;
}

/** Freeze the clock and fully reveal any dialogue on stage. */
function freeze(state, atTime) {
  state.time = atTime;
  state.frozen = true;
  if (state.dialogue.current) {
    state.dialogue.shown = state.dialogue.current.text.length;
  }
  state.dialogue.queue.length = 0;
}

/**
 * Arrange `state` as the named moment. Returns true when a shot
 * was staged, false when the name is unknown and normal play
 * should proceed.
 */
export function stageShot(state, name) {
  switch (name) {
    case 'cover': {
      // The title over the dusk island, Mira waiting mid-shore.
      state.mode = MODE.TITLE;
      state.mira.x = 640;
      state.mira.facing = 1;
      freeze(state, 4.2);
      return true;
    }
    case 'boat': {
      // The key just found in the rowboat, held up in triumph.
      state.mode = MODE.PLAY;
      state.flags.hasKey = true;
      state.inventory = ['brass-key'];
      state.selected = 'brass-key';
      state.mira.x = 330;
      state.mira.facing = -1;
      // No dialogue box here: the boat, Mira and the held key are
      // the picture, and the pockets strip tells the rest.
      freeze(state, 9.6);
      return true;
    }
    case 'door': {
      // The door open, the oil can taken, the lamp still dark above.
      state.mode = MODE.PLAY;
      state.flags.hasKey = true;
      state.flags.doorOpen = true;
      state.flags.hasOil = true;
      state.inventory = ['oil-can'];
      state.selected = 'oil-can';
      state.mira.x = 905;
      state.mira.facing = 1;
      // As with the boat: open door, Mira and held oil can, no box.
      freeze(state, 14.8);
      return true;
    }
    case 'ending': {
      // Full night, beam turning, the closing card on screen.
      state.mode = MODE.ENDING;
      state.flags.hasKey = true;
      state.flags.doorOpen = true;
      state.flags.hasOil = true;
      state.flags.lampLit = true;
      state.inventory = [];
      state.selected = null;
      state.night = 1;
      state.mira.x = 760;
      state.mira.facing = 1;
      freeze(state, 23.07);
      state.endingAt = state.time - 10;
      return true;
    }
    default:
      return false;
  }
}
