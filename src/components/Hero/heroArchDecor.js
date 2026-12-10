// =============================================================================
// Symmetrical Cusp-Ogee Temple Arch & Outer Golden Lotus Vine Border Geometry
// =============================================================================

function sampleCubic(p0, p1, p2, p3, steps = 36) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x =
      mt * mt * mt * p0[0] +
      3 * mt * mt * t * p1[0] +
      3 * mt * t * t * p2[0] +
      t * t * t * p3[0];
    const y =
      mt * mt * mt * p0[1] +
      3 * mt * mt * t * p1[1] +
      3 * mt * t * t * p2[1] +
      t * t * t * p3[1];
    pts.push([x, y]);
  }
  return pts;
}

// Primary solid theme cream (#F7F0E3) cusp-ogee temple arch path (656 x 880 base box)
export const HERO_ARCH_SHAPE_PATH = [
  'M 12 880',
  'L 12 145',
  'C 48 143, 66 122, 82 96',
  'C 96 72, 126 62, 168 66',
  'C 168 40, 196 26, 242 20',
  'C 286 14, 312 10, 328 2',
  'C 344 10, 370 14, 414 20',
  'C 460 26, 488 40, 488 66',
  'C 530 62, 560 72, 574 96',
  'C 590 122, 608 143, 644 145',
  'L 644 880',
  'Z',
].join(' ');

// Smooth rounded guide curve hugging 22–28px outside the cusp-ogee arch (prevents corner kinks)
const GUIDE_LEFT = [
  [-14, 880],
  [-14, 138],
  ...sampleCubic([-14, 138], [-12, 118], [28, 116], [58, 84], 32),
  ...sampleCubic([58, 84], [86, 52], [118, 42], [154, 42], 32),
  ...sampleCubic([154, 42], [162, 14], [198, 2], [244, -6], 32),
  ...sampleCubic([244, -6], [288, -14], [312, -22], [328, -28], 32),
  [328, -28],
];

const CUM_DIST = [0];
for (let i = 1; i < GUIDE_LEFT.length; i++) {
  const dx = GUIDE_LEFT[i][0] - GUIDE_LEFT[i - 1][0];
  const dy = GUIDE_LEFT[i][1] - GUIDE_LEFT[i - 1][1];
  CUM_DIST.push(CUM_DIST[i - 1] + Math.hypot(dx, dy));
}
const HALF_LEN = CUM_DIST[CUM_DIST.length - 1];

function sampleGuideAt(u) {
  const s = Math.max(0, Math.min(1, u)) * HALF_LEN;
  for (let i = 1; i < CUM_DIST.length; i++) {
    if (CUM_DIST[i] >= s) {
      const span = Math.max(1e-6, CUM_DIST[i] - CUM_DIST[i - 1]);
      const t = (s - CUM_DIST[i - 1]) / span;
      const x = GUIDE_LEFT[i - 1][0] + t * (GUIDE_LEFT[i][0] - GUIDE_LEFT[i - 1][0]);
      const y = GUIDE_LEFT[i - 1][1] + t * (GUIDE_LEFT[i][1] - GUIDE_LEFT[i - 1][1]);
      const dx = GUIDE_LEFT[i][0] - GUIDE_LEFT[i - 1][0];
      const dy = GUIDE_LEFT[i][1] - GUIDE_LEFT[i - 1][1];
      const len = Math.max(1e-6, Math.hypot(dx, dy));
      // Outward normal relative to upward left traversal
      return { x, y, nx: dy / len, ny: -dx / len };
    }
  }
  return { x: 328, y: -28, nx: 0, ny: -1 };
}

// 13 half-waves per side -> 12 side lotus blossoms per side + 1 centered crown blossom
const N_HALF_WAVES = 13;
const VINE_STEPS = 280;
const vineLeft = [];

for (let i = 0; i <= VINE_STEPS; i++) {
  const u = i / VINE_STEPS;
  const { x, y, nx, ny } = sampleGuideAt(u);
  const amp = 10.5 * Math.cos(u * N_HALF_WAVES * Math.PI);
  vineLeft.push([x + nx * amp, y + ny * amp]);
}

const vineFull = [
  ...vineLeft,
  ...vineLeft
    .slice(0, -1)
    .reverse()
    .map(([x, y]) => [656 - x, y]),
];

export const HERO_OUTER_VINE_PATH = vineFull
  .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
  .join(' ');

// Single smooth 3-petal lotus motif drawn in local coords where +Y points outward from the stem base
export const LOTUS_MOTIF_PATHS = {
  stem: 'M 0 0 Q 1 4 0 7',
  bud: 'M 0 7 C 3.8 11, 4.2 17, 0 23.5 C -4.2 17, -3.8 11, 0 7 Z',
  leftLeaf: 'M -0.5 6 C -5 5.5, -10.5 8, -14.5 14 C -9.5 13.5, -4.5 11.5, -1.2 8.2 Z',
  rightLeaf: 'M 0.5 6 C 5 5.5, 10.5 8, 14.5 14 C 9.5 13.5, 4.5 11.5, 1.2 8.2 Z',
};

// Precompute transform strings for every alternating lotus motif along the outer vine
export const HERO_LOTUS_MOTIFS = [];
for (let k = 1; k <= N_HALF_WAVES; k++) {
  const u = k / N_HALF_WAVES;
  const isCrown = k === N_HALF_WAVES;
  const sampled = sampleGuideAt(u);
  const nx = isCrown ? 0 : sampled.nx;
  const ny = isCrown ? -1 : sampled.ny;
  const outward = k % 2 === 1;
  const shift = outward ? -10.5 : 10.5;
  const vx = sampled.x + nx * shift;
  const vy = sampled.y + ny * shift;

  const angleRad = Math.atan2(ny, nx) - Math.PI / 2 + (outward ? 0 : Math.PI);
  const angleDeg = (angleRad * 180) / Math.PI;
  const scale = isCrown ? 1.18 : 0.94;

  HERO_LOTUS_MOTIFS.push({
    key: `lotus-L-${k}`,
    x: vx.toFixed(1),
    y: vy.toFixed(1),
    angle: angleDeg.toFixed(1),
    scale,
  });

  if (!isCrown) {
    const rightAngleDeg =
      ((Math.atan2(ny, -nx) - Math.PI / 2 + (outward ? 0 : Math.PI)) * 180) / Math.PI;
    HERO_LOTUS_MOTIFS.push({
      key: `lotus-R-${k}`,
      x: (656 - vx).toFixed(1),
      y: vy.toFixed(1),
      angle: rightAngleDeg.toFixed(1),
      scale,
    });
  }
}
