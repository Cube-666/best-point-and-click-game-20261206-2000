// Every spoken line in the game, written for this island.
//
// A dialogue is a list of beats: who speaks, and what they say.
// Mira is earnest and a little flustered; Barnaby the gull is
// ancient, smug and — annoyingly — usually right. The writing has
// one job besides charm: a stuck player who clicks everything and
// reads everything should always learn what to try next, so wrong
// turns explain themselves and Barnaby's memory improves as the
// puzzle advances.

/** Shorthand for one beat of dialogue. */
function line(speaker, text) {
  return { speaker, text };
}

export const SPEAKERS = Object.freeze({
  mira: 'MIRA',
  barnaby: 'BARNABY',
  narrator: '',
});

/** The opening, played when the player leaves the title screen. */
export const INTRO = Object.freeze([
  line('narrator', 'Dusk on Gull Rock. The supply boats are due after dark, and the lamp has gone out.'),
  line('mira', 'Right. Deep breath. The lamp is dark, the key is missing, and I am the entire lighthouse staff.'),
  line('barnaby', 'Evening, Keeper. You have the look of a woman who has misplaced something brass.'),
  line('mira', 'Barnaby. Please tell me you saw where I put the door key.'),
  line('barnaby', 'I see everything. I remember most of it. Ask me again when you have checked the obvious places.'),
]);

/** Clicking the locked door with empty hands and no key anywhere. */
export const DOOR_LOCKED_NO_KEY = Object.freeze([
  line('mira', 'Locked. Of course it is locked. I locked it myself, proudly, at lunchtime.'),
  line('mira', 'The key has to be somewhere on this rock. Think, Mira. Where did lunch happen?'),
]);

/** Clicking the locked door while carrying the key, unselected. */
export const DOOR_LOCKED_HAS_KEY = Object.freeze([
  line('mira', 'The key is right here in my pocket. I just need to actually use it on the lock.'),
  line('narrator', 'Select the brass key below, then click the door.'),
]);

/** Searching the rowboat for the first time: the key is found. */
export const BOAT_FIND_KEY = Object.freeze([
  line('mira', 'Sandwich wrapper, one heroic sock, a notebook of tide times... and — yes!'),
  line('narrator', 'Found: the brass key, warm from the last of the sun.'),
  line('mira', 'Lunch in the rowboat. Past Mira, you are a menace and also a genius.'),
  line('barnaby', 'The boat. Where she eats. Where she naps. Where she hides her own keys from herself.'),
]);

/** Searching the rowboat again after the key is taken. */
export const BOAT_AGAIN = Object.freeze([
  line('mira', 'Nothing else in here but gull feathers and good intentions.'),
  line('mira', 'And the sock. The sock stays. It has seniority now.'),
]);

/** Unlocking the door with the key. */
export const DOOR_UNLOCK = Object.freeze([
  line('narrator', 'The brass key turns with a sound like a small, satisfied bell.'),
  line('mira', 'Open! Inside: oil, matches, and my dignity, in that order.'),
]);

/** Taking the oil can from just inside the door. */
export const DOOR_TAKE_OIL = Object.freeze([
  line('mira', 'One oil can, full and heavy. The lamp drinks first tonight.'),
  line('narrator', 'Taken: the oil can.'),
  line('barnaby', 'She feeds the lamp, the lamp feeds the boats, the boats feed me. A perfect economy.'),
]);

/** Clicking the open door after the oil is taken. */
export const DOOR_AGAIN = Object.freeze([
  line('mira', 'Inside is mostly stairs and echoes now. The lamp is the part that matters.'),
]);

/** Clicking the dark lamp before the oil is in hand. */
export const LAMP_DRY = Object.freeze([
  line('mira', 'The lamp is bone dry. No oil, no flame, no light — and three boats due in the dark.'),
  line('mira', 'There is a full oil can inside the tower. Behind the door. Behind the lock. Naturally.'),
]);

/** Clicking the lamp while carrying oil but not selecting it. */
export const LAMP_HAS_OIL = Object.freeze([
  line('mira', 'I have the oil. I have the lamp. I merely need to introduce them properly.'),
  line('narrator', 'Select the oil can below, then click the lamp.'),
]);

/** Pouring the oil and lighting the lamp: the ending. */
export const LAMP_LIT = Object.freeze([
  line('narrator', 'Oil glugs. A match sighs. The great lens catches, and Gull Rock wakes up shining.'),
  line('mira', 'There you are. There you are. Look at you, you beautiful, punctual sun.'),
  line('barnaby', 'And the boats turn for home, as they always do, pretending they were never worried.'),
  line('mira', 'We did it, Barnaby.'),
  line('barnaby', 'We. Yes. I shall allow the plural. It is a generous evening.'),
]);

