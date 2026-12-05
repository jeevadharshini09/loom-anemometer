import { rotateNode, setNodeAngle } from '../src/anemometer.js';
import { GAME_CONFIG, GAME_STATES } from '../src/config.js';
import { updateEmpSystem } from '../src/emp.js';
import { stepGame } from '../src/game.js';
import { getLevelBlueprint, LEVELS } from '../src/levels.js';
import {
  circleIntersectsSegment,
  computeDirectionalWind,
  normalizeAngleDeg,
  shortestAngleDiffDeg,
} from '../src/math.js';
import { createGameState, loadLevelIntoState, transitionMode } from '../src/state.js';
import { updateWarpThreads } from '../src/warpThreads.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function assertApprox(actual, expected, eps, message) {
  if (Math.abs(actual - expected) > eps) {
    throw new Error(`${message || 'assertApprox failed'}: expected ${expected} +/- ${eps}, got ${actual}`);
  }
}

function emptyInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    rotateCcw: false,
    rotateCw: false,
    moveTarget: null,
  };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('math: angle normalization and shortest signed difference across 360 boundary', () => {
  assertApprox(normalizeAngleDeg(-45), 315, 1e-6, 'negative angle wrap');
  assertApprox(normalizeAngleDeg(405), 45, 1e-6, 'overflow angle wrap');
  assertApprox(shortestAngleDiffDeg(350, 10), 20, 1e-6, 'shortest diff CW across 0');
  assertApprox(shortestAngleDiffDeg(10, 350), -20, 1e-6, 'shortest diff CCW across 0');
});

test('math: directional wind projection peaks at channel angle and drops to zero beyond falloff', () => {
  assertApprox(computeDirectionalWind(270, 270, 60, 100), 60, 1e-6, 'aligned wind');
  assertApprox(computeDirectionalWind(160, 270, 60, 100), 0, 1e-6, 'beyond falloff');
  const half = computeDirectionalWind(220, 270, 60, 100);
  assertApprox(half, 30, 1e-6, 'midpoint falloff');
});

test('math: circleIntersectsSegment detects hit and outward normal', () => {
  const hit = circleIntersectsSegment(50, 110, 15, 0, 100, 100, 100);
  assert(hit.hit === true, 'expected segment collision');
  assertApprox(hit.ny, 1, 1e-6, 'normal points downward (+y)');

  const miss = circleIntersectsSegment(50, 130, 15, 0, 100, 100, 100);
  assert(miss.hit === false, 'expected no collision when far away');
});

test('levels: Level 1 has 2 nodes and zero warp threads; Level 2 has 3 nodes and moving warp threads', () => {
  assert(LEVELS.length === 2, 'expected exactly 2 levels');
  const lvl1 = getLevelBlueprint(0);
  const lvl2 = getLevelBlueprint(1);

  assert(lvl1.nodes.length === 2, 'Level 1 must have two-node anemometer');
  assert(lvl1.towers.length === 2, 'Level 1 must have 2 towers');
  assert(lvl1.warpThreads.length === 0, 'Level 1 must have no active tangled warp threads');

  assert(lvl2.nodes.length === 3, 'Level 2 must have 3 anemometer nodes');
  assert(lvl2.towers.length === 3, 'Level 2 must have 3 towers');
  assert(lvl2.warpThreads.length >= 3, 'Level 2 must have active tangled warp threads');
});

test('emp: periodic pulse locks the most recently used switch and unlocks after cooldown', () => {
  const lvl1 = getLevelBlueprint(0);
  const state = createGameState(0, lvl1);
  transitionMode(state, GAME_STATES.PLAYING);

  const changed = rotateNode(state, 'node-1', 15);
  assert(changed === true, 'unlocked node-1 should rotate');
  assert(state.emp.lastUsedNodeId === 'node-1', 'lastUsedNodeId should track node-1');

  // Advance until EMP triggers
  const step = 0.05;
  const stepsToEmp = Math.ceil((lvl1.empInterval + 0.1) / step);
  for (let i = 0; i < stepsToEmp; i += 1) {
    updateEmpSystem(state, step);
  }

  assert(state.nodes[0].locked === true, 'node-1 must be locked after EMP pulse');
  assert(state.nodes[1].locked === false, 'node-2 must remain unlocked');
  assert(rotateNode(state, 'node-1', 10) === false, 'locked node-1 cannot rotate');
  assert(rotateNode(state, 'node-2', 10) === true, 'unlocked node-2 can still rotate');

  // Advance past lock duration to confirm unlock
  const stepsToUnlock = Math.ceil((lvl1.empLockDuration + 0.1) / step);
  for (let i = 0; i < stepsToUnlock; i += 1) {
    updateEmpSystem(state, step);
  }
  assert(state.nodes[0].locked === false, 'node-1 should unlock after EMP cooldown');
});

