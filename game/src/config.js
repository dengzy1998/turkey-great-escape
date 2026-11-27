// Gobble & Gone — shared tuning and content tables.
// Every number that shapes the run lives here, so the rest of the game
// reads like a recipe instead of a pile of magic constants.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const TURKEY_X = 320;
export const GRAVITY = 2500;
export const JUMP_V = -950;
export const DOUBLE_JUMP_V = -820;
export const BASE_SPEED = 340;
export const MAX_SPEED = 620;
export const STEP = 1 / 60;

// What the title screen brags about. Keep these honest: they must match
// the content the game actually ships.
export const CONTENT_COUNTS = {
  stages: 3,
  bosses: 2,
  relics: 6,
  obstacles: 12,
  upgrades: 3,
  endings: 2,
};

// Stage bands, in metres of escape. The farmyard gives way to the barn
// and orchard, then to the kitchen where the oven waits.
export const STAGES = [
  { id: 'farmyard', name: 'FARMYARD', from: 0, to: 600, sky: ['#ffd9a0', '#ff9d5c'], ground: '#8a5a2b', grass: '#7fae4c' },
  { id: 'orchard', name: 'BARN & ORCHARD', from: 600, to: 1400, sky: ['#ffc98a', '#e2703a'], ground: '#6e4a22', grass: '#5f9440' },
  { id: 'kitchen', name: 'THE KITCHEN', from: 1400, to: 2400, sky: ['#f7e3c2', '#d9a05b'], ground: '#9c6b3f', grass: '#b98a5a' },
];

export const BOSS_1_AT = 1300; // metres: Farmer Jed fires up the tractor
export const BOSS_2_AT = 2050; // metres: Chef Marge guards the Great Oven
export const ESCAPE_AT = 2350; // metres: the open kitchen window

export const HEARTS_START = 3;
export const FARMER_START = 30; // proximity 0..100; 100 means caught
export const FARMER_CATCH = 100;
export const STUMBLE_COST = 14;
export const KNIFE_COST = 20;
export const HIDE_GAIN = 34;
export const DASH_GAIN = 8;

export const SCORE_PER_METRE = 1;
export const SCORE_CORN = 10;
export const SCORE_FEATHER = 50;
export const SCORE_BOSS = 250;
export const WISHBONE_PER_500M = 1;

// Obstacle kinds the spawner may place, per stage. Twelve in all.
export const OBSTACLE_KINDS = [
  'fence', 'haybale', 'pumpkin', 'mud', 'barrel', 'chicken',
  'knifedrop', 'cleaver', 'ovenjet', 'pot', 'rollingpin', 'mousetrap',
];

export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b4420',
  turkeyWing: '#5d3a1a',
  tailA: '#c96a1e',
  tailB: '#e8a33d',
  tailC: '#7a3b12',
  wattle: '#d92626',
  beak: '#f2a007',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2f4d6d',
  farmerSkin: '#f0c08a',
  farmerHat: '#8a6d3b',
  chefWhite: '#f5f0e6',
  ovenIron: '#4a4a52',
  fireA: '#ff7b1c',
  fireB: '#ffc93d',
  corn: '#ffd23d',
  feather: '#fff3c4',
  danger: '#d92626',
  good: '#2e9e4f',
};
