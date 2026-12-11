import { test, expect, describe } from 'vitest';
import { line } from '../../src/easing/line.js';

const pts = (fn: ReturnType<typeof line>, ts = [0, 0.25, 0.5, 0.75, 1]) =>
  ts.map(t => fn(t));

const expectPoints = (
  actual: { x: number, y: number }[],
  expected: [number, number][]
) => {
  expect(actual.length).toBe(expected.length);
  actual.forEach((p, i) => {
    expect(p.x).toBeCloseTo(expected[i][0], 4);
    expect(p.y).toBeCloseTo(expected[i][1], 4);
  });
};

describe('easing/line', () => {
  // Golden values: cubic bezier from (0,0) to (1,1); control points derived
  // from bend/warp. Spot-checked by hand, eg bend=1: control points
  // (1,0),(1,0) give at t=0.5 x=0.875, y=0.125.
  test('bend=0 is the diagonal, 0,0 to 1,1', () => {
    expectPoints(pts(line(0, 0)), [
      [0, 0], [0.08594, 0.08594], [0.3125, 0.3125], [0.63281, 0.63281], [1, 1]
    ]);
  });

  test('warp changes the curve when bend is non-zero', () => {
    expectPoints(pts(line(0.5, 0.5)), [
      [0, 0], [0.2002, 0.39355], [0.47656, 0.52344], [0.76465, 0.6416], [1, 1]
    ]);
  });

  test('warp has no effect when bend is 0', () => {
    expect(pts(line(0, 0.8))).toEqual(pts(line(0, 0)));
  });

  test('combined bend and warp golden values', () => {
    expectPoints(pts(line(0.3, 0.2)), [
      [0, 0], [0.17284, 0.20997], [0.42725, 0.38525], [0.71803, 0.61791], [1, 1]
    ]);
  });
});
