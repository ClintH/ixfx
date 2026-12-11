import { test, expect, describe, vi, beforeEach, afterEach } from 'vitest';
import { debounce } from '../../src/ops/debounce.js';
import { throttle } from '../../src/ops/throttle.js';
import { elapsed } from '../../src/ops/elapsed.js';
import { manual } from '../../src/index.js';

describe('rx/ops timing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('debounce', () => {
    test('operator emits only the last value after quiet period', async () => {
      const source = manual<number>();
      const values: number[] = [];
      debounce<number>({ elapsed: 50 })(source).onValue(v => values.push(v));

      source.set(1);
      source.set(2);
      await vi.advanceTimersByTimeAsync(49);
      expect(values).toEqual([]);
      await vi.advanceTimersByTimeAsync(10);
      expect(values).toEqual([2]);
    });
  });

  describe('throttle', () => {
    test('drops values within the interval since creation', async () => {
      const source = manual<number>();
      const throttled = throttle(source, { elapsed: 50 });

      const values: number[] = [];
      throttled.onValue(v => values.push(v));

      // Throttle measures from creation, so an early value is dropped
      source.set(1);
      await vi.advanceTimersByTimeAsync(49);
      source.set(2);
      expect(values).toEqual([]);
    });

    test('passes value once interval has elapsed', async () => {
      const source = manual<number>();
      const throttled = throttle(source, { elapsed: 50 });

      const values: number[] = [];
      throttled.onValue(v => values.push(v));

      await vi.advanceTimersByTimeAsync(51);
      source.set(1);
      expect(values).toEqual([1]);
    });

    test('filters rapid values', async () => {
      const source = manual<number>();
      const throttled = throttle(source, { elapsed: 200 });

      const values: number[] = [];
      throttled.onValue(v => values.push(v));

      await vi.advanceTimersByTimeAsync(201);
      // Set multiple values at the same instant: only the first passes
      source.set(1);
      source.set(2);
      source.set(3);
      expect(values).toEqual([1]);

      // Still within interval of last fire
      await vi.advanceTimersByTimeAsync(200);
      source.set(4);
      expect(values).toEqual([1]);

      // Interval exceeded
      await vi.advanceTimersByTimeAsync(1);
      source.set(5);
      expect(values).toEqual([1, 5]);
    });
  });

  describe('elapsed', () => {
    test('emits elapsed time', async () => {
      const source = manual<number>();
      const elapsedRx = elapsed(source);

      const values: number[] = [];
      elapsedRx.onValue(v => values.push(v));

      // First value emits 0
      source.set(1);
      await vi.advanceTimersByTimeAsync(10);

      // Second value emits elapsed time
      source.set(2);
      await vi.advanceTimersByTimeAsync(10);

      expect(values).toEqual([0, 10]);
    });

    test('measures time between values', async () => {
      const source = manual<number>();
      const elapsedRx = elapsed(source);

      const values: number[] = [];
      elapsedRx.onValue(v => values.push(v));

      source.set(1);
      await vi.advanceTimersByTimeAsync(50);
      source.set(2);
      await vi.advanceTimersByTimeAsync(10);
      source.set(3);

      expect(values).toEqual([0, 50, 10]);
    });
  });
});
