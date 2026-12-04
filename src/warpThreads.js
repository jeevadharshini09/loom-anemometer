import { GAME_CONFIG, GAME_STATES } from './config.js';
import { circleIntersectsSegment } from './math.js';
import { addAlert, setStatusMessage } from './state.js';

/**
 * Updates moving tangled warp threads and tests sprite collisions against the player shuttle.
 * Level 1 has an empty `warpThreads` array, while Level 2 activates moving threads.
 *
 * Returns { hit: boolean, threadId: string | null }.
 */
export function updateWarpThreads(state, dt, bounds = null) {
  if (!state.warpThreads || state.warpThreads.length === 0) {
    return { hit: false, threadId: null };
  }

  for (const thread of state.warpThreads) {
    thread.phase += thread.speed * dt;
    const dx = Math.sin(thread.phase) * (thread.ampX ?? 0);
    const dy = Math.cos(thread.phase * 0.9) * (thread.ampY ?? 0);

    thread.x1 = thread.baseX1 + dx;
    thread.y1 = thread.baseY1 + dy;
    thread.x2 = thread.baseX2 - dx * 0.65;
    thread.y2 = thread.baseY2 + dy;
  }

  if (state.mode !== GAME_STATES.PLAYING) {
    return { hit: false, threadId: null };
  }

  const { player } = state;
  if (player.invulnTimer > 0) {
    return { hit: false, threadId: null };
  }

  for (const thread of state.warpThreads) {
    const effectiveRadius = player.radius + (thread.thickness ?? 4) * 0.6;
    const collision = circleIntersectsSegment(
      player.x,
      player.y,
      effectiveRadius,
      thread.x1,
      thread.y1,
      thread.x2,
      thread.y2,
    );

    if (collision.hit) {
      player.invulnTimer = GAME_CONFIG.hitInvulnSeconds;
      const pushDist = collision.penetration + 14;
      player.x += collision.nx * pushDist;
      player.y += collision.ny * pushDist;

      if (bounds) {
        player.x = Math.max(bounds.minX, Math.min(bounds.maxX, player.x));
        player.y = Math.max(bounds.minY, Math.min(bounds.maxY, player.y));
      }

      setStatusMessage(state, 'Snagged on tangled warp thread! Alert spiked!', 2.0);
      addAlert(
        state,
        GAME_CONFIG.warpHitAlertPenalty,
        'Caught in tangled warp threads — loft alarm triggered!',
      );
      return { hit: true, threadId: thread.id };
    }
  }

  return { hit: false, threadId: null };
}
