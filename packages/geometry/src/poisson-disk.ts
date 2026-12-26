import type { RandomSource } from '@ixfx/random';
import type { Point } from './point/point-type.js';
import type { RectPositioned } from './rect/rect-types.js';
import { integerTest, numberTest, resultThrow } from '@ixfx/guards';
import { guard as guardRect } from './rect/guard.js';

/**
 * Options for poisson disk
 */
export type PoissonDiskOpts = {
  /**
   * Radius of disk. Either a constant number, or a function that returns
   * the radius at a given position. A varying radius enables stippling
   * and density-driven scatter: smaller radii pack points more tightly.
   *
   * Must be above zero and finite. When using a function, also consider
   * setting `minRadius`.
   * @defaultValue 1
   */
  readonly radius?: number | ((p: Point) => number);
  /**
   * Smallest radius. Values of `radius` below this are raised to it.
   *
   * If not set and `radius` is a function, it is estimated by sampling the function at
   * 65 x 65 places across the rect. Set it if the function has small dense areas that
   * sampling could miss, since they would otherwise be filled too thinly.
   *
   * Memory use depends on the area divided by the square of this value, so
   * it's also useful if the function can return values close to zero.
   */
  readonly minRadius?: number;
  /**
   * Number of candidate points to try per active point before retiring it.
   * Higher values give more thorough filling at the cost of speed.
   * @defaultValue 30
   */
  readonly attempts?: number;
  /**
   * Stop after this many points, even if there is room for more.
   * Points grow outward from a random start, so if the limit is reached,
   * part of the area is likely to be empty.
   * @defaultValue No limit
   */
  readonly limit?: number;
  /**
   * Random source. Provide a seeded source for reproducible results.
   * @defaultValue Math.random
   */
  readonly randomSource?: RandomSource;
};

