// Every screen the player sees: title, the run with its HUD, the relic
// choice, pause, caught and escaped. The renderer only paints the state
// the world hands it; it never changes the run.
import {
  CONTENT_COUNTS, GROUND_Y, PALETTE, TURKEY_X, VIEW_H, VIEW_W,
} from './config.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_RELIC, SCREEN_TITLE } from './world.js';
import { UPGRADES } from './relics.js';
import {
  drawBackground, drawChef, drawCorn, drawFarmer, drawGoldenFeather,
  drawHaystack, drawObstacle, drawOven, drawTractor, drawTurkey,
} from './sprites.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(30,18,8,0.82)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#fff', align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawHearts(ctx, hearts, x, y) {
  for (let i = 0; i < hearts; i += 1) {
    ctx.fillStyle = '#d92626';
    ctx.beginPath();
    ctx.arc(x + i * 30 - 6, y - 3, 8, 0, Math.PI * 2);
    ctx.arc(x + i * 30 + 6, y - 3, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + i * 30 - 13, y);
    ctx.lineTo(x + i * 30 + 13, y);
    ctx.lineTo(x + i * 30, y + 13);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFarmerMeter(ctx, farmer, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, w, 18, 9);
  ctx.fill();
  const frac = farmer / 100;
  ctx.fillStyle = frac > 0.7 ? '#d92626' : frac > 0.45 ? '#e8862e' : '#2e9e4f';
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 14, 7);
    ctx.fill();
  }
  text(ctx, 'FARMER', x + w / 2, y + 9, 11, '#fff');
}

function drawHud(ctx, run) {
  // Top bar: hearts, score, distance, stage, corn, wishbones.
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  drawHearts(ctx, run.hearts, 36, 32);
  text(ctx, `SCORE ${Math.floor(run.score)}`, 220, 32, 24, '#ffd23d', 'left');
  text(ctx, `${Math.floor(run.distance)}m  •  ${run.stage.name}`, 640, 22, 20, '#fff');
  text(ctx, `🌽 ${run.corn}   •   RELICS ${run.relics.length}`, 640, 48, 15, '#ffe9b0');
  drawFarmerMeter(ctx, run.farmer, 980, 14, 260);
  text(ctx, run.farmer >= 70 ? '⚠ HE IS RIGHT BEHIND YOU!' : 'Farmer distance', 1110, 46, 13, run.farmer >= 70 ? '#ff6b6b' : '#ffe9b0');
  // Dash meter, bottom left.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, 24, VIEW_H - 40, 180, 16, 8);
  ctx.fill();
  ctx.fillStyle = run.dashCharge >= 1 ? '#7fd4ff' : '#3e6fb0';
  if (run.dashCharge > 0) {
    roundRect(ctx, 26, VIEW_H - 38, 176 * run.dashCharge, 12, 6);
    ctx.fill();
  }
  text(ctx, 'DASH [Shift]', 114, VIEW_H - 32, 11, '#fff');
  // Relic icons, bottom right.
  run.relics.forEach((relic, i) => {
    text(ctx, relic.icon, VIEW_W - 30 - i * 34, VIEW_H - 32, 22);
  });
  if (run.shieldReady) text(ctx, '🎃', VIEW_W - 30 - run.relics.length * 34, VIEW_H - 32, 22);
  // Centre message banner.
  if (run.messageTimer > 0) {
    const alpha = Math.min(1, run.messageTimer);
    ctx.save();
    ctx.globalAlpha = alpha;
    text(ctx, run.message, VIEW_W / 2, 120, 30, '#ffd23d');
    ctx.restore();
  }
  // Controls hint, first seconds of a run.
  if (run.distance < 40) {
    text(ctx, 'SPACE / CLICK jump  •  SHIFT dash  •  ↓ hide in hay  •  P pause  •  M mute', VIEW_W / 2, 170, 17, '#fff');
  }
}

