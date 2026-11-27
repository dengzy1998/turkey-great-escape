// The run itself: physics, spawning, collisions, the farmer's pursuit,
// boss triggers, relic choices and the wishbone bank. Rendering lives in
// render.js, drawing lives in sprites.js — this file only decides what is.
import {
  BASE_SPEED, BOSS_1_AT, BOSS_2_AT, ESCAPE_AT, FARMER_CATCH, FARMER_START,
  GRAVITY, GROUND_Y, HEARTS_START, HIDE_GAIN, JUMP_V, DOUBLE_JUMP_V,
  KNIFE_COST, MAX_SPEED, SCORE_CORN, SCORE_FEATHER, SCORE_PER_METRE,
  STAGES, STUMBLE_COST, TURKEY_X, VIEW_W, DASH_GAIN, WISHBONE_PER_500M,
} from './config.js';
import { createRandom } from './random.js';
import { createTractorBoss, createOvenBoss, updateTractorBoss, updateOvenBoss } from './bosses.js';
import { drawRelicChoices } from './relics.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_RELIC = 'relic';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

// Collision boxes: width, height above ground, and whether it hurts.
export const OBSTACLE_BOX = {
  fence: { w: 56, h: 56, hurt: true },
  haybale: { w: 56, h: 52, hurt: true },
  pumpkin: { w: 48, h: 40, hurt: true },
  mud: { w: 88, h: 12, hurt: false },
  barrel: { w: 40, h: 42, hurt: true },
  chicken: { w: 30, h: 34, hurt: false },
  knifedrop: { w: 26, h: 70, hurt: true },
  cleaver: { w: 30, h: 120, hurt: true },
  ovenjet: { w: 44, h: 90, hurt: true },
  pot: { w: 44, h: 34, hurt: true },
  rollingpin: { w: 56, h: 14, hurt: true },
  mousetrap: { w: 52, h: 30, hurt: true },
};

export function stageFor(distance) {
  for (const s of STAGES) if (distance < s.to) return s;
  return STAGES[STAGES.length - 1];
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const run = {
    rng,
    seed,
    screen: SCREEN_TITLE,
    time: 0,
    distance: 0,
    scrollX: 0,
    score: 0,
    corn: 0,
    hearts: HEARTS_START,
    farmer: FARMER_START,
    dashCharge: 1,
    dashCooldownMax: 2.4,
    dashTimer: 0,
    speed: BASE_SPEED,
    stage: STAGES[0],
    turkey: { y: GROUND_Y, vy: 0, grounded: true, jumpsUsed: 0, hiding: false, hideTimer: 0, hideCooldown: 0, invuln: 0, dashing: false },
    entities: [],
    pickups: [],
    haystacks: [],
    particles: [],
    floats: [],
    boss: null,
    bossBeaten: { tractor: false, oven: false },
    relics: [],
    relicChoices: [],
    relicOffer: '',
    message: '',
    messageTimer: 0,
    canDoubleJump: false,
    magnet: false,
    hidePower: 1,
    shield: false,
    shieldPerStage: false,
    shieldReady: false,
    wishbonesEarned: 0,
    runPhase: 0,
    spawnIn: 1.2,
    mudSlowTimer: 0,
    events: [],
    lastStage: STAGES[0].id,
    muted: false,
  };
  return run;
}

export function startRun(run, meta, seed) {
  const fresh = createWorld(seed === undefined ? Math.floor(Math.random() * 4294967296) : seed);
  Object.assign(run, fresh, {
    screen: SCREEN_PLAY,
    hearts: HEARTS_START + (meta?.bonusHearts || 0),
    farmer: Math.max(5, FARMER_START - (meta?.headStart || 0)),
    dashCooldownMax: 2.4 / (1 + (meta?.dashTraining || 0)),
  });
  run.events.push({ name: 'start' });
}

export function backToTitle(run) {
  run.screen = SCREEN_TITLE;
  run.entities = [];
  run.pickups = [];
  run.haystacks = [];
  run.boss = null;
  run.particles = [];
  run.floats = [];
}

function addFloat(run, x, y, text, color = '#fff') {
  run.floats.push({ x, y, text, color, t: 0 });
}

