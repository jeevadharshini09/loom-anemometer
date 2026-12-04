import { findNodeById } from './anemometer.js';
import { setStatusMessage } from './state.js';

/**
 * Fires an EMP pulse, resetting any prior node lock and temporarily locking
 * the most recently used anemometer switch.
 */
export function triggerEmpPulse(state) {
  const { emp } = state;

  // Release any previous lock before applying the new EMP lock
  for (const node of state.nodes) {
    node.locked = false;
    node.lockTimer = 0;
  }

  emp.pulseWaveRadius = 12;
  emp.pulseWaveAlpha = 1;

  const targetId = emp.lastUsedNodeId;
  const targetNode = targetId ? findNodeById(state, targetId) : null;

  if (targetNode) {
    targetNode.locked = true;
    targetNode.lockTimer = emp.lockDuration;
    emp.lockedNodeId = targetNode.id;
    emp.lockTimer = emp.lockDuration;
    emp.pulseOriginX = targetNode.x;
    emp.pulseOriginY = targetNode.y;
    setStatusMessage(
      state,
      `EMP Pulse! ${targetNode.label} locked for ${emp.lockDuration.toFixed(1)}s`,
      2.6,
    );
    return { triggered: true, lockedNodeId: targetNode.id };
  }

  emp.lockedNodeId = null;
  emp.lockTimer = 0;
  emp.pulseOriginX = 480;
  emp.pulseOriginY = 265;
  setStatusMessage(state, 'EMP Pulse swept the loft — no recent switch to lock.', 2.0);
  return { triggered: true, lockedNodeId: null };
}

/**
 * Advances EMP countdown, active switch lock timers, and expanding wave animation.
 * Returns { pulsed: boolean, lockedNodeId: string | null }.
 */
export function updateEmpSystem(state, dt) {
  const { emp } = state;
  let pulsed = false;
  let lockedNodeId = emp.lockedNodeId;

  // Animate visual pulse wave
  if (emp.pulseWaveAlpha > 0) {
    emp.pulseWaveRadius += 520 * dt;
    emp.pulseWaveAlpha = Math.max(0, emp.pulseWaveAlpha - dt * 1.15);
  }

  // Count down active node locks
  for (const node of state.nodes) {
    if (node.locked) {
      node.lockTimer = Math.max(0, node.lockTimer - dt);
      if (node.lockTimer <= 0) {
        node.locked = false;
        if (emp.lockedNodeId === node.id) {
          emp.lockedNodeId = null;
          emp.lockTimer = 0;
        }
      }
    }
  }

  if (emp.lockedNodeId) {
    const lockedNode = findNodeById(state, emp.lockedNodeId);
    emp.lockTimer = lockedNode ? lockedNode.lockTimer : 0;
  }

  // Count down to next periodic EMP pulse
  emp.timer -= dt;
  if (emp.timer <= 0) {
    emp.timer += emp.interval;
    if (emp.timer <= 0) {
      emp.timer = emp.interval;
    }
    const result = triggerEmpPulse(state);
    pulsed = result.triggered;
    lockedNodeId = result.lockedNodeId;
  }

  return { pulsed, lockedNodeId };
}
