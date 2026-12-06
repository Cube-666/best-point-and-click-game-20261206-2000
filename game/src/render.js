// Drawing the interface over the island.
//
// The scene painters handle sky and rock; this module handles
// everything the player reads: the title card, the verb line that
// follows the pointer, the dialogue box with its typewriter text,
// the hint ribbon, the ending card, and the custom cursor. Text is
// set in a serif stack so the game feels like a storybook even
// though every letter is drawn by the canvas.

import { DIALOGUE, HUD, VIEW, clamp, paint } from './config.js';
import { ENDING_CARD, SPEAKERS } from './dialogue.js';
import { hotspotById, verbPhrase } from './hotspots.js';
import { drawInventory, itemById } from './inventory.js';
import { activeHint, talking } from './state.js';

const SERIF = 'Georgia, "Times New Roman", serif';

/** Word-wrap `text` to lines of at most `maxChars` characters. */
export function wrapText(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    if (current === '') {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== '') lines.push(current);
  return lines;
}

/** A rounded panel with a soft shadow, the base of every card. */
function panel(ctx, x, y, w, h, radius, fill, stroke) {
  ctx.save();
  ctx.shadowColor = 'rgba(4, 3, 12, 0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.restore();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.stroke();
  }
}

/**
 * The verb line: what a click will do, centred at the top of the
 * scene. It appears for hovered or Tab-focused hotspots and stays
 * out of the way otherwise.
 */
export function drawVerbLine(ctx, state) {
  if (state.mode !== 'play' || talking(state)) return;
  const id = state.hoverId
    ?? (state.focusIndex >= 0 ? focusedId(state) : null);
  if (!id) return;
  const hotspot = hotspotById(id);
  const selected = state.selected ? itemById(state.selected) : null;
  const phrase = verbPhrase(hotspot, selected);
  ctx.save();
  ctx.font = `600 21px ${SERIF}`;
  const width = ctx.measureText(phrase).width + HUD.verbPadX * 2;
  const x = VIEW.width / 2 - width / 2;
  panel(
    ctx, x, 16, width, 42, 21,
    'rgba(18, 14, 34, 0.78)',
    'rgba(233, 196, 106, 0.55)',
  );
  ctx.fillStyle = '#f4ead8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(phrase, VIEW.width / 2, 38);
  ctx.restore();
}

/** The Tab-focused hotspot id, resolved without a circular import. */
function focusedId(state) {
  const order = ['rowboat', 'barnaby', 'door', 'lamp'];
  const n = order.length;
  return order[((state.focusIndex % n) + n) % n];
}

/**
 * A dashed outline around the Tab-focused hotspot, so keyboard
 * players can see exactly what Enter will activate.
 */
export function drawFocusRing(ctx, state) {
  if (state.mode !== 'play' || state.focusIndex < 0 || talking(state)) return;
  const hotspot = hotspotById(focusedId(state));
  const r = hotspot.rect;
  ctx.save();
  ctx.strokeStyle = 'rgba(233, 196, 106, 0.95)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -state.time * 26;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 14);
  ctx.stroke();
  ctx.restore();
}

/**
 * The dialogue box: speaker name in brass, typewriter text in
 * paper white, and a small pulsing arrow when the line is complete
 * and waiting for a click. Narration is italic and unnamed.
 */
