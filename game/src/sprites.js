// All art is drawn with canvas paths — no image files, no fonts to load.
// One function per actor or prop, so a screenshot reader can tell at a
// glance what is on screen. Autumn palette throughout: browns, oranges,
// cream, barn red.
import { PALETTE, VIEW_W, VIEW_H, GROUND_Y } from './config.js';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// The hero: a plump brown turkey mid-stride, tail fanned, wattle bouncing.
export function drawTurkey(ctx, x, y, opts = {}) {
  const run = opts.runPhase || 0;
  const air = opts.airborne || false;
  const hiding = opts.hiding || false;
  const dashing = opts.dashing || false;
  const legSwing = air ? 0.5 : Math.sin(run * 14) * 0.6;
  const bob = air ? 0 : Math.abs(Math.sin(run * 14)) * 3;
  const alpha = hiding ? 0.45 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y - bob);
  if (dashing) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 4;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-30 - i * 14, -30 + i * 10);
      ctx.lineTo(-8 - i * 14, -30 + i * 10);
      ctx.stroke();
    }
  }
  // Tail fan: five feathers behind the body.
  for (let i = -2; i <= 2; i += 1) {
    const ang = -Math.PI / 2 + i * 0.32;
    const fx = Math.cos(ang) * 34 - 18;
    const fy = Math.sin(ang) * 34 - 8;
    ctx.strokeStyle = i % 2 === 0 ? PALETTE.tailA : PALETTE.tailB;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    circle(ctx, fx, fy, 5, PALETTE.tailC);
  }
  // Body, wing, legs.
  ellipse(ctx, 0, -22, 26, 22, PALETTE.turkeyBody);
  ellipse(ctx, 2, -20, 15, 11, PALETTE.turkeyWing);
  ctx.strokeStyle = PALETTE.turkeyDark;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-8 + legSwing * 14, 0);
  ctx.moveTo(8, -4);
  ctx.lineTo(8 - legSwing * 14, 0);
  ctx.stroke();
  // Neck, head, beak, wattle, eye.
  ctx.strokeStyle = PALETTE.turkeyBody;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(16, -38);
  ctx.quadraticCurveTo(26, -52, 24, -60);
  ctx.stroke();
  circle(ctx, 26, -62, 11, PALETTE.turkeyBody);
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(34, -64);
  ctx.lineTo(46, -60);
  ctx.lineTo(34, -57);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, 30, -52, 4, 7, PALETTE.wattle);
  circle(ctx, 29, -65, 2.5, '#1a1a1a');
  ctx.restore();
}

// Farmer Jed: straw hat, blue shirt, overalls, pitchfork, determined frown.
export function drawFarmer(ctx, x, y, opts = {}) {
  const run = opts.runPhase || 0;
  const swing = Math.sin(run * 12) * 0.5;
  const scale = opts.scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Legs and overalls.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-6 + swing * 12, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(6 - swing * 12, 0);
  ctx.stroke();
  rect(ctx, -14, -58, 28, 26, PALETTE.farmerOveralls);
  rect(ctx, -14, -58, 28, 8, PALETTE.farmerShirt);
  // Arms, one gripping the pitchfork.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(12, -52);
  ctx.lineTo(26, -30);
  ctx.stroke();
  // Head, hat, moustache.
  circle(ctx, 0, -70, 13, PALETTE.farmerSkin);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -78, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, -10, -92, 20, 14, PALETTE.farmerHat);
  rect(ctx, -8, -74, 16, 3, '#5d4a26');
  ctx.fillStyle = '#7a5a2b';
  ctx.fillRect(-6, -64, 12, 3);
  circle(ctx, -5, -70, 2, '#1a1a1a');
  circle(ctx, 5, -70, 2, '#1a1a1a');
  // Pitchfork.
  ctx.strokeStyle = '#8a8a8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(26, -30);
  ctx.lineTo(40, -84);
  ctx.moveTo(36, -84);
  ctx.lineTo(44, -84);
  ctx.moveTo(40, -84);
  ctx.lineTo(40, -72);
  ctx.stroke();
  ctx.restore();
}

