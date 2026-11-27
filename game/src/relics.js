// Relics (picked mid-run) and permanent upgrades (bought between runs
// with banked wishbones). Six relics, three upgrades — the counts the
// title screen promises. A relic is a plain data object; the world applies
// its effect through flags on the run state.
export const RELICS = [
  {
    id: 'feather-boots', name: 'Feather Boots', icon: '🪶',
    desc: 'Double jump! Press jump again in mid-air for a second flap.',
    apply(run) { run.canDoubleJump = true; },
  },
  {
    id: 'wishbone-charm', name: 'Wishbone Charm', icon: '🍗',
    desc: 'A lucky wishbone: +1 heart right now, up to 5.',
    apply(run) { run.hearts = Math.min(5, run.hearts + 1); },
  },
  {
    id: 'corn-magnet', name: 'Corn Magnet', icon: '🌽',
    desc: 'Corn and feathers fly to you from twice as far away.',
    apply(run) { run.magnet = true; },
  },
  {
    id: 'gobble-dash', name: 'Gobble Dash', icon: '💨',
    desc: 'Dash recharges twice as fast. Zoom away from the farmer.',
    apply(run) { run.dashCooldownMax *= 0.5; },
  },
  {
    id: 'hay-camo', name: 'Hay Camo', icon: '🌾',
    desc: 'Hiding in hay works twice as well: the farmer loses your trail faster.',
    apply(run) { run.hidePower = 2; },
  },
  {
    id: 'pumpkin-shield', name: 'Pumpkin Shield', icon: '🎃',
    desc: 'A hollow pumpkin on your head: absorb one hit per stage, free.',
    apply(run) { run.shield = true; run.shieldPerStage = true; },
  },
];

export const UPGRADES = [
  {
    id: 'extra-heart', name: 'Sturdy Drumstick', icon: '❤️',
    desc: 'Start every run with +1 heart.',
    cost: 3, max: 2,
    apply(meta) { meta.bonusHearts = (meta.bonusHearts || 0) + 1; },
  },
  {
    id: 'head-start', name: 'Head Start', icon: '🏃',
    desc: 'Farmer starts 15m further back.',
    cost: 2, max: 2,
    apply(meta) { meta.headStart = (meta.headStart || 0) + 15; },
  },
  {
    id: 'dash-training', name: 'Dash Training', icon: '⚡',
    desc: 'Dash recharges 25% faster.',
    cost: 2, max: 2,
    apply(meta) { meta.dashTraining = (meta.dashTraining || 0) + 0.25; },
  },
];

export const META_KEY = 'gobble-gone-meta-v1';
export const BEST_KEY = 'gobble-gone-best-v1';

export function loadMeta() {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return { wishbones: 0, bought: {}, bonusHearts: 0, headStart: 0, dashTraining: 0 };
    const parsed = JSON.parse(raw);
    return {
      wishbones: parsed.wishbones || 0,
      bought: parsed.bought || {},
      bonusHearts: parsed.bonusHearts || 0,
      headStart: parsed.headStart || 0,
      dashTraining: parsed.dashTraining || 0,
    };
  } catch {
    return { wishbones: 0, bought: {}, bonusHearts: 0, headStart: 0, dashTraining: 0 };
  }
}

export function saveMeta(meta) {
  try { window.localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* private mode */ }
}

export function loadBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}

export function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private mode */ }
}

// Pick three relics the run does not already own, at random.
export function drawRelicChoices(rng, ownedIds) {
  const pool = RELICS.filter((r) => !ownedIds.includes(r.id));
  const choices = [];
  while (choices.length < 3 && pool.length > 0) {
    const i = Math.floor(rng.next() * pool.length);
    choices.push(pool.splice(i, 1)[0]);
  }
  return choices;
}
