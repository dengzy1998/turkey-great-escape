// Autopilot / demo driver: plays the run with no human attached, so the
// game can be exercised end to end and a live-play screenshot taken.
// Jumps are timed by time-to-impact, not distance: the turkey jumps when
// the nearest threat is ~0.38 s away, which centres the obstacle crossing
// on the jump's apex however fast the run gets. It dashes when the farmer
// closes in, hides when a haystack is near and the farmer is close, and
// double-jumps (with Feather Boots) when a second obstacle waits below.
import { TURKEY_X } from './config.js';
import { OBSTACLE_BOX } from './world.js';

// Barrels and rolling pins spin as they scroll, but they travel at world
// speed like every other obstacle: a faster-closing obstacle would shrink
// the landing gap below one jump's length and make pairs unjumpable.
const CLOSING_EXTRA = {};
const APEX_TIME = 0.38; // seconds from jump to the top of the arc

export function createAutopilot() {
  let lastJumpAt = -10;
  return {
    decide(run, now) {
      const input = { jump: false, dash: false, hide: false, pause: false, choice: null };
      if (run.screen !== 'play') {
        if (run.screen === 'relic' && run.relicChoices.length) input.choice = 0;
        if (run.screen === 'title') input.jump = true; // start the run
        if (run.screen === 'caught' || run.screen === 'escaped') input.jump = true;
        return input;
      }
      const t = run.turkey;
      if (run.farmer >= 78 && run.dashCharge >= 1) input.dash = true;
      const nearHay = run.haystacks.find((h) => Math.abs(h.x - TURKEY_X) < 60);
      if (nearHay && run.farmer >= 60 && t.hideCooldown <= 0 && t.grounded) input.hide = true;
      if (t.hiding) return input;

      // Nearest hurting threat ahead of the turkey, by time to impact.
      let threat = null;
      let threatTti = Infinity;
      for (const e of run.entities) {
        const lead = e.x - TURKEY_X;
        if (lead < -40 || lead > 420) continue;
        const box = OBSTACLE_BOX[e.kind];
        if (!box || !box.hurt) continue;
        if (e.kind === 'knifedrop' && e.state !== 'falling' && e.state !== 'stuck') continue;
        if (e.kind === 'ovenjet' && e.state !== 'fire') continue;
        if (e.kind === 'cleaver' && Math.abs(Math.sin(run.time * 4 + e.phase)) < 0.55) continue;
        const closing = run.speed * (1 + (CLOSING_EXTRA[e.kind] || 0));
        const tti = lead / closing;
        if (tti < threatTti) { threat = e; threatTti = tti; }
      }
      if (threat && now - lastJumpAt > 0.28) {
        if (t.grounded && threatTti < APEX_TIME) {
          input.jump = true;
          lastJumpAt = now;
        } else if (!t.grounded && run.canDoubleJump && t.jumpsUsed === 1 && t.vy > 0 && threatTti < 0.3) {
          input.jump = true; // second flap over a stacked obstacle
          lastJumpAt = now;
        }
      }
      // A knife falling straight at the turkey: dash clear, else hop.
      for (const e of run.entities) {
        if (e.kind === 'knifedrop' && e.state === 'falling' && Math.abs(e.x - TURKEY_X) < 70 && t.grounded) {
          if (run.dashCharge >= 1) input.dash = true;
          else if (now - lastJumpAt > 0.28) { input.jump = true; lastJumpAt = now; }
        }
      }
      return input;
    },
  };
}