test('gameplay: Level 1 equalizes both towers and transitions to LEVEL_COMPLETE', () => {
  const lvl1 = getLevelBlueprint(0);
  const state = createGameState(0, lvl1);
  transitionMode(state, GAME_STATES.PLAYING);

  setNodeAngle(state, 'node-1', 270);
  setNodeAngle(state, 'node-2', 270);

  const input = emptyInput();
  for (let i = 0; i < 90; i += 1) {
    stepGame(state, input, 0.05);
    if (state.mode === GAME_STATES.LEVEL_COMPLETE) break;
  }

  assert(state.mode === GAME_STATES.LEVEL_COMPLETE, `expected LEVEL_COMPLETE, got ${state.mode}`);
  assert(state.towers.every((t) => t.balanced), 'all Level 1 towers must be balanced');
});

test('gameplay: Level 2 equalizes all 3 towers and transitions to VICTORY', () => {
  const lvl2 = getLevelBlueprint(1);
  const state = createGameState(1, lvl2);
  transitionMode(state, GAME_STATES.PLAYING);

  setNodeAngle(state, 'node-1', 285);
  setNodeAngle(state, 'node-2', 270);
  setNodeAngle(state, 'node-3', 255);

  const input = emptyInput();
  for (let i = 0; i < 120; i += 1) {
    stepGame(state, input, 0.05);
    if (state.mode === GAME_STATES.VICTORY) break;
  }

  assert(state.mode === GAME_STATES.VICTORY, `expected VICTORY, got ${state.mode}`);
  assert(state.towers.every((t) => t.balanced), 'all Level 2 towers must be balanced');
});

test('warpThreads & gameOver: colliding with Level 2 warp threads spikes alert and triggers GAME_OVER, and restart resets cleanly', () => {
  const lvl2 = getLevelBlueprint(1);
  const state = createGameState(1, lvl2);
  transitionMode(state, GAME_STATES.PLAYING);

  // Move warp threads one tick so x1/y1/x2/y2 are animated, then place player right on thread 0
  updateWarpThreads(state, 0.016, lvl2.bounds);
  for (let hitAttempt = 0; hitAttempt < 4; hitAttempt += 1) {
    state.player.invulnTimer = 0;
    const t = state.warpThreads[0];
    state.player.x = (t.x1 + t.x2) / 2;
    state.player.y = (t.y1 + t.y2) / 2;
    const res = updateWarpThreads(state, 0.016, lvl2.bounds);
    assert(res.hit === true, 'expected warp thread collision');
    if (state.mode === GAME_STATES.GAME_OVER) break;
  }

  assert(state.alert >= GAME_CONFIG.maxAlert, 'alert should reach maxAlert');
  assert(state.mode === GAME_STATES.GAME_OVER, 'expected GAME_OVER on alert breach');

  // Instant restart verification
  loadLevelIntoState(state, 1, lvl2);
  transitionMode(state, GAME_STATES.PLAYING);
  assert(state.alert === 0, 'restart must reset alert to 0');
  assert(state.mode === GAME_STATES.PLAYING, 'restart must return to PLAYING');
  assert(state.equalizeHoldTimer === 0, 'restart must reset equalizeHoldTimer');
});

export function runTests() {
  const results = [];
  let passed = 0;
  let failed = 0;

  for (const t of tests) {
    try {
      t.fn();
      passed += 1;
      results.push({ name: t.name, ok: true });
    } catch (err) {
      failed += 1;
      results.push({ name: t.name, ok: false, error: err.message });
    }
  }

  return { passed, failed, total: tests.length, results };
}

// Auto-run when executed directly under Node.js
if (typeof process !== 'undefined' && process.versions?.node) {
  const summary = runTests();
  for (const r of summary.results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} - ${r.name}${r.error ? `: ${r.error}` : ''}`);
  }
  console.log(`\n${summary.passed}/${summary.total} tests passed.`);
  if (summary.failed > 0) {
    process.exitCode = 1;
  }
}
