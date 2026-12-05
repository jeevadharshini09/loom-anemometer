import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_STATES, PALETTE } from '../config.js';

/**
 * Renders the top HUD bar (level info, equalization hold meter, EMP timer, stealth alert),
 * contextual bottom banner, and Menu / Win / Lose overlays.
 */
export function renderHud(ctx, state) {
  renderTopHud(ctx, state);
  renderBottomHint(ctx, state);

  if (state.mode !== GAME_STATES.PLAYING) {
    renderStateOverlay(ctx, state);
  }
}

function renderTopHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 44);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(CANVAS_WIDTH, 44);
  ctx.stroke();

  // Level name
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.levelMeta?.name ?? 'Loom Anemometer', 16, 20);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '11px "Segoe UI", sans-serif';
  const balancedCount = state.towers.filter((t) => t.balanced).length;
  ctx.fillText(
    `Towers Equalized: ${balancedCount}/${state.towers.length}   |   Target: ${state.levelMeta?.targetWind ?? 60}`,
    16,
    36,
  );

  // Equalization hold progress meter (center)
  const eqX = 360;
  const eqW = 220;
  const holdRatio =
    state.equalizeHoldRequired > 0
      ? Math.min(1, state.equalizeHoldTimer / state.equalizeHoldRequired)
      : 0;

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    state.allBalanced ? 'HOLDING EQUALIZATION...' : 'EQUALIZE ALL TOWERS',
    eqX + eqW / 2,
    16,
  );

  ctx.fillStyle = PALETTE.gaugeTrack;
  ctx.fillRect(eqX, 22, eqW, 12);
  ctx.fillStyle = state.allBalanced ? PALETTE.gaugeBalanced : PALETTE.windStream;
  ctx.fillRect(eqX, 22, eqW * holdRatio, 12);
  ctx.strokeStyle = '#4e3f32';
  ctx.strokeRect(eqX, 22, eqW, 12);

  // EMP countdown & active lock (right-center)
  const empWarning = state.emp.timer <= 2.5;
  ctx.textAlign = 'right';
  ctx.fillStyle = empWarning ? PALETTE.empLock : PALETTE.empPulse;
  ctx.font = 'bold 12px "Segoe UI", sans-serif';
  ctx.fillText(`EMP PULSE: ${state.emp.timer.toFixed(1)}s`, 775, 20);

  ctx.fillStyle = state.emp.lockedNodeId ? PALETTE.empLock : PALETTE.textMuted;
  ctx.font = '11px "Segoe UI", sans-serif';
  const lockText = state.emp.lockedNodeId
    ? `Locked: ${state.emp.lockedNodeId.toUpperCase()} (${state.emp.lockTimer.toFixed(1)}s)`
    : 'No Switch Locked';
  ctx.fillText(lockText, 775, 36);

  // Stealth alert gauge (far right)
  const alertX = 805;
  const alertW = 138;
  const alertRatio = Math.min(1, state.alert / Math.max(1, state.maxAlert));

  ctx.textAlign = 'left';
  ctx.fillStyle = alertRatio > 0.65 ? PALETTE.gaugeOver : PALETTE.textLight;
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText(`STEALTH ALERT: ${Math.round(state.alert)}%`, alertX, 16);

  ctx.fillStyle = PALETTE.gaugeTrack;
  ctx.fillRect(alertX, 22, alertW, 12);
  ctx.fillStyle =
    alertRatio > 0.7 ? PALETTE.gaugeOver : alertRatio > 0.35 ? PALETTE.gaugeWarn : PALETTE.gaugeBalanced;
  ctx.fillRect(alertX, 22, alertW * alertRatio, 12);
  ctx.strokeStyle = '#4e3f32';
  ctx.strokeRect(alertX, 22, alertW, 12);

  ctx.restore();
}

function renderBottomHint(ctx, state) {
  if (state.mode !== GAME_STATES.PLAYING) {
    return;
  }

  let message = '';
  if (state.statusMessageTimer > 0 && state.statusMessage) {
    message = state.statusMessage;
  } else if (state.player.activeNodeId) {
    const active = state.nodes.find((n) => n.id === state.player.activeNodeId);
    if (active) {
      message = active.locked
        ? `${active.label} is EMP-locked! Move to another rotor node.`
        : `Adjusting ${active.label} (${Math.round(active.angleDeg)}°) — Hold Q / E or Drag Rotor`;
    }
  } else {
    message = 'Move shuttle near an anemometer node (WASD/Arrows or Click) to angle its cup rotor.';
  }

  ctx.save();
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(110, CANVAS_HEIGHT - 36, CANVAS_WIDTH - 220, 26);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.strokeRect(110, CANVAS_HEIGHT - 36, CANVAS_WIDTH - 220, 26);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(message, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 19);
  ctx.restore();
}

function renderStateOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 9, 7, 0.76)';
  ctx.fillRect(0, 44, CANVAS_WIDTH, CANVAS_HEIGHT - 44);

  const boxW = 540;
  const boxH = 260;
  const boxX = (CANVAS_WIDTH - boxW) / 2;
  const boxY = (CANVAS_HEIGHT - boxH) / 2 + 12;

  ctx.fillStyle = '#241b16';
  ctx.strokeStyle = PALETTE.tapestryGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  const cx = CANVAS_WIDTH / 2;

  let title = 'G0850: Loom Anemometer';
  let subtitle = 'Angle shuttle-weft cup rotors to equalize all tower wind gauges.';
  let detail = 'Periodic EMP pulses lock the most recently used switch. Avoid tangled warp threads!';
  let cta = 'Click Canvas or Press ENTER / SPACE to Start';
  let titleColor = PALETTE.tapestryGold;

  if (state.mode === GAME_STATES.LEVEL_COMPLETE) {
    title = 'Level 1 Complete!';
    subtitle = 'All tapestry loft wind-speed gauges equalized.';
    detail = 'Next: Level 2 — Grand Tapestry Loft (with moving tangled warp threads).';
    cta = 'Click or Press ENTER / SPACE for Level 2';
    titleColor = PALETTE.gaugeBalanced;
  } else if (state.mode === GAME_STATES.VICTORY) {
    title = 'All Towers Equalized — Victory!';
    subtitle = 'You mastered the shuttle-weft anemometers across both tapestry lofts.';
    detail = `Final Stealth Alert: ${Math.round(state.alert)}%`;
    cta = 'Click or Press ENTER / R to Play Again';
    titleColor = PALETTE.gaugeBalanced;
  } else if (state.mode === GAME_STATES.GAME_OVER) {
    title = 'Stealth Compromised';
    subtitle = state.failReason || 'Loft alert reached 100%!';
    detail = 'Tip: Keep clear of moving crimson warp threads and watch tower overdrive.';
    cta = 'Click or Press ENTER / R for Instant Restart';
    titleColor = PALETTE.gaugeOver;
  }

  ctx.fillStyle = titleColor;
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.fillText(title, cx, boxY + 64);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '15px "Segoe UI", sans-serif';
  ctx.fillText(subtitle, cx, boxY + 112);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillText(detail, cx, boxY + 148);

  ctx.fillStyle = PALETTE.windStream;
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText(cta, cx, boxY + 210);

  ctx.restore();
}
