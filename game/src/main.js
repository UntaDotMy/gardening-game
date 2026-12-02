// Bootstrap for TerraBloom Garden: builds the HUD, runs the render loop
// and keeps the sidebar, calendar and garden canvas in step with the state.
import { CROPS, CROP_LIST, SEASONS, GOAL_COINS, TOTAL_DAYS, CAN_CAPACITY } from './crops.js';
import { createGame, season, harvestTotal } from './state.js';
import { drawGarden, plotRect } from './render.js';
import { attachInput } from './input.js';
import { playSound } from './sound.js';
import { shotState } from './shots.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const state = shot && ['start', 'play', 'end'].includes(shot) ? shotState(shot) : createGame();

const ui = {
  mouse: { x: -1, y: -1 },
  hover: -1,
  droplets: [],
  spawnDroplets(x, y) {
    for (let i = 0; i < 12; i++) {
      ui.droplets.push({ x: x - 10 + Math.random() * 20, y: y - 4, vy: 2 + Math.random() * 2, life: 22 });
    }
  },
};

const TOOLS = [
  { id: 'plant', label: 'Plant seeds', key: '1–6' },
  { id: 'water', label: 'Watering can', key: 'W' },
  { id: 'harvest', label: 'Harvest basket', key: 'H' },
];

function buildTools() {
  const box = document.getElementById('tools');
  box.innerHTML = '';
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'toolBtn';
    btn.dataset.tool = tool.id;
    btn.innerHTML = `<span></span><span class="key"></span>`;
    btn.querySelector('span').textContent = tool.label;
    btn.querySelector('.key').textContent = tool.key;
    btn.addEventListener('click', () => {
      state.tool = tool.id;
      state.message = tool.id === 'plant'
        ? 'Seed pouch in hand. Click an empty plot to plant.'
        : tool.id === 'water'
          ? 'Watering can in hand. Click a planted plot to water it.'
          : 'Harvest basket in hand. Click a ripe crop to pick it.';
      syncHud();
    });
    box.appendChild(btn);
  }
}

function buildSeeds() {
  const box = document.getElementById('seeds');
  box.innerHTML = '';
  CROP_LIST.forEach((id, i) => {
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'seedRow';
    row.dataset.seed = id;
    row.innerHTML = `<span class="seedDot"></span><span class="seedName"></span><span class="seedMeta"></span><button class="buyBtn" title="Buy one seed"></button>`;
    row.querySelector('.seedDot').style.background = crop.color;
    row.querySelector('.seedName').textContent = `${i + 1}. ${crop.name}`;
    row.querySelector('.seedMeta').textContent = `×${state.seeds[id] ?? 0} · ${crop.seedCost} coins`;
    const buy = row.querySelector('.buyBtn');
    buy.textContent = '+';
    buy.title = `Buy one ${crop.name} seed for ${crop.seedCost} coins`;
    buy.disabled = state.coins < crop.seedCost || state.over;
    buy.addEventListener('click', (event) => {
      event.stopPropagation();
      if (state.coins < crop.seedCost) { state.message = `A ${crop.name} seed costs ${crop.seedCost} coins.`; syncHud(); return; }
      state.coins -= crop.seedCost;
      state.seeds[id] = (state.seeds[id] ?? 0) + 1;
      state.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
      playSound('plant');
      syncHud();
    });
    row.addEventListener('click', () => {
      state.selectedSeed = id;
      state.tool = 'plant';
      state.message = `Picked ${crop.name} seeds. ${crop.blurb}`;
      syncHud();
    });
    box.appendChild(row);
  });
}

function buildCalendar() {
  const cal = document.getElementById('calendar');
  cal.innerHTML = '';
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const cell = document.createElement('div');
    const s = SEASONS[Math.floor((d - 1) / 7)];
    cell.className = `calDay ${s.toLowerCase()}${d < state.day ? ' done' : ''}${d === state.day ? ' today' : ''}`;
    cell.innerHTML = `<span></span><span class="mark"></span>`;
    cell.querySelector('span').textContent = `Day ${d}`;
    cell.querySelector('.mark').textContent = d === 1 || d % 7 === 1 ? s : (d < state.day ? '✓' : '·');
    cal.appendChild(cell);
  }
}

