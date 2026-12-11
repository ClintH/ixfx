import { test, expect, describe } from 'vitest';
import * as Lines from '../src/line/index.js';
import { Empty, Placeholder, asPoints, isEmpty, isPlaceholder } from '../src/line/index.js';

test('basic', () => {
  expect(Empty).toEqual({ a: { x: 0, y: 0 }, b: { x: 0, y: 0 } });
  expect(isEmpty(Empty)).toBe(true);
  expect(Placeholder).toEqual(
    { a: { x: Number.NaN, y: Number.NaN }, b: { x: Number.NaN, y: Number.NaN } }
  );
  expect(isPlaceholder(Lines.Placeholder)).toBe(true);

  const l = {
    a: { x: 20, y: 20 },
    b: { x: 10, y: 10 }
  };
  const ll = {
    a: { x: 21, y: 21 },
    b: { x: 11, y: 11 }
  }

  expect(Lines.fromNumbers(20, 30, 40, 50)).toEqual({
    a: { x: 20, y: 30 }, b: { x: 40, y: 50 }
  });
  expect(Lines.fromFlatArray([ 20, 30, 40, 50 ])).toEqual({
    a: { x: 20, y: 30 }, b: { x: 40, y: 50 }
  });

  const a = { x: 1, y: 2 };
  const b = { x: 3, y: 4 };
  expect(Lines.fromPoints(a, b)).toEqual({
    a, b
  });
  const path = Lines.fromPointsToPath(a, b);
  expect(path.a).toEqual(a);
  expect(path.b).toEqual(b);
  expect(path.kind).toEqual('line');

  const pointsParam = Lines.getPointParameter(a, b);
  expect(pointsParam[ 0 ]).toEqual(a);
  expect(pointsParam[ 1 ]).toEqual(b);

  const pointsParam2 = Lines.getPointParameter(l);
  expect(pointsParam2[ 0 ]).toEqual(l.a);
  expect(pointsParam2[ 1 ]).toEqual(l.b);

  expect(Lines.isEqual(l, l)).toBe(true);
  expect(Lines.isEqual(l, ll)).toBe(false);

  expect([ ...asPoints([ l, ll ]) ]).toEqual([ l.a, l.b, ll.a, ll.b ]);

  // Divide
  expect(Lines.divide(l, { x: 2, y: 10 })).toEqual({
    a: { x: 10, y: 2 }, b: { x: 5, y: 1 }
  });
  expect(Lines.divide(l, { x: 1, y: 1 })).toEqual(l);
  expect(() => Lines.divide(l, { x: 0, y: 10 })).toThrow();
  expect(() => Lines.divide(l, { x: 2, y: 0 })).toThrow();

  // Multiply
  expect(Lines.multiply(l, { x: 2, y: 10 })).toEqual({
    a: { x: 40, y: 200 }, b: { x: 20, y: 100 }
  });
  expect(Lines.multiply(l, { x: 1, y: 1 })).toEqual(l);
  expect(Lines.multiply(l, { x: 2, y: 0 })).toEqual({
    a: { x: 40, y: 0 }, b: { x: 20, y: 0 }
  });
  expect(Lines.multiply(l, { x: 0, y: 10 })).toEqual({
    a: { x: 0, y: 200 }, b: { x: 0, y: 100 }
  });

});
describe('line functions', () => {
  test('isEmpty / isPlaceholder negative cases', () => {
    expect(Lines.isEmpty({ a: { x: 1, y: 0 }, b: { x: 0, y: 0 } })).toBe(false);
    expect(Lines.isPlaceholder(Lines.Empty)).toBe(false);
  });

  test('length', () => {
    expect(Lines.length(Lines.fromNumbers(0, 0, 3, 4))).toBe(5);
    expect(Lines.length(Lines.fromNumbers(0, 0, 10, 0))).toBe(10);
    expect(Lines.length(Lines.fromNumbers(0, 0, 0, 10))).toBe(10);
    expect(Lines.length(Lines.fromNumbers(5, 5, 5, 5))).toBe(0);
  });

  test('midpoint', () => {
    expect(Lines.midpoint(Lines.fromNumbers(0, 0, 10, 10))).toEqual({ x: 5, y: 5 });
    expect(Lines.midpoint(Lines.fromNumbers(0, 5, 10, 5))).toEqual({ x: 5, y: 5 });
  });

  test('angleRadian', () => {
    expect(Lines.angleRadian(Lines.fromNumbers(0, 0, 10, 0))).toBe(0);
    expect(Lines.angleRadian(Lines.fromNumbers(10, 0, 0, 0))).toBeCloseTo(Math.PI, 5);
    expect(Lines.angleRadian(Lines.fromNumbers(0, 10, 0, 0))).toBeCloseTo(-Math.PI / 2, 5);
    expect(Lines.angleRadian({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(0);
    expect(() => Lines.angleRadian({ x: 0, y: 0 } as any)).toThrow();
  });

  test('slope', () => {
    expect(Lines.slope(Lines.fromNumbers(0, 0, 10, 10))).toBe(1);
    expect(Lines.slope(Lines.fromNumbers(0, 5, 10, 5))).toBe(0);
    expect(Lines.slope({ x: 0, y: 0 }, { x: 10, y: 10 })).toBe(1);
    expect(() => Lines.slope({ x: 0, y: 0 } as any)).toThrow();
  });

  test('reverse', () => {
    const reversed = Lines.reverse(Lines.fromNumbers(0, 0, 10, 10));
    expect(reversed.a).toEqual({ x: 10, y: 10 });
    expect(reversed.b).toEqual({ x: 0, y: 0 });
  });

  test('sum / subtract', () => {
    const summed = Lines.sum(Lines.fromNumbers(0, 0, 10, 10), { x: 5, y: 5 });
    expect(summed.a).toEqual({ x: 5, y: 5 });
    expect(summed.b).toEqual({ x: 15, y: 15 });

    const diff = Lines.subtract(Lines.fromNumbers(10, 10, 20, 20), { x: 5, y: 5 });
    expect(diff.a).toEqual({ x: 5, y: 5 });
    expect(diff.b).toEqual({ x: 15, y: 15 });
  });

  test('distance', () => {
    const line = Lines.fromNumbers(0, 0, 10, 0);
    expect(Lines.distance(line, { x: 5, y: 5 })).toBe(5);
    expect(Lines.distance(line, { x: 5, y: 0 })).toBe(0);
  });

  test('withinRange', () => {
    const line = Lines.fromNumbers(0, 0, 10, 0);
    expect(Lines.withinRange(line, { x: 5, y: 3 }, 5)).toBe(true);
    expect(Lines.withinRange(line, { x: 5, y: 10 }, 5)).toBe(false);
  });

  test('toFlatArray', () => {
    expect(Lines.toFlatArray(Lines.fromNumbers(1, 2, 3, 4))).toEqual([1, 2, 3, 4]);
    expect(Lines.toFlatArray({ x: 1, y: 2 }, { x: 3, y: 4 })).toEqual([1, 2, 3, 4]);
  });

  test('bbox', () => {
    const bbox = Lines.bbox(Lines.fromNumbers(5, 5, 10, 15));
    expect(bbox).toMatchObject({ x: 5, y: 5, width: 5, height: 10 });
  });

  test('scaleFromMidpoint', () => {
    const scaled = Lines.scaleFromMidpoint(Lines.fromNumbers(0, 0, 10, 10), 0.5);
    expect(scaled.a.x).toBeCloseTo(2.5, 5);
    expect(scaled.b.x).toBeCloseTo(7.5, 5);
  });

  test('extendFromA', () => {
    const extended = Lines.extendFromA(Lines.fromNumbers(0, 0, 10, 0), 10);
    expect(extended.b.x).toBe(20);
  });

  test('pointsOf', () => {
    const points = Array.from(Lines.pointsOf(Lines.fromNumbers(0, 0, 5, 0)));
    expect(points.length).toBeGreaterThanOrEqual(2);
    expect(points[0]).toEqual({ x: 0, y: 0 });
  });

  test('apply', () => {
    const result = Lines.apply(Lines.fromNumbers(1, 2, 3, 4), p => ({ x: p.x * 2, y: p.y * 2 }));
    expect(result.a).toEqual({ x: 2, y: 4 });
    expect(result.b).toEqual({ x: 6, y: 8 });
  });

  test('toSvgString', () => {
    expect(Lines.toSvgString({ x: 0, y: 0 }, { x: 10, y: 10 })[0]).toBe('M0 0 L 10 10');
  });
});
