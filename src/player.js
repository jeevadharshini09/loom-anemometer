import { rotateNode } from './anemometer.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_CONFIG } from './config.js';
import { clamp, distance } from './math.js';

/**
 * Finds the nearest anemometer node within `maxDistance` of (x, y).
 */
export function findNearestNode(state, x, y, maxDistance = GAME_CONFIG.interactRadius) {
  let bestNode = null;
  let bestDist = maxDistance;
  for (let i = 0; i < state.nodes.length; i += 1) {
    const node = state.nodes[i];
    const d = distance(x, y, node.x, node.y);
    if (d <= bestDist) {
      bestDist = d;
      bestNode = { node, index: i, distance: d };
    }
  }
  return bestNode;
}

/**
 * Updates player shuttle movement, arena clamping, node proximity,
 * and keyboard rotor angling (Q/E or [ / ]).
 */
export function updatePlayer(state, inputState, bounds, dt) {
  const { player } = state;

  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }

  let moveX = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
  let moveY = (inputState.down ? 1 : 0) - (inputState.up ? 1 : 0);

  // Cancel click-to-move if keyboard movement is pressed
  if (moveX !== 0 || moveY !== 0) {
    inputState.moveTarget = null;
    const len = Math.hypot(moveX, moveY);
    moveX /= len;
    moveY /= len;
  } else if (inputState.moveTarget) {
    const dx = inputState.moveTarget.x - player.x;
    const dy = inputState.moveTarget.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 6) {
      inputState.moveTarget = null;
    } else {
      moveX = dx / dist;
      moveY = dy / dist;
    }
  }

  player.vx = moveX * GAME_CONFIG.playerSpeed;
  player.vy = moveY * GAME_CONFIG.playerSpeed;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const minX = bounds?.minX ?? 48;
  const maxX = bounds?.maxX ?? CANVAS_WIDTH - 48;
  const minY = bounds?.minY ?? 175;
  const maxY = bounds?.maxY ?? CANVAS_HEIGHT - 45;

  player.x = clamp(player.x, minX, maxX);
  player.y = clamp(player.y, minY, maxY);

  if (Math.hypot(player.vx, player.vy) > 5) {
    player.facingAngle = Math.atan2(player.vy, player.vx);
  }

  // Detect nearest switch node within interaction radius
  const nearest = findNearestNode(state, player.x, player.y, GAME_CONFIG.interactRadius);
  if (nearest) {
    player.activeNodeId = nearest.node.id;
    state.selectedNodeIndex = nearest.index;
  } else {
    player.activeNodeId = null;
  }

  // Rotate active rotor with Q/E keys when standing at a node
  const rotDir = (inputState.rotateCw ? 1 : 0) - (inputState.rotateCcw ? 1 : 0);
  let rotated = false;
  if (rotDir !== 0 && player.activeNodeId) {
    const deltaDeg = rotDir * GAME_CONFIG.rotorRotateSpeedDeg * dt;
    rotated = rotateNode(state, player.activeNodeId, deltaDeg);
  }

  return { rotated, activeNodeId: player.activeNodeId };
}
