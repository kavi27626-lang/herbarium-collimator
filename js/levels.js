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
];

window.LEVELS = LEVELS;
