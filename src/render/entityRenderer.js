import { GAME_CONFIG, PALETTE } from '../config.js';
import { degToRad } from '../math.js';

/**
 * Renders wind-speed towers, anemometer cup rotors, moving tangled warp threads,
 * and the player shuttle sprite.
 */
export function renderEntities(ctx, state, inputState = null) {
  renderTowers(ctx, state);
  renderWarpThreads(ctx, state);
  renderAnemometerNodes(ctx, state);
  renderPlayerShuttle(ctx, state, inputState);
}

function renderTowers(ctx, state) {
  const tolerance = state.levelMeta?.tolerance ?? GAME_CONFIG.equalizeTolerance;

  for (const tower of state.towers) {
    ctx.save();
    ctx.translate(tower.x, tower.y);

    // Tower housing
    const w = 136;
    const h = 72;
    ctx.fillStyle = PALETTE.towerFrame;
    ctx.strokeStyle = tower.balanced
      ? PALETTE.gaugeBalanced
      : tower.overdriven
        ? PALETTE.gaugeOver
        : PALETTE.brassMid;
    ctx.lineWidth = tower.balanced ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Tower label
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tower.label, 0, -16);

    // Gauge track
    const barW = 108;
    const barH = 14;
    const barX = -barW / 2;
    const barY = -4;

    ctx.fillStyle = PALETTE.gaugeTrack;
    ctx.fillRect(barX, barY, barW, barH);

    // Target equalization band
    const minTarget = Math.max(0, tower.targetWind - tolerance) / 100;
    const maxTarget = Math.min(100, tower.targetWind + tolerance) / 100;
    ctx.fillStyle = 'rgba(79, 209, 139, 0.28)';
    ctx.fillRect(
      barX + minTarget * barW,
      barY - 2,
      (maxTarget - minTarget) * barW,
      barH + 4,
    );

    // Live wind fill
    const fillRatio = Math.max(0, Math.min(1, tower.currentWind / 100));
    ctx.fillStyle = tower.balanced
      ? PALETTE.gaugeBalanced
      : tower.overdriven
        ? PALETTE.gaugeOver
        : PALETTE.gaugeWarn;
    ctx.fillRect(barX, barY, fillRatio * barW, barH);

    // Target center tick
    const targetX = barX + (tower.targetWind / 100) * barW;
    ctx.strokeStyle = PALETTE.textLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(targetX, barY - 3);
    ctx.lineTo(targetX, barY + barH + 3);
    ctx.stroke();

    // Numeric wind speed readout
    ctx.fillStyle = tower.balanced ? PALETTE.gaugeBalanced : PALETTE.textMuted;
    ctx.font = '12px "Segoe UI", sans-serif';
    const statusText = tower.balanced ? 'BALANCED' : `${Math.round(tower.currentWind)} / ${tower.targetWind}`;
    ctx.fillText(statusText, 0, 26);

    ctx.restore();
  }
}

