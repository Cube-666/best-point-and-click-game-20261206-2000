// Mira and Barnaby, drawn as small articulated figures.
//
// Mira is about ninety pixels tall: a red coat, a yellow scarf that
// streams behind her when she walks, dark hair in a bun, and legs
// that swing with her stride. Barnaby is a gull of great dignity
// who blinks slowly, tilts his head when spoken to, and occasionally
// ruffles — all driven by the game clock, so a frozen frame is a
// fair portrait of both of them.

import { WALK, paint } from './config.js';
import { POST } from './paint.js';

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Mira, standing on the walk lane at state.mira.x. `talking` makes
 * her gesture a little; walking swings her legs and arms and bobs
 * her whole body twice per stride.
 */
export function drawMira(ctx, state) {
  const { night, time } = state;
  const mira = state.mira;
  const walking = mira.walking;
  const bob = walking
    ? Math.abs(Math.sin(mira.walkPhase * Math.PI)) * WALK.stepBobPixels
    : Math.sin(time * 1.8) * 0.8;
  const x = mira.x;
  const groundY = mira.y;
  const hipY = groundY - 40 - bob;
  const shoulderY = hipY - 30;
  const headY = shoulderY - 17;
  const facing = mira.facing;
  const swing = walking ? Math.sin(mira.walkPhase * Math.PI) : 0;
  const talkingNow = state.dialogue.active
    && state.dialogue.current?.speaker === 'mira';

  ctx.save();
  // Shadow that stays on the ground while she bobs above it.
  ellipse(ctx, x, groundY + 7, 27 - bob, 6.5, 'rgba(8, 6, 18, 0.42)');

  // Legs and boots.
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const phase = swing * side;
    const footX = x + phase * 15 * facing + side * 4;
    const footY = groundY - Math.max(0, phase * facing) * 5;
    const kneeX = x + phase * 8 * facing + side * 5;
    const kneeY = (hipY + footY) / 2 + 2;
    ctx.strokeStyle = paint('ink', night);
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(x + side * 5, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY - 3);
    ctx.stroke();
    // Boot.
    ctx.fillStyle = paint('woodDark', night);
    ctx.beginPath();
    ctx.roundRect(footX - 4, footY - 6, 15, 7, 3);
    ctx.fill();
  }

  // Coat: a tapered body with a flared hem that sways as she walks.
  const hemSway = walking ? swing * 3.4 : Math.sin(time * 1.6) * 1.2;
  ctx.fillStyle = paint('miraCoat', night);
  ctx.beginPath();
  ctx.moveTo(x - 13, shoulderY);
  ctx.quadraticCurveTo(x - 17, hipY + 6, x - 19 + hemSway, hipY + 17);
  ctx.lineTo(x + 19 + hemSway, hipY + 17);
  ctx.quadraticCurveTo(x + 17, hipY + 6, x + 13, shoulderY);
  ctx.quadraticCurveTo(x, shoulderY - 7, x - 13, shoulderY);
  ctx.closePath();
  ctx.fill();
  // Coat shading and buttons.
  ctx.fillStyle = 'rgba(30, 10, 10, 0.22)';
  ctx.beginPath();
  ctx.moveTo(x + 4, shoulderY - 3);
  ctx.lineTo(x + 13, shoulderY);
  ctx.quadraticCurveTo(x + 17, hipY + 6, x + 19 + hemSway, hipY + 17);
  ctx.lineTo(x + 5 + hemSway, hipY + 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = paint('brass', night);
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x + facing * 2, shoulderY + 10 + i * 12, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Belt.
  ctx.fillStyle = paint('woodDark', night);
  ctx.fillRect(x - 15.5, hipY - 3, 31, 6);

  // Arms: swing opposite the legs, or gesture while talking.
  for (const side of [-1, 1]) {
    let handX;
    let handY;
    if (talkingNow && side === facing) {
      const gesture = Math.sin(time * 5.2) * 5;
      handX = x + facing * 24;
      handY = shoulderY + 20 + gesture;
    } else if (walking) {
      handX = x + side * 16 - swing * side * 11 * facing;
      handY = hipY + 9 - Math.abs(swing) * 3;
    } else {
      handX = x + side * 17;
      handY = hipY + 11 + Math.sin(time * 1.8 + side) * 1.4;
    }
    const elbowX = x + side * 19;
    const elbowY = shoulderY + 17;
    ctx.strokeStyle = paint('miraCoat', night);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + side * 11, shoulderY + 3);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ellipse(ctx, handX, handY, 4.6, 4.6, paint('miraSkin', night));
  }

  // Scarf: a wrap at the neck and a tail streaming in the breeze.
  const stream = walking ? 15 : 7 + Math.sin(time * 2.2) * 3;
  ctx.fillStyle = paint('miraScarf', night);
  ctx.beginPath();
  ctx.moveTo(x - facing * 6, shoulderY - 4);
  ctx.quadraticCurveTo(
    x - facing * (16 + stream),
    shoulderY + 2 + Math.sin(time * 3.1) * 3,
    x - facing * (24 + stream),
    shoulderY + 12 + Math.sin(time * 2.6) * 4,
  );
  ctx.quadraticCurveTo(
    x - facing * 14,
    shoulderY + 13,
    x - facing * 4,
    shoulderY + 7,
  );
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 11, shoulderY - 9, 22, 10, 5);
  ctx.fill();

  // Head, hair and bun.
  ellipse(ctx, x, headY, 13.5, 15, paint('miraSkin', night));
  ctx.fillStyle = paint('miraHair', night);
  ctx.beginPath();
  ctx.ellipse(x - facing * 2, headY - 6, 14, 11, facing * 0.18, Math.PI, Math.PI * 2);
  ctx.fill();
  ellipse(ctx, x - facing * 11, headY - 13, 6.5, 6.5, paint('miraHair', night));
  // A loose strand the wind keeps stealing.
  ctx.strokeStyle = paint('miraHair', night);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + facing * 8, headY - 11);
  ctx.quadraticCurveTo(
    x + facing * 16,
    headY - 6 + Math.sin(time * 3.4) * 2,
    x + facing * 15,
    headY + 3,
  );
  ctx.stroke();
  // Face: one visible eye, a brow, a small determined mouth.
  ctx.fillStyle = paint('ink', night);
  ctx.beginPath();
  ctx.arc(x + facing * 6, headY - 1, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = paint('miraHair', night);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x + facing * 2.5, headY - 6);
  ctx.lineTo(x + facing * 9.5, headY - 6.8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 60, 50, 0.9)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  if (talkingNow) {
    const open = 1.6 + Math.abs(Math.sin(time * 9)) * 2.2;
    ctx.ellipse(x + facing * 7, headY + 7, 2.6, open, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(x + facing * 4, headY + 7.5);
    ctx.quadraticCurveTo(x + facing * 7.5, headY + 9, x + facing * 10.5, headY + 6.8);
  }
  ctx.stroke();
  // Cheek warmed by the sunset.
  ellipse(ctx, x + facing * 9, headY + 4, 3.6, 2.6, 'rgba(232, 130, 100, 0.4)');

  ctx.restore();
}

