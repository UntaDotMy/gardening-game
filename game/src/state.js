// Game state for TerraBloom Garden: one garden of 16 plots in 4 beds,
// a coin purse, a seed pouch, a harvest basket and a watering can.
import { CROPS, CROP_LIST, GOAL_COINS, START_COINS, START_SEEDS, CAN_CAPACITY, TOTAL_DAYS, rollWeather, seasonOf, growthRate } from './crops.js';

export const PLOT_COUNT = 16;
export const BEDS = 4;
export const PLOTS_PER_BED = 4;

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0, weed: false };
}

export function createGame() {
  return {
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvested: {},
    earned: 0,
    can: CAN_CAPACITY,
    tool: 'plant',
    selectedSeed: 'tomato',
    weather: 'Sunny',
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    message: 'Welcome to your garden. Pick a seed, plant it, water it, and harvest when it is ripe.',
    over: false,
    won: false,
    daysPlayed: 0,
  };
}

export function season(state) {
  return seasonOf(state.day);
}

export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= CROPS[plot.crop].growDays;
}

export function plotProgress(plot) {
  if (!plot.crop) return 0;
  return Math.min(1, plot.growth / CROPS[plot.crop].growDays);
}

export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (state.over) return 'The season is over. Start a new garden to keep playing.';
  if (plot.weed) return 'A weed is in the way. Pull it out first.';
  if (plot.crop) return 'Something is already growing here.';
  const crop = CROPS[state.selectedSeed];
  if ((state.seeds[crop.id] ?? 0) <= 0) return `No ${crop.name} seeds left. Buy more from the seed pouch.`;
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.moisture = 25;
  return `Planted a ${crop.name} seed. Water it so it grows.`;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (state.over) return 'The season is over. Start a new garden to keep playing.';
  if (state.can <= 0) return 'The watering can is empty. Refill it at the pond (R).';
  if (!plot.crop) return 'Nothing planted here to water.';
  if (plot.moisture >= 100) return 'This soil is already soaked.';
  state.can -= 1;
  plot.moisture = 100;
  return `Watered the ${CROPS[plot.crop].name}. It will grow overnight.`;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (state.over) return 'The season is over. Start a new garden to keep playing.';
  if (!plot.crop) return 'Nothing to harvest here.';
  if (!isRipe(plot)) return `The ${CROPS[plot.crop].name} is not ripe yet. Give it more days and water.`;
  const crop = CROPS[plot.crop];
  state.coins += crop.sellPrice;
  state.earned += crop.sellPrice;
  state.harvested[crop.id] = (state.harvested[crop.id] ?? 0) + 1;
  state.plots[index] = emptyPlot();
  return `Harvested a ${crop.name} for ${crop.sellPrice} coins.`;
}

export function pullWeed(state, index) {
  const plot = state.plots[index];
  if (!plot.weed) return null;
  plot.weed = false;
  return 'Pulled out the weed. The plot is clear again.';
}

export function refillCan(state) {
  if (state.over) return 'The season is over. Start a new garden to keep playing.';
  if (state.can >= CAN_CAPACITY) return 'The watering can is already full.';
  state.can = CAN_CAPACITY;
  return 'Refilled the watering can at the pond.';
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.over) return 'The season is over. Start a new garden to keep playing.';
  if (state.coins < crop.seedCost) return `A ${crop.name} seed costs ${crop.seedCost} coins. Not enough coins yet.`;
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
}

// One day passes: weather rolls, watered crops grow, soil dries out,
// rain waters everything, and a weed may sprout on an empty plot.
export function endDay(state, random = Math.random) {
  if (state.over) return state.message;
  const todaySeason = season(state);
  for (const plot of state.plots) {
    if (plot.crop && plot.moisture > 0) {
      plot.growth += growthRate(CROPS[plot.crop], todaySeason);
      if (plot.growth > CROPS[plot.crop].growDays) plot.growth = CROPS[plot.crop].growDays;
    }
    plot.moisture = Math.max(0, plot.moisture - 35);
  }
  state.day += 1;
  state.daysPlayed += 1;
  state.weather = rollWeather(random);
  if (state.weather === 'Rainy') {
    for (const plot of state.plots) plot.moisture = 100;
  }
  const empty = state.plots.map((p, i) => (p.crop === null && !p.weed ? i : -1)).filter((i) => i >= 0);
  if (empty.length > 0 && random() < 0.3) {
    state.plots[empty[Math.floor(random() * empty.length)]].weed = true;
  }
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.coins >= GOAL_COINS;
    state.message = state.won
      ? `Harvest Festival! You finished with ${state.coins} coins and beat the ${GOAL_COINS} coin goal.`
      : `The season ended with ${state.coins} coins, short of the ${GOAL_COINS} coin goal. Try a new garden.`;
    return state.message;
  }
  const seasonNow = season(state);
  state.message = state.weather === 'Rainy'
    ? `Day ${state.day} of ${TOTAL_DAYS}, ${seasonNow}. Rain fell overnight and watered every bed.`
    : `Day ${state.day} of ${TOTAL_DAYS}, ${seasonNow}. A ${state.weather.toLowerCase()} day. Water any thirsty crops.`;
  return state.message;
}

export function harvestTotal(state) {
  return CROP_LIST.reduce((sum, id) => sum + (state.harvested[id] ?? 0), 0);
}
