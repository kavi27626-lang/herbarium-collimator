/* Level Definitions for Herbarium Collimator (7 Beginner-Friendly Levels)
 *
 * Mirror reflection quick reference:
 *   angle = 45  (or 225): reflects RIGHT <-> DOWN, LEFT <-> UP
 *   angle = 135 (or 315): reflects RIGHT <-> UP,   LEFT <-> DOWN
 */

const LEVELS = [
  {
    id: 1,
    name: "First Light",
    subtitle: "Rotate the flower crystal to guide the beam into the target.",
    parMoves: 2,
    sources: [
      { id: "s1", x: 160, y: 270, angle: 0, color: "#ffe07d" },
    ],
    crystals: [
      // Solution angle: 45 (RIGHT -> DOWN)
      { id: "c1", x: 480, y: 270, angle: 135, charge: "none" },
    ],
    targets: [
      { id: "t1", x: 480, y: 420, color: "#6df5c1" },
    ],
    obstacles: [],
    spores: [],
    rails: [],
  },
  {
    id: 2,
    name: "Flower Connection",
    subtitle: "Connect both flower crystals around the mossy hedge.",
    parMoves: 4,
    sources: [
      { id: "s1", x: 150, y: 180, angle: 0, color: "#ffe07d" },
    ],
    crystals: [
      // Solution: c1 = 45 (RIGHT -> DOWN), c2 = 45 (DOWN -> RIGHT)
      { id: "c1", x: 420, y: 180, angle: 0, charge: "sun" },
      { id: "c2", x: 420, y: 380, angle: 135, charge: "dew" },
    ],
    targets: [
      { id: "t1", x: 760, y: 380, color: "#6df5c1" },
    ],
    obstacles: [
      { x: 560, y: 140, w: 64, h: 150 },
    ],
    spores: [],
    rails: [],
  },
  {
    id: 3,
    name: "Twin Rays",
    subtitle: "Guide both golden rays into their matching target apertures.",
    parMoves: 4,
    sources: [
      { id: "s1", x: 140, y: 180, angle: 0, color: "#ffe07d" },
      { id: "s2", x: 140, y: 360, angle: 0, color: "#80f0d6" },
    ],
    crystals: [
      // Solution: c1 = 135 (RIGHT -> UP), c2 = 45 (RIGHT -> DOWN)
      { id: "c1", x: 640, y: 180, angle: 90, charge: "sun" },
      { id: "c2", x: 640, y: 360, angle: 0, charge: "dew" },
    ],
    targets: [
      { id: "t1", x: 640, y: 90, color: "#ffe07d" },
      { id: "t2", x: 640, y: 450, color: "#80f0d6" },
    ],
    obstacles: [
      { x: 320, y: 252, w: 220, h: 36 },
    ],
    spores: [],
    rails: [],
  },
  {
    id: 4,
    name: "Spore Garden",
    subtitle: "Time your beam past the slowly drifting spores.",
    parMoves: 4,
    sources: [
      { id: "s1", x: 140, y: 270, angle: 0, color: "#ffe07d" },
    ],
    crystals: [
      // Solution: c1 = 135 (RIGHT -> UP), c2 = 135 (UP -> RIGHT)
      { id: "c1", x: 420, y: 270, angle: 45, charge: "petal" },
      { id: "c2", x: 420, y: 140, angle: 90, charge: "dew" },
    ],
    targets: [
      { id: "t1", x: 790, y: 140, color: "#6df5c1" },
    ],
    obstacles: [
      { x: 560, y: 310, w: 120, h: 48 },
    ],
    spores: [
      { x: 620, y: 230, baseX: 620, baseY: 220, ampX: 0, ampY: 115, speed: 0.75, phase: 0, radius: 22 },
    ],
    rails: [],
  },
  {
    id: 5,
    name: "Crystal Rails",
    subtitle: "Align the charged crystals along the twin rails. Different charges keep the rail calm!",
    parMoves: 5,
    sources: [
      { id: "s1", x: 140, y: 180, angle: 0, color: "#ffe07d" },
    ],
    rails: [
      { id: "r1", stops: [{ x: 380, y: 180 }, { x: 380, y: 360 }] },
      { id: "r2", stops: [{ x: 620, y: 180 }, { x: 620, y: 360 }] },
    ],
    crystals: [
      // Solution: c1(380,180)=45 (RIGHT->DOWN), c2(380,360)=45 (DOWN->RIGHT), c3(620,360)=135 (RIGHT->UP)
      { id: "c1", x: 380, y: 180, angle: 135, charge: "sun", railId: "r1", railIndex: 0 },
      { id: "c2", x: 380, y: 360, angle: 0, charge: "dew", railId: "r1", railIndex: 1 },
      { id: "c3", x: 620, y: 360, angle: 45, charge: "petal", railId: "r2", railIndex: 1 },
    ],
    targets: [
      { id: "t1", x: 620, y: 160, color: "#ff9ed6" },
    ],
    obstacles: [
      { x: 480, y: 210, w: 46, h: 120 },
    ],
    spores: [],
  },
  {
    id: 6,
    name: "Dual Conservatory",
    subtitle: "Steer both rays through two linked crystal chambers.",
    parMoves: 7,
    sources: [
      { id: "s1", x: 130, y: 140, angle: 0, color: "#ffe07d" },
      { id: "s2", x: 130, y: 410, angle: 0, color: "#80f0d6" },
    ],
    rails: [],
    crystals: [
      // Top: c1=45 (RIGHT->DOWN), c2=45 (DOWN->RIGHT)
      { id: "c1", x: 340, y: 140, angle: 0, charge: "sun" },
      { id: "c2", x: 340, y: 240, angle: 135, charge: "sun" },
      // Bottom: c3=135 (RIGHT->UP), c4=135 (UP->RIGHT)
      { id: "c3", x: 520, y: 410, angle: 45, charge: "dew" },
      { id: "c4", x: 520, y: 320, angle: 0, charge: "dew" },
    ],
    targets: [
      { id: "t1", x: 790, y: 240, color: "#ffe07d" },
      { id: "t2", x: 790, y: 320, color: "#80f0d6" },
    ],
    obstacles: [
      { x: 480, y: 110, w: 50, h: 90 },
      { x: 240, y: 290, w: 120, h: 42 },
    ],
    spores: [],
  },
  {
    id: 7,
    name: "Final Magical Garden",
    subtitle: "Unite every crystal, time the spores, and restore the entire conservatory!",
    parMoves: 8,
    sources: [
      { id: "s1", x: 130, y: 140, angle: 0, color: "#ffe07d" },
      { id: "s2", x: 130, y: 410, angle: 0, color: "#ff9ed6" },
    ],
    rails: [
      { id: "r1", stops: [{ x: 420, y: 140 }, { x: 420, y: 220 }] },
    ],
    crystals: [
      // Top: c1=45 (RIGHT->DOWN), c2=45 (DOWN->RIGHT)
      { id: "c1", x: 420, y: 140, angle: 135, charge: "sun", railId: "r1", railIndex: 0 },
      { id: "c2", x: 420, y: 220, angle: 0, charge: "petal", railId: "r1", railIndex: 1 },
      // Bottom: c3=135 (RIGHT->UP), c4=135 (UP->RIGHT)
      { id: "c3", x: 540, y: 410, angle: 45, charge: "dew" },
      { id: "c4", x: 540, y: 320, angle: 0, charge: "sun" },
    ],
    targets: [
      { id: "t1", x: 810, y: 220, color: "#ffe07d" },
      { id: "t2", x: 810, y: 320, color: "#ff9ed6" },
    ],
    obstacles: [
      { x: 240, y: 245, w: 90, h: 50 },
    ],
    spores: [
      { x: 675, y: 145, baseX: 675, baseY: 165, ampX: 0, ampY: 85, speed: 0.65, phase: 0, radius: 21 },
      { x: 675, y: 395, baseX: 675, baseY: 380, ampX: 0, ampY: 85, speed: 0.65, phase: Math.PI, radius: 21 },
    ],
  },
];

window.LEVELS = LEVELS;