function renderAnemometerNodes(ctx, state) {
  const radius = GAME_CONFIG.rotorRadius;

  for (let i = 0; i < state.nodes.length; i += 1) {
    const node = state.nodes[i];
    const isNear = state.player.activeNodeId === node.id;
    const isRecent = state.emp.lastUsedNodeId === node.id;

    ctx.save();
    ctx.translate(node.x, node.y);

    // Interaction zone ring
    ctx.beginPath();
    ctx.arc(0, 0, GAME_CONFIG.interactRadius, 0, Math.PI * 2);
    ctx.strokeStyle = node.locked
      ? 'rgba(255, 138, 76, 0.35)'
      : isNear
        ? 'rgba(94, 211, 198, 0.65)'
        : 'rgba(181, 135, 62, 0.16)';
    ctx.lineWidth = isNear ? 2 : 1;
    ctx.setLineDash([5, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pedestal base
    ctx.beginPath();
    ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = '#261c16';
    ctx.fill();
    ctx.strokeStyle = node.locked
      ? PALETTE.empLock
      : isNear
        ? PALETTE.windStream
        : PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Spinning 3-cup rotor arms
    for (let arm = 0; arm < 3; arm += 1) {
      const armAngle = node.spinPhase + (arm * Math.PI * 2) / 3;
      const cx = Math.cos(armAngle) * (radius - 4);
      const cy = Math.sin(armAngle) * (radius - 4);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cx, cy);
      ctx.strokeStyle = PALETTE.brassMid;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = node.locked ? PALETTE.empLock : PALETTE.brassBright;
      ctx.fill();
    }

    // Directional aim vane (controlled by player)
    const vaneRad = degToRad(node.angleDeg);
    const vx = Math.cos(vaneRad) * (radius + 16);
    const vy = Math.sin(vaneRad) * (radius + 16);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(vx, vy);
    ctx.strokeStyle = node.locked ? PALETTE.empLock : PALETTE.windStream;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Arrowhead on aim vane
    ctx.beginPath();
    ctx.arc(vx, vy, 5, 0, Math.PI * 2);
    ctx.fillStyle = node.locked ? PALETTE.empLock : PALETTE.windStream;
    ctx.fill();

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.tapestryCream;
    ctx.fill();

    // EMP target/locked badges
    if (node.locked) {
      ctx.fillStyle = PALETTE.empLock;
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`EMP LOCKED (${node.lockTimer.toFixed(1)}s)`, 0, -radius - 16);
    } else if (isRecent) {
      ctx.fillStyle = PALETTE.empPulse;
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NEXT EMP TARGET', 0, -radius - 14);
    }

    // Node number & angle caption
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[${i + 1}] ${Math.round(node.angleDeg)}°`, 0, radius + 24);

    ctx.restore();
  }
}

function renderWarpThreads(ctx, state) {
  if (!state.warpThreads || state.warpThreads.length === 0) {
    return;
  }

  for (const thread of state.warpThreads) {
    ctx.save();

    // Outer hazard glow
    ctx.beginPath();
    ctx.moveTo(thread.x1, thread.y1);
    ctx.lineTo(thread.x2, thread.y2);
    ctx.strokeStyle = PALETTE.warpGlow;
    ctx.lineWidth = (thread.thickness ?? 4) + 8;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Main taut crimson warp strand
    ctx.beginPath();
    ctx.moveTo(thread.x1, thread.y1);
    ctx.lineTo(thread.x2, thread.y2);
    ctx.strokeStyle = PALETTE.warpThread;
    ctx.lineWidth = thread.thickness ?? 4;
    ctx.stroke();

    // Tangled spiral weave highlight along the thread
    const steps = 16;
    ctx.beginPath();
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const bx = thread.x1 + (thread.x2 - thread.x1) * t;
      const by = thread.y1 + (thread.y2 - thread.y1) * t;
      const dx = thread.x2 - thread.x1;
      const dy = thread.y2 - thread.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const wave = Math.sin(t * Math.PI * 5 + state.elapsed * 5) * 5;
      const px = bx + nx * wave;
      const py = by + ny * wave;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(255, 198, 210, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Anchor bobbins
    for (const [ax, ay] of [
      [thread.x1, thread.y1],
      [thread.x2, thread.y2],
    ]) {
      ctx.beginPath();
      ctx.arc(ax, ay, 5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.tapestryGold;
      ctx.fill();
    }

    ctx.restore();
  }
}

function renderPlayerShuttle(ctx, state, inputState) {
  const { player } = state;

  // Optional click-to-move destination marker
  if (inputState?.moveTarget) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(inputState.moveTarget.x, inputState.moveTarget.y, 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(94, 211, 198, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Blink during hit recovery
  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.facingAngle);

  // Shuttle pointed body
  ctx.beginPath();
  ctx.moveTo(player.radius + 5, 0);
  ctx.quadraticCurveTo(4, -player.radius + 1, -player.radius - 3, 0);
  ctx.quadraticCurveTo(4, player.radius - 1, player.radius + 5, 0);
  ctx.closePath();
  ctx.fillStyle = PALETTE.shuttleBody;
  ctx.fill();
  ctx.strokeStyle = PALETTE.shuttleTrim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner brass bobbin core
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.shuttleCore;
  ctx.fill();

  ctx.restore();
}