// Farmer Jed's tractor: red, rattling, faster than any turkey should face.
export function drawTractor(ctx, x, y, t) {
  const shake = Math.sin(t * 40) * 1.5;
  ctx.save();
  ctx.translate(x, y + shake);
  circle(ctx, -26, -14, 18, '#222');
  circle(ctx, -26, -14, 8, '#888');
  circle(ctx, 26, -8, 12, '#222');
  circle(ctx, 26, -8, 5, '#888');
  rect(ctx, -46, -52, 78, 26, '#c0392b');
  rect(ctx, -40, -78, 34, 28, '#c0392b');
  rect(ctx, -36, -74, 26, 20, '#bfe3f0');
  rect(ctx, 30, -88, 5, 40, '#7a7a7a');
  circle(ctx, 32, -90, 5, '#555');
  // Exhaust puffs.
  ctx.fillStyle = 'rgba(200,200,200,0.7)';
  circle(ctx, 32 + Math.sin(t * 6) * 4, -102 - (t * 30 % 24), 6);
  circle(ctx, 38, -112 - (t * 30 % 24), 4);
  ctx.restore();
}

// Chef Marge: tall white hat, apron, cleaver raised, absolutely no mercy.
export function drawChef(ctx, x, y, t) {
  const swing = Math.sin(t * 3) * 0.25;
  ctx.save();
  ctx.translate(x, y);
  rect(ctx, -16, -70, 32, 70, PALETTE.chefWhite);
  rect(ctx, -16, -70, 32, 12, '#d92626');
  circle(ctx, 0, -84, 13, '#f0c08a');
  ctx.fillStyle = PALETTE.chefWhite;
  ctx.beginPath();
  ctx.ellipse(0, -92, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, -11, -108, 22, 18, PALETTE.chefWhite);
  circle(ctx, -5, -84, 2, '#1a1a1a');
  circle(ctx, 5, -84, 2, '#1a1a1a');
  ctx.strokeStyle = '#f0c08a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -60);
  ctx.lineTo(30, -40 + swing * 20);
  ctx.stroke();
  // Cleaver.
  ctx.save();
  ctx.translate(30, -40 + swing * 20);
  ctx.rotate(0.5 + swing);
  rect(ctx, 0, -8, 26, 16, '#c9c9c9');
  rect(ctx, 26, -4, 8, 8, '#6b4420');
  ctx.restore();
  ctx.restore();
}

