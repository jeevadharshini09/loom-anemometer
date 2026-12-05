import { updateAnemometers } from './anemometer.js';
import { createAudioController } from './audio.js';
import { GAME_CONFIG, GAME_STATES } from './config.js';
import { updateEmpSystem } from './emp.js';
import { createInputManager } from './input.js';
import { getLevelBlueprint, LEVELS } from './levels.js';
import { updatePlayer } from './player.js';
import { renderEntities } from './render/entityRenderer.js';
import { renderHud } from './render/hudRenderer.js';
import { renderLoftBackground } from './render/loftRenderer.js';
import { createGameState, loadLevelIntoState, transitionMode } from './state.js';
import { updateTowers } from './towers.js';
import { updateWarpThreads } from './warpThreads.js';

/**
 * Advances one deterministic simulation frame of G0850: Loom Anemometer.
 * Exported separately from DOM/RAF wiring for automated testing.
 */
export function stepGame(state, inputState, dt, audio = null) {
  const safeDt = Math.min(Math.max(0, dt), GAME_CONFIG.maxDt);
  state.elapsed += safeDt;

  if (state.statusMessageTimer > 0) {
    state.statusMessageTimer = Math.max(0, state.statusMessageTimer - safeDt);
  }

  // Always animate subtle wind/thread motion in background when not playing
  if (state.mode !== GAME_STATES.PLAYING) {
    updateAnemometers(state, safeDt);
    updateWarpThreads(state, safeDt);
    return state.mode;
  }

  const blueprint = getLevelBlueprint(state.levelIndex);
  const playerResult = updatePlayer(state, inputState, blueprint.bounds, safeDt);
  if (playerResult.rotated && audio) {
    audio.playRotorTick();
  }

  const empResult = updateEmpSystem(state, safeDt);
  if (empResult.pulsed && audio) {
    audio.playEmpPulse();
  }

  const warpResult = updateWarpThreads(state, safeDt, blueprint.bounds);
  if (warpResult.hit) {
    if (inputState) {
      inputState.moveTarget = null;
    }
    if (audio) {
      audio.playWarpHit();
    }
    if (state.mode === GAME_STATES.GAME_OVER && audio) {
      audio.playFailTone();
    }
    return state.mode;
  }

  updateAnemometers(state, safeDt);

  const prevMode = state.mode;
  const towerResult = updateTowers(state, safeDt);

  if (prevMode === GAME_STATES.PLAYING && state.mode === GAME_STATES.GAME_OVER && audio) {
    audio.playFailTone();
    return state.mode;
  }

  if (towerResult.levelCleared) {
    const isLastLevel = state.levelIndex >= LEVELS.length - 1;
    transitionMode(
      state,
      isLastLevel ? GAME_STATES.VICTORY : GAME_STATES.LEVEL_COMPLETE,
    );
    if (audio) {
      audio.playVictoryChime();
    }
  }

  return state.mode;
}

/**
 * Creates and starts the interactive HTML5 Canvas game controller.
 */
export function createGameController(canvas, uiCallbacks = {}) {
  const ctx = canvas.getContext('2d');
  const audio = createAudioController();
  const state = createGameState(0, getLevelBlueprint(0));

  let rafId = null;
  let lastTimestamp = 0;

  function syncUi() {
    if (uiCallbacks.onStateChange) {
      uiCallbacks.onStateChange(state);
    }
  }

  function startLevel(levelIndex, immediatePlay = true) {
    const blueprint = getLevelBlueprint(levelIndex);
    loadLevelIntoState(state, levelIndex, blueprint);
    input.clearTransient();
    transitionMode(state, immediatePlay ? GAME_STATES.PLAYING : GAME_STATES.MENU);
    syncUi();
  }

  function restartCurrentLevel() {
    startLevel(state.levelIndex, true);
  }

  function handleConfirm() {
    if (state.mode === GAME_STATES.MENU) {
      transitionMode(state, GAME_STATES.PLAYING);
      syncUi();
    } else if (state.mode === GAME_STATES.LEVEL_COMPLETE) {
      const nextIndex = Math.min(LEVELS.length - 1, state.levelIndex + 1);
      startLevel(nextIndex, true);
    } else if (state.mode === GAME_STATES.GAME_OVER) {
      restartCurrentLevel();
    } else if (state.mode === GAME_STATES.VICTORY) {
      startLevel(0, true);
    }
  }

  function toggleMute() {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    syncUi();
    return state.muted;
  }

  const input = createInputManager(canvas, () => state, {
    onRestart: restartCurrentLevel,
    onConfirm: handleConfirm,
    onToggleMute: toggleMute,
    onRotorAdjust: () => audio.playRotorTick(),
  });

  function render() {
    renderLoftBackground(ctx, state);
    renderEntities(ctx, state, input.state);
    renderHud(ctx, state);
  }

  function loop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }
    const dt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    const prevMode = state.mode;
    stepGame(state, input.state, dt, audio);
    if (state.mode !== prevMode) {
      syncUi();
    }

    render();
    rafId = window.requestAnimationFrame(loop);
  }

  return {
    state,
    start() {
      syncUi();
      if (rafId === null) {
        lastTimestamp = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    },
    stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      input.destroy();
    },
    startLevel,
    restartCurrentLevel,
    toggleMute,
  };
}
