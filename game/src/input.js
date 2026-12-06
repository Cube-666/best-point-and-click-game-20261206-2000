// Pointer and keyboard, translated into game intentions.
//
// The canvas is a fixed 1280x720 stage that CSS scales to fit the
// window, so every pointer event is mapped back into stage
// coordinates before anyone acts on it. This module only reports
// intentions — hover, click, key — through callbacks; what those
// intentions mean belongs to the interaction logic in main.js.

import { VIEW } from './config.js';
import { hotspotAt } from './hotspots.js';
import { itemAt } from './inventory.js';

/**
 * Map a pointer event to stage coordinates. The canvas element's
 * on-screen rectangle is measured fresh each time, so window
 * resizes and device-pixel scaling never skew the result.
 */
export function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

/**
 * Wire pointer events on the canvas. `handlers` receives:
 *   onMove(point, hotspotId, itemId)
 *   onClick(point, hotspotId, itemId)
 *   onLeave()
 * Touch is treated as a click at the touched point, with hover
 * reported first so the verb line can flash its meaning.
 */
export function bindPointer(canvas, state, handlers) {
  function describe(event) {
    const point = stagePoint(canvas, event);
    const hotspot = hotspotAt(point.x, point.y);
    return {
      point,
      hotspotId: hotspot ? hotspot.id : null,
      itemId: itemAt(state, point.x, point.y),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const { point, hotspotId, itemId } = describe(event);
    handlers.onMove(point, hotspotId, itemId);
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.focus();
    const { point, hotspotId, itemId } = describe(event);
    handlers.onMove(point, hotspotId, itemId);
    handlers.onClick(point, hotspotId, itemId);
  });

  canvas.addEventListener('pointerleave', () => {
    handlers.onLeave();
  });

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });
}

/**
 * Wire the keyboard. Recognised intentions:
 *   Tab / Shift+Tab  cycle hotspot focus
 *   Enter / Space    activate the focused hotspot (or advance talk)
 *   1, 2             select the first / second carried item
 *   H                hint        M  mute        R  restart
 *   Escape           put away the selected item
 * Everything else is ignored, and Tab never leaves the game.
 */
export function bindKeyboard(canvas, handlers) {
  canvas.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'Tab') {
      event.preventDefault();
      handlers.onTab(event.shiftKey ? -1 : 1);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      handlers.onActivate();
    } else if (key === '1' || key === '2') {
      handlers.onSelectSlot(Number(key) - 1);
    } else if (key === 'h' || key === 'H') {
      handlers.onHint();
    } else if (key === 'm' || key === 'M') {
      handlers.onMute();
    } else if (key === 'r' || key === 'R') {
      handlers.onRestart();
    } else if (key === 'Escape') {
      handlers.onEscape();
    }
  });
}

/**
 * Keep the canvas backing store crisp on high-density displays
 * while the stage stays logically 1280x720. The render loop sets
 * the transform from this scale each frame.
 */
export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  return dpr;
}