function syncHud() {
  document.getElementById('coinsStat').textContent = `${state.coins} coins`;
  document.getElementById('dayStat').textContent = `Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS} · ${season(state)}`;
  const weatherIcon = state.weather === 'Rainy' ? 'Rainy' : state.weather === 'Cloudy' ? 'Cloudy' : 'Sunny';
  document.getElementById('weatherStat').textContent = weatherIcon;
  document.getElementById('goalStat').textContent = `Goal ${GOAL_COINS} coins · ${Math.min(100, Math.round((state.coins / GOAL_COINS) * 100))}%`;
  document.getElementById('message').textContent = state.message;
  document.getElementById('canGauge').innerHTML = `Watering can: ${state.can} / ${CAN_CAPACITY}<div class="gaugeBar"><div class="gaugeFill" style="width:${(state.can / CAN_CAPACITY) * 100}%"></div></div>`;
  document.querySelectorAll('.toolBtn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  });
  document.querySelectorAll('.seedRow').forEach((row) => {
    const crop = CROPS[row.dataset.seed];
    row.classList.toggle('selected', row.dataset.seed === state.selectedSeed && state.tool === 'plant');
    row.querySelector('.seedMeta').textContent = `×${state.seeds[row.dataset.seed] ?? 0} · ${crop.seedCost} coins`;
    row.querySelector('.buyBtn').disabled = state.coins < crop.seedCost || state.over;
  });
  const harvestBox = document.getElementById('harvest');
  harvestBox.innerHTML = '';
  const anyHarvest = CROP_LIST.some((id) => (state.harvested[id] ?? 0) > 0);
  if (!anyHarvest) {
    harvestBox.innerHTML = '<div class="harvestRow"><span>Nothing harvested yet.</span><span></span></div>';
  } else {
    for (const id of CROP_LIST) {
      const n = state.harvested[id] ?? 0;
      if (n === 0) continue;
      const row = document.createElement('div');
      row.className = 'harvestRow';
      row.innerHTML = `<span></span><span></span>`;
      row.querySelector('span').textContent = CROPS[id].name;
      row.querySelectorAll('span')[1].textContent = `×${n} · ${n * CROPS[id].sellPrice} coins`;
      harvestBox.appendChild(row);
    }
  }
  document.getElementById('earnedLine').textContent = `Harvested ${harvestTotal(state)} crops · earned ${state.earned} coins`;
  buildCalendar();
  const banner = document.getElementById('banner');
  if (state.over) {
    banner.classList.add('hidden');
    document.getElementById('overlay').classList.remove('hidden');
    document.getElementById('overlayTitle').textContent = state.won ? 'Harvest Festival!' : 'Season Over';
    document.getElementById('overlayText').textContent = `${state.message} You harvested ${harvestTotal(state)} crops and earned ${state.earned} coins across ${state.daysPlayed} days.`;
  } else {
    document.getElementById('overlay').classList.add('hidden');
    const ripe = state.plots.filter((p) => p.crop && p.growth >= CROPS[p.crop].growDays).length;
    if (ripe > 0) {
      banner.classList.remove('hidden');
      banner.textContent = `${ripe} crop${ripe === 1 ? ' is' : 's are'} ripe — harvest with the basket (H)`;
    } else {
      banner.classList.add('hidden');
    }
  }
}

buildTools();
buildSeeds();
syncHud();
attachInput(canvas, state, ui, syncHud, playSound);

// In a deterministic screenshot scene with the watering can chosen, rest the
// can over an empty plot so the screenshots show it in hand, clear of the plants.
if (shot && state.tool === 'water') {
  const r = plotRect(3, 2);
  ui.mouse = { x: r.x + r.w / 2 + 30, y: r.y + r.h / 2 };
  ui.hover = 14;
}

let startTime = null;
function frame(timestamp) {
  if (startTime === null) startTime = timestamp;
  const time = (timestamp - startTime) / 1000;
  for (const d of ui.droplets) { d.y += d.vy; d.life -= 1; }
  ui.droplets = ui.droplets.filter((d) => d.life > 0);
  drawGarden(ctx, state, ui, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