function burst(run, x, y, color, n = 10) {
  for (let i = 0; i < n; i += 1) {
    run.particles.push({
      x, y,
      vx: run.rng.range(-160, 160),
      vy: run.rng.range(-260, -40),
      t: 0, life: run.rng.range(0.4, 0.9),
      color, size: run.rng.range(2, 5),
    });
  }
}

function hurtTurkey(run, cost, why) {
  const t = run.turkey;
  if (t.invuln > 0 || t.hiding) return false;
  if (run.shieldReady) {
    run.shieldReady = false;
    run.message = 'Pumpkin Shield saved you!';
    run.messageTimer = 2;
    run.events.push({ name: 'shield' });
    burst(run, TURKEY_X, t.y - 40, '#e8862e', 12);
    t.invuln = 1.2;
    return false;
  }
  run.hearts -= 1;
  run.farmer = Math.min(FARMER_CATCH, run.farmer + cost);
  t.invuln = 1.6;
  run.events.push({ name: 'stumble' });
  burst(run, TURKEY_X, t.y - 30, '#fff3c4', 12);
  addFloat(run, TURKEY_X, t.y - 80, why, '#ff6b6b');
  if (run.hearts <= 0) endRun(run, false);
  return true;
}

function endRun(run, escaped) {
  run.screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
  run.wishbonesEarned = Math.floor(run.distance / 500) * WISHBONE_PER_500M
    + (run.bossBeaten.tractor ? 1 : 0) + (run.bossBeaten.oven ? 1 : 0);
  run.events.push({ name: escaped ? 'escaped' : 'caught' });
  if (escaped) burst(run, TURKEY_X, run.turkey.y - 60, '#ffd23d', 40);
  else burst(run, TURKEY_X, run.turkey.y - 40, '#fff3c4', 24);
}

function spawnObstacle(run, x) {
  const stage = run.stage.id;
  let kinds;
  if (stage === 'farmyard') kinds = ['fence', 'haybale', 'pumpkin', 'mud', 'chicken', 'barrel'];
  else if (stage === 'orchard') kinds = ['fence', 'haybale', 'pumpkin', 'barrel', 'chicken', 'mud', 'rollingpin'];
  else kinds = ['pot', 'mousetrap', 'cleaver', 'ovenjet', 'rollingpin', 'knifedrop'];
  const kind = run.rng.pick(kinds);
  const e = { kind, x, phase: run.rng.range(0, 6.28), roll: 0, timer: 0, state: 'live', y: GROUND_Y };
  if (kind === 'knifedrop') { e.state = 'warn'; e.timer = 0.9; e.y = -80; }
  if (kind === 'ovenjet') { e.state = 'warn'; e.timer = 0.6; }
  if (kind === 'cleaver') { e.y = 120; }
  run.entities.push(e);
}

function spawnPickupRow(run, x) {
  const n = run.rng.int(3, 5);
  const high = run.rng.chance(0.4);
  for (let i = 0; i < n; i += 1) {
    run.pickups.push({
      kind: run.rng.chance(0.12) ? 'feather' : 'corn',
      x: x + i * 46,
      y: high ? GROUND_Y - 150 : GROUND_Y - 46,
    });
  }
}

function spawnHaystack(run, x) {
  run.haystacks.push({ x, w: 88 });
}

function maybeSpawn(run) {
  run.spawnIn -= run.speed / 50 / 60; // metres until the next spawn
  if (run.spawnIn > 0) return;
  // The gap must outrun one full jump (0.76 s of travel) plus a margin,
  // or two obstacles in a row become unjumpable at high speed.
  const minGapMetres = (0.76 * run.speed + 220) / 50;
  run.spawnIn = minGapMetres + run.rng.range(0, 2.5);
  const x = VIEW_W + 120; // fixed offset: random jitter would break the gap
  const roll = run.rng.next();
  if (roll < 0.55) spawnObstacle(run, x);
  else if (roll < 0.8) spawnPickupRow(run, x);
  else if (roll < 0.9) { spawnObstacle(run, x); spawnPickupRow(run, x + 160); }
  else spawnHaystack(run, x);
}

