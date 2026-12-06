// Painting Gull Rock: sky, sea, rock, boat and tower.
//
// Every pixel of scenery is drawn with canvas paths at run time —
// there are no image files in the game. The painters take the
// state's clock and night factor, so the same code produces the
// amber dusk the game opens with and the blue night it ends in,
// and a frozen clock produces a frozen, reproducible frame for
// the staged screenshots.

import { SCENE, VIEW, clamp, lerp, paint, smooth } from './config.js';
import { DECOR } from './random.js';

/** Geometry of the lighthouse, shared with the lamp glow. */
export const TOWER = Object.freeze({
  cx: 913,
  baseY: 628,
  topY: 196,
  baseHalf: 86,
  topHalf: 56,
  lampY: 152,
  lampHalf: 46,
  doorX: 913,
  doorTop: 486,
  doorBottom: 628,
  doorHalf: 31,
});

/** Geometry of the rowboat, beached on the left of the island. */
export const BOAT = Object.freeze({
  cx: 205,
  cy: 566,
  halfWidth: 128,
  depth: 52,
});

/** Where Barnaby's post stands. */
export const POST = Object.freeze({ x: 467, topY: 402, bottomY: 622 });

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The sky: a three-stop gradient from zenith to afterglow. */
export function paintSky(ctx, night) {
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE.horizonY + 40);
  grad.addColorStop(0, paint('skyTop', night));
  grad.addColorStop(0.55, paint('skyMid', night));
  grad.addColorStop(1, paint('skyLow', night));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** Stars that strengthen as night falls, each twinkling on phase. */
