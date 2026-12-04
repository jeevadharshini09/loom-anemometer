/**
 * Deterministic math, angle-driven wind projection, and sprite collision helpers
 * for G0850: Loom Anemometer.
 */

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

/**
 * Normalizes an angle in degrees to [0, 360).
 */
export function normalizeAngleDeg(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Returns the signed shortest angular difference (target - current) in [-180, 180].
 */
export function shortestAngleDiffDeg(currentDeg, targetDeg) {
  let diff = normalizeAngleDeg(targetDeg - currentDeg);
  if (diff > 180) {
    diff -= 360;
  }
  return diff;
}

export function distanceSq(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Projects wind output from an anemometer cup rotor onto a linked tower channel.
 * Alignment peaks when `rotorAngleDeg` matches `channelAngleDeg` and falls off
 * smoothly across `falloffDeg` (using raised cosine falloff).
 */
export function computeDirectionalWind(rotorAngleDeg, channelAngleDeg, power, falloffDeg = 110) {
  const angularError = Math.abs(shortestAngleDiffDeg(rotorAngleDeg, channelAngleDeg));
  if (angularError >= falloffDeg) {
    return 0;
  }
  const normalized = angularError / falloffDeg;
  const gain = 0.5 * (1 + Math.cos(Math.PI * normalized));
  return power * gain;
}

/**
 * Finds the closest point on line segment AB to point P, plus squared distance.
 */
export function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) {
    const dx = px - x1;
    const dy = py - y1;
    return { x: x1, y: y1, t: 0, distSq: dx * dx + dy * dy };
  }
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  const cx = x1 + t * vx;
  const cy = y1 + t * vy;
  const dx = px - cx;
  const dy = py - cy;
  return { x: cx, y: cy, t, distSq: dx * dx + dy * dy };
}

/**
 * Tests circle-vs-segment collision (e.g., player shuttle vs tangled warp thread)
 * and returns collision metadata including outward normal for knockback.
 */
export function circleIntersectsSegment(cx, cy, radius, x1, y1, x2, y2) {
  const closest = closestPointOnSegment(cx, cy, x1, y1, x2, y2);
  const hit = closest.distSq <= radius * radius;
  if (!hit) {
    return { hit: false, nx: 0, ny: 0, penetration: 0, closestX: closest.x, closestY: closest.y };
  }
  const dist = Math.sqrt(closest.distSq);
  const nx = dist > 1e-6 ? (cx - closest.x) / dist : 0;
  const ny = dist > 1e-6 ? (cy - closest.y) / dist : -1;
  return {
    hit: true,
    nx,
    ny,
    penetration: radius - dist,
    closestX: closest.x,
    closestY: closest.y,
  };
}
