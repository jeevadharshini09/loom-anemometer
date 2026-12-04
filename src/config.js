/**
 * Core configuration, dimensions, tapestry-loft palette, and gameplay constants
 * for G0850: Loom Anemometer.
 */

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 600;

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

export const PALETTE = Object.freeze({
  // Tapestry loft architecture
  loftFloor: '#1b1410',
  loftFloorGrain: '#241b15',
  timberBeam: '#3d2a1e',
  timberHighlight: '#593e2d',
  tapestryIndigo: '#25334a',
  tapestryCrimson: '#6b2730',
  tapestryGold: '#c9933b',
  tapestryCream: '#eadbc2',

  // Brass anemometers & airflow
  brassDark: '#6e5128',
  brassMid: '#b5873e',
  brassBright: '#e7be6a',
  windStream: '#5ed3c6',
  windGlow: 'rgba(94, 211, 198, 0.28)',

  // Towers & gauges
  towerFrame: '#2d231c',
  gaugeTrack: '#16110e',
  gaugeBalanced: '#4fd18b',
  gaugeWarn: '#eab354',
  gaugeOver: '#e05d53',

  // EMP & Stealth hazards
  empPulse: '#79c2ff',
  empLock: '#ff8a4c',
  warpThread: '#d84b6a',
  warpGlow: 'rgba(216, 75, 106, 0.35)',

  // Player shuttle
  shuttleBody: '#f4e8d1',
  shuttleTrim: '#4ab8a8',
  shuttleCore: '#e0a94d',

  // UI & HUD
  hudBg: 'rgba(20, 15, 12, 0.86)',
  hudBorder: 'rgba(224, 169, 77, 0.45)',
  textLight: '#f4ead8',
  textMuted: '#b7a690',
});

export const GAME_CONFIG = Object.freeze({
  // Timing & simulation
  maxDt: 0.05,

  // Player shuttle controls (Easy difficulty: responsive & forgiving)
  playerRadius: 15,
  playerSpeed: 235,
  interactRadius: 68,
  hitInvulnSeconds: 1.1,

  // Anemometer rotor tuning
  rotorRadius: 28,
  rotorRotateSpeedDeg: 135, // deg/sec when holding Q/E
  rotorSpinVisualScale: 0.08,

  // Tower equalization rules
  equalizeTolerance: 5.5, // +/- wind units around target speed
  equalizeHoldSeconds: 1.8, // hold all towers equalized to clear level
  towerLerpRate: 5.5, // gauge needle smoothing

  // Stealth / Alert rules
  maxAlert: 100,
  alertDecayPerSec: 4.5, // passive recovery when staying unseen/clear
  warpHitAlertPenalty: 34, // colliding with tangled warp thread
  warpKnockback: 180,
  overdriveAlertPerSec: 8, // gentle alert rise if any tower is heavily overdriven
});
