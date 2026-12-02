// Crop catalogue for TerraBloom Garden: every crop has its own schedule,
// price and seasons it loves or hates, so choosing what to plant is a real choice.
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 600;
export const START_COINS = 40;
export const CAN_CAPACITY = 10;

export const CROPS = {
  tomato: {
    id: 'tomato', name: 'Tomato', color: '#d43d2a', leaf: '#2f7d32',
    growDays: 3, seedCost: 4, sellPrice: 12,
    loved: ['Summer'], hated: ['Winter'],
    blurb: 'Fast and steady, loves the summer sun.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', color: '#e67e22', leaf: '#3f9e4d',
    growDays: 2, seedCost: 3, sellPrice: 8,
    loved: ['Spring'], hated: ['Summer'],
    blurb: 'Quickest crop of all, best in spring soil.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', color: '#e67e22', leaf: '#2e7d32',
    growDays: 5, seedCost: 8, sellPrice: 26,
    loved: ['Autumn'], hated: ['Spring'],
    blurb: 'Slow and heavy, the autumn prize crop.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', color: '#f1c40f', leaf: '#2f7d32',
    growDays: 4, seedCost: 5, sellPrice: 16,
    loved: ['Summer'], hated: ['Winter'],
    blurb: 'Tall and bright, a summer showpiece.',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', color: '#e0218a', leaf: '#2f8f3a',
    growDays: 3, seedCost: 6, sellPrice: 18,
    loved: ['Spring'], hated: ['Autumn'],
    blurb: 'Sweet and valuable, happiest in spring.',
  },
  corn: {
    id: 'corn', name: 'Sweetcorn', color: '#f7dc6f', leaf: '#3d9950',
    growDays: 4, seedCost: 7, sellPrice: 20,
    loved: ['Summer', 'Autumn'], hated: ['Winter'],
    blurb: 'Tall stalks that pay well late in the year.',
  },
};

export const CROP_LIST = ['tomato', 'carrot', 'pumpkin', 'sunflower', 'strawberry', 'corn'];

// Starting seed pouch: enough to fill the first beds without buying.
export const START_SEEDS = { tomato: 4, carrot: 4, pumpkin: 2, sunflower: 3, strawberry: 3, corn: 2 };

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

// Growth points a watered crop gains in one day: 2 in a loved season,
// half a point in a hated one, 1 otherwise.
export function growthRate(crop, season) {
  if (crop.loved.includes(season)) return 2;
  if (crop.hated.includes(season)) return 0.5;
  return 1;
}

// Growth stage 0..4 from progress 0..1: seed, sprout, growing, flowering, ripe.
export function stageOf(progress) {
  if (progress <= 0) return 0;
  if (progress < 0.25) return 1;
  if (progress < 0.5) return 2;
  if (progress < 0.85) return 3;
  return 4;
}

export const WEATHERS = ['Sunny', 'Cloudy', 'Rainy'];

export function rollWeather(random) {
  const r = random();
  if (r < 0.55) return 'Sunny';
  if (r < 0.8) return 'Cloudy';
  return 'Rainy';
}
