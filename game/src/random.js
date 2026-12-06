// Deterministic randomness.
//
// Gull Rock must look the same on every load: the same stars, the
// same cracks in the same rocks, the same foam flecks on the same
// waves. That matters for the staged screenshots, and it matters
// for the player too — an island that rearranges itself between
// visits feels broken. So nothing in the scenery uses Math.random.
// Instead every decorative field is generated once from a seed with
// a small, well-understood generator (mulberry32) and then reused.

/**
 * Create a seeded generator. The returned function yields floats in
 * [0, 1), like Math.random, but the sequence depends only on the
 * seed, so two runs with the same seed produce identical islands.
 */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [lo, hi) drawn from `rng`. */
export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

/** An integer in [lo, hi] inclusive, drawn from `rng`. */
export function intRange(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** Pick one element of `items` using `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/**
 * Stars: fixed positions with individual twinkle phases. They are
 * painted with an alpha that depends on the night factor, so at
 * dusk only the boldest few show and by full dark the sky is busy.
 */
export function makeStars(count = 190) {
  const rng = makeRng(0x9e3779b9);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: range(rng, 8, 1272),
      y: range(rng, 10, 400) * (0.35 + rng() * 0.65),
      radius: range(rng, 0.7, 2.1),
      phase: range(rng, 0, Math.PI * 2),
      boldness: rng(),
    });
  }
  return stars;
}

/**
 * Foam flecks that ride the swell. Each fleck knows its lane, its
 * offset along the shore and how brightly it catches the light.
 */
export function makeFoam(count = 130) {
  const rng = makeRng(0x85ebca6b);
  const flecks = [];
  for (let i = 0; i < count; i += 1) {
    flecks.push({
      x: range(rng, -40, 1320),
      lane: rng(),
      width: range(rng, 10, 46),
      speed: range(rng, 6, 20),
      phase: range(rng, 0, Math.PI * 2),
      alpha: range(rng, 0.12, 0.5),
    });
  }
  return flecks;
}

/**
 * Pebbles and cracks for the rocky foreground. Positions are stored
 * as fractions of the stage so the field survives any canvas size.
 */
export function makePebbles(count = 150) {
  const rng = makeRng(0xc2b2ae35);
  const pebbles = [];
  for (let i = 0; i < count; i += 1) {
    pebbles.push({
      x: range(rng, 0, 1280),
      y: range(rng, 566, 648),
      rx: range(rng, 3, 15),
      ry: range(rng, 1.6, 5),
      shade: rng(),
      tilt: range(rng, -0.4, 0.4),
    });
  }
  return pebbles;
}

/** Tufts of shore grass, each a little fan of blades. */
export function makeGrass(count = 64) {
  const rng = makeRng(0x27d4eb2f);
  const tufts = [];
  for (let i = 0; i < count; i += 1) {
    tufts.push({
      x: range(rng, 16, 1264),
      y: range(rng, 556, 640),
      blades: intRange(rng, 3, 7),
      height: range(rng, 9, 22),
      lean: range(rng, -0.35, 0.35),
      seed: Math.floor(range(rng, 1, 1e9)),
    });
  }
  return tufts;
}

/** Distant birds: a handful of slow arcs crossing the dusk. */
export function makeBirds(count = 9) {
  const rng = makeRng(0x165667b1);
  const birds = [];
  for (let i = 0; i < count; i += 1) {
    birds.push({
      x: range(rng, 0, 1280),
      y: range(rng, 70, 250),
      scale: range(rng, 0.6, 1.5),
      speed: range(rng, 7, 16),
      phase: range(rng, 0, Math.PI * 2),
    });
  }
  return birds;
}

/**
 * Cloud banks. Each cloud is a row of overlapping ellipses whose
 * sizes come from the seed, so the skyline of cloud is stable while
 * the whole bank drifts very slowly.
 */
export function makeClouds(count = 7) {
  const rng = makeRng(0xd3a2646c);
  const clouds = [];
  for (let i = 0; i < count; i += 1) {
    const puffs = [];
    const puffCount = intRange(rng, 4, 8);
    for (let p = 0; p < puffCount; p += 1) {
      puffs.push({
        dx: p * range(rng, 34, 58),
        dy: range(rng, -12, 12),
        rx: range(rng, 42, 92),
        ry: range(rng, 13, 26),
      });
    }
    clouds.push({
      x: range(rng, -160, 1180),
      y: range(rng, 46, 240),
      drift: range(rng, 1.5, 4.5),
      puffs,
      lit: rng(),
    });
  }
  return clouds;
}

/** All decorative fields, generated once and shared by painters. */
export const DECOR = Object.freeze({
  stars: makeStars(),
  foam: makeFoam(),
  pebbles: makePebbles(),
  grass: makeGrass(),
  birds: makeBirds(),
  clouds: makeClouds(),
});