function drawWorldScene(ctx, run) {
  drawBackground(ctx, run.stage.id, run.scrollX, run.time);
  for (const h of run.haystacks) drawHaystack(ctx, h.x, GROUND_Y, run.time);
  for (const p of run.pickups) {
    if (p.kind === 'corn') drawCorn(ctx, p.x, p.y, run.time);
    else drawGoldenFeather(ctx, p.x, p.y, run.time);
  }
  for (const e of run.entities) {
    if (e.kind === 'knifedrop' && (e.state === 'falling' || e.state === 'stuck')) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = '#c9c9c9';
      ctx.fillRect(-4, -40, 8, 70);
      ctx.fillStyle = '#6b4420';
      ctx.fillRect(-4, -52, 8, 14);
      ctx.restore();
      continue;
    }
    drawObstacle(ctx, e.kind, e.x, GROUND_Y, run.time, e);
  }
  // The farmer stalks in from the left edge, closer as his meter rises.
  const farmerX = 60 - (run.farmer / 100) * 10 + Math.min(140, (run.farmer / 100) * 160);
  const farmerVisible = run.farmer > 12;
  if (farmerVisible && !run.turkey.hiding) {
    drawFarmer(ctx, farmerX, GROUND_Y, { runPhase: run.runPhase, scale: 1.15 });
  }
  if (run.boss?.id === 'tractor') {
    drawTractor(ctx, run.boss.tractorX, GROUND_Y, run.time);
    drawFarmer(ctx, run.boss.tractorX + 10, GROUND_Y - 52, { runPhase: run.runPhase, scale: 0.9 });
  }
  if (run.boss?.id === 'oven') {
    drawOven(ctx, 1160, GROUND_Y, run.time, 1);
    drawChef(ctx, run.boss.chefX, GROUND_Y, run.time);
  }
  if (run.stage.id === 'kitchen' && !run.boss) {
    drawOven(ctx, 1180, GROUND_Y, run.time, 0.5);
  }
  // The turkey, blinking while invulnerable.
  const t = run.turkey;
  if (!(t.invuln > 0 && Math.floor(run.time * 12) % 2 === 0)) {
    drawTurkey(ctx, TURKEY_X, t.y, {
      runPhase: run.runPhase,
      airborne: !t.grounded,
      hiding: t.hiding,
      dashing: t.dashing,
    });
  }
  for (const p of run.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const f of run.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.2);
    text(ctx, f.text, f.x, f.y, 18, f.color);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, run, meta, best) {
  drawBackground(ctx, 'farmyard', run.time * 30, run.time);
  drawTurkey(ctx, 950, GROUND_Y, { runPhase: run.runPhase });
  drawFarmer(ctx, 90, GROUND_Y, { runPhase: run.runPhase, scale: 1.15 });
  drawHaystack(ctx, 1120, GROUND_Y, run.time);
  panel(ctx, 340, 60, 600, 150);
  text(ctx, 'GOBBLE & GONE', 640, 112, 54, '#ffd23d');
  text(ctx, '🦃 The Great Thanksgiving Escape 🦃', 640, 158, 22, '#ffe9b0');
  text(ctx, 'The farmer wants you for dinner. Run. Jump. Hide. Escape.', 640, 188, 17, '#fff');
  panel(ctx, 270, 230, 740, 44);
  text(ctx, `${CONTENT_COUNTS.stages} STAGES  •  ${CONTENT_COUNTS.bosses} BOSSES  •  ${CONTENT_COUNTS.relics} RELICS  •  ${CONTENT_COUNTS.obstacles} OBSTACLES  •  ${CONTENT_COUNTS.upgrades} PERMANENT UPGRADES`, 640, 252, 15, '#ffd23d');
  panel(ctx, 390, 290, 500, 118);
  text(ctx, 'HOW TO PLAY', 640, 312, 18, '#fff');
  text(ctx, 'SPACE / CLICK — jump (double-jump with Feather Boots)', 640, 336, 15, '#ffe9b0', 'center', 'normal');
  text(ctx, 'SHIFT — dash away from the farmer    ↓ — hide in a haystack', 640, 358, 15, '#ffe9b0', 'center', 'normal');
  text(ctx, 'Dodge fences, knives & the oven. Outrun 2 bosses. Reach the window!', 640, 380, 15, '#ffe9b0', 'center', 'normal');
  // Permanent upgrade shop: click a card to buy with banked wishbones.
  panel(ctx, 300, 424, 680, 120);
  text(ctx, `🪶 WISHBONE BANK: ${meta.wishbones}      (earn 1 per 500m + 1 per boss)`, 640, 446, 16, '#fff');
  UPGRADES.forEach((u, i) => {
    const owned = meta.bought[u.id] || 0;
    const x = 320 + i * 220;
    const afford = meta.wishbones >= u.cost && owned < u.max;
    ctx.fillStyle = afford ? 'rgba(46,158,79,0.5)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x, 462, 200, 66, 10);
    ctx.fill();
    ctx.strokeStyle = '#e8a33d';
    roundRect(ctx, x, 462, 200, 66, 10);
    ctx.stroke();
    text(ctx, `${u.icon} ${u.name}  ${owned}/${u.max}`, x + 100, 480, 14, '#fff');
    text(ctx, owned >= u.max ? 'MAXED' : `cost ${u.cost} 🪶 — click to buy`, x + 100, 502, 13, owned >= u.max ? '#7fae4c' : '#ffd23d');
    text(ctx, u.desc, x + 100, 520, 11, '#ffe9b0', 'center', 'normal');
  });
  if (best > 0) text(ctx, `BEST SCORE: ${best}`, 640, 566, 18, '#ffd23d');
  const pulse = 0.6 + 0.4 * Math.sin(run.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(30,18,8,0.8)';
  roundRect(ctx, 400, 584, 480, 44, 12);
  ctx.fill();
  text(ctx, '▶  PRESS SPACE OR CLICK TO START  ◀', 640, 606, 24, '#fff');
  ctx.restore();
  text(ctx, 'An original game — art, music and code made for this bounty. No files loaded from the network.', 640, 680, 13, '#ffe9b0', 'center', 'normal');
}

function drawRelicChoice(ctx, run) {
  drawWorldScene(ctx, run);
  ctx.fillStyle = 'rgba(20,10,4,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 90, 700, 70);
  text(ctx, '🎉 ' + run.relicOffer, 640, 116, 26, '#ffd23d');
  text(ctx, 'Choose one relic — press 1, 2 or 3, or click a card:', 640, 144, 17, '#fff');
  run.relicChoices.forEach((relic, i) => {
    const x = 240 + i * 280;
    panel(ctx, x, 190, 250, 300);
    text(ctx, relic.icon, x + 125, 260, 64);
    text(ctx, relic.name, x + 125, 320, 21, '#ffd23d');
    // Wrap the description over two lines.
    const words = relic.desc.split(' ');
    let line = '';
    let ly = 360;
    for (const w of words) {
      if ((line + ' ' + w).trim().length > 26) {
        text(ctx, line.trim(), x + 125, ly, 15, '#fff', 'center', 'normal');
        ly += 22;
        line = w;
      } else line += ' ' + w;
    }
    if (line.trim()) text(ctx, line.trim(), x + 125, ly, 15, '#fff', 'center', 'normal');
    text(ctx, `[ ${i + 1} ]`, x + 125, 450, 18, '#7fd4ff');
  });
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,10,4,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 440, 260, 400, 160);
  text(ctx, 'PAUSED', 640, 300, 40, '#ffd23d');
  text(ctx, 'P / Esc — resume      R — restart run', 640, 350, 17, '#fff');
  text(ctx, 'M — mute music', 640, 380, 15, '#ffe9b0', 'center', 'normal');
}

