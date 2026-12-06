// Mira's pockets: two items, drawn by hand, in a strip below.
//
// The brass key and the oil can are the whole inventory, and the
// strip says so plainly. Items are painted with the same canvas
// shapes as the scenery — a key with teeth, a can with a spout —
// so nothing in the game depends on an image file.

import { INVENTORY, paint } from './config.js';

/** The two carryable things in the game. */
export const ITEMS = Object.freeze({
  'brass-key': Object.freeze({
    id: 'brass-key',
    name: 'brass key',
    blurb: 'Warm from the sun, smelling faintly of sandwich.',
  }),
  'oil-can': Object.freeze({
    id: 'oil-can',
    name: 'oil can',
    blurb: 'Full, heavy, and exactly what a thirsty lamp wants.',
  }),
});

/** Look an item up by id; throws on a typo, which is a bug. */
export function itemById(id) {
  const item = ITEMS[id];
  if (!item) throw new Error(`unknown item: ${id}`);
  return item;
}

/** The rectangle of the inventory slot at `index`. */
export function slotRect(index) {
  return {
    x: INVENTORY.firstSlotX + index * (INVENTORY.slotSize + INVENTORY.slotGap),
    y: INVENTORY.slotY,
    w: INVENTORY.slotSize,
    h: INVENTORY.slotSize,
  };
}

/**
 * Which carried item sits under a point, if any. Returns the item
 * id, or null when the point is on empty strip.
 */
export function itemAt(state, x, y) {
  for (let i = 0; i < state.inventory.length; i += 1) {
    const r = slotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return state.inventory[i];
    }
  }
  return null;
}

/** Paint the brass key centred on (cx, cy), about `size` wide. */
export function drawKey(ctx, cx, cy, size, night) {
  const brass = paint('brass', night);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.5);
  ctx.strokeStyle = brass;
  ctx.fillStyle = brass;
  ctx.lineWidth = Math.max(3, size * 0.09);
  // Bow: the ring your fingers hold.
  ctx.beginPath();
  ctx.arc(-size * 0.3, 0, size * 0.2, 0, Math.PI * 2);
  ctx.stroke();
  // Shank.
  ctx.beginPath();
  ctx.moveTo(-size * 0.12, 0);
  ctx.lineTo(size * 0.42, 0);
  ctx.stroke();
  // Teeth.
  ctx.fillRect(size * 0.24, 0, size * 0.09, size * 0.2);
  ctx.fillRect(size * 0.38, 0, size * 0.09, size * 0.27);
  // A glint along the shank.
  ctx.strokeStyle = 'rgba(255, 244, 200, 0.85)';
  ctx.lineWidth = Math.max(1.4, size * 0.035);
  ctx.beginPath();
  ctx.moveTo(-size * 0.05, -size * 0.045);
  ctx.lineTo(size * 0.38, -size * 0.045);
  ctx.stroke();
  ctx.restore();
}

/** Paint the oil can centred on (cx, cy), about `size` tall. */
export function drawOilCan(ctx, cx, cy, size, night) {
  const body = paint('towerStripeB', night);
  const dark = paint('woodDark', night);
  ctx.save();
  ctx.translate(cx, cy);
  // Body: a stout rounded can.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(-size * 0.3, -size * 0.28, size * 0.6, size * 0.62, size * 0.1);
  ctx.fill();
  // Shoulder and neck.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, -size * 0.28);
  ctx.lineTo(-size * 0.1, -size * 0.44);
  ctx.lineTo(size * 0.12, -size * 0.44);
  ctx.lineTo(size * 0.3, -size * 0.28);
  ctx.closePath();
  ctx.fill();
  // Spout, angled like it means business.
  ctx.strokeStyle = paint('brass', night);
  ctx.lineWidth = Math.max(3, size * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.08, -size * 0.42);
  ctx.lineTo(size * 0.42, -size * 0.58);
  ctx.stroke();
  // Handle.
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(2.6, size * 0.07);
  ctx.beginPath();
  ctx.arc(-size * 0.32, -size * 0.02, size * 0.17, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Label stripe and a drip of oil.
  ctx.fillStyle = paint('paper', night);
  ctx.fillRect(-size * 0.3, -size * 0.02, size * 0.6, size * 0.16);
  ctx.fillStyle = paint('brass', night);
  ctx.beginPath();
  ctx.arc(size * 0.44, -size * 0.5, size * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Paint whichever item `id` names, centred at (cx, cy). */
export function drawItem(ctx, id, cx, cy, size, night) {
  if (id === 'brass-key') drawKey(ctx, cx, cy, size, night);
  else if (id === 'oil-can') drawOilCan(ctx, cx, cy + size * 0.08, size, night);
}

/**
 * The inventory strip: a dark band, a label, and one slot per
 * carried item. The selected slot glows and lifts its item a
 * little, and the strip explains the selection in words so the
 * state is never carried by colour alone.
 */
export function drawInventory(ctx, state) {
  const night = state.night;
  ctx.save();
  ctx.fillStyle = paint('ink', night);
  ctx.fillRect(0, INVENTORY.stripTop, 1280, INVENTORY.stripHeight);
  ctx.fillStyle = 'rgba(244, 234, 216, 0.16)';
  ctx.fillRect(0, INVENTORY.stripTop, 1280, 2);

  ctx.fillStyle = 'rgba(244, 234, 216, 0.72)';
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('POCKETS', 24, INVENTORY.stripTop + INVENTORY.stripHeight / 2);

  if (state.inventory.length === 0) {
    ctx.fillStyle = 'rgba(244, 234, 216, 0.45)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText(
      'empty, for now — click the island to explore',
      INVENTORY.firstSlotX + 6,
      INVENTORY.stripTop + INVENTORY.stripHeight / 2,
    );
  }

  state.inventory.forEach((id, index) => {
    const r = slotRect(index);
    const selected = state.selected === id;
    ctx.fillStyle = selected
      ? 'rgba(233, 196, 106, 0.28)'
      : 'rgba(244, 234, 216, 0.08)';
    ctx.strokeStyle = selected
      ? 'rgba(233, 196, 106, 0.95)'
      : 'rgba(244, 234, 216, 0.28)';
    ctx.lineWidth = selected ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.stroke();
    const lift = selected ? -3 : 0;
    drawItem(ctx, id, r.x + r.w / 2, r.y + r.h / 2 + lift, 40, night);
    // Number-key reminder in the corner of the slot.
    ctx.fillStyle = 'rgba(244, 234, 216, 0.55)';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText(String(index + 1), r.x + 7, r.y + 11);
  });

  // Words for the current selection, or a nudge when hands are free.
  const labelY = INVENTORY.stripTop + INVENTORY.stripHeight / 2;
  if (state.selected) {
    const item = itemById(state.selected);
    ctx.fillStyle = '#e9c46a';
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(`Holding: ${item.name}`, INVENTORY.labelX, labelY - 10);
    ctx.fillStyle = 'rgba(244, 234, 216, 0.66)';
    ctx.font = 'italic 13.5px Georgia, serif';
    ctx.fillText(item.blurb, INVENTORY.labelX, labelY + 13);
  } else if (state.inventory.length > 0) {
    ctx.fillStyle = 'rgba(244, 234, 216, 0.55)';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText(
      'Click an item to hold it, then click where to use it.',
      INVENTORY.labelX,
      labelY,
    );
  }

  // Controls reminder, right-aligned, quiet but always there.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244, 234, 216, 0.5)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(
    'H hint · M mute · R restart · Tab + Enter',
    1252,
    labelY,
  );
  ctx.restore();
}