/** The closing card shown over the turning beam. */
export const ENDING_CARD = Object.freeze({
  title: 'THE LAST LIGHT OF GULL ROCK',
  lines: Object.freeze([
    'The lamp turns. The boats come home.',
    'Mira keeps the light, and Barnaby keeps Mira.',
    '',
    'Thank you for playing.',
  ]),
  prompt: 'Click, or press R, to play again',
});

/**
 * Barnaby's conversation, chosen by how far the puzzle has come.
 * Each stage has several exchanges so repeat clicks stay alive,
 * and every stage quietly points at the next honest step.
 */
export const BARNABY_TALKS = Object.freeze({
  noKey: Object.freeze([
    [
      line('barnaby', 'You ate lunch in the boat again. I watched. I judged. I stole a crust.'),
      line('mira', 'The boat... I did have the key at lunch. Barnaby, you magnificent nuisance.'),
    ],
    [
      line('barnaby', 'Keys, like gulls, settle where the food was. This is known.'),
      line('mira', 'Check the rowboat. Yes. On it.'),
    ],
    [
      line('barnaby', 'I could fetch it, but then what would you learn? Also, no hands.'),
    ],
  ]),
  hasKey: Object.freeze([
    [
      line('barnaby', 'Brass suits you. Doors fear you now. One door in particular.'),
      line('mira', 'Use the key on the lighthouse door. Even I can follow that plan.'),
    ],
    [
      line('barnaby', 'Inside that tower: oil, stairs, and a kettle with opinions. Prioritise the oil.'),
    ],
    [
      line('barnaby', 'You are welcome, by the way. I accept payment in crusts and admiration.'),
    ],
  ]),
  doorOpen: Object.freeze([
    [
      line('barnaby', 'The door stands open and yet the oil remains indoors. Curious strategy.'),
      line('mira', 'Take the oil can from inside the door. Yes, thank you, I was just going.'),
    ],
    [
      line('barnaby', 'A lamp without oil is just a hat for a tower. Fetch the can, Keeper.'),
    ],
  ]),
  hasOil: Object.freeze([
    [
      line('barnaby', 'Oil in hand, lamp above, boats approaching. Even the tide is holding its breath.'),
      line('mira', 'Select the oil can, click the lamp. Lighting it now.'),
    ],
    [
      line('barnaby', 'I have seen a thousand lightings. I still watch every one. Do not tell the other gulls.'),
    ],
  ]),
  lampLit: Object.freeze([
    [
      line('barnaby', 'A fine light. The boats approve. I approve. The rock approves, in its way.'),
      line('mira', 'Same time tomorrow, Barnaby?'),
      line('barnaby', 'I shall bring my memory. You bring lunch. And perhaps label your keys.'),
    ],
  ]),
});

/** Helpful nonsense for using the wrong item on the wrong thing. */
export const WRONG_USE = Object.freeze({
  keyOnBoat: [
    line('mira', 'Unlock the rowboat? It has no lock. It barely has a floor.'),
  ],
  keyOnBarnaby: [
    line('barnaby', 'A key? For me? I am flattered, but I open every door by simply being expected.'),
    line('mira', 'Right. The key is for the lighthouse door. Noted. Again.'),
  ],
  keyOnLamp: [
    line('mira', 'The lamp does not unlock, it drinks. It needs oil, not brass.'),
  ],
  oilOnBoat: [
    line('mira', 'Oiling the rowboat would make it faster and much, much more flammable. No.'),
  ],
  oilOnBarnaby: [
    line('barnaby', 'Absolutely not. I am already waterproof and emotionally unavailable.'),
    line('mira', 'The oil is for the lamp. Sorry, Barnaby.'),
  ],
  oilOnDoor: [
    line('mira', 'The hinges are fine. The lamp is the thirsty one, up top.'),
  ],
});

/** Hint lines, one per puzzle stage, shown when H is pressed. */
export const HINTS = Object.freeze({
  noKey: 'Hint: Mira ate lunch somewhere with a view of the water. Search the rowboat.',
  hasKey: 'Hint: select the brass key in the strip below, then click the lighthouse door.',
  doorOpen: 'Hint: the oil can waits just inside the open door. Click the door to take it.',
  hasOil: 'Hint: select the oil can, then click the lamp at the top of the tower.',
  lampLit: 'Hint: the light is lit. Enjoy the beam, then click or press R to play again.',
});

/** Which puzzle stage the flags describe, for hints and Barnaby. */
export function stageOf(flags) {
  if (flags.lampLit) return 'lampLit';
  if (flags.hasOil) return 'hasOil';
  if (flags.doorOpen) return 'doorOpen';
  if (flags.hasKey) return 'hasKey';
  return 'noKey';
}