function drawEnd(ctx, run, best, escaped) {
  drawWorldScene(ctx, run);
  ctx.fillStyle = escaped ? 'rgba(20,60,20,0.55)' : 'rgba(60,10,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 340, 130, 600, 380);
  text(ctx, escaped ? '🎉 ESCAPED! 🎉' : '😱 CAUGHT! 😱', 640, 180, 46, escaped ? '#7fd47f' : '#ff6b6b');
  text(ctx, escaped
    ? 'You burst through the kitchen window into the autumn fields —'
    : 'Farmer Jed finally got his Thanksgiving dinner…',
    640, 226, 18, '#fff');
  text(ctx, escaped ? 'free, fat and fabulous. The farm will have to eat tofu.' : '…but turkeys never stay caught for long. Run again!', 640, 252, 16, '#ffe9b0', 'center', 'normal');
  text(ctx, `SCORE  ${Math.floor(run.score)}`, 640, 310, 30, '#ffd23d');
  text(ctx, `Distance ${Math.floor(run.distance)}m   •   Corn ${run.corn}   •   Relics ${run.relics.length}`, 640, 352, 17, '#fff');
  text(ctx, `Wishbones banked this run: +${run.wishbonesEarned}`, 640, 382, 17, '#ffd23d');
  text(ctx, `Best score: ${best}`, 640, 410, 16, '#fff');
  const pulse = 0.6 + 0.4 * Math.sin(run.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, '▶  PRESS R OR CLICK TO RUN AGAIN  ◀', 640, 462, 22, '#fff');
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(run, screen, meta, best) {
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      if (screen === SCREEN_TITLE) drawTitle(ctx, run, meta, best);
      else if (screen === SCREEN_RELIC) drawRelicChoice(ctx, run);
      else if (screen === SCREEN_PAUSED) { drawWorldScene(ctx, run); drawHud(ctx, run); drawPaused(ctx); }
      else if (screen === SCREEN_CAUGHT) drawEnd(ctx, run, best, false);
      else if (screen === SCREEN_ESCAPED) drawEnd(ctx, run, best, true);
      else { drawWorldScene(ctx, run); drawHud(ctx, run); }
    },
    // Clickable zones the main loop asks about, in game coordinates.
    upgradeCardAt(x, y) {
      if (y < 462 || y > 528) return -1;
      for (let i = 0; i < UPGRADES.length; i += 1) {
        const cx = 320 + i * 220;
        if (x >= cx && x <= cx + 200) return i;
      }
      return -1;
    },
    relicCardAt(x, y) {
      if (y < 190 || y > 490) return -1;
      for (let i = 0; i < 3; i += 1) {
        const cx = 240 + i * 280;
        if (x >= cx && x <= cx + 250) return i;
      }
      return -1;
    },
  };
}
