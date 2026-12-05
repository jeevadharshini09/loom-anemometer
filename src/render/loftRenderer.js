import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE } from '../config.js';
import { computeDirectionalWind } from '../math.js';

/**
 * Draws the tapestry weaving loft background, rafters, hanging tapestries,
 * animated shuttle-weft airflow conduits, and EMP pulse waves.
 */
export function renderLoftBackground(ctx, state) {
  // Base wooden loft floor
  ctx.fillStyle = PALETTE.loftFloor;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Floorboards & subtle weft grid
  ctx.strokeStyle = PALETTE.loftFloorGrain;
  ctx.lineWidth = 1;
  for (let y = 170; y < CANVAS_HEIGHT; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
  for (let x = 48; x < CANVAS_WIDTH; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 170);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }

  // Upper loft tapestry wall alcove
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 175);
  wallGrad.addColorStop(0, '#120d0a');
  wallGrad.addColorStop(1, '#261c15');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 175);

  // Hanging tapestry panels in the background
  const tapestries = [
    { x: 64, w: 96, h: 122, color: PALETTE.tapestryIndigo },
    { x: 356, w: 72, h: 108, color: PALETTE.tapestryCrimson },
    { x: 532, w: 72, h: 108, color: PALETTE.tapestryCrimson },
    { x: 800, w: 96, h: 122, color: PALETTE.tapestryIndigo },
  ];

  for (const panel of tapestries) {
    ctx.fillStyle = panel.color;
    ctx.fillRect(panel.x, 38, panel.w, panel.h);
    ctx.strokeStyle = PALETTE.tapestryGold;
    ctx.lineWidth = 2;
    ctx.strokeRect(panel.x + 4, 42, panel.w - 8, panel.h - 8);

    // Woven diamond motif
    const cx = panel.x + panel.w / 2;
    const cy = 38 + panel.h / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 22);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(234, 219, 194, 0.45)';
    ctx.stroke();
  }

  // Timber ceiling beam separating tower gallery & loom floor
  ctx.fillStyle = PALETTE.timberBeam;
  ctx.fillRect(0, 168, CANVAS_WIDTH, 12);
  ctx.fillStyle = PALETTE.timberHighlight;
  ctx.fillRect(0, 168, CANVAS_WIDTH, 3);

  // Shuttle-weft airflow conduits between nodes and towers
  renderAirflowConduits(ctx, state);

  // Expanding EMP pulse wave
  if (state.emp.pulseWaveAlpha > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(
      state.emp.pulseOriginX,
      state.emp.pulseOriginY,
      state.emp.pulseWaveRadius,
      0,
      Math.PI * 2,
    );
    ctx.strokeStyle = `rgba(121, 194, 255, ${state.emp.pulseWaveAlpha.toFixed(3)})`;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }
}

function renderAirflowConduits(ctx, state) {
  const towerMap = new Map(state.towers.map((t) => [t.id, t]));

  for (const node of state.nodes) {
    for (const link of node.links) {
      const tower = towerMap.get(link.towerId);
      if (!tower) continue;

      const flow = computeDirectionalWind(
        node.angleDeg,
        link.channelAngleDeg,
        link.power,
        link.falloffDeg,
      );
      const strength = Math.min(1, flow / Math.max(1, link.power));

      ctx.save();
      // Base loom duct line
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(tower.x, tower.y + 26);
      ctx.strokeStyle = `rgba(94, 211, 198, ${(0.1 + strength * 0.45).toFixed(3)})`;
      ctx.lineWidth = 2 + strength * 4;
      ctx.stroke();

      // Animated wind stream dashes flowing toward the tower
      if (strength > 0.08) {
        ctx.setLineDash([10, 14]);
        ctx.lineDashOffset = -(state.elapsed * (45 + strength * 120));
        ctx.strokeStyle = PALETTE.windStream;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(tower.x, tower.y + 26);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
