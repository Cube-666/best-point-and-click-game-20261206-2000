// The four things on Gull Rock that answer a click.
//
// Each hotspot is a rectangle over the painted scenery, the verb
// the HUD shows for it, and the spot Mira walks to before she acts.
// Rectangles are generous — this is a story about a lamp, not a
// pixel hunt — and they are tested in a deliberate order so the
// lamp, high on the tower, wins over the tower door below it.

/**
 * Hotspot definitions. `verb` is what the HUD promises; `label`
 * names the thing; `walkX` is where Mira stands to use it, and
 * `face` is the way she looks when she gets there.
 */
export const HOTSPOTS = Object.freeze([
  Object.freeze({
    id: 'lamp',
    label: 'the lamp',
    verb: 'Light',
    rect: Object.freeze({ x: 838, y: 96, w: 150, h: 140 }),
    walkX: 913,
    face: 1,
  }),
  Object.freeze({
    id: 'door',
    label: 'the lighthouse door',
    verb: 'Open',
    rect: Object.freeze({ x: 852, y: 438, w: 126, h: 190 }),
    walkX: 905,
    face: 1,
  }),
  Object.freeze({
    id: 'barnaby',
    label: 'Barnaby the gull',
    verb: 'Talk to',
    rect: Object.freeze({ x: 408, y: 330, w: 118, h: 210 }),
    walkX: 455,
    face: 1,
  }),
  Object.freeze({
    id: 'rowboat',
    label: 'the rowboat',
    verb: 'Search',
    rect: Object.freeze({ x: 66, y: 452, w: 292, h: 160 }),
    walkX: 330,
    face: -1,
  }),
]);

/** Look a hotspot up by id; throws on a typo, which is a bug. */
export function hotspotById(id) {
  const found = HOTSPOTS.find((h) => h.id === id);
  if (!found) throw new Error(`unknown hotspot: ${id}`);
  return found;
}

/** True when the point lies inside the hotspot's rectangle. */
export function contains(hotspot, x, y) {
  const r = hotspot.rect;
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/**
 * The hotspot under a point, or null for open scenery. The array
 * order is the priority order: lamp before door, so the top of the
 * tower never steals clicks meant for its base, and vice versa.
 */
export function hotspotAt(x, y) {
  for (const hotspot of HOTSPOTS) {
    if (contains(hotspot, x, y)) return hotspot;
  }
  return null;
}

/**
 * The verb phrase for the HUD. When Mira holds an item, the phrase
 * becomes an instruction — "Use brass key on the lighthouse door" —
 * so the player always knows what a click will attempt.
 */
export function verbPhrase(hotspot, selectedItem) {
  if (!hotspot) return '';
  if (selectedItem) {
    return `Use ${selectedItem.name} on ${hotspot.label}`;
  }
  return `${hotspot.verb} ${hotspot.label}`;
}

/**
 * Keyboard order for Tab cycling: left to right across the island,
 * the way a player's eye travels — boat, gull, door, lamp.
 */
export const TAB_ORDER = Object.freeze(['rowboat', 'barnaby', 'door', 'lamp']);

/** The hotspot at a Tab index, wrapping safely. */
export function tabHotspot(index) {
  const n = TAB_ORDER.length;
  const wrapped = ((index % n) + n) % n;
  return hotspotById(TAB_ORDER[wrapped]);
}