/**
 * Barnaby on his post. He faces Mira, blinks on a slow schedule,
 * tilts his head while he is the one talking, and does a small
 * satisfied shuffle now and then.
 */
export function drawBarnaby(ctx, state) {
  const { night, time } = state;
  const x = POST.x;
  const perchY = POST.topY;
  const facing = state.mira.x >= x ? 1 : -1;
  const talkingNow = state.dialogue.active
    && state.dialogue.current?.speaker === 'barnaby';
  const tilt = talkingNow ? Math.sin(time * 3.2) * 0.14 : Math.sin(time * 0.6) * 0.05;
  const shuffle = Math.max(0, Math.sin(time * 0.45)) ** 12 * 3;
  const breathe = Math.sin(time * 2) * 0.9;
  // Blink: shut for a tenth of a second every few seconds.
  const blinkPhase = time % 3.7;
  const eyeOpen = blinkPhase > 0.12;

  ctx.save();
  ctx.translate(x, perchY - shuffle);
  // Feet gripping the post.
  ctx.strokeStyle = paint('gullBeak', night);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 7, -14);
    ctx.lineTo(side * 7, -1);
    ctx.moveTo(side * 7, -1);
    ctx.lineTo(side * 7 - 6, 1.5);
    ctx.moveTo(side * 7, -1);
    ctx.lineTo(side * 7 + 6, 1.5);
    ctx.stroke();
  }
  // Tail feathers.
  ctx.fillStyle = paint('gullWing', night);
  ctx.save();
  ctx.translate(-facing * 30, -30 + breathe);
  ctx.rotate(facing * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-facing * 30, -7);
  ctx.lineTo(-facing * 34, 3);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Body.
  ctx.save();
  ctx.translate(0, -34 + breathe);
  ctx.rotate(facing * -0.1);
  ellipse(ctx, 0, 0, 36, 23, paint('gullBody', night));
  // Folded wing with feather lines.
  ctx.fillStyle = paint('gullWing', night);
  ctx.beginPath();
  ctx.ellipse(-facing * 6, -2, 27, 15, facing * -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 84, 104, 0.55)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-facing * (2 + i * 6), -2 + i * 2, 20 - i * 4, 10 - i * 2, facing * -0.22, 0.3, Math.PI - 0.4);
    ctx.stroke();
  }
  // Belly light.
  ellipse(ctx, facing * 10, 10, 20, 11, 'rgba(255, 255, 255, 0.5)');
  ctx.restore();

  // Neck and head, tilted with intent.
  ctx.save();
  ctx.translate(facing * 26, -52 + breathe);
  ctx.rotate(facing * tilt);
  ctx.fillStyle = paint('gullBody', night);
  ctx.beginPath();
  ctx.ellipse(0, 8, 13, 17, facing * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ellipse(ctx, facing * 6, -8, 15, 13, paint('gullBody', night));
  // The grey cap of a gull who has seen things.
  ctx.fillStyle = paint('gullWing', night);
  ctx.beginPath();
  ctx.ellipse(facing * 4, -14, 13.5, 8.5, facing * 0.15, Math.PI, Math.PI * 2);
  ctx.fill();
  // Beak, opening while he talks.
  const beakOpen = talkingNow ? 3.5 + Math.abs(Math.sin(time * 8)) * 4 : 0.6;
  ctx.fillStyle = paint('gullBeak', night);
  ctx.beginPath();
  ctx.moveTo(facing * 16, -11);
  ctx.lineTo(facing * 40, -7 - beakOpen * 0.4);
  ctx.lineTo(facing * 17, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(facing * 16, -3.4);
  ctx.lineTo(facing * 36, -2.6 + beakOpen);
  ctx.lineTo(facing * 16, 0.6);
  ctx.closePath();
  ctx.fill();
  // The red spot every herring gull wears.
  ellipse(ctx, facing * 31, -4.6, 2.6, 2, '#c0392b');
  // Eye: amber, unimpressed, occasionally shut.
  if (eyeOpen) {
    ellipse(ctx, facing * 9, -10, 4.4, 4.4, '#e9c46a');
    ellipse(ctx, facing * 10, -10, 2.1, 2.1, paint('ink', night));
    ellipse(ctx, facing * 10.8, -11.2, 0.8, 0.8, '#ffffff');
  } else {
    ctx.strokeStyle = paint('ink', night);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(facing * 5, -10);
    ctx.lineTo(facing * 13, -10);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}
