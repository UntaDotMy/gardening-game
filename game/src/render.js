// Canvas rendering for TerraBloom Garden: sky, grass, four beds, the pond,
// and every crop drawn recognisably at each of its five growth stages.
import { CROPS, CAN_CAPACITY } from './crops.js';
import { isRipe, plotProgress, season } from './state.js';

export const BED_X = 48;
export const BED_Y = 106;
export const BED_W = 700;
export const BED_H = 98;
export const BED_GAP = 10;
export const PLOT_W = 166;
export const PLOT_GAP = 12;

export function plotRect(bed, col) {
  return {
    x: BED_X + 6 + col * (PLOT_W + PLOT_GAP),
    y: BED_Y + bed * (BED_H + BED_GAP) + 6,
    w: PLOT_W,
    h: BED_H - 12,
  };
}

export function plotAt(px, py) {
  for (let bed = 0; bed < 4; bed++) {
    for (let col = 0; col < 4; col++) {
      const r = plotRect(bed, col);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return bed * 4 + col;
    }
  }
  return -1;
}

export function pondAt(px, py) {
  const dx = (px - 868) / 86;
  const dy = (py - 205) / 64;
  return dx * dx + dy * dy <= 1;
}

// Deterministic speckles so the grass looks the same in every render.
function speckle(i) {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSeedDots(ctx, x, y) {
  ctx.fillStyle = '#6d4c2f';
  for (const [dx, dy] of [[-14, 4], [0, -2], [14, 4]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSprout(ctx, x, y, leafColor) {
  ctx.strokeStyle = '#2f7d32';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x, y - 6);
  ctx.stroke();
  leaf(ctx, x, y - 6, -0.6, 18, leafColor);
  leaf(ctx, x, y - 6, 0.6, 18, leafColor);
}

function drawGrowing(ctx, x, y, leafColor, tall) {
  const h = tall ? 34 : 24;
  ctx.strokeStyle = '#2f7d32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  leaf(ctx, x, y - h + 8, -0.9, 22, leafColor);
  leaf(ctx, x, y - h + 8, 0.9, 22, leafColor);
  leaf(ctx, x, y - h + 16, -0.5, 18, leafColor);
  leaf(ctx, x, y - h + 16, 0.5, 18, leafColor);
}

function drawFlowering(ctx, x, y, crop, tall) {
  drawGrowing(ctx, x, y, crop.leaf, tall);
  const top = y - (tall ? 34 : 24);
  ctx.fillStyle = crop.color;
  for (const [dx, dy] of [[-12, -4], [12, -4], [0, -10]]) {
    ctx.beginPath();
    ctx.arc(x + dx, top + dy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff8d0';
  ctx.beginPath();
  ctx.arc(x, top - 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

// The ripe plant: each crop has its own recognisable silhouette and fruit.
function drawRipe(ctx, x, y, crop, time) {
  const bob = Math.sin(time * 1.4 + x) * 1.5;
  const leafColor = crop.leaf;
  if (crop.id === 'tomato') {
    ctx.fillStyle = leafColor;
    for (const [dx, dy, r] of [[-16, -8, 16], [14, -10, 15], [0, -20, 17]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy + bob, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    for (const [dx, dy] of [[-14, -2], [10, -14], [2, 2], [18, 2]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy + bob, 7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'carrot') {
    ctx.strokeStyle = leafColor;
    ctx.lineWidth = 3;
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.quadraticCurveTo(x + Math.sin(a) * 14, y - 18, x + Math.sin(a) * 22, y - 30 + bob);
      ctx.stroke();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 2);
    ctx.lineTo(x + 9, y + 2);
    ctx.lineTo(x, y + 20);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, x - 18, y - 4, -0.5, 30, leafColor);
    leaf(ctx, x + 18, y - 4, 0.5, 30, leafColor);
    leaf(ctx, x, y - 12, -1.2, 26, leafColor);
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(x, y + 2 + bob, 26, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b95c14';
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y - 14 + bob); ctx.quadraticCurveTo(x + dx * 1.4, y + 2, x + dx, y + 18 + bob); ctx.stroke();
    }
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y - 44 + bob); ctx.stroke();
    leaf(ctx, x, y - 18, -0.8, 24, leafColor);
    leaf(ctx, x, y - 26, 0.8, 24, leafColor);
    const cx = x, cy = y - 50 + bob;
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'strawberry') {
    ctx.fillStyle = leafColor;
    for (const [dx, dy, r] of [[-14, -6, 13], [12, -8, 13], [0, -16, 14]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy + bob, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    for (const [dx, dy] of [[-12, 2], [8, -2], [0, 6], [16, 4]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy + bob, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + dx - 1, y + dy - 1 + bob, 2, 2);
      ctx.fillStyle = crop.color;
    }
  } else if (crop.id === 'corn') {
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y - 48 + bob); ctx.stroke();
    leaf(ctx, x, y - 20, -0.9, 30, leafColor);
    leaf(ctx, x, y - 30, 0.9, 30, leafColor);
    leaf(ctx, x, y - 40, -0.6, 24, leafColor);
    for (const dx of [-13, 13]) {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.ellipse(x + dx, y - 14 + bob, 7, 13, dx * 0.02, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = leafColor;
      ctx.beginPath(); ctx.ellipse(x + dx, y - 8 + bob, 8, 7, 0, 0, Math.PI); ctx.fill();
    }
  }
}

function drawPlant(ctx, crop, stage, progress, x, y, time) {
  const base = y + 22;
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(1.25, 1.25);
  ctx.translate(-x, -base);
  if (stage === 0) { drawSeedDots(ctx, x, base); }
  else if (stage === 1) { drawSprout(ctx, x, base, crop.leaf); }
  else if (stage === 2) { drawGrowing(ctx, x, base, crop.leaf, crop.id === 'sunflower' || crop.id === 'corn'); }
  else if (stage === 3) { drawFlowering(ctx, x, base, crop, crop.id === 'sunflower' || crop.id === 'corn'); }
  else { drawRipe(ctx, x, base, crop, time); }
  ctx.restore();
}

function drawWeed(ctx, x, y, time) {
  ctx.strokeStyle = '#5b8c3e';
  ctx.lineWidth = 3;
  const sway = Math.sin(time * 2 + x) * 2;
  for (const [dx, h] of [[-8, 26], [0, 34], [8, 26]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y + 20);
    ctx.quadraticCurveTo(x + dx + sway, y, x + dx + sway * 2, y - h);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('weed — click to pull', x, y + 38);
}

function drawWaterCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90c2';
  ctx.strokeStyle = '#2b5f86';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -6); ctx.lineTo(14, -6); ctx.lineTo(10, 14); ctx.lineTo(-18, 14); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 0); ctx.lineTo(34, -12); ctx.lineTo(38, -6); ctx.lineTo(16, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7fb8dd';
  ctx.fillRect(34, -16, 8, 7);
  ctx.beginPath();
  ctx.moveTo(-22, -2); ctx.quadraticCurveTo(-34, -2, -32, 8); ctx.quadraticCurveTo(-30, 14, -20, 12);
  ctx.stroke();
  ctx.fillStyle = '#2b5f86';
  ctx.font = 'bold 9px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WATER', -4, 8);
  ctx.restore();
}

export function drawGarden(ctx, state, ui, time) {
  const W = 980, H = 560;
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, 110);
  if (state.weather === 'Rainy') { sky.addColorStop(0, '#9fb4c4'); sky.addColorStop(1, '#c9d6de'); }
  else if (state.weather === 'Cloudy') { sky.addColorStop(0, '#a8d4ee'); sky.addColorStop(1, '#e8f3da'); }
  else { sky.addColorStop(0, '#7ec8f2'); sky.addColorStop(1, '#dff5c8'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 112);
  // Sun
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(905, 52, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(905 + Math.cos(a) * 38, 52 + Math.sin(a) * 38);
    ctx.lineTo(905 + Math.cos(a) * 48, 52 + Math.sin(a) * 48);
    ctx.stroke();
  }
  // Drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * (6 + i * 3) + i * 330) % 1100) - 60;
    const cy = 30 + i * 24;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy + 6, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass
  const grass = ctx.createLinearGradient(0, 112, 0, H);
  grass.addColorStop(0, '#8ed06b'); grass.addColorStop(1, '#6db84e');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 112, W, H - 112);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 160; i++) {
    const gx = speckle(i) * W;
    const gy = 120 + speckle(i + 500) * (H - 130);
    ctx.fillRect(gx, gy, 3, 3);
  }
  // Path along the bottom
  ctx.fillStyle = '#d9c08a';
  ctx.fillRect(0, 538, W, 22);
  ctx.fillStyle = '#c4a76b';
  for (let x = 10; x < W; x += 46) ctx.fillRect(x, 546, 26, 8);

  // Beds and plots
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  for (let bed = 0; bed < 4; bed++) {
    const by = BED_Y + bed * (BED_H + BED_GAP);
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.roundRect(BED_X - 8, by - 8, BED_W + 16, BED_H + 16, 12);
    ctx.fill();
    for (let col = 0; col < 4; col++) {
      const index = bed * 4 + col;
      const plot = state.plots[index];
      const r = plotRect(bed, col);
      const wet = plot.moisture > 40;
      ctx.fillStyle = wet ? '#5a3d22' : '#7d5a35';
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(r.x + 12, r.y + 14 + i * 16, r.w - 24, 2);
      }
      if (plot.weed) {
        drawWeed(ctx, r.x + r.w / 2, r.y + r.h / 2 - 6, time);
      } else if (plot.crop) {
        const crop = CROPS[plot.crop];
        const progress = plotProgress(plot);
        const stage = progress >= 1 ? 4 : (progress <= 0 ? 0 : progress < 0.25 ? 1 : progress < 0.5 ? 2 : progress < 0.85 ? 3 : 4);
        drawPlant(ctx, crop, stage, progress, r.x + r.w / 2, r.y + 8, time);
        if (isRipe(plot)) {
          const pulse = 1 + Math.sin(time * 3) * 0.06;
          ctx.save();
          ctx.strokeStyle = '#ffd94d';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(r.x + 3, r.y + 3, (r.w - 6) * pulse, (r.h - 6) * pulse, 8);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = '#ffe08a';
          ctx.font = 'bold 12px Trebuchet MS, Verdana, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('RIPE — click to harvest', r.x + r.w / 2, r.y + r.h - 6);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = 'bold 11px Trebuchet MS, Verdana, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(crop.name, r.x + 8, r.y + 14);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = 'bold 12px Trebuchet MS, Verdana, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty plot', r.x + r.w / 2, r.y + r.h / 2 + 4);
      }
      if (plot.moisture > 60 && plot.crop) {
        // Small blue droplet mark on well-watered plots.
        const dx = r.x + r.w - 14, dy = r.y + 12;
        ctx.fillStyle = '#3aa7e0';
        ctx.beginPath();
        ctx.moveTo(dx, dy - 6);
        ctx.quadraticCurveTo(dx + 6, dy + 3, dx, dy + 7);
        ctx.quadraticCurveTo(dx - 6, dy + 3, dx, dy - 6);
        ctx.fill();
      }
      if (ui.hover === index) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9);
        ctx.stroke();
      }
    }
  }

  // Pond with reeds, the watering can's refill spot
  ctx.fillStyle = '#4aa3d8';
  ctx.beginPath(); ctx.ellipse(868, 205, 86, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7cc4ea';
  ctx.beginPath(); ctx.ellipse(868, 198, 70, 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2f7d32'; ctx.lineWidth = 3;
  for (const [rx, ry, rh] of [[800, 170, 34], [812, 176, 28], [930, 168, 36], [940, 178, 26]]) {
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry - rh); ctx.stroke();
  }
  ctx.fillStyle = '#123a52';
  ctx.font = 'bold 14px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Pond — press R', 868, 208);
  ctx.fillText('to refill the can', 868, 226);

  // Wooden sign: season tip
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(806, 300, 10, 60);
  ctx.fillRect(920, 300, 10, 60);
  ctx.fillStyle = '#b98d54';
  ctx.beginPath(); ctx.roundRect(786, 286, 164, 74, 8); ctx.fill();
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 15px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${season(state)} — Day ${state.day}`, 868, 310);
  const tip = season(state) === 'Spring' ? 'Strawberries & carrots' : season(state) === 'Summer' ? 'Tomatoes & corn' : season(state) === 'Autumn' ? 'Pumpkins pay best' : 'Winter: rest the soil';
  ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('love this season:', 868, 330);
  ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(tip, 868, 348);

  // Rain streaks
  if (state.weather === 'Rainy') {
    ctx.strokeStyle = 'rgba(120,160,200,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (speckle(i + 900) * W + time * 90) % W;
      const ry = (speckle(i + 300) * 480 + time * 320) % 480 + 110;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 14);
      ctx.stroke();
    }
  }

  // Water droplets from the last watering
  for (const d of ui.droplets) {
    ctx.fillStyle = 'rgba(58,167,224,0.85)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Watering can in hand follows the mouse when the water tool is chosen
  if (state.tool === 'water' && ui.mouse.x >= 0) {
    const label = `can: ${state.can}/${CAN_CAPACITY}`;
    ctx.font = 'bold 12px Trebuchet MS, Verdana, sans-serif';
    const lw = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.roundRect(ui.mouse.x + 16, ui.mouse.y - 42, lw, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#123a52';
    ctx.textAlign = 'left';
    ctx.fillText(label, ui.mouse.x + 22, ui.mouse.y - 28);
    drawWaterCan(ctx, ui.mouse.x, ui.mouse.y - 10, 1);
  }
}