export function paintStars(ctx, state) {
  const { night, time } = state;
  if (night < 0.04 && state.mode === 'play') {
    // A few bold stars are already out at dusk.
  }
  for (const star of DECOR.stars) {
    const visibility = clamp(night * 1.25 + star.boldness * 0.22 - 0.12, 0, 1);
    if (visibility <= 0) continue;
    const twinkle = 0.72 + 0.28 * Math.sin(time * 2.1 + star.phase);
    ctx.fillStyle = `rgba(240, 244, 255, ${(visibility * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The low sun and its halo, sinking as night takes over. */
export function paintSun(ctx, night) {
  const x = 318;
  const y = lerp(392, 470, smooth(night));
  const alpha = 1 - smooth(night);
  if (alpha <= 0.01) return;
  const halo = ctx.createRadialGradient(x, y, 8, x, y, 210);
  halo.addColorStop(0, `rgba(255, 205, 140, ${(0.55 * alpha).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(255, 160, 90, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 220, y - 220, 440, 440);
  ellipse(ctx, x, y, 46, 46, paint('sun', night));
  ellipse(ctx, x, y, 38, 38, 'rgba(255, 236, 196, 0.9)');
}

/** A small moon that inherits the sky once the sun has gone. */
export function paintMoon(ctx, night) {
  const alpha = smooth((night - 0.35) / 0.65);
  if (alpha <= 0.01) return;
  const x = 1128;
  const y = lerp(150, 104, alpha);
  const halo = ctx.createRadialGradient(x, y, 6, x, y, 120);
  halo.addColorStop(0, `rgba(210, 224, 255, ${(0.35 * alpha).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(210, 224, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 130, y - 130, 260, 260);
  ctx.save();
  ctx.globalAlpha = alpha;
  ellipse(ctx, x, y, 30, 30, '#e8ecf6');
  ellipse(ctx, x - 12, y - 7, 26, 26, paint('skyTop', 1));
  ctx.restore();
}

/** Drifting cloud banks, lit from below while the sun lasts. */
export function paintClouds(ctx, state) {
  const { night, time } = state;
  for (const cloud of DECOR.clouds) {
    const drift = ((cloud.x + time * cloud.drift) % 1560) - 180;
    for (const puff of cloud.puffs) {
      ellipse(
        ctx,
        drift + puff.dx,
        cloud.y + puff.dy,
        puff.rx,
        puff.ry,
        paint('cloudDark', night),
      );
    }
    // A lit under-edge, fading with the day.
    const litAlpha = (1 - night) * (0.25 + cloud.lit * 0.4);
    if (litAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = litAlpha;
      for (const puff of cloud.puffs) {
        ellipse(
          ctx,
          drift + puff.dx,
          cloud.y + puff.dy + puff.ry * 0.55,
          puff.rx * 0.82,
          puff.ry * 0.5,
          paint('cloudLit', night),
        );
      }
      ctx.restore();
    }
  }
}

/** Distant birds: two curved strokes each, crossing slowly. */
export function paintBirds(ctx, state) {
  const { night, time } = state;
  ctx.save();
  ctx.strokeStyle = paint('ink', night);
  ctx.globalAlpha = 0.55 - night * 0.3;
  ctx.lineCap = 'round';
  for (const bird of DECOR.birds) {
    const x = ((bird.x + time * bird.speed) % 1420) - 70;
    const y = bird.y + Math.sin(time * 0.7 + bird.phase) * 7;
    const flap = Math.sin(time * 5 + bird.phase) * 5 * bird.scale;
    const s = bird.scale;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y + flap);
    ctx.quadraticCurveTo(x - 5 * s, y - 5 * s, x, y);
    ctx.quadraticCurveTo(x + 5 * s, y - 5 * s, x + 13 * s, y + flap);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The sea: layered swell bands with foam flecks riding them, and a
 * glitter path under the sun that becomes a moon path at night.
 */
export function paintSea(ctx, state) {
  const { night, time } = state;
  const grad = ctx.createLinearGradient(0, SCENE.horizonY, 0, SCENE.shoreY + 60);
  grad.addColorStop(0, paint('seaFar', night));
  grad.addColorStop(1, paint('seaNear', night));
  ctx.fillStyle = grad;
  ctx.fillRect(0, SCENE.horizonY, VIEW.width, SCENE.shoreY + 80 - SCENE.horizonY);

  // Glitter path beneath the sun (or moon).
  const glitterX = lerp(318, 1128, smooth(night));
  ctx.save();
  for (let i = 0; i < 42; i += 1) {
    const t = i / 42;
    const y = SCENE.horizonY + 6 + t * 118;
    const spread = 26 + t * 130;
    const wobble = Math.sin(time * 1.7 + i * 2.39) * spread * 0.32;
    const w = (10 + t * 52) * (0.55 + 0.45 * Math.sin(time * 2.3 + i * 1.71));
    ctx.fillStyle = night > 0.6
      ? `rgba(205, 222, 250, ${(0.16 + t * 0.2).toFixed(3)})`
      : `rgba(255, 196, 130, ${(0.2 + t * 0.26).toFixed(3)})`;
    ctx.fillRect(glitterX + wobble - w / 2, y, w, 2.6);
  }
  ctx.restore();

  // Swell bands.
  for (let band = 0; band < 6; band += 1) {
    const yBase = SCENE.horizonY + 18 + band * 21;
    ctx.strokeStyle = `rgba(207, 227, 238, ${(0.1 + band * 0.035).toFixed(3)})`;
    ctx.lineWidth = 1.6 + band * 0.35;
    ctx.beginPath();
    for (let x = -20; x <= VIEW.width + 20; x += 26) {
      const y = yBase + Math.sin(x * 0.012 + time * (0.7 + band * 0.09) + band * 1.7) * 3.4;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Foam flecks drifting shoreward.
  ctx.fillStyle = paint('foam', night);
  for (const fleck of DECOR.foam) {
    const y = SCENE.horizonY + 14 + fleck.lane * 122;
    const x = ((fleck.x + time * fleck.speed) % 1380) - 50;
    const bob = Math.sin(time * 1.4 + fleck.phase) * 2.2;
    ctx.save();
    ctx.globalAlpha = fleck.alpha * (0.55 + fleck.lane * 0.45);
    ctx.beginPath();
    ctx.ellipse(x, y + bob, fleck.width / 2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Two far headlands, so Gull Rock sits in a world, not a void. */
export function paintHeadlands(ctx, night) {
  ctx.fillStyle = paint('rockMid', night);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(-30, SCENE.horizonY + 4);
  ctx.lineTo(120, SCENE.horizonY - 46);
  ctx.lineTo(300, SCENE.horizonY - 18);
  ctx.lineTo(430, SCENE.horizonY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1010, SCENE.horizonY + 4);
  ctx.lineTo(1140, SCENE.horizonY - 34);
  ctx.lineTo(1310, SCENE.horizonY - 8);
  ctx.lineTo(1310, SCENE.horizonY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The island itself: a rocky shelf across the foreground with a
 * lit rim where the last sun catches it, pebbles, and grass.
 */
export function paintIsland(ctx, state) {
  const { night } = state;
  // Main shelf.
  const grad = ctx.createLinearGradient(0, 520, 0, 660);
  grad.addColorStop(0, paint('groundLit', night));
  grad.addColorStop(0.24, paint('ground', night));
  grad.addColorStop(1, paint('rockDark', night));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-20, 600);
  ctx.quadraticCurveTo(140, 540, 360, 552);
  ctx.quadraticCurveTo(600, 530, 820, 548);
  ctx.quadraticCurveTo(1060, 536, 1300, 576);
  ctx.lineTo(1300, 724);
  ctx.lineTo(-20, 724);
  ctx.closePath();
  ctx.fill();

  // Rocky teeth along the waterline.
  ctx.fillStyle = paint('rockMid', night);
  const teeth = [
    [30, 592, 90, 44], [150, 578, 120, 52], [330, 586, 96, 40],
    [520, 574, 130, 48], [700, 584, 104, 42], [1040, 580, 126, 50],
    [1180, 592, 110, 44],
  ];
  for (const [x, y, w, h] of teeth) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w * 0.3, y);
    ctx.lineTo(x + w * 0.68, y + h * 0.22);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Sunlit (later moonlit) rim on the shelf edge.
  ctx.strokeStyle = night > 0.55
    ? 'rgba(190, 205, 240, 0.4)'
    : 'rgba(255, 196, 140, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-20, 600);
  ctx.quadraticCurveTo(140, 540, 360, 552);
  ctx.quadraticCurveTo(600, 530, 820, 548);
  ctx.quadraticCurveTo(1060, 536, 1300, 576);
  ctx.stroke();

  // Pebbles.
  for (const pebble of DECOR.pebbles) {
    ctx.save();
    ctx.translate(pebble.x, pebble.y);
    ctx.rotate(pebble.tilt);
    ellipse(
      ctx, 0, 0, pebble.rx, pebble.ry,
      pebble.shade > 0.5 ? paint('rockLit', night) : paint('rockMid', night),
    );
    ctx.restore();
  }

  // Grass tufts, swaying a little in the sea breeze.
  ctx.strokeStyle = paint('grass', night);
  ctx.lineCap = 'round';
  for (const tuft of DECOR.grass) {
    const sway = Math.sin(state.time * 1.6 + tuft.x * 0.05) * 2.4;
    for (let b = 0; b < tuft.blades; b += 1) {
      const spread = (b - (tuft.blades - 1) / 2) * 3.4;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(tuft.x + spread * 0.4, tuft.y);
      ctx.quadraticCurveTo(
        tuft.x + spread + tuft.lean * 8,
        tuft.y - tuft.height * 0.6,
        tuft.x + spread * 1.7 + sway + tuft.lean * 14,
        tuft.y - tuft.height,
      );
      ctx.stroke();
    }
  }
}

/**
 * The rowboat, beached and slightly smug about it. When the key is
 * still inside, a small brass glint winks from the thwart — a fair
 * clue for anyone watching the scenery.
 */
export function paintBoat(ctx, state) {
  const { night, time } = state;
  const { cx, cy, halfWidth, depth } = BOAT;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.035);
  // Shadow.
  ellipse(ctx, 6, depth + 16, halfWidth * 0.95, 13, 'rgba(8, 6, 18, 0.4)');
  // Hull.
  const hull = ctx.createLinearGradient(0, -18, 0, depth + 14);
  hull.addColorStop(0, paint('wood', night));
  hull.addColorStop(1, paint('woodDark', night));
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-halfWidth, -16);
  ctx.quadraticCurveTo(-halfWidth * 0.72, depth + 12, 0, depth + 14);
  ctx.quadraticCurveTo(halfWidth * 0.72, depth + 12, halfWidth, -16);
  ctx.quadraticCurveTo(0, 6, -halfWidth, -16);
  ctx.closePath();
  ctx.fill();
  // Plank lines.
  ctx.strokeStyle = 'rgba(20, 12, 8, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    const y = -6 + i * 15;
    ctx.beginPath();
    ctx.moveTo(-halfWidth + i * 13, y - 8);
    ctx.quadraticCurveTo(0, y + 10, halfWidth - i * 13, y - 8);
    ctx.stroke();
  }
  // Interior and thwarts.
  ctx.fillStyle = paint('woodDark', night);
  ctx.beginPath();
  ctx.ellipse(0, -13, halfWidth - 12, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = paint('wood', night);
  ctx.fillRect(-halfWidth + 34, -20, 52, 9);
  ctx.fillRect(halfWidth - 92, -20, 52, 9);
  ctx.fillRect(-26, -22, 52, 9);
  // A coiled rope.
  ctx.strokeStyle = paint('brass', night);
  ctx.lineWidth = 3.4;
  for (let r = 13; r >= 5; r -= 4) {
    ctx.beginPath();
    ctx.ellipse(-halfWidth + 58, -8, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The heroic sock, draped over the gunwale.
  ctx.fillStyle = paint('paper', night);
  ctx.beginPath();
  ctx.moveTo(58, -22);
  ctx.lineTo(74, -22);
  ctx.lineTo(74, 2);
  ctx.quadraticCurveTo(88, 8, 84, 20);
  ctx.quadraticCurveTo(80, 30, 66, 26);
  ctx.lineTo(58, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = paint('towerStripeB', night);
  ctx.fillRect(58, -22, 16, 6);
  // Brass glint while the key waits inside.
  if (!state.flags.hasKey && !state.flags.doorOpen) {
    const wink = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.4));
    ctx.save();
    ctx.globalAlpha = wink;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 2.2;
    const gx = -6;
    const gy = -26;
    ctx.beginPath();
    ctx.moveTo(gx - 9, gy);
    ctx.lineTo(gx + 9, gy);
    ctx.moveTo(gx, gy - 9);
    ctx.lineTo(gx, gy + 9);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Barnaby's post: weathered wood, a crossbar, and rope. */
export function paintPost(ctx, night) {
  const { x, topY, bottomY } = POST;
  ctx.save();
  ellipse(ctx, x + 4, bottomY + 8, 34, 8, 'rgba(8, 6, 18, 0.4)');
  ctx.fillStyle = paint('wood', night);
  ctx.fillRect(x - 7, topY, 14, bottomY - topY);
  ctx.fillStyle = paint('woodDark', night);
  ctx.fillRect(x - 7, topY, 5, bottomY - topY);
  ctx.fillStyle = paint('wood', night);
  ctx.fillRect(x - 34, topY + 26, 68, 9);
  // Rope wraps.
  ctx.strokeStyle = paint('brass', night);
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 9, topY + 52 + i * 9);
    ctx.lineTo(x + 9, topY + 58 + i * 9);
    ctx.stroke();
  }
  // A small sign, long past reading.
  ctx.fillStyle = paint('paper', night);
  ctx.save();
  ctx.translate(x + 2, topY + 96);
  ctx.rotate(0.06);
  ctx.fillRect(-33, -13, 66, 26);
  ctx.fillStyle = paint('ink', night);
  ctx.font = '700 10.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GULL ROCK', 0, 1);
  ctx.restore();
  ctx.restore();
}

/**
 * The lighthouse: striped, tapered, with a gallery, a lamp room
 * and a door that visibly opens. The lamp glass stays dull until
 * the oil arrives; after that it is the brightest thing on screen.
 */
export function paintTower(ctx, state) {
  const { night } = state;
  const t = TOWER;
  ctx.save();
  ellipse(ctx, t.cx + 8, t.baseY + 10, 118, 15, 'rgba(8, 6, 18, 0.45)');

  // Tower body with horizontal stripes, clipped to the taper.
  ctx.beginPath();
  ctx.moveTo(t.cx - t.baseHalf, t.baseY);
  ctx.lineTo(t.cx - t.topHalf, t.topY);
  ctx.lineTo(t.cx + t.topHalf, t.topY);
  ctx.lineTo(t.cx + t.baseHalf, t.baseY);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  const stripeH = (t.baseY - t.topY) / 6;
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = paint(i % 2 === 0 ? 'towerStripeA' : 'towerStripeB', night);
    ctx.fillRect(t.cx - t.baseHalf - 4, t.topY + i * stripeH, t.baseHalf * 2 + 8, stripeH + 1);
  }
  // Cylindrical shading: dark edges, lit middle-left.
  const shade = ctx.createLinearGradient(t.cx - t.baseHalf, 0, t.cx + t.baseHalf, 0);
  shade.addColorStop(0, 'rgba(10, 8, 24, 0.42)');
  shade.addColorStop(0.34, 'rgba(255, 240, 220, 0.13)');
  shade.addColorStop(0.72, 'rgba(10, 8, 24, 0.1)');
  shade.addColorStop(1, 'rgba(10, 8, 24, 0.5)');
  ctx.fillStyle = shade;
  ctx.fillRect(t.cx - t.baseHalf - 4, t.topY, t.baseHalf * 2 + 8, t.baseY - t.topY);
  ctx.restore();

  // Small windows up the stair.
  for (const wy of [300, 392]) {
    const half = lerp(t.topHalf, t.baseHalf, (wy - t.topY) / (t.baseY - t.topY));
    const wx = t.cx - half * 0.34;
    ctx.fillStyle = paint('ink', night);
    ctx.beginPath();
    ctx.roundRect(wx - 10, wy - 15, 20, 30, 9);
    ctx.fill();
    ctx.fillStyle = state.flags.lampLit
      ? 'rgba(255, 226, 150, 0.95)'
      : 'rgba(180, 200, 225, 0.4)';
    ctx.beginPath();
    ctx.roundRect(wx - 6.5, wy - 11.5, 13, 23, 6);
    ctx.fill();
  }

  paintDoor(ctx, state);

  // Gallery deck and railing.
  ctx.fillStyle = paint('towerRoof', night);
  ctx.fillRect(t.cx - 74, t.topY - 12, 148, 13);
  ctx.strokeStyle = paint('ink', night);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(t.cx - 72, t.topY - 40);
  ctx.lineTo(t.cx + 72, t.topY - 40);
  ctx.stroke();
  ctx.lineWidth = 2.2;
  for (let x = -72; x <= 72; x += 16) {
    ctx.beginPath();
    ctx.moveTo(t.cx + x, t.topY - 40);
    ctx.lineTo(t.cx + x, t.topY - 12);
    ctx.stroke();
  }

  // Lamp room: glass, mullions, lens and roof.
  const lampTop = t.lampY - 44;
  const lampBottom = t.topY - 12;
  ctx.fillStyle = state.flags.lampLit
    ? paint('lampGlass', night)
    : 'rgba(96, 110, 140, 0.85)';
  ctx.fillRect(t.cx - t.lampHalf, lampTop, t.lampHalf * 2, lampBottom - lampTop);
  if (state.flags.lampLit) {
    const glow = ctx.createRadialGradient(t.cx, t.lampY, 4, t.cx, t.lampY, 44);
    glow.addColorStop(0, 'rgba(255, 252, 230, 1)');
    glow.addColorStop(0.55, 'rgba(255, 226, 140, 0.95)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0.25)');
    ctx.fillStyle = glow;
    ctx.fillRect(t.cx - t.lampHalf, lampTop, t.lampHalf * 2, lampBottom - lampTop);
    // Fresnel rings.
    ctx.strokeStyle = 'rgba(190, 130, 40, 0.5)';
    ctx.lineWidth = 2;
    for (const r of [13, 22, 31]) {
      ctx.beginPath();
      ctx.ellipse(t.cx, t.lampY, r * 0.72, r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // A dull lens silhouette behind dark glass.
    ellipse(ctx, t.cx, t.lampY, 17, 26, 'rgba(40, 48, 70, 0.8)');
    ctx.fillStyle = 'rgba(220, 232, 250, 0.18)';
    ctx.beginPath();
    ctx.moveTo(t.cx - t.lampHalf + 8, lampBottom);
    ctx.lineTo(t.cx - 12, lampTop);
    ctx.lineTo(t.cx + 6, lampTop);
    ctx.lineTo(t.cx - t.lampHalf + 26, lampBottom);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = paint('ink', night);
  ctx.lineWidth = 4;
  ctx.strokeRect(t.cx - t.lampHalf, lampTop, t.lampHalf * 2, lampBottom - lampTop);
  ctx.lineWidth = 3;
  for (const dx of [-t.lampHalf / 2, 0, t.lampHalf / 2]) {
    ctx.beginPath();
    ctx.moveTo(t.cx + dx, lampTop);
    ctx.lineTo(t.cx + dx, lampBottom);
    ctx.stroke();
  }
  // Roof and finial.
  ctx.fillStyle = paint('towerRoof', night);
  ctx.beginPath();
  ctx.moveTo(t.cx - 62, lampTop + 2);
  ctx.quadraticCurveTo(t.cx, lampTop - 58, t.cx + 62, lampTop + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = paint('ink', night);
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(t.cx, lampTop - 40);
  ctx.lineTo(t.cx, lampTop - 66);
  ctx.stroke();
  ellipse(ctx, t.cx, lampTop - 70, 5.5, 5.5, paint('brass', night));
  ctx.restore();
}

/** The tower door: arched, iron-bound, and honest about its lock. */
function paintDoor(ctx, state) {
  const { night } = state;
  const t = TOWER;
  const open = state.flags.doorOpen;
  ctx.save();
  // Stone arch.
  ctx.fillStyle = paint('rockLit', night);
  ctx.beginPath();
  ctx.moveTo(t.doorX - t.doorHalf - 9, t.doorBottom);
  ctx.lineTo(t.doorX - t.doorHalf - 9, t.doorTop + 26);
  ctx.quadraticCurveTo(t.doorX, t.doorTop - 26, t.doorX + t.doorHalf + 9, t.doorTop + 26);
  ctx.lineTo(t.doorX + t.doorHalf + 9, t.doorBottom);
  ctx.closePath();
  ctx.fill();
  // The doorway itself: warm dark when open, door when shut.
  ctx.beginPath();
  ctx.moveTo(t.doorX - t.doorHalf, t.doorBottom);
  ctx.lineTo(t.doorX - t.doorHalf, t.doorTop + 26);
  ctx.quadraticCurveTo(t.doorX, t.doorTop - 14, t.doorX + t.doorHalf, t.doorTop + 26);
  ctx.lineTo(t.doorX + t.doorHalf, t.doorBottom);
  ctx.closePath();
  if (open) {
    const inner = ctx.createLinearGradient(0, t.doorTop, 0, t.doorBottom);
    inner.addColorStop(0, '#2a1c14');
    inner.addColorStop(1, '#120b08');
    ctx.fillStyle = inner;
    ctx.fill();
    // The oil can waiting just inside, until Mira takes it.
    if (!state.flags.hasOil && !state.flags.lampLit) {
      ctx.fillStyle = paint('towerStripeB', night);
      ctx.beginPath();
      ctx.roundRect(t.doorX - 13, t.doorBottom - 42, 26, 34, 5);
      ctx.fill();
      ctx.strokeStyle = paint('brass', night);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(t.doorX + 4, t.doorBottom - 42);
      ctx.lineTo(t.doorX + 18, t.doorBottom - 56);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 220, 150, 0.9)';
      ctx.fillRect(t.doorX - 13, t.doorBottom - 30, 26, 7);
    }
    // The door itself, swung inward to the left.
    ctx.fillStyle = paint('woodDark', night);
    ctx.beginPath();
    ctx.moveTo(t.doorX - t.doorHalf, t.doorBottom);
    ctx.lineTo(t.doorX - t.doorHalf + 4, t.doorTop + 30);
    ctx.lineTo(t.doorX - t.doorHalf + 17, t.doorTop + 44);
    ctx.lineTo(t.doorX - t.doorHalf + 15, t.doorBottom);
    ctx.closePath();
    ctx.fill();
    // Warm light spilling out once the lamp burns.
    if (state.flags.lampLit) {
      ctx.fillStyle = 'rgba(255, 214, 140, 0.2)';
      ctx.beginPath();
      ctx.moveTo(t.doorX - t.doorHalf, t.doorBottom);
      ctx.lineTo(t.doorX + t.doorHalf, t.doorBottom);
      ctx.lineTo(t.doorX + 66, t.doorBottom + 22);
      ctx.lineTo(t.doorX - 66, t.doorBottom + 22);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const doorGrad = ctx.createLinearGradient(t.doorX - t.doorHalf, 0, t.doorX + t.doorHalf, 0);
    doorGrad.addColorStop(0, paint('woodDark', night));
    doorGrad.addColorStop(0.5, paint('wood', night));
    doorGrad.addColorStop(1, paint('woodDark', night));
    ctx.fillStyle = doorGrad;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(16, 10, 6, 0.55)';
    ctx.lineWidth = 2;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(t.doorX + dx, t.doorTop);
      ctx.lineTo(t.doorX + dx, t.doorBottom);
      ctx.stroke();
    }
    ctx.restore();
    // Iron bands and the lock plate.
    ctx.fillStyle = paint('ink', night);
    ctx.fillRect(t.doorX - t.doorHalf, t.doorTop + 52, t.doorHalf * 2, 9);
    ctx.fillRect(t.doorX - t.doorHalf, t.doorBottom - 46, t.doorHalf * 2, 9);
    ellipse(ctx, t.doorX + 17, (t.doorTop + t.doorBottom) / 2 + 8, 8.5, 10.5, paint('brass', night));
    ellipse(ctx, t.doorX + 17, (t.doorTop + t.doorBottom) / 2 + 5, 3, 3.6, paint('ink', night));
    ctx.fillStyle = paint('ink', night);
    ctx.fillRect(t.doorX + 15.4, (t.doorTop + t.doorBottom) / 2 + 7, 3.2, 8);
  }
  // Step stone.
  ctx.fillStyle = paint('rockMid', night);
  ctx.beginPath();
  ctx.roundRect(t.doorX - 48, t.doorBottom - 2, 96, 12, 5);
  ctx.fill();
  ctx.restore();
}

/**
 * The turning beam, once the lamp is lit: two opposed wedges of
 * light sweeping the sea, drawn additively over the night.
 */
export function paintBeam(ctx, state) {
  if (!state.flags.lampLit) return;
  const angle = state.time * 0.55;
  const strength = 0.24 + state.night * 0.5;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const offset of [0, Math.PI]) {
    const a = angle + offset;
    const spread = 0.085;
    const reach = 1150;
    const grad = ctx.createRadialGradient(TOWER.cx, TOWER.lampY, 10, TOWER.cx, TOWER.lampY, reach);
    grad.addColorStop(0, `rgba(255, 238, 180, ${strength.toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(255, 220, 150, ${(strength * 0.4).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 210, 130, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(TOWER.cx, TOWER.lampY);
    ctx.lineTo(
      TOWER.cx + Math.cos(a - spread) * reach,
      TOWER.lampY + Math.sin(a - spread) * reach * 0.62,
    );
    ctx.lineTo(
      TOWER.cx + Math.cos(a + spread) * reach,
      TOWER.lampY + Math.sin(a + spread) * reach * 0.62,
    );
    ctx.closePath();
    ctx.fill();
  }
  // Halo around the lamp room.
  const halo = ctx.createRadialGradient(TOWER.cx, TOWER.lampY, 6, TOWER.cx, TOWER.lampY, 190);
  halo.addColorStop(0, `rgba(255, 240, 190, ${(0.5 + state.night * 0.3).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(255, 220, 150, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(TOWER.cx - 200, TOWER.lampY - 200, 400, 400);
  ctx.restore();
}

/** A soft vignette that keeps the eye on the island. */
export function paintVignette(ctx, night) {
  const grad = ctx.createRadialGradient(640, 350, 380, 640, 360, 860);
  grad.addColorStop(0, 'rgba(6, 4, 16, 0)');
  grad.addColorStop(1, `rgba(6, 4, 16, ${(0.32 + night * 0.22).toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/**
 * Paint the whole island in back-to-front order. Characters are
 * painted by the render module after this, so Mira walks in front
 * of the tower base and behind nothing she should not.
 */
export function paintScene(ctx, state) {
  paintSky(ctx, state.night);
  paintStars(ctx, state);
  paintSun(ctx, state.night);
  paintMoon(ctx, state.night);
  paintClouds(ctx, state);
  paintBirds(ctx, state);
  paintHeadlands(ctx, state.night);
  paintSea(ctx, state);
  paintIsland(ctx, state);
  paintBoat(ctx, state);
  paintPost(ctx, state.night);
  paintTower(ctx, state);
  paintBeam(ctx, state);
}
