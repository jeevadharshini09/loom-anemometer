import { GAME_CONFIG } from './config.js';
import { computeDirectionalWind, normalizeAngleDeg } from './math.js';
import { setStatusMessage } from './state.js';

/**
 * Finds an anemometer node by id.
 */
export function findNodeById(state, nodeId) {
  return state.nodes.find((node) => node.id === nodeId) ?? null;
}

/**
 * Marks a node as the most recently used switch (tracked by the periodic EMP system).
 */
export function recordNodeUsage(state, node) {
  if (!node) {
    return;
  }
  state.emp.lastUsedNodeId = node.id;
}

/**
 * Rotates a cup-rotor anemometer by `deltaDeg` unless currently EMP-locked.
 * Returns true if the angle changed.
 */
export function rotateNode(state, nodeId, deltaDeg) {
  const node = findNodeById(state, nodeId);
  if (!node || Math.abs(deltaDeg) < 1e-4) {
    return false;
  }
  if (node.locked) {
    setStatusMessage(state, `${node.label} is EMP-locked! Use another node.`, 1.2);
    return false;
  }
  node.angleDeg = normalizeAngleDeg(node.angleDeg + deltaDeg);
  node.targetAngleDeg = node.angleDeg;
  recordNodeUsage(state, node);
  return true;
}

/**
 * Sets a cup-rotor anemometer directly to `angleDeg` (for mouse aiming/dragging).
 * Returns true if applied.
 */
export function setNodeAngle(state, nodeId, angleDeg) {
  const node = findNodeById(state, nodeId);
  if (!node) {
    return false;
  }
  if (node.locked) {
    setStatusMessage(state, `${node.label} is EMP-locked! Use another node.`, 1.2);
    return false;
  }
  node.angleDeg = normalizeAngleDeg(angleDeg);
  node.targetAngleDeg = node.angleDeg;
  recordNodeUsage(state, node);
  return true;
}

/**
 * Calculates total directional wind output for a single rotor node across its links.
 */
export function getNodeTotalOutput(node) {
  let total = 0;
  for (const link of node.links) {
    total += computeDirectionalWind(
      node.angleDeg,
      link.channelAngleDeg,
      link.power,
      link.falloffDeg,
    );
  }
  return total;
}

/**
 * Computes raw incoming wind speed for every tower from all shuttle-weft rotors.
 */
export function computeTowerWindInputs(state) {
  const totals = new Map();
  for (const tower of state.towers) {
    totals.set(tower.id, 0);
  }

  for (const node of state.nodes) {
    for (const link of node.links) {
      const contribution = computeDirectionalWind(
        node.angleDeg,
        link.channelAngleDeg,
        link.power,
        link.falloffDeg,
      );
      totals.set(link.towerId, (totals.get(link.towerId) ?? 0) + contribution);
    }
  }

  for (const tower of state.towers) {
    tower.rawInputWind = totals.get(tower.id) ?? 0;
  }

  return totals;
}

/**
 * Updates cup-rotor spin animations and recalculates tower wind inputs.
 */
export function updateAnemometers(state, dt) {
  for (const node of state.nodes) {
    const output = getNodeTotalOutput(node);
    const baseSpin = node.locked ? 0.5 : 1.8 + output * GAME_CONFIG.rotorSpinVisualScale;
    node.spinSpeed = baseSpin;
    node.spinPhase = (node.spinPhase + baseSpin * dt) % (Math.PI * 2);
  }

  computeTowerWindInputs(state);
}
