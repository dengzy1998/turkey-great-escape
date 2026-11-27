// Staged scenes for screenshots: each builds a real run state and paints
// it with the game's own renderer — the same code path a player sees.
// ?shot=title | play | boss | end, with &seed=N for a fixed layout.
// The loop paints twice, then sets window.__shotReady for the capturer.
import { BOSS_1_AT, BOSS_2_AT, GROUND_Y, STAGES, TURKEY_X } from './config.js';
import { createWorld, stageFor, startRun } from './world.js';
import { createRandom } from './random.js';
import { drawRelicChoices } from './relics.js';

function seedRun(seed, distance, setup) {
  const run = createWorld(seed);
  const meta = { bonusHearts: 1, headStart: 15, dashTraining: 0.25 };
  startRun(run, meta);
  run.distance = distance;
  run.scrollX = distance * 50;
  run.stage = stageFor(distance);
  run.corn = 14;
  run.time = 3.2;
  setup(run);
  // Score follows the game's own rule: 1 per metre + 10 per corn.
  run.score = Math.floor(distance + run.corn * 10);
  return run;
}

function busyPlayfield(run) {
  // A mid-run moment at 900m: fence ahead, corn arc overhead, a knife
  // telegraph, the farmer closing in, dash half-charged.
  run.farmer = 72;
  run.dashCharge = 0.55;
  run.hearts = 2;
  run.turkey.y = GROUND_Y - 120;
  run.turkey.vy = -200;
  run.turkey.grounded = false;
  run.entities = [
    { kind: 'fence', x: TURKEY_X + 260, phase: 0, roll: 0, timer: 0, state: 'live', y: GROUND_Y },
    { kind: 'haybale', x: TURKEY_X + 430, phase: 0, roll: 0, timer: 0, state: 'live', y: GROUND_Y },
    { kind: 'pumpkin', x: TURKEY_X + 620, phase: 0, roll: 0, timer: 0, state: 'live', y: GROUND_Y },
    { kind: 'knifedrop', x: TURKEY_X + 150, phase: 0, roll: 0, timer: 0.4, state: 'warn', y: -80 },
    { kind: 'barrel', x: TURKEY_X + 800, phase: 0, roll: 0.8, timer: 0, state: 'live', y: GROUND_Y },
    { kind: 'mud', x: TURKEY_X + 950, phase: 0, roll: 0, timer: 0, state: 'live', y: GROUND_Y },
  ];
  run.pickups = [
    { kind: 'corn', x: TURKEY_X + 60, y: GROUND_Y - 150 },
    { kind: 'corn', x: TURKEY_X + 106, y: GROUND_Y - 170 },
    { kind: 'corn', x: TURKEY_X + 152, y: GROUND_Y - 170 },
    { kind: 'corn', x: TURKEY_X + 198, y: GROUND_Y - 150 },
    { kind: 'feather', x: TURKEY_X + 520, y: GROUND_Y - 120 },
  ];
  run.haystacks = [{ x: TURKEY_X + 700, w: 88 }];
  run.message = 'BARN & ORCHARD — keep running!';
  run.messageTimer = 2;
}

function bossField(run) {
  // The oven boss at full boil: Chef Marge, the Great Oven, knife volleys
  // and floor jets, the turkey dashing through the middle of it.
  run.farmer = 64;
  run.hearts = 2;
  run.dashCharge = 1;
  run.turkey.dashing = true;
  run.turkey.y = GROUND_Y;
  run.boss = {
    id: 'oven', name: 'BOSS: CHEF MARGE & THE GREAT OVEN',
    duration: 22, time: 9.4, volleyTimer: 0.4, jetTimer: 0.3, chefX: 1060, done: false,
  };
  run.entities = [
    { kind: 'knifedrop', x: TURKEY_X + 120, phase: 0, roll: 0, timer: 0.3, state: 'warn', y: -80 },
    { kind: 'knifedrop', x: TURKEY_X + 420, phase: 0, roll: 0, timer: 0.5, state: 'warn', y: -80 },
    { kind: 'ovenjet', x: TURKEY_X + 260, phase: 0, roll: 0, timer: 0.5, state: 'fire', y: GROUND_Y },
    { kind: 'ovenjet', x: TURKEY_X + 560, phase: 1.2, roll: 0, timer: 0.4, state: 'warn', y: GROUND_Y },
    { kind: 'cleaver', x: TURKEY_X + 700, phase: 0.6, roll: 0, timer: 0, state: 'live', y: 120 },
    { kind: 'pot', x: TURKEY_X + 860, phase: 0, roll: 0, timer: 0, state: 'live', y: GROUND_Y },
  ];
  run.pickups = [
    { kind: 'corn', x: TURKEY_X + 90, y: GROUND_Y - 46 },
    { kind: 'corn', x: TURKEY_X + 136, y: GROUND_Y - 46 },
    { kind: 'feather', x: TURKEY_X + 340, y: GROUND_Y - 150 },
  ];
  run.message = 'BOSS: CHEF MARGE & THE GREAT OVEN';
  run.messageTimer = 2;
}

export function stageShot(name, meta, best) {
  const seed = 20261127;
  if (name === 'title') {
    const run = createWorld(seed);
    run.time = 1.5;
    run.screen = 'title';
    return { run, screen: 'title', meta, best };
  }
  if (name === 'boss') {
    const run = seedRun(seed, BOSS_2_AT + 40, bossField);
    return { run, screen: 'play', meta, best };
  }
  if (name === 'end') {
    const run = seedRun(seed, 2352, (r) => {
      r.screen = 'escaped';
      r.score = 2480;
      r.corn = 23;
      r.wishbonesEarned = 6;
      r.relics = [{ id: 'feather-boots', icon: '🪶' }, { id: 'corn-magnet', icon: '🌽' }];
      r.entities = [];
      r.pickups = [];
      // The turkey is out of the kitchen and back in the autumn fields.
      r.stage = STAGES[0];
    });
    // Keep score and best consistent: this staged escape scored 2480.
    run.score = 2480;
    return { run, screen: 'escaped', meta, best: Math.max(best, 2480) };
  }
  // Default: the busy play shot.
  const run = seedRun(seed, 900, busyPlayfield);
  run.relics = [{ id: 'feather-boots', icon: '🪶' }];
  return { run, screen: 'play', meta, best };
}

// Relic-choice staging, used by the play test only (not a screenshot).
export function stageRelicShot(seed) {
  const run = seedRun(seed, BOSS_1_AT + 20, (r) => {
    r.bossBeaten.tractor = true;
    r.relicChoices = drawRelicChoices(createRandom(seed), []);
    r.relicOffer = 'You outran Farmer Jed!';
    r.screen = 'relic';
  });
  return run;
}
