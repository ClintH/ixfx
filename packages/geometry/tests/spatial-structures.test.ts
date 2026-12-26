import type { Point } from '../src/point/point-type.js';
import { expect, it, vi } from 'vitest';
import { mulberrySource } from '@ixfx/random';
import { GridSelection } from '../src/grid/cursor.js';
import { rows } from '../src/grid/enumerators/rows.js';
import { toArray2d } from '../src/grid/to-array.js';
import { convexHull } from '../src/point/convex-hull.js';
import { PointTracker } from '../src/point/point-tracker.js';
import { poissonDisk } from '../src/poisson-disk.js';

it(`poissonDisk: points respect minimum distance and bounds`, () => {
  // Small area: the neighbour search is O(grid), so keep the grid tiny
  const rect = { x: 0, y: 0, width: 30, height: 30 };
  const radius = 8;
  const points = poissonDisk(rect, { radius, randomSource: mulberrySource(42) });

  expect(points.length).toBeGreaterThan(1);
  for (const p of points) {
    // Within bounds
    expect(p.x).toBeGreaterThanOrEqual(rect.x);
    expect(p.x).toBeLessThanOrEqual(rect.x + rect.width);
    expect(p.y).toBeGreaterThanOrEqual(rect.y);
    expect(p.y).toBeLessThanOrEqual(rect.y + rect.height);
  }

  // All pairs at least `radius` apart (with a small epsilon for float wobble)
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[i].x - points[j].x;
      const dy = points[i].y - points[j].y;
      expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(radius - 0.001);
    }
  }
});

it(`poissonDisk: seeded random source produces reproducible results`, () => {
  const rect = { x: 0, y: 0, width: 50, height: 50 };
  const opts = { radius: 5 };

  const a = poissonDisk(rect, { ...opts, randomSource: mulberrySource(123) });
  const b = poissonDisk(rect, { ...opts, randomSource: mulberrySource(123) });
  const c = poissonDisk(rect, { ...opts, randomSource: mulberrySource(456) });

  // Same seed → same points
  expect(a).toEqual(b);
  // Different seed → different points
  expect(a).not.toEqual(c);
});

it(`poissonDisk: variable radius function is respected`, () => {
  const rect = { x: 0, y: 0, width: 40, height: 40 };
  // Radius grows with x: tight packing on the left, sparse on the right
  const radiusFn = (p: Point) => 2 + (p.x / rect.width) * 6;

  const points = poissonDisk(rect, {
    radius: radiusFn,
    randomSource: mulberrySource(42),
  });

  expect(points.length).toBeGreaterThan(1);

  // Every pair must satisfy distance >= max(radius(a), radius(b))
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i];
      const b = points[j];
      const minDist = Math.max(radiusFn(a), radiusFn(b));
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      expect(dist).toBeGreaterThanOrEqual(minDist - 0.001);
    }
  }

  // Points on the left (small radius) should be denser than on the right.
  // Compare average nearest-neighbour distance in left vs right halves.
  const left = points.filter(p => p.x < rect.width / 2);
  const right = points.filter(p => p.x >= rect.width / 2);
  expect(left.length).toBeGreaterThan(0);
  expect(right.length).toBeGreaterThan(0);

  const avgNearest = (pts: Point[]) => {
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      let nearest = Number.POSITIVE_INFINITY;
      for (let j = 0; j < pts.length; j++) {
        if (i === j) continue;
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < nearest) nearest = d;
      }
      total += nearest;
    }
    return total / pts.length;
  };

  expect(avgNearest(left)).toBeLessThan(avgNearest(right));
});

it(`poissonDisk: fills area until nothing more fits (no point limit)`, () => {
  const rect = { x: 0, y: 0, width: 20, height: 20 };
  const radius = 4;

  const points = poissonDisk(rect, {
    radius,
    randomSource: mulberrySource(42),
  });

  // With radius 4 in a 20x20 rect, we should get a reasonable number of points.
  // The theoretical max is roughly (20/4)^2 = 25, but poisson disk typically
  // achieves ~60-70% of that. We should get well more than the old default
  // limit of 10 would allow for a single growth point.
  expect(points.length).toBeGreaterThan(5);

  // Verify all points still respect the radius constraint
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[i].x - points[j].x;
      const dy = points[i].y - points[j].y;
      expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(radius - 0.001);
    }
  }
});

