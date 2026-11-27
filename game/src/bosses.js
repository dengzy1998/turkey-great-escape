// The two boss encounters. Each is a timed set-piece the world enters at
// a distance marker and leaves when its timer runs out: survive it and the
// run offers a relic choice. Boss 1 is a chase; boss 2 is a gauntlet.
import { SCORE_BOSS } from './config.js';

// Boss 1 — Farmer Jed's tractor: the farmer rides up behind the turkey
// and hurls hay bales while the tractor's speed forces a sprint. The
// farmer's proximity climbs the whole time; dashing and clean jumps hold it.
export function createTractorBoss() {
  return {
    id: 'tractor',
    name: 'BOSS: FARMER JED’S TRACTOR',
    duration: 18,
    time: 0,
    throwTimer: 1.2,
    tractorX: -160,
    done: false,
  };
}

export function updateTractorBoss(boss, run, dt, spawnHayBale, spawnKnife) {
  boss.time += dt;
  boss.tractorX = Math.min(-40, boss.tractorX + dt * 60);
  // The tractor's roar pushes the farmer closer; sprinting holds him off.
  run.farmer = Math.min(96, run.farmer + dt * 2.2);
  boss.throwTimer -= dt;
  if (boss.throwTimer <= 0) {
    boss.throwTimer = run.rng.range(1.4, 2.2);
    if (run.rng.chance(0.65)) spawnHayBale();
    else spawnKnife();
  }
  if (boss.time >= boss.duration) {
    boss.done = true;
    run.score += SCORE_BOSS;
    run.message = 'You outran the tractor! +250';
    run.messageTimer = 2.5;
  }
}

// Boss 2 — Chef Marge and the Great Oven: knife volleys rain from the
// ceiling rails while oven jets blast from the floor grates. Stand your
// ground, keep moving, and the window opens.
export function createOvenBoss() {
  return {
    id: 'oven',
    name: 'BOSS: CHEF MARGE & THE GREAT OVEN',
    duration: 22,
    time: 0,
    volleyTimer: 1.0,
    jetTimer: 0.8,
    chefX: 1080,
    done: false,
  };
}

export function updateOvenBoss(boss, run, dt, spawnKnife, spawnOvenJet) {
  boss.time += dt;
  boss.volleyTimer -= dt;
  boss.jetTimer -= dt;
  if (boss.volleyTimer <= 0) {
    boss.volleyTimer = run.rng.range(1.1, 1.8);
    const count = run.rng.int(2, 3);
    for (let i = 0; i < count; i += 1) spawnKnife();
  }
  if (boss.jetTimer <= 0) {
    boss.jetTimer = run.rng.range(0.9, 1.5);
    spawnOvenJet();
  }
  // Marge paces the kitchen, cleaver raised.
  boss.chefX = 1080 + Math.sin(boss.time * 1.4) * 120;
  if (boss.time >= boss.duration) {
    boss.done = true;
    run.score += SCORE_BOSS;
    run.message = 'Marge gives up! The window is open! +250';
    run.messageTimer = 2.5;
  }
}
