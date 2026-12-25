import type { Point } from './point/point-type.js';
import type { RectPositioned } from './rect/rect-types.js';
import { randomPluck, type RandomSource } from '@ixfx/random';
import * as Grids from './grid/index.js';
import { distance as PointsDistance } from './point/distance.js';
import { randomPoint as RectsRandomPoint } from './rect/random.js';

/**
 * Options for poisson disk
 */
export type PoissonDiskOpts = {
  /**
   * Radius of disk. Either a constant number, or a function that returns
   * the radius at a given position. A varying radius enables stippling
   * and density-driven scatter: smaller radii pack points more tightly.
   *
   * When a function is provided, it is sampled across the rect to
   * determine the minimum and maximum radius for grid sizing.
   * @defaultValue 1
   */
  readonly radius?: number | ((p: Point) => number);
  /**
   * Number of candidate points to try per active point before retiring it.
   * Higher values give more thorough filling at the cost of speed.
   * @defaultValue 30
   */
  readonly attempts?: number;
  /**
   * Random source. Provide a seeded source for reproducible results.
   * @defaultValue Math.random
   */
  readonly randomSource?: RandomSource;
};

type StoredPoint = {
  readonly point: Point;
  readonly radius: number;
};

/**
 * Generates a poisson disk distribution of points within a given `rect` area.
 * Points are added until no more fit, subject to the minimum distance
 * constraint defined by `radius`.
 *
 * ```js
 * // Constant radius, up to 30 attempts per point
 * const rect = { x: 10, y: 10, width: 100, height: 100 };
 * const points = poissonDisk(rect, { radius: 3 });
 *
 * // Variable radius: denser toward the top-left
 * const points = poissonDisk(rect, {
 *   radius: (p) => 2 + (p.x + p.y) / 20
 * });
 *
 * // Reproducible with a seeded random source
 * import { mersenneTwister } from '@ixfx/random';
 * const r = mersenneTwister(42);
 * const points = poissonDisk(rect, { radius: 3, randomSource: r.float });
 * ```
 * @param rect Area to fill with points
 * @param opts Options
 * @returns Array of points
 */
export function poissonDisk(rect: RectPositioned, opts: PoissonDiskOpts = {}): Point[] {
  // https://sighack.com/post/poisson-disk-sampling-bridsons-algorithm
  // http://extremelearning.com.au/an-improved-version-of-bridsons-algorithm-n-for-poisson-disc-sampling/
  const rand = opts.randomSource ?? Math.random;
  const attempts = opts.attempts ?? 30;

  // Resolve radius: constant or per-position function.
  // For variable radius, sample across the rect to find min/max
  // so the grid can be sized correctly.
  let radiusFn: (p: Point) => number;
  let minRadius: number;
  let maxRadius: number;

  if (typeof opts.radius === `function`) {
    radiusFn = opts.radius;
    const SAMPLES = 8;
    minRadius = Number.POSITIVE_INFINITY;
    maxRadius = 0;
    for (let ix = 0; ix <= SAMPLES; ix++) {
      for (let iy = 0; iy <= SAMPLES; iy++) {
        const p: Point = {
          x: rect.x + (ix / SAMPLES) * rect.width,
          y: rect.y + (iy / SAMPLES) * rect.height,
        };
        const r = radiusFn(p);
        if (r < minRadius) minRadius = r;
        if (r > maxRadius) maxRadius = r;
      }
    }
  } else {
    const r = opts.radius ?? 1;
    radiusFn = () => r;
    minRadius = maxRadius = r;
  }

  const cellSize = minRadius / Math.sqrt(2);
  if (cellSize < 1) {
    throw new Error(`Minimum radius must be at least ${Math.sqrt(2)}. Got: ${minRadius}`);
  }

  const grid: Grids.Grid & Grids.GridVisual = {
    rows: Math.ceil(rect.height / cellSize) + 1,
    cols: Math.ceil(rect.width / cellSize) + 1,
    size: cellSize,
  };

  // How many cells away a point could be within maxRadius distance.
  // For constant radius this is ceil(sqrt(2)) = 2.
  const searchRange = Math.ceil(maxRadius / cellSize);

  const ar = Grids.toArray2d<StoredPoint>(grid);
  const arUpdater = Grids.Array2d.setMutate<StoredPoint>(ar);

  // Cells are relative to the rect origin, not the coordinate-space origin
  const cellForPoint = (p: Point) => ({
    x: Math.floor((p.x - rect.x) / grid.size),
    y: Math.floor((p.y - rect.y) / grid.size),
  });

  const points: Point[] = [];

  // Stores a point in the grid cell that contains it
  const store = (p: Point) => {
    const cell = cellForPoint(p);
    if (cell.x < 0 || cell.y < 0 || cell.x >= grid.cols || cell.y >= grid.rows) {
      throw new Error(`Could not compute cell for point ${JSON.stringify(p)} grid: ${JSON.stringify(grid)}`);
    }
    arUpdater({ point: p, radius: radiusFn(p) }, cell);
    points.push(p);
  };

  const isPointValid = (candidate: Point): boolean => {
    const candidateRadius = radiusFn(candidate);
    const cell = cellForPoint(candidate);

    for (let dy = -searchRange; dy <= searchRange; dy++) {
      for (let dx = -searchRange; dx <= searchRange; dx++) {
        const cx = cell.x + dx;
        const cy = cell.y + dy;
        if (cx < 0 || cx >= grid.cols || cy < 0 || cy >= grid.rows) continue;

        const existing = ar[cy][cx];
        if (existing) {
          const minDistance = Math.max(candidateRadius, existing.radius);
          if (PointsDistance(candidate, existing.point) < minDistance) {
            return false;
          }
        }
      }
    }
    return true;
  };

  const active: Point[] = [];
  const seed = RectsRandomPoint(rect, { randomSource: rand });
  active.push(seed);
  store(seed);

  while (active.length > 0) {
    // Pick a random frontier point. This removes it from `active`; it is
    // re-added if it manages to grow, or retired if exhausted.
    const growthPoint = randomPluck(active, { mutate: true, source: rand });
    if (growthPoint === undefined) break;

    for (let attempt = 0; attempt < attempts; attempt++) {
      const candidate = RectsRandomPoint(rect, { randomSource: rand });
      if (isPointValid(candidate)) {
        store(candidate);
        active.push(candidate);
        // The growth point can still host further growth
        active.push(growthPoint);
        break;
      }
    }
    // If no candidate was valid, the plucked growth point stays retired
  }
  return points;
}
