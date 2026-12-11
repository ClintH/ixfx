import { test, expect, describe } from 'vitest';
import { sine, sineBipolar, triangle, saw, square } from '../src/oscillator.js';

/** Timer whose elapsed (a 0..1 cycle position) is set by the test */
const fakeTimer = (initial = 0) => {
  const t = { elapsed: initial, reset: () => { t.elapsed = 0; } };
  return t;
};

/** Reads oscillator output at each given cycle position */
const sample = (
  osc: (t: ReturnType<typeof fakeTimer>) => Generator<number, void, unknown>,
  positions: number[]
) => {
  const timer = fakeTimer();
  const gen = osc(timer);
  return positions.map(p => {
    timer.elapsed = p;
    return gen.next().value as number;
  });
};

const cycle = [0, 0.125, 0.25, 0.5, 0.75, 1];

const expectClose = (actual: number[], expected: number[]) => {
  expect(actual.length).toBe(expected.length);
  actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 10));
};

describe('oscillator', () => {
  describe('sine', () => {
    test('throws when timerOrFreq is undefined', () => {
      const osc = sine(undefined as any);
      expect(() => osc.next()).toThrow("Parameter 'timerOrFreq' is undefined");
    });

    test('golden values across a cycle (0..1 range)', () => {
      expectClose(sample(sine, cycle), [0.5, (Math.SQRT1_2 + 1) / 2, 1, 0.5, 0, 0.5]);
    });

    test('numeric frequency starts at the start of the cycle', () => {
      const r = sine(0.1).next();
      expect(r.done).toBe(false);
      expect(r.value).toBeCloseTo(0.5, 1);
    });

    test('generator never completes', () => {
      const osc = sine(fakeTimer(0.25));
      for (let i = 0; i < 5; i++) expect(osc.next()).toEqual({ done: false, value: 1 });
    });
  });

  describe('sineBipolar', () => {
    test('throws when timerOrFreq is undefined', () => {
      const osc = sineBipolar(undefined as any);
      expect(() => osc.next()).toThrow("Parameter 'timerOrFreq' is undefined");
    });

    test('golden values across a cycle (-1..1 range)', () => {
      expectClose(sample(sineBipolar, cycle), [0, Math.SQRT1_2, 1, 0, -1, 0]);
    });

    test('numeric frequency starts at the start of the cycle', () => {
      expect(sineBipolar(0.1).next().value).toBeCloseTo(0, 1);
    });
  });

  describe('triangle', () => {
    test('rises 0 to 1 over first half, falls back to 0 over second half', () => {
      expectClose(sample(triangle, [0, 0.125, 0.25, 0.5, 0.75, 1]), [0, 0.25, 0.5, 1, 0.5, 0]);
    });

    test('numeric frequency starts at 0', () => {
      expect(triangle(0.1).next().value).toBeCloseTo(0, 1);
    });
  });

  describe('saw', () => {
    test('throws when timerOrFreq is undefined', () => {
      const osc = saw(undefined as any);
      expect(() => osc.next()).toThrow("Parameter 'timerOrFreq' is undefined");
    });

    test('yields the timer position unchanged', () => {
      expectClose(sample(saw, cycle), cycle);
    });

    test('numeric frequency starts at 0', () => {
      expect(saw(0.1).next().value).toBeCloseTo(0, 1);
    });
  });

  describe('square', () => {
    test('0 for first half of cycle, 1 for second half', () => {
      expect(sample(square, [0, 0.25, 0.49, 0.5, 0.75, 0.99])).toEqual([0, 0, 0, 1, 1, 1]);
    });

    test('numeric frequency starts low', () => {
      expect(square(0.1).next().value).toBe(0);
    });
  });
});
