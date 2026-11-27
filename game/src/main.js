// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens:
// title, play, relic choice, paused, caught, escaped.
//
// ?seed=N fixes the run's randomness. ?shot=start|play|boss|end stages a
// scene for a screenshot instead of running the loop, paints it twice and
// sets window.__shotReady. ?demo=1 hands control to the autopilot so the
// game plays itself (live play-test and live-play screenshots).
import { STEP } from './config.js';
import { createSound } from './audio.js';
import {
  ACTION_DASH, ACTION_HIDE, ACTION_JUMP, ACTION_MUTE,
  ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import {
  SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_RELIC,
  SCREEN_TITLE, applyRelicChoice, createWorld, startRun, updateWorld,
} from './world.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createAutopilot } from './autopilot.js';
import { UPGRADES, loadBest, loadMeta, saveBest, saveMeta } from './relics.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demo = params.get('demo') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sound = createSound();
const input = createInput(canvas);
const renderer = createRenderer(canvas);
const autopilot = createAutopilot();

let meta = loadMeta();
let best = loadBest();
let run = createWorld(seed);
let screen = SCREEN_TITLE;
let musicStarted = false;

function announce(text) {
  status.textContent = text;
}

function bankWishbones() {
  meta.wishbones += run.wishbonesEarned;
  saveMeta(meta);
}

function playEvents() {
  for (const event of run.events) {
    if (event.name === 'start') { sound.startMusic(); musicStarted = true; }
    else if (event.name === 'escaped' || event.name === 'caught') {
      sound.play(event.name);
      sound.stopMusic();
      musicStarted = false;
      bankWishbones();
      if (Math.floor(run.score) > best) { best = Math.floor(run.score); saveBest(best); }
    } else {
      sound.play(event.name);
    }
  }
}

function buyUpgrade(index) {
  const upgrade = UPGRADES[index];
  if (!upgrade) return;
  const owned = meta.bought[upgrade.id] || 0;
  if (owned >= upgrade.max || meta.wishbones < upgrade.cost) return;
  meta.wishbones -= upgrade.cost;
  meta.bought[upgrade.id] = owned + 1;
  upgrade.apply(meta);
  saveMeta(meta);
  sound.play('relic');
}

function readInput() {
  const frame = {
    jump: input.pressed(ACTION_JUMP) || input.consumeTouchJump(),
    dash: input.pressed(ACTION_DASH),
    hide: input.held(ACTION_HIDE),
    pause: input.pressed(ACTION_PAUSE),
    choice: null,
  };
  for (let i = 1; i <= 3; i += 1) {
    if (input.pressed(`choice${i}`)) frame.choice = i - 1;
  }
  if (input.pressed(ACTION_MUTE)) {
    const muted = sound.toggleMute();
    run.muted = muted;
    if (!muted && screen === SCREEN_PLAY && !musicStarted) { sound.startMusic(); musicStarted = true; }
  }
  if (input.pressed(ACTION_RESTART) && (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED || screen === SCREEN_PAUSED)) {
    startRun(run, meta);
    screen = SCREEN_PLAY;
  }
  return frame;
}

function readClicks(frame) {
  const click = input.consumeClick();
  if (!click) return;
  sound.unlock();
  if (screen === SCREEN_TITLE) {
    const card = renderer.upgradeCardAt(click.x, click.y);
    if (card >= 0) { buyUpgrade(card); return; }
    startRun(run, meta);
    screen = SCREEN_PLAY;
    announce('The escape begins! Jump the fences, dodge the knives.');
  } else if (screen === SCREEN_RELIC) {
    const card = renderer.relicCardAt(click.x, click.y);
    if (card >= 0 && run.relicChoices[card]) frame.choice = card;
  } else if (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) {
    startRun(run, meta);
    screen = SCREEN_PLAY;
  } else if (screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
  }
}

function runShot(name) {
  const staged = stageShot(name, meta, best);
  run = staged.run;
  screen = staged.screen;
  if (staged.best !== undefined) best = staged.best;
  let painted = 0;
  function paint() {
    renderer.draw(run, screen, meta, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runDemo() {
  // Autopilot plays a real run from the title screen onward.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      acc -= STEP;
      const auto = autopilot.decide(run, run.time);
      if (run.screen === SCREEN_TITLE && auto.jump) {
        startRun(run, meta);
        screen = SCREEN_PLAY;
      } else if ((run.screen === SCREEN_CAUGHT || run.screen === SCREEN_ESCAPED) && auto.jump) {
        startRun(run, meta);
        screen = SCREEN_PLAY;
      } else {
        updateWorld(run, auto, STEP);
        screen = run.screen;
      }
      playEvents();
      if (run.distance >= 2350 || run.screen === SCREEN_ESCAPED || run.screen === SCREEN_CAUGHT) {
        window.__demoDone = true;
        window.__demoResult = JSON.stringify({
          screen: run.screen,
          distance: Math.floor(run.distance),
          score: Math.floor(run.score),
          corn: run.corn,
          hearts: run.hearts,
          relics: run.relics.map((r) => r.id),
          bosses: run.bossBeaten,
        });
      }
    }
    renderer.draw(run, screen, meta, best);
    if (!window.__demoDone) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

const MAX_FRAME = 0.25;
let last = performance.now();
let acc = 0;

function frame(now) {
  const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;
  acc += elapsed;
  while (acc >= STEP) {
    acc -= STEP;
    const frameInput = readInput();
    readClicks(frameInput);
    if (screen === SCREEN_TITLE && frameInput.jump) {
      sound.unlock();
      startRun(run, meta);
      screen = SCREEN_PLAY;
      announce('The escape begins! Jump the fences, dodge the knives.');
    } else if (screen === SCREEN_RELIC && frameInput.choice !== null) {
      applyRelicChoice(run, frameInput.choice);
      screen = SCREEN_PLAY;
    } else {
      updateWorld(run, frameInput, STEP);
      screen = run.screen;
    }
    playEvents();
    input.endFrame();
  }
  renderer.draw(run, screen, meta, best);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else if (demo) runDemo();
else requestAnimationFrame(frame);