// Smallest distance between two points, relative to what their radii allow.
// Below 1 means a pair is too close.
const tightestPair = (points: Point[], radius: (p: Point) => number) => {
  let tightest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i];
      const b = points[j];
      const allowed = Math.max(radius(a), radius(b));
      tightest = Math.min(tightest, Math.hypot(a.x - b.x, a.y - b.y) / allowed);
    }
  }
  return tightest;
};

it(`poissonDisk: small radius`, () => {
  const rect = { x: 5, y: -5, width: 10, height: 8 };
  const points = poissonDisk(rect, { radius: 0.3, randomSource: mulberrySource(42) });
  expect(points.length).toBeGreaterThan(400);
  expect(tightestPair(points, () => 0.3)).toBeGreaterThanOrEqual(1 - 1e-9);
});

it(`poissonDisk: small dense area`, () => {
  // Used to fall between the places where radius was sampled
  const rect = { x: 15, y: 15, width: 180, height: 267 };
  const spot = { x: 117, y: 163 };
  const radius = (p: Point) => 2 + 10 * Math.min(1, Math.hypot(p.x - spot.x, p.y - spot.y) / 20);
  for (let seed = 1; seed <= 10; seed++) {
    const points = poissonDisk(rect, { radius, minRadius: 2, randomSource: mulberrySource(seed) });
    expect(tightestPair(points, radius)).toBeGreaterThanOrEqual(1 - 1e-9);
  }
});

it(`poissonDisk: fills areas beyond an abrupt change of radius`, () => {
  const rect = { x: 0, y: 0, width: 90, height: 90 };
  const cases: ((p: Point) => number)[] = [
    // Two halves
    p => p.x < 45 ? 2 : 10,
    // Band down the middle
    p => p.x > 35 && p.x < 55 ? 20 : 2,
    // Checkerboard
    p => (Math.floor(p.x / 30) + Math.floor(p.y / 30)) % 2 === 0 ? 2 : 10,
  ];
  for (const radius of cases) {
    for (let seed = 1; seed <= 5; seed++) {
      const points = poissonDisk(rect, { radius, randomSource: mulberrySource(seed) });
      expect(tightestPair(points, radius)).toBeGreaterThanOrEqual(1 - 1e-9);

      // Count places with room for another point
      let room = 0;
      let total = 0;
      for (let x = 0.5; x < rect.width; x += 1.5) {
        for (let y = 0.5; y < rect.height; y += 1.5) {
          total++;
          const r = radius({ x, y });
          if (points.every(p => Math.hypot(p.x - x, p.y - y) >= Math.max(r, radius(p)))) room++;
        }
      }
      expect(room / total).toBeLessThan(0.02);
    }
  }
});

it(`poissonDisk: minRadius`, () => {
  const rect = { x: 0, y: 0, width: 40, height: 40 };
  // Raises smaller radii, whether varying or fixed. Allows a function to return zero.
  for (const radius of [ (p: Point) => p.x / 10, 0.5 ]) {
    const points = poissonDisk(rect, { radius, minRadius: 2, randomSource: mulberrySource(42) });
    expect(points.length).toBeGreaterThan(50);
    expect(tightestPair(points, () => 2)).toBeGreaterThanOrEqual(1 - 1e-9);
  }
});

it(`poissonDisk: limit`, () => {
  const rect = { x: 0, y: 0, width: 100, height: 100 };
  const run = (limit?: number) => poissonDisk(rect, { radius: 5, limit, randomSource: mulberrySource(42) });
  const all = run();
  expect(run(0)).toEqual([]);
  expect(run(1)).toEqual(all.slice(0, 1));
  expect(run(20)).toEqual(all.slice(0, 20));
  expect(run(100_000)).toEqual(all);
});

it(`poissonDisk: invalid options throw`, () => {
  const rect = { x: 0, y: 0, width: 10, height: 10 };
  for (const value of [ 0, -1, Number.NaN, Number.POSITIVE_INFINITY ]) {
    expect(() => poissonDisk(rect, { radius: value })).toThrow(/radius/);
    expect(() => poissonDisk(rect, { radius: () => value })).toThrow(/radius/);
    expect(() => poissonDisk(rect, { minRadius: value })).toThrow(/minRadius/);
  }
  // Bad values only found while adding points
  expect(() => poissonDisk(rect, { radius: () => Number.NaN, minRadius: 1 })).toThrow(/radius/);
  expect(() => poissonDisk(rect, { limit: -1 })).toThrow(/limit/);
  expect(() => poissonDisk(rect, { limit: 1.5 })).toThrow(/limit/);
  expect(() => poissonDisk(rect, { limit: Number.NaN })).toThrow(/limit/);
});

