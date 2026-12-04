import { GAME_CONFIG, GAME_STATES } from './config.js';
import { clamp, lerp } from './math.js';
import { addAlert } from './state.js';

/**
 * Checks whether a single tower gauge is inside its target equalization band.
 */
export function isTowerBalanced(tower, tolerance) {
  return Math.abs(tower.currentWind - tower.targetWind) <= tolerance;
}

/**
 * Updates all wind-speed tower gauges, evaluates equalization across every tower,
 * and handles overdrive/decay stealth alert dynamics.
 *
 * Returns { allBalanced, levelCleared, overdrivenCount }.
 */
export function updateTowers(state, dt) {
  const tolerance = state.levelMeta?.tolerance ?? GAME_CONFIG.equalizeTolerance;
  const lerpAlpha = clamp(dt * GAME_CONFIG.towerLerpRate, 0, 1);

  let balancedCount = 0;
  let overdrivenCount = 0;

  for (const tower of state.towers) {
    tower.currentWind = clamp(lerp(tower.currentWind, tower.rawInputWind, lerpAlpha), 0, 100);
    tower.balanced = isTowerBalanced(tower, tolerance);
    tower.overdriven = tower.currentWind > tower.targetWind + tolerance * 3.2;

    if (tower.balanced) {
      balancedCount += 1;
    }
    if (tower.overdriven) {
      overdrivenCount += 1;
    }
  }

  const allBalanced = state.towers.length > 0 && balancedCount === state.towers.length;
  state.allBalanced = allBalanced;

  if (allBalanced) {
    state.equalizeHoldTimer = Math.min(
      state.equalizeHoldRequired,
      state.equalizeHoldTimer + dt,
    );
  } else {
    state.equalizeHoldTimer = Math.max(0, state.equalizeHoldTimer - dt * 1.4);
  }

  // Overdriven towers create noisy gusts; balanced/calm towers let alert decay slowly.
  if (state.mode === GAME_STATES.PLAYING) {
    if (overdrivenCount > 0) {
      addAlert(
        state,
        GAME_CONFIG.overdriveAlertPerSec * overdrivenCount * dt,
        'Overdriven wind tower triggered loft acoustic sensors!',
      );
    } else if (state.alert > 0) {
      state.alert = Math.max(0, state.alert - GAME_CONFIG.alertDecayPerSec * dt);
    }
  }

  const levelCleared =
    allBalanced &&
    state.equalizeHoldTimer >= state.equalizeHoldRequired &&
    state.mode === GAME_STATES.PLAYING;

  return { allBalanced, levelCleared, overdrivenCount };
}