function collide(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function turkeyBox(run) {
  const t = run.turkey;
  return { x: TURKEY_X - 20, y: t.y - 62, w: 40, h: 62 };
}

function updateEntities(run, dt) {
  const t = run.turkey;
  const box = turkeyBox(run);
  const scroll = run.speed * dt * (t.dashing ? 1.7 : 1);
  for (const e of run.entities) {
    e.x -= scroll;
    if (e.kind === 'barrel' || e.kind === 'rollingpin') { e.roll += dt * 6; }
    if (e.kind === 'chicken' && Math.abs(e.x - TURKEY_X) < 120) e.x += dt * 260; // it flees
    if (e.kind === 'knifedrop') {
      if (e.state === 'warn') {
        e.timer -= dt;
        if (e.timer <= 0) { e.state = 'falling'; run.events.push({ name: 'knife' }); }
      } else if (e.state === 'falling') {
        e.y += dt * 1500;
        if (e.y >= GROUND_Y - 70) { e.state = 'stuck'; e.timer = 0.5; }
      } else {
        e.timer -= dt;
        if (e.timer <= 0) e.dead = true;
      }
    }
    if (e.kind === 'ovenjet') {
      e.timer -= dt;
      if (e.state === 'warn' && e.timer <= 0) { e.state = 'fire'; e.timer = 0.8; }
      else if (e.state === 'fire' && e.timer <= 0) { e.state = 'warn'; e.timer = run.rng.range(0.8, 1.4); }
    }
    if (e.x < -160) { e.dead = true; continue; }
    const b = OBSTACLE_BOX[e.kind];
    let ex = e.x - b.w / 2;
    let ey = GROUND_Y - b.h;
    let ew = b.w;
    let eh = b.h;
    if (e.kind === 'knifedrop') {
      if (e.state !== 'falling' && e.state !== 'stuck') continue;
      ey = e.y;
      eh = 70;
    }
    if (e.kind === 'cleaver') {
      const swing = Math.sin(run.time * 4 + e.phase);
      if (Math.abs(swing) < 0.55) continue; // blade is up, safe to pass under
      ex = e.x - 15;
      ey = GROUND_Y - 120;
      ew = 30;
      eh = 120;
    }
    if (e.kind === 'ovenjet' && e.state !== 'fire') continue;
    if (e.kind === 'mud') {
      if (collide(box, { x: ex, y: ey, w: ew, h: eh })) run.mudSlowTimer = 0.25;
      continue;
    }
    if (e.kind === 'chicken') {
      if (collide(box, { x: ex, y: ey, w: ew, h: eh }) && t.invuln <= 0) {
        run.farmer = Math.min(FARMER_CATCH, run.farmer + 6);
        run.events.push({ name: 'alarm' });
        addFloat(run, e.x, GROUND_Y - 90, 'SQUAWK! +farmer', '#ffb347');
        e.dead = true;
      }
      continue;
    }
    if (b.hurt && collide(box, { x: ex, y: ey, w: ew, h: eh })) {
      hurtTurkey(run, e.kind === 'knifedrop' || e.kind === 'cleaver' ? KNIFE_COST : STUMBLE_COST,
        e.kind === 'knifedrop' || e.kind === 'cleaver' ? 'SLICED!' : 'STUMBLED!');
      e.dead = true;
      if (run.screen !== 'play') return;
    }
  }
  run.entities = run.entities.filter((e) => !e.dead);
}

function updatePickups(run, dt) {
  const t = run.turkey;
  const box = turkeyBox(run);
  const magnetR = run.magnet ? 130 : 60;
  for (const p of run.pickups) {
    p.x -= run.speed * dt * (t.dashing ? 1.7 : 1);
    const dx = p.x - TURKEY_X;
    const dy = p.y - (t.y - 30);
    if (run.magnet && Math.abs(dx) < magnetR && Math.abs(dy) < magnetR) {
      p.x += (TURKEY_X - p.x) * dt * 10;
      p.y += ((t.y - 30) - p.y) * dt * 10;
    }
    if (p.x < -40) { p.dead = true; continue; }
    if (Math.abs(dx) < 34 && Math.abs(dy) < 44) {
      p.dead = true;
      if (p.kind === 'corn') {
        run.corn += 1;
        run.score += SCORE_CORN;
        run.farmer = Math.max(0, run.farmer - 0.4);
        run.events.push({ name: 'corn' });
        addFloat(run, p.x, p.y - 20, '+10', '#ffd23d');
      } else {
        run.score += SCORE_FEATHER;
        run.events.push({ name: 'feather' });
        addFloat(run, p.x, p.y - 20, '+50 GOLDEN FEATHER', '#fff3c4');
        burst(run, p.x, p.y, '#fff3c4', 8);
      }
    }
  }
  run.pickups = run.pickups.filter((p) => !p.dead);
}

function updateHaystacks(run, dt) {
  const t = run.turkey;
  for (const h of run.haystacks) {
    h.x -= run.speed * dt * (t.dashing ? 1.7 : 1);
    if (h.x < -120) h.dead = true;
  }
  run.haystacks = run.haystacks.filter((h) => !h.dead);
}

function offerRelics(run, offer) {
  run.relicChoices = drawRelicChoices(run.rng, run.relics.map((r) => r.id));
  run.relicOffer = offer;
  run.screen = SCREEN_RELIC;
  run.events.push({ name: 'relic' });
}

export function applyRelicChoice(run, index) {
  const relic = run.relicChoices[index];
  if (!relic) return;
  relic.apply(run);
  run.relics.push(relic);
  run.message = `Relic: ${relic.name}!`;
  run.messageTimer = 2.5;
  run.screen = SCREEN_PLAY;
  run.relicChoices = [];
}

function updateBosses(run, dt) {
  if (!run.bossBeaten.tractor && !run.boss && run.distance >= BOSS_1_AT) {
    run.boss = createTractorBoss();
    run.events.push({ name: 'boss' });
    run.message = run.boss.name;
    run.messageTimer = 2.5;
  }
  if (!run.bossBeaten.oven && !run.boss && run.distance >= BOSS_2_AT) {
    run.boss = createOvenBoss();
    run.events.push({ name: 'boss' });
    run.message = run.boss.name;
    run.messageTimer = 2.5;
  }
  if (!run.boss) return;
  const boss = run.boss;
  if (boss.id === 'tractor') {
    updateTractorBoss(boss, run, dt,
      () => spawnObstacleAt(run, 'haybale'),
      () => spawnObstacleAt(run, 'knifedrop'));
  } else {
    updateOvenBoss(boss, run, dt,
      () => spawnObstacleAt(run, 'knifedrop'),
      () => spawnObstacleAt(run, 'ovenjet'));
  }
  if (boss.done) {
    run.bossBeaten[boss.id] = true;
    run.boss = null;
    if (run.shieldPerStage) run.shieldReady = true;
    offerRelics(run, boss.id === 'tractor' ? 'You outran Farmer Jed!' : 'You survived Chef Marge!');
  }
}

function spawnObstacleAt(run, kind) {
  const x = VIEW_W + run.rng.range(40, 200);
  const e = { kind, x, phase: run.rng.range(0, 6.28), roll: 0, timer: 0, state: 'live', y: GROUND_Y };
  if (kind === 'knifedrop') { e.state = 'warn'; e.timer = 0.9; e.y = -80; }
  if (kind === 'ovenjet') { e.state = 'warn'; e.timer = 0.6; }
  run.entities.push(e);
}

// One fixed step of the run. Input is an object of edge-triggered actions
// already read this frame: {jump, dash, hide, pause}.
export function updateWorld(run, input, dt) {
  run.time += dt;
  run.events.length = 0;
  if (run.messageTimer > 0) run.messageTimer -= dt;
  for (const p of run.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }
  run.particles = run.particles.filter((p) => p.t < p.life);
  for (const f of run.floats) { f.t += dt; f.y -= 30 * dt; }
  run.floats = run.floats.filter((f) => f.t < 1.2);

  if (run.screen === SCREEN_TITLE) {
    run.runPhase += dt;
    return;
  }
  if (run.screen === SCREEN_PAUSED) {
    if (input.pause) run.screen = SCREEN_PLAY;
    return;
  }
  if (run.screen === SCREEN_RELIC) {
    if (input.choice !== undefined && input.choice !== null) applyRelicChoice(run, input.choice);
    return;
  }
  if (run.screen === SCREEN_CAUGHT || run.screen === SCREEN_ESCAPED) return;
  if (run.screen !== SCREEN_PLAY) return;

  if (input.pause) { run.screen = SCREEN_PAUSED; return; }

  const t = run.turkey;
  run.runPhase += dt;
  run.speed = Math.min(MAX_SPEED, BASE_SPEED + run.distance * 0.14);
  const wasGrounded = t.grounded;

  // Farmer pressure: he gains ground unless you keep moving and eating.
  run.farmer = Math.min(FARMER_CATCH, run.farmer + dt * 0.35);
  if (run.farmer >= 70 && !run.alarmOn) {
    run.alarmOn = true;
    run.events.push({ name: 'alarm' });
  }
  if (run.farmer < 55) run.alarmOn = false;
  if (run.farmer >= FARMER_CATCH) {
    const caught = hurtTurkey(run, 0, 'CAUGHT!');
    if (run.screen !== SCREEN_PLAY) return;
    if (caught) run.farmer = 40;
  }

  // Dash: a burst of speed that also buys distance from the farmer.
  if (input.dash && run.dashCharge >= 1 && !t.dashing) {
    t.dashing = true;
    t.dashTimer = 0.28;
    run.dashCharge = 0;
    run.farmer = Math.max(0, run.farmer - DASH_GAIN);
    run.events.push({ name: 'dash' });
  }
  if (t.dashing) {
    t.dashTimer -= dt;
    if (t.dashTimer <= 0) t.dashing = false;
  }
  run.dashCharge = Math.min(1, run.dashCharge + dt / run.dashCooldownMax);

  // Jump / double jump.
  if (input.jump) {
    if (t.grounded) {
      t.vy = JUMP_V;
      t.grounded = false;
      t.jumpsUsed = 1;
      run.events.push({ name: 'jump' });
    } else if (run.canDoubleJump && t.jumpsUsed === 1) {
      t.vy = DOUBLE_JUMP_V;
      t.jumpsUsed = 2;
      run.events.push({ name: 'doubleJump' });
      burst(run, TURKEY_X, t.y, '#fff3c4', 6);
    }
  }
  t.vy += GRAVITY * dt;
  t.y += t.vy * dt;
  if (t.y >= GROUND_Y) {
    t.y = GROUND_Y;
    t.vy = 0;
    t.grounded = true;
    t.jumpsUsed = 0;
  } else {
    t.grounded = false;
  }

  // Hiding in a haystack: the farmer loses the trail.
  if (t.hideCooldown > 0) t.hideCooldown -= dt;
  if (input.hide && t.hideCooldown <= 0 && t.grounded) {
    const near = run.haystacks.find((h) => Math.abs(h.x - TURKEY_X) < 70);
    if (near) {
      t.hiding = true;
      t.hideTimer = 1.1;
      t.hideCooldown = 4;
      run.farmer = Math.max(0, run.farmer - HIDE_GAIN * run.hidePower);
      run.events.push({ name: 'hide' });
      addFloat(run, TURKEY_X, t.y - 90, 'HIDDEN!', '#7fae4c');
    }
  }
  if (t.hiding) {
    t.hideTimer -= dt;
    if (t.hideTimer <= 0) t.hiding = false;
  }
  if (t.invuln > 0) t.invuln -= dt;

  // Advance the escape.
  if (run.mudSlowTimer > 0) run.mudSlowTimer -= dt;
  const mudFactor = run.mudSlowTimer > 0 ? 0.55 : 1;
  const advance = run.speed * dt * (t.dashing ? 1.7 : 1) * (t.hiding ? 0.25 : 1) * mudFactor;
  run.distance += advance / 50;
  run.scrollX += advance;
  run.score += (advance / 50) * SCORE_PER_METRE;
  run.stage = stageFor(run.distance);
  if (run.stage.id !== run.lastStage) {
    run.lastStage = run.stage.id;
    run.message = `${run.stage.name} — keep running!`;
    run.messageTimer = 2.2;
    if (run.shieldPerStage) run.shieldReady = true;
  }

  if (!run.boss) maybeSpawn(run);
  updateEntities(run, dt);
  if (run.screen !== SCREEN_PLAY) return;
  updatePickups(run, dt);
  updateHaystacks(run, dt);
  updateBosses(run, dt);
  if (run.screen !== SCREEN_PLAY) return;

  if (run.distance >= ESCAPE_AT) {
    endRun(run, true);
  }
}
