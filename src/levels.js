/**
 * Level 1 and Level 2 definitions for G0850: Loom Anemometer.
 *
 * Level 1: Single-screen introductory tapestry loft with a 2-node anemometer,
 *          2 wind-speed towers, periodic EMP switch locks, and NO tangled warp threads.
 * Level 2: High-pressure finale with a 3-node shuttle-weft array, 3 towers,
 *          moving tangled warp threads, and faster EMP pulses.
 */

export const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Shuttle-Weft Gallery',
    subtitle: 'Introductory Loft — Two-Node Anemometer (No Active Warp Threads)',
    introHint: 'Angle both cup rotors upward to equalize both towers (~60). Watch the EMP pulse!',
    targetWind: 60,
    tolerance: 6,
    holdSeconds: 1.6,
    empInterval: 11.0,
    empLockDuration: 4.0,
    empOrigin: { x: 480, y: 260 },
    playerStart: { x: 480, y: 445 },
    bounds: { minX: 64, maxX: 896, minY: 185, maxY: 540 },
    towers: [
      {
        id: 'tower-west',
        label: 'West Spire',
        x: 270,
        y: 138,
        initialWind: 14,
      },
      {
        id: 'tower-east',
        label: 'East Spire',
        x: 690,
        y: 138,
        initialWind: 14,
      },
    ],
    nodes: [
      {
        id: 'node-1',
        label: 'Node 1 (West Rotor)',
        x: 270,
        y: 355,
        initialAngleDeg: 175,
        power: 56,
        links: [
          { towerId: 'tower-west', channelAngleDeg: 270, power: 54, falloffDeg: 100 },
          { towerId: 'tower-east', channelAngleDeg: 325, power: 14, falloffDeg: 95 },
        ],
      },
      {
        id: 'node-2',
        label: 'Node 2 (East Rotor)',
        x: 690,
        y: 355,
        initialAngleDeg: 5,
        power: 56,
        links: [
          { towerId: 'tower-east', channelAngleDeg: 270, power: 54, falloffDeg: 100 },
          { towerId: 'tower-west', channelAngleDeg: 215, power: 14, falloffDeg: 95 },
        ],
      },
    ],
    // Level 1 intentionally has no active tangled warp threads
    warpThreads: [],
  },
  {
    id: 2,
    name: 'Level 2: Grand Tapestry Loft',
    subtitle: 'Finale — Moving Tangled Warp Threads & 3-Node Array',
    introHint: 'Steer clear of moving warp threads, equalize all 3 towers, and plan around EMP locks!',
    targetWind: 60,
    tolerance: 6,
    holdSeconds: 2.0,
    empInterval: 8.5,
    empLockDuration: 4.5,
    empOrigin: { x: 480, y: 270 },
    playerStart: { x: 480, y: 500 },
    bounds: { minX: 64, maxX: 896, minY: 185, maxY: 545 },
    towers: [
      {
        id: 'tower-west',
        label: 'West Spire',
        x: 205,
        y: 135,
        initialWind: 18,
      },
      {
        id: 'tower-center',
        label: 'Loom Crown',
        x: 480,
        y: 125,
        initialWind: 24,
      },
      {
        id: 'tower-east',
        label: 'East Spire',
        x: 755,
        y: 135,
        initialWind: 18,
      },
    ],
    nodes: [
      {
        id: 'node-1',
        label: 'Node 1 (West Shuttle)',
        x: 205,
        y: 410,
        initialAngleDeg: 160,
        power: 54,
        links: [
          { towerId: 'tower-west', channelAngleDeg: 270, power: 54, falloffDeg: 100 },
          { towerId: 'tower-center', channelAngleDeg: 320, power: 24, falloffDeg: 95 },
        ],
      },
      {
        id: 'node-2',
        label: 'Node 2 (Center Shuttle)',
        x: 480,
        y: 355,
        initialAngleDeg: 95,
        power: 42,
        links: [
          { towerId: 'tower-center', channelAngleDeg: 270, power: 28, falloffDeg: 105 },
          { towerId: 'tower-west', channelAngleDeg: 220, power: 22, falloffDeg: 90 },
          { towerId: 'tower-east', channelAngleDeg: 320, power: 22, falloffDeg: 90 },
        ],
      },
      {
        id: 'node-3',
        label: 'Node 3 (East Shuttle)',
        x: 755,
        y: 410,
        initialAngleDeg: 20,
        power: 54,
        links: [
          { towerId: 'tower-east', channelAngleDeg: 270, power: 54, falloffDeg: 100 },
          { towerId: 'tower-center', channelAngleDeg: 220, power: 24, falloffDeg: 95 },
        ],
      },
    ],
    warpThreads: [
      {
        id: 'warp-left-loom',
        baseX1: 315,
        baseY1: 220,
        baseX2: 365,
        baseY2: 475,
        ampX: 48,
        ampY: 22,
        speed: 1.55,
        phaseOffset: 0.0,
        thickness: 4,
      },
      {
        id: 'warp-right-loom',
        baseX1: 645,
        baseY1: 220,
        baseX2: 595,
        baseY2: 475,
        ampX: 48,
        ampY: 22,
        speed: 1.55,
        phaseOffset: 3.14,
        thickness: 4,
      },
      {
        id: 'warp-cross-shuttle',
        baseX1: 140,
        baseY1: 275,
        baseX2: 820,
        baseY2: 275,
        ampX: 0,
        ampY: 46,
        speed: 1.25,
        phaseOffset: 1.1,
        thickness: 4,
      },
    ],
  },
];

export function getLevelBlueprint(levelIndex) {
  const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  return LEVELS[safeIndex];
}
