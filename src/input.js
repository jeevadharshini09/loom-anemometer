import { setNodeAngle } from './anemometer.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_CONFIG, GAME_STATES } from './config.js';
import { distance, radToDeg } from './math.js';
import { findNearestNode } from './player.js';

/**
 * Creates unified keyboard and mouse input state + DOM listeners for the canvas.
 */
export function createInputManager(canvas, getState, callbacks = {}) {
  const inputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    rotateCcw: false,
    rotateCw: false,
    moveTarget: null,
    draggingNodeId: null,
    pointerX: CANVAS_WIDTH / 2,
    pointerY: CANVAS_HEIGHT / 2,
  };

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / (rect.width || CANVAS_WIDTH);
    const scaleY = CANVAS_HEIGHT / (rect.height || CANVAS_HEIGHT);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function updateDragAngle(state, x, y) {
    if (!inputState.draggingNodeId) {
      return;
    }
    const node = state.nodes.find((n) => n.id === inputState.draggingNodeId);
    if (!node) {
      inputState.draggingNodeId = null;
      return;
    }
    const angleDeg = radToDeg(Math.atan2(y - node.y, x - node.x));
    const changed = setNodeAngle(state, node.id, angleDeg);
    if (changed && callbacks.onRotorAdjust) {
      callbacks.onRotorAdjust();
    }
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    const state = getState();

    if (
      key === 'arrowup' ||
      key === 'arrowdown' ||
      key === 'arrowleft' ||
      key === 'arrowright' ||
      key === ' ' ||
      key === 'tab'
    ) {
      event.preventDefault();
    }

    if (key === 'w' || key === 'arrowup') inputState.up = true;
    if (key === 's' || key === 'arrowdown') inputState.down = true;
    if (key === 'a' || key === 'arrowleft') inputState.left = true;
    if (key === 'd' || key === 'arrowright') inputState.right = true;
    if (key === 'q' || key === '[') inputState.rotateCcw = true;
    if (key === 'e' || key === ']') inputState.rotateCw = true;

    if (event.repeat) {
      return;
    }

    if (key === 'r' && callbacks.onRestart) {
      callbacks.onRestart();
      return;
    }
    if (key === 'm' && callbacks.onToggleMute) {
      callbacks.onToggleMute();
      return;
    }

    if ((key === 'enter' || key === ' ') && state.mode !== GAME_STATES.PLAYING) {
      if (callbacks.onConfirm) {
        callbacks.onConfirm();
      }
      return;
    }

    if (state.mode === GAME_STATES.PLAYING) {
      if (key >= '1' && key <= '4') {
        const idx = Number(key) - 1;
        if (idx < state.nodes.length) {
          const target = state.nodes[idx];
          state.selectedNodeIndex = idx;
          inputState.moveTarget = { x: target.x, y: target.y };
        }
      } else if (key === 'tab' && state.nodes.length > 0) {
        const nextIdx = (state.selectedNodeIndex + 1) % state.nodes.length;
        state.selectedNodeIndex = nextIdx;
        const target = state.nodes[nextIdx];
        inputState.moveTarget = { x: target.x, y: target.y };
      }
    }
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    if (key === 'w' || key === 'arrowup') inputState.up = false;
    if (key === 's' || key === 'arrowdown') inputState.down = false;
    if (key === 'a' || key === 'arrowleft') inputState.left = false;
    if (key === 'd' || key === 'arrowright') inputState.right = false;
    if (key === 'q' || key === '[') inputState.rotateCcw = false;
    if (key === 'e' || key === ']') inputState.rotateCw = false;
  }

  function handlePointerDown(event) {
    const { x, y } = toCanvasCoords(event.clientX, event.clientY);
    inputState.pointerX = x;
    inputState.pointerY = y;

    const state = getState();
    if (state.mode !== GAME_STATES.PLAYING) {
      if (callbacks.onConfirm) {
        callbacks.onConfirm();
      }
      return;
    }

    // If clicking near an anemometer rotor AND shuttle is within reach, drag to angle it
    const clickedNodeInfo = findNearestNode(state, x, y, GAME_CONFIG.rotorRadius + 24);
    if (clickedNodeInfo) {
      const shuttleDist = distance(
        state.player.x,
        state.player.y,
        clickedNodeInfo.node.x,
        clickedNodeInfo.node.y,
      );
      if (shuttleDist <= GAME_CONFIG.interactRadius + 10) {
        inputState.draggingNodeId = clickedNodeInfo.node.id;
        state.selectedNodeIndex = clickedNodeInfo.index;
        updateDragAngle(state, x, y);
        return;
      }
    }

    // Otherwise glide shuttle toward the clicked position
    inputState.moveTarget = { x, y };
  }

  function updateCursor(state, x, y) {
    if (state.mode !== GAME_STATES.PLAYING) {
      canvas.style.cursor = 'pointer';
      return;
    }
    if (inputState.draggingNodeId) {
      canvas.style.cursor = 'grabbing';
      return;
    }
    const hoverNode = findNearestNode(state, x, y, GAME_CONFIG.rotorRadius + 24);
    if (hoverNode) {
      if (hoverNode.node.locked) {
        canvas.style.cursor = 'not-allowed';
        return;
      }
      const inReach =
        distance(state.player.x, state.player.y, hoverNode.node.x, hoverNode.node.y) <=
        GAME_CONFIG.interactRadius + 10;
      canvas.style.cursor = inReach ? 'grab' : 'pointer';
      return;
    }
    canvas.style.cursor = 'crosshair';
  }

  function handlePointerMove(event) {
    const { x, y } = toCanvasCoords(event.clientX, event.clientY);
    inputState.pointerX = x;
    inputState.pointerY = y;

    const state = getState();
    if (inputState.draggingNodeId) {
      updateDragAngle(state, x, y);
    }
    updateCursor(state, x, y);
  }

  function handlePointerUp() {
    inputState.draggingNodeId = null;
    updateCursor(getState(), inputState.pointerX, inputState.pointerY);
  }

  function handleWindowBlur() {
    inputState.up = false;
    inputState.down = false;
    inputState.left = false;
    inputState.right = false;
    inputState.rotateCcw = false;
    inputState.rotateCw = false;
    inputState.draggingNodeId = null;
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleWindowBlur);
  canvas.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);

  return {
    state: inputState,
    clearTransient() {
      inputState.moveTarget = null;
      inputState.draggingNodeId = null;
    },
    destroy() {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    },
  };
}