it(`poissonDisk: ends with a constant random source`, () => {
  const rect = { x: 0, y: 0, width: 10, height: 10 };
  for (const value of [ 0, 0.5, 1 ]) {
    expect(poissonDisk(rect, { randomSource: () => value }).length).toBeGreaterThan(0);
  }
});

it(`convexHull`, () => {
  // Square: hull is the four corners
  const square: Point[] = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
    // Interior point does not appear
    { x: 5, y: 5 },
  ];
  const hull = convexHull(...square);
  expect(hull.length).toBe(4);
  for (const corner of square.slice(0, 4)) {
    expect(hull.some(p => p.x === corner.x && p.y === corner.y)).toBe(true);
  }

  // Single point
  expect(convexHull({ x: 1, y: 2 })).toEqual([{ x: 1, y: 2 }]);

  // Collinear points: degenerate hull
  const line = convexHull({ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 10 });
  expect(line.length).toBeLessThanOrEqual(2);
});

it(`pointTracker tracks relations between seen points`, () => {
  vi.useFakeTimers();
  const t = new PointTracker();

  const first = t.seen({ x: 0, y: 0 });
  // Tracker stamps values with `at`, so compare coordinates
  expect(t.initial?.x).toBe(0);
  expect(t.initial?.y).toBe(0);
  expect(first.fromInitial.distanceFromStart).toBe(0);

  vi.advanceTimersByTime(100);
  const second = t.seen({ x: 3, y: 4 });
  // 3-4-5 triangle
  expect(second.fromInitial.distanceFromStart).toBe(5);
  expect(second.fromLast.distanceFromLast).toBe(5);
  // Speed: 5px over 100ms -> 0.05 px/ms (2d)
  expect(second.fromLast.speed).toBeCloseTo(0.05);
  expect(t.last?.x).toBe(3);
  expect(t.last?.y).toBe(4);

  // Polyline built from stored points
  expect(t.line.length).toBe(1);
  expect(t.distanceFromStart(true)).toBe(5);
  expect(t.lengthTotal(true)).toBeCloseTo(5);

  // Marking: relation to the marked position
  t.mark();
  vi.advanceTimersByTime(100);
  const third = t.seen({ x: 6, y: 4 });
  expect(third.fromMark?.distanceFromStart).toBeCloseTo(3);

  // Reset clears everything
  t.reset();
  expect(t.values.length).toBe(0);
  expect(t.distanceFromStart()).toBe(0);
  vi.useRealTimers();
});

it(`gridSelection`, () => {
  const grid = { rows: 4, cols: 4, size: 10 };
  const sel = new GridSelection(grid);
  expect(sel.cursor).toEqual({ x: 0, y: 0 });

  // Cursor moves wrap within bounds
  const moved = sel.moveCursorByVector({ x: 2, y: 1 });
  expect(moved).toEqual({ x: 2, y: 1 });
  expect(sel.moveCursorByVector({ x: -5, y: 0 })).toEqual({ x: 1, y: 1 });

  // Contiguous selection extends while dragging
  sel.setCursor({ x: 1, y: 1 }, `contiguous`);
  expect(sel.selectionInProgress).toEqual({ start: { x: 1, y: 1 }, end: { x: 1, y: 1 }, kind: `contiguous` });
  sel.extendContiguous({ x: 3, y: 1 });
  expect(sel.selectionInProgress).toEqual({ start: { x: 1, y: 1 }, end: { x: 3, y: 1 }, kind: `contiguous` });

  // Cancel clears any in-progress selection
  sel.setCursor({ x: 0, y: 0 }, `cancel`);
  expect(sel.selectionInProgress).toBeUndefined();

  // NB: the constructor validates that start is a well-formed cell, but
  // not that it is inside the grid
});

it(`grid toArray2d and rows`, () => {
  const grid = { rows: 2, cols: 3, size: 1 };
  const cells = toArray2d<string>(grid, `x`);
  expect(cells).toEqual([
    [`x`, `x`, `x`],
    [`x`, `x`, `x`],
  ]);

  const allRows = [...rows(grid)];
  expect(allRows.length).toBe(2);
  expect(allRows[0]).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }]);

  // Row range
  expect([...rows(grid, 1, 1)]).toEqual([[{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }]]);
});