// The Great Oven: iron box, glowing door, fire licking out.
export function drawOven(ctx, x, y, t, heat = 1) {
  ctx.save();
  ctx.translate(x, y);
  rect(ctx, -70, -130, 140, 130, PALETTE.ovenIron);
  rect(ctx, -78, -140, 156, 12, '#33333a');
  rect(ctx, -50, -100, 100, 70, '#1c1c22');
  const flick = Math.sin(t * 11) * 6 + Math.sin(t * 23) * 3;
  ctx.fillStyle = PALETTE.fireA;
  ctx.beginPath();
  ctx.moveTo(-44, -32);
  ctx.quadraticCurveTo(-30, -70 - flick * heat, -12, -32);
  ctx.quadraticCurveTo(0, -58 - flick * heat, 12, -32);
  ctx.quadraticCurveTo(30, -66 - flick * heat, 44, -32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireB;
  ctx.beginPath();
  ctx.moveTo(-24, -32);
  ctx.quadraticCurveTo(-10, -56 - flick * heat, 4, -32);
  ctx.quadraticCurveTo(16, -50 - flick * heat, 26, -32);
  ctx.closePath();
  ctx.fill();
  circle(ctx, -58, -118, 5, '#ff5b5b');
  ctx.fillStyle = '#eee';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', 0, -112);
  ctx.restore();
}

// One obstacle, by kind. Each is drawn at ground level with its own pose.
export function drawObstacle(ctx, kind, x, y, t, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  switch (kind) {
    case 'fence': {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-34, -52, 8, 52);
      ctx.fillRect(26, -52, 8, 52);
      ctx.fillRect(-38, -50, 76, 8);
      ctx.fillRect(-38, -28, 76, 8);
      break;
    }
    case 'haybale': {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(0, -22, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a67c2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -22, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-20, -40);
      ctx.lineTo(18, -6);
      ctx.moveTo(20, -40);
      ctx.lineTo(-18, -6);
      ctx.stroke();
      break;
    }
    case 'pumpkin': {
      ctx.fillStyle = '#e8862e';
      ctx.beginPath();
      ctx.ellipse(0, -18, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -18, 12, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#2e9e4f';
      ctx.fillRect(-3, -40, 6, 8);
      circle(ctx, -6, -22, 2.5, '#1a1a1a');
      circle(ctx, 6, -22, 2.5, '#1a1a1a');
      break;
    }
    case 'mud': {
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.ellipse(0, -6, 44, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.ellipse(-12, -6, 16, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(14, -6, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'barrel': {
      const roll = opts.roll || 0;
      ctx.rotate(roll);
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath();
      ctx.ellipse(0, -20, 18, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a3a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -20, 18, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-18, -28);
      ctx.lineTo(18, -28);
      ctx.moveTo(-18, -12);
      ctx.lineTo(18, -12);
      ctx.stroke();
      break;
    }
    case 'chicken': {
      const peck = Math.sin(t * 8) * 6;
      circle(ctx, 0, -14, 12, '#f5f0e6');
      circle(ctx, 10, -28 + peck, 7, '#f5f0e6');
      ctx.fillStyle = '#d92626';
      ctx.beginPath();
      ctx.moveTo(8, -36 + peck);
      ctx.lineTo(14, -33 + peck);
      ctx.lineTo(8, -31 + peck);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2a007';
      ctx.beginPath();
      ctx.moveTo(16, -29 + peck);
      ctx.lineTo(24, -27 + peck);
      ctx.lineTo(16, -25 + peck);
      ctx.closePath();
      ctx.fill();
      circle(ctx, 12, -30 + peck, 1.8, '#1a1a1a');
      break;
    }
    case 'knifedrop': {
      // Telegraph shadow on the ground; the blade itself is drawn by render.
      ctx.fillStyle = 'rgba(217,38,38,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, -4, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d92626';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -44);
      break;
    }
    case 'cleaver': {
      const swing = Math.sin(t * 4 + (opts.phase || 0)) * 0.9;
      // Hangs from a ceiling rail: a rod runs from the pivot to the top of
      // the frame so the blade never reads as floating.
      ctx.strokeStyle = '#6b6b6b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -120);
      ctx.lineTo(0, -720);
      ctx.stroke();
      ctx.save();
      ctx.translate(0, -120);
      ctx.rotate(swing);
      ctx.fillStyle = '#c9c9c9';
      ctx.fillRect(-8, 0, 16, 64);
      ctx.fillStyle = '#6b4420';
      ctx.fillRect(-5, -22, 10, 24);
      ctx.restore();
      ctx.fillStyle = '#8a8a8a';
      ctx.fillRect(-3, -122, 6, 8);
      break;
    }
    case 'ovenjet': {
      const jet = 0.5 + 0.5 * Math.sin(t * 6 + (opts.phase || 0));
      if (jet > 0.55) {
        ctx.fillStyle = PALETTE.fireA;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.quadraticCurveTo(-20, -60 * jet, 0, -84 * jet);
        ctx.quadraticCurveTo(20, -60 * jet, 14, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#4a4a52';
      ctx.beginPath();
      ctx.ellipse(0, -4, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pot': {
      ctx.fillStyle = '#3a3a44';
      ctx.beginPath();
      ctx.ellipse(0, -16, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a8a8a';
      ctx.fillRect(-28, -24, 8, 5);
      ctx.fillRect(20, -24, 8, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(-6, -22, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rollingpin': {
      const roll = opts.roll || 0;
      ctx.rotate(roll * 0.4);
      ctx.fillStyle = '#d9b380';
      ctx.fillRect(-26, -12, 52, 12);
      ctx.fillStyle = '#a67c2e';
      ctx.fillRect(-34, -9, 8, 6);
      ctx.fillRect(26, -9, 8, 6);
      break;
    }
    case 'mousetrap': {
      ctx.fillStyle = '#a67c2e';
      ctx.fillRect(-26, -8, 52, 8);
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, -8);
      ctx.lineTo(0, -30);
      ctx.lineTo(20, -8);
      ctx.stroke();
      ctx.fillStyle = '#ffd23d';
      ctx.beginPath();
      ctx.moveTo(14, -8);
      ctx.lineTo(22, -18);
      ctx.lineTo(24, -8);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export function drawCorn(ctx, x, y, t) {
  const bob = Math.sin(t * 5 + x * 0.01) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 3) * 0.15);
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c79a12';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 5, -12);
    ctx.lineTo(i * 5, 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#2e9e4f';
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(-8, 26);
  ctx.lineTo(6, 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawGoldenFeather(ctx, x, y, t) {
  const bob = Math.sin(t * 4 + x * 0.01) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(t * 2.5) * 0.3);
  ctx.fillStyle = PALETTE.feather;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, 18);
  ctx.stroke();
  ctx.restore();
}

export function drawHaystack(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(-44, 0);
  ctx.quadraticCurveTo(-40, -64, 0, -70);
  ctx.quadraticCurveTo(40, -64, 44, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a67c2e';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 14, -58 + Math.abs(i) * 8);
    ctx.lineTo(i * 14 + 6, -20);
    ctx.stroke();
  }
  ctx.restore();
}

// Parallax scenery: sky, sun, clouds, distant barn and trees outside,
// kitchen walls and a window inside. `scroll` is the distance in pixels.
export function drawBackground(ctx, stageId, scroll, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (stageId === 'kitchen') {
    sky.addColorStop(0, '#f7e3c2');
    sky.addColorStop(1, '#d9a05b');
  } else if (stageId === 'orchard') {
    sky.addColorStop(0, '#ffc98a');
    sky.addColorStop(1, '#e2703a');
  } else {
    sky.addColorStop(0, '#ffd9a0');
    sky.addColorStop(1, '#ff9d5c');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (stageId === 'kitchen') {
    // Tiled kitchen wall, a window with the free world outside, hanging pans.
    ctx.fillStyle = '#e8d5b5';
    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        ctx.strokeStyle = 'rgba(120,90,50,0.25)';
        ctx.strokeRect(col * 84 + (row % 2) * 42 - 42, row * 52, 84, 52);
      }
    }
    ctx.fillStyle = '#7fb3d5';
    ctx.fillRect(880, 90, 260, 190);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(940, 140, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(880, 240, 260, 40);
    ctx.strokeStyle = '#4a4a52';
    ctx.lineWidth = 4;
    ctx.strokeRect(880, 90, 260, 190);
    ctx.beginPath();
    ctx.moveTo(1010, 90);
    ctx.lineTo(1010, 280);
    ctx.moveTo(880, 185);
    ctx.lineTo(1140, 185);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const px = 150 + i * 90;
      ctx.strokeStyle = '#4a4a52';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, 205, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#8a8a8a';
      ctx.beginPath();
      ctx.arc(px, 205, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Sun, drifting clouds, far hills, a red barn and autumn trees.
    circle(ctx, 1080, 110, 46, '#fff3c4');
    circle(ctx, 1080, 110, 58, 'rgba(255,243,196,0.35)');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 - scroll * 0.08 + t * 6) % (VIEW_W + 400)) - 200;
      ctx.beginPath();
      ctx.ellipse(cx, 90 + i * 36, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, 100 + i * 36, 50, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= VIEW_W; x += 80) ctx.lineTo(x, 500 + Math.sin((x + scroll * 0.15) * 0.01) * 14);
    ctx.lineTo(VIEW_W, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Barn, far away.
    const bx = 900 - (scroll * 0.25 % (VIEW_W + 500));
    ctx.fillStyle = '#a93226';
    ctx.fillRect(bx, 400, 130, 110);
    ctx.beginPath();
    ctx.moveTo(bx - 12, 402);
    ctx.lineTo(bx + 65, 350);
    ctx.lineTo(bx + 142, 402);
    ctx.closePath();
    ctx.fillStyle = '#7a241a';
    ctx.fill();
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(bx + 50, 450, 30, 60);
    // Autumn trees.
    for (let i = 0; i < 5; i += 1) {
      const tx = ((i * 300 - scroll * 0.35) % (VIEW_W + 300)) - 100;
      ctx.fillStyle = '#6b4420';
      ctx.fillRect(tx, 430, 12, 80);
      circle(ctx, tx + 6, 420, 34, i % 2 ? '#e8862e' : '#c96a1e');
      circle(ctx, tx - 18, 440, 24, '#e8a33d');
      circle(ctx, tx + 28, 440, 24, '#d92626');
    }
    // Fence posts scrolling past.
    ctx.fillStyle = '#8a5a2b';
    for (let x = -((scroll * 0.9) % 120); x < VIEW_W; x += 120) {
      ctx.fillRect(x, 540, 8, 60);
    }
    ctx.fillRect(0, 552, VIEW_W, 6);
    ctx.fillRect(0, 576, VIEW_W, 6);
  }

  // Ground.
  const groundColor = stageId === 'kitchen' ? '#9c6b3f' : stageId === 'orchard' ? '#6e4a22' : '#8a5a2b';
  ctx.fillStyle = groundColor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  const grassColor = stageId === 'kitchen' ? '#b98a5a' : stageId === 'orchard' ? '#5f9440' : '#7fae4c';
  ctx.fillStyle = grassColor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
  if (stageId !== 'kitchen') {
    ctx.fillStyle = '#5f9440';
    for (let x = -((scroll) % 90); x < VIEW_W; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 14);
      ctx.lineTo(x + 5, GROUND_Y + 2);
      ctx.lineTo(x + 10, GROUND_Y + 14);
      ctx.closePath();
      ctx.fill();
    }
  }
}
