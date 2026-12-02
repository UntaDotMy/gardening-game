// Deterministic screenshot scenes for TerraBloom Garden.
// ?shot=start shows a fresh garden on Day 1, ?shot=play a busy mid-season
// garden with crops at several stages, and ?shot=end a late-season garden
// full of ripe crops. No randomness: the same URL always shows the same garden.
import { createGame, emptyPlot } from './state.js';

function setPlot(state, index, crop, growth, moisture) {
  state.plots[index] = { crop, growth, moisture, weed: false };
}

export function shotState(kind) {
  const state = createGame();
  if (kind === 'start') {
    state.day = 1;
    state.weather = 'Sunny';
    state.tool = 'water';
    state.selectedSeed = 'tomato';
    state.message = 'Day 1 of Spring. The beds are tilled and ready — plant your first seeds.';
    return state;
  }
  if (kind === 'play') {
    state.day = 9;
    state.weather = 'Sunny';
    state.coins = 214;
    state.can = 6;
    state.tool = 'water';
    state.selectedSeed = 'pumpkin';
    state.seeds = { tomato: 2, carrot: 3, pumpkin: 1, sunflower: 2, strawberry: 1, corn: 2 };
    state.harvested = { carrot: 3, tomato: 2 };
    state.earned = 48;
    // A garden at every stage: seed, sprout, growing, flowering and ripe.
    setPlot(state, 0, 'tomato', 1.5, 100); // growing, watered
    setPlot(state, 1, 'carrot', 2, 90); // ripe
    setPlot(state, 2, 'pumpkin', 0.5, 60); // sprout
    setPlot(state, 3, 'sunflower', 3.4, 100); // flowering
    setPlot(state, 4, 'strawberry', 2.2, 30); // growing, thirsty
    setPlot(state, 5, 'corn', 4, 80); // ripe
    setPlot(state, 6, 'tomato', 3, 100); // flowering
    setPlot(state, 7, 'carrot', 0, 25); // just planted
    setPlot(state, 8, 'sunflower', 1.2, 70); // sprout
    setPlot(state, 9, 'pumpkin', 4.2, 40); // growing
    setPlot(state, 10, 'strawberry', 3, 100); // ripe
    setPlot(state, 11, 'corn', 2.4, 55); // growing
    state.plots[12] = { crop: null, growth: 0, moisture: 0, weed: true };
    setPlot(state, 13, 'tomato', 0.8, 45); // sprout
    state.plots[14] = emptyPlot();
    setPlot(state, 15, 'carrot', 2, 100); // ripe
    state.message = 'Day 9 of Summer. Carrots and corn are ripe — harvest them before the day ends.';
    return state;
  }
  if (kind === 'end') {
    state.day = 26;
    state.weather = 'Sunny';
    state.coins = 587;
    state.can = 9;
    state.tool = 'harvest';
    state.selectedSeed = 'pumpkin';
    state.seeds = { tomato: 1, carrot: 2, pumpkin: 0, sunflower: 1, strawberry: 0, corn: 1 };
    state.harvested = { tomato: 6, carrot: 8, pumpkin: 2, sunflower: 3, strawberry: 5, corn: 4 };
    state.earned = 547;
    setPlot(state, 0, 'pumpkin', 5, 90); // ripe
    setPlot(state, 1, 'tomato', 3, 100); // ripe
    setPlot(state, 2, 'sunflower', 4, 85); // ripe
    setPlot(state, 3, 'corn', 4, 70); // ripe
    setPlot(state, 4, 'strawberry', 3, 100); // ripe
    setPlot(state, 5, 'pumpkin', 3.6, 50); // flowering
    setPlot(state, 6, 'carrot', 2, 95); // ripe
    setPlot(state, 7, 'tomato', 2.4, 60); // growing
    setPlot(state, 8, 'corn', 3.2, 80); // flowering
    setPlot(state, 9, 'pumpkin', 5, 100); // ripe
    setPlot(state, 10, 'sunflower', 2.8, 45); // growing
    setPlot(state, 11, 'strawberry', 1.8, 65); // growing
    setPlot(state, 12, 'carrot', 2, 90); // ripe
    setPlot(state, 13, 'tomato', 3, 100); // ripe
    setPlot(state, 14, 'pumpkin', 1.5, 55); // growing
    setPlot(state, 15, 'corn', 4, 75); // ripe
    state.message = 'Day 26 of Winter. The harvest is rich — 587 coins, nearly at the 600 coin goal.';
    return state;
  }
  return state;
}