/**
 * Generates a poisson disk distribution of points within a given `rect` area.
 * Points are added until no more fit, subject to the minimum distance
 * constraint defined by `radius`, or until `limit` is reached.
 *
 * With a varying radius, two points are at least as far apart as the larger of their radii.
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
 * // Variable radius with known smallest value, and at most 10,000 points
 * const points = poissonDisk(rect, {
 *   radius: (p) => brightnessAt(p) * 10,
 *   minRadius: 0.3,
 *   limit: 10_000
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
  // Based on Bridson's algorithm
  // https://sighack.com/post/poisson-disk-sampling-bridsons-algorithm
  const { radius = 1, attempts = 30, limit = Number.POSITIVE_INFINITY, randomSource: rand = Math.random } = opts;
  guardRect(rect, `rect`);
  if (limit !== Number.POSITIVE_INFINITY) resultThrow(integerTest(limit, `positive`, `limit`));
  if (opts.minRadius !== undefined) throwIfInvalidRadius(opts.minRadius, `minRadius`);

  const varies = typeof radius === `function`;
  let minRadius: number;
  let radiusAt: (x: number, y: number) => number;
  if (varies) {
    minRadius = opts.minRadius ?? estimateMinRadius(rect, radius);
    throwIfInvalidRadius(minRadius, `radius`);
    radiusAt = (x, y) => {
      const r = Math.max(minRadius, radius({ x, y }));
      // Growth would never end with NaN or infinity
      if (!Number.isFinite(r)) throw new Error(`Function 'radius' must return a finite number. Got: ${r} at ${x},${y}`);
      return r;
    };
  } else {
    throwIfInvalidRadius(radius, `radius`);
    const fixed = Math.max(radius, opts.minRadius ?? 0);
    minRadius = fixed;
    radiusAt = () => fixed;
  }

  if (limit === 0) return [];

  // With this cell size, a cell can never hold two points
  const cellSize = minRadius / Math.SQRT2;
  const cols = Math.floor(rect.width / cellSize) + 1;
  const rows = Math.floor(rect.height / cellSize) + 1;
  const right = rect.x + rect.width;
  const bottom = rect.y + rect.height;

  // Each cell holds the index of its point, or -1
  const grid = new Int32Array(cols * rows).fill(-1);

  // Points by index. Separate arrays avoid an object per point.
  const xs: number[] = [];
  const ys: number[] = [];
  const radii: number[] = [];

  // Indexes of points that might have room around them
  const active: number[] = [];

  // For a varying radius: indexes of the points whose disk reaches into each cell.
  // This means a candidate only has to search as far as its own radius,
  // rather than the largest radius there is.
  const reaching = varies ? new Map<number, number[]>() : undefined;

  const colAt = (x: number) => Math.floor((x - rect.x) / cellSize);
  const rowAt = (y: number) => Math.floor((y - rect.y) / cellSize);

  // Assumes that the cell for x,y is empty
  const fits = (x: number, y: number, r: number): boolean => {
    const col = colAt(x);
    const row = rowAt(y);

    // Inside the disk of an existing point?
    const disks = reaching?.get(row * cols + col);
    if (disks !== undefined) {
      for (const index of disks) {
        const dx = xs[index] - x;
        const dy = ys[index] - y;
        if (dx * dx + dy * dy < radii[index] * radii[index]) return false;
      }
    }

    // An existing point inside this disk?
    const reach = Math.ceil(r / cellSize);
    const colEnd = Math.min(cols - 1, col + reach);
    const rowEnd = Math.min(rows - 1, row + reach);
    for (let j = Math.max(0, row - reach); j <= rowEnd; j++) {
      for (let i = Math.max(0, col - reach); i <= colEnd; i++) {
        const index = grid[j * cols + i];
        if (index < 0) continue;
        const dx = xs[index] - x;
        const dy = ys[index] - y;
        if (dx * dx + dy * dy < r * r) return false;
      }
    }
    return true;
  };

  const add = (x: number, y: number, r: number): void => {
    const index = xs.length;
    const col = colAt(x);
    const row = rowAt(y);
    grid[row * cols + col] = index;
    xs.push(x);
    ys.push(y);
    radii.push(r);
    active.push(index);
    if (reaching === undefined) return;

    const reach = Math.ceil(r / cellSize);
    const colEnd = Math.min(cols - 1, col + reach);
    const rowEnd = Math.min(rows - 1, row + reach);
    for (let j = Math.max(0, row - reach); j <= rowEnd; j++) {
      for (let i = Math.max(0, col - reach); i <= colEnd; i++) {
        // Distance to the nearest place in the cell
        const dx = Math.max(rect.x + i * cellSize - x, 0, x - rect.x - (i + 1) * cellSize);
        const dy = Math.max(rect.y + j * cellSize - y, 0, y - rect.y - (j + 1) * cellSize);
        if (dx * dx + dy * dy >= r * r) continue;
        const key = j * cols + i;
        const disks = reaching.get(key);
        if (disks === undefined) reaching.set(key, [index]);
        else disks.push(index);
      }
    }
  };

  // Tries to add a point between one and two radii away from an existing one
  const grow = (from: number): boolean => {
    const r = radii[from];
    for (let attempt = 0; attempt < attempts; attempt++) {
      // Pick from a square until it's within the ring. About 60% are, so the cap
      // only matters for a broken random source, which could otherwise loop forever.
      let dx = 0;
      let dy = 0;
      for (let pick = 0; pick < 100; pick++) {
        dx = (rand() * 4 - 2) * r;
        dy = (rand() * 4 - 2) * r;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared >= r * r && distanceSquared <= 4 * r * r) break;
      }
      const x = xs[from] + dx;
      const y = ys[from] + dy;
      if (x < rect.x || y < rect.y || x >= right || y >= bottom) continue;

      // Most candidates land in a filled cell, so check before computing radius
      if (grid[rowAt(y) * cols + colAt(x)] >= 0) continue;
      const candidateRadius = radiusAt(x, y);
      if (fits(x, y, candidateRadius)) {
        add(x, y, candidateRadius);
        return true;
      }
    }
    return false;
  };

  // Tries to add a point anywhere there is room. Growth can't cross to where the radius
  // is abruptly larger, since no place within its reach has enough space around it.
  // Stopping after 500 misses in a row means that little room is likely to be left.
  const restart = (): boolean => {
    for (let attempt = 0; attempt < 500; attempt++) {
      const x = rect.x + rand() * rect.width;
      const y = rect.y + rand() * rect.height;
      if (x >= right || y >= bottom) continue;
      if (grid[rowAt(y) * cols + colAt(x)] >= 0) continue;
      const candidateRadius = radiusAt(x, y);
      if (fits(x, y, candidateRadius)) {
        add(x, y, candidateRadius);
        return true;
      }
    }
    return false;
  };

  const startX = rect.x + rand() * rect.width;
  const startY = rect.y + rand() * rect.height;
  add(startX, startY, radiusAt(startX, startY));

  while (xs.length < limit) {
    if (active.length === 0 && !restart()) break;

    // Some random sources can return 1
    const at = Math.min(active.length - 1, Math.floor(rand() * active.length));
    if (!grow(active[at])) {
      // Used up. Order doesn't matter, so fill the gap from the end
      active[at] = active[active.length - 1];
      active.pop();
    }
  }
  return xs.map((x, index) => ({ x, y: ys[index] }));
}

const throwIfInvalidRadius = (value: number, name: string): void => {
  resultThrow(
    numberTest(value, `aboveZero`, name),
    numberTest(value, `finite`, name),
  );
};

/**
 * Estimates smallest radius by sampling a grid of positions
 */
const estimateMinRadius = (rect: RectPositioned, radius: (p: Point) => number): number => {
  const steps = 64;
  let min = Number.POSITIVE_INFINITY;
  for (let iy = 0; iy <= steps; iy++) {
    for (let ix = 0; ix <= steps; ix++) {
      min = Math.min(min, radius({
        x: rect.x + rect.width * ix / steps,
        y: rect.y + rect.height * iy / steps,
      }));
    }
  }
  return min;
};
