// Mouse and keyboard input for TerraBloom Garden.
import { CROP_LIST } from './crops.js';
import { plantSeed, waterPlot, harvestPlot, pullWeed, refillCan, endDay } from './state.js';
import { plotAt, pondAt } from './render.js';

export function attachInput(canvas, state, ui, syncHud, playSound) {
  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    ui.mouse = pos;
    ui.hover = plotAt(pos.x, pos.y);
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouse = { x: -1, y: -1 };
    ui.hover = -1;
  });

  canvas.addEventListener('click', (event) => {
    const pos = canvasPos(event);
    const index = plotAt(pos.x, pos.y);
    if (pondAt(pos.x, pos.y)) {
      state.message = refillCan(state);
      playSound(state.message.startsWith('Refilled') ? 'water' : 'error');
      syncHud();
      return;
    }
    if (index < 0) return;
    const plot = state.plots[index];
    if (plot.weed) {
      state.message = pullWeed(state, index) ?? state.message;
      playSound('pull');
      syncHud();
      return;
    }
    if (state.tool === 'plant') {
      state.message = plantSeed(state, index);
      playSound(state.message.startsWith('Planted') ? 'plant' : 'error');
    } else if (state.tool === 'water') {
      state.message = waterPlot(state, index);
      if (state.message.startsWith('Watered')) {
        const rect = canvas.getBoundingClientRect();
        ui.spawnDroplets(pos.x, pos.y);
        playSound('water');
      } else {
        playSound('error');
      }
    } else if (state.tool === 'harvest') {
      state.message = harvestPlot(state, index);
      playSound(state.message.startsWith('Harvested') ? 'harvest' : 'error');
    }
    syncHud();
  });

  document.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '6') {
      state.selectedSeed = CROP_LIST[Number(key) - 1];
      state.tool = 'plant';
      state.message = `Picked ${state.selectedSeed} seeds. Click an empty plot to plant.`;
      syncHud();
    } else if (key === 'w') {
      state.tool = 'water';
      state.message = 'Watering can in hand. Click a planted plot to water it.';
      syncHud();
    } else if (key === 'h') {
      state.tool = 'harvest';
      state.message = 'Harvest basket in hand. Click a ripe crop to pick it.';
      syncHud();
    } else if (key === 'r') {
      state.message = refillCan(state);
      playSound(state.message.startsWith('Refilled') ? 'water' : 'error');
      syncHud();
    } else if (key === ' ') {
      event.preventDefault();
      state.message = endDay(state);
      playSound('day');
      syncHud();
    }
  });

  document.getElementById('endDayBtn').addEventListener('click', () => {
    state.message = endDay(state);
    playSound('day');
    syncHud();
  });
  document.getElementById('againBtn').addEventListener('click', () => {
    window.location.href = window.location.pathname;
  });
}