export function drawDialogue(ctx, state) {
  const d = state.dialogue;
  if (!d.active || !d.current) return;
  const { boxX, boxY, boxWidth, boxHeight, padX } = DIALOGUE;
  ctx.save();
  panel(
    ctx, boxX, boxY, boxWidth, boxHeight, 16,
    'rgba(16, 12, 32, 0.88)',
    'rgba(233, 196, 106, 0.5)',
  );
  const speaker = SPEAKERS[d.current.speaker] ?? '';
  if (speaker) {
    ctx.fillStyle = '#e9c46a';
    ctx.font = `700 15px ${SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(speaker, boxX + padX, DIALOGUE.nameY);
    // A short rule under the name.
    ctx.fillStyle = 'rgba(233, 196, 106, 0.45)';
    ctx.fillRect(boxX + padX, DIALOGUE.nameY + 7, 44, 2);
  }
  const revealed = d.current.text.slice(0, Math.floor(d.shown));
  const lines = wrapText(revealed, DIALOGUE.maxCharsPerLine);
  const isNarration = d.current.speaker === 'narrator';
  ctx.fillStyle = isNarration ? '#d8d2c2' : '#f7f1e2';
  ctx.font = `${isNarration ? 'italic ' : ''}20px ${SERIF}`;
  ctx.textAlign = 'left';
  lines.slice(0, 3).forEach((text, i) => {
    ctx.fillText(text, boxX + padX, DIALOGUE.textY + i * DIALOGUE.lineHeight);
  });
  // Continue arrow once the line has fully appeared.
  if (d.shown >= d.current.text.length) {
    const pulse = 0.55 + 0.45 * Math.sin(state.time * 4.4);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#e9c46a';
    const ax = boxX + boxWidth - 34;
    const ay = boxY + boxHeight - 24;
    ctx.beginPath();
    ctx.moveTo(ax - 8, ay - 6);
    ctx.lineTo(ax + 8, ay - 6);
    ctx.lineTo(ax, ay + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The hint ribbon, shown for a few seconds after H is pressed. */
export function drawHint(ctx, state) {
  const text = activeHint(state);
  if (!text || state.mode === 'title') return;
  ctx.save();
  ctx.font = `italic 17px ${SERIF}`;
  const width = Math.min(1120, ctx.measureText(text).width + 44);
  const x = VIEW.width / 2 - width / 2;
  const y = talking(state) ? 452 : 566;
  panel(ctx, x, y, width, 40, 20, 'rgba(18, 14, 34, 0.85)', 'rgba(160, 200, 230, 0.5)');
  ctx.fillStyle = '#dcebf7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, y + 21);
  ctx.restore();
}

/**
 * The title card over the dusk island: the name of the story, a
 * one-line promise, and how to begin. The island behind it is the
 * real scene, already alive, so the cover screenshot is honest.
 */
export function drawTitle(ctx, state) {
  if (state.mode !== 'title') return;
  ctx.save();
  // A gentle darkening so the lettering carries.
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  shade.addColorStop(0, 'rgba(10, 8, 26, 0.34)');
  shade.addColorStop(0.55, 'rgba(10, 8, 26, 0.08)');
  shade.addColorStop(1, 'rgba(10, 8, 26, 0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(4, 3, 14, 0.8)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#f7ecd4';
  ctx.font = `700 76px ${SERIF}`;
  ctx.fillText('The Last Light', VIEW.width / 2, 168);
  ctx.fillText('of Gull Rock', VIEW.width / 2, 250);
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#e9c46a';
  ctx.font = `italic 24px ${SERIF}`;
  ctx.fillText(
    'A tiny point-and-click story about a lamp, a key, and a gull who remembers everything.',
    VIEW.width / 2,
    306,
  );
  ctx.shadowBlur = 0;

  // The begin button, breathing softly.
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.6);
  const bw = 340;
  const bh = 58;
  const bx = VIEW.width / 2 - bw / 2;
  const by = 428;
  panel(
    ctx, bx, by, bw, bh, 29,
    `rgba(24, 18, 44, ${0.82 + pulse * 0.1})`,
    `rgba(233, 196, 106, ${0.65 + pulse * 0.35})`,
  );
  ctx.fillStyle = '#f7ecd4';
  ctx.font = `600 23px ${SERIF}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('Begin at dusk', VIEW.width / 2, by + bh / 2 + 1);

  ctx.fillStyle = 'rgba(244, 234, 216, 0.82)';
  ctx.font = `16px ${SERIF}`;
  ctx.fillText(
    'Click to explore · click an item, then a place, to use it · H for a hint',
    VIEW.width / 2,
    526,
  );
  ctx.restore();
}

/**
 * The ending card, floating over the turning beam. It waits a
 * moment before accepting the click that restarts, so the last
 * line of dialogue can never be skipped by accident.
 */
export function drawEnding(ctx, state) {
  if (state.mode !== 'ending' || talking(state)) return;
  ctx.save();
  const w = 620;
  const h = 278;
  const x = VIEW.width / 2 - w / 2;
  const y = 184;
  panel(ctx, x, y, w, h, 20, 'rgba(12, 10, 30, 0.82)', 'rgba(233, 196, 106, 0.6)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e9c46a';
  ctx.font = `700 27px ${SERIF}`;
  ctx.fillText(ENDING_CARD.title, VIEW.width / 2, y + 58);
  ctx.fillStyle = '#f4ead8';
  ctx.font = `20px ${SERIF}`;
  ENDING_CARD.lines.forEach((text, i) => {
    ctx.fillText(text, VIEW.width / 2, y + 108 + i * 32);
  });
  const ready = state.time - state.endingAt > 1.4;
  const pulse = ready ? 0.6 + 0.4 * Math.sin(state.time * 3.4) : 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#dcebf7';
  ctx.font = `italic 17px ${SERIF}`;
  ctx.fillText(ENDING_CARD.prompt, VIEW.width / 2, y + h - 30);
  ctx.restore();
  ctx.restore();
}

/**
 * The custom cursor: a small brass ring that opens over hotspots
 * and carries the selected item's initial, so the hand always
 * knows what it is holding. The system cursor is hidden by CSS.
 */
export function drawCursor(ctx, state) {
  const { x, y, inside } = state.pointer;
  if (!inside) return;
  const overHotspot = state.hoverId !== null && state.mode === 'play';
  const radius = overHotspot ? 13 : 9;
  ctx.save();
  ctx.strokeStyle = overHotspot ? '#e9c46a' : 'rgba(244, 234, 216, 0.9)';
  ctx.lineWidth = 2.2;
  ctx.shadowColor = 'rgba(4, 3, 12, 0.7)';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = overHotspot ? '#e9c46a' : 'rgba(244, 234, 216, 0.95)';
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (overHotspot) {
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * (radius + 2), y + Math.sin(angle) * (radius + 2));
      ctx.lineTo(x + Math.cos(angle) * (radius + 7), y + Math.sin(angle) * (radius + 7));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A small mute indicator in the corner, only while muted. */
export function drawMuteBadge(ctx, state) {
  if (!state.muted) return;
  ctx.save();
  panel(ctx, VIEW.width - 118, 14, 104, 34, 17, 'rgba(18, 14, 34, 0.8)', 'rgba(244,234,216,0.35)');
  ctx.fillStyle = '#f4ead8';
  ctx.font = `600 14px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Muted · M', VIEW.width - 66, 32);
  ctx.restore();
}

/**
 * Compose one frame's interface layer. Order matters: focus ring
 * under dialogue, inventory under cursor, title and ending last.
 */
export function drawInterface(ctx, state) {
  drawFocusRing(ctx, state);
  drawVerbLine(ctx, state);
  drawHint(ctx, state);
  drawDialogue(ctx, state);
  if (state.mode !== 'title') drawInventory(ctx, state);
  drawTitle(ctx, state);
  drawEnding(ctx, state);
  drawMuteBadge(ctx, state);
  drawCursor(ctx, state);
}

/** Clamp helper re-exported for the input module's coordinates. */
export function clampToView(x, y) {
  return {
    x: clamp(x, 0, VIEW.width),
    y: clamp(y, 0, VIEW.height),
  };
}

/** The ink colour at the current night factor, for page chrome. */
export function inkAt(night) {
  return paint('ink', night);
}
