import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { array, of } from '../../src/from/array.js';
import { toArray } from '../../src/to-array.js';
import type { Reactive } from '../../src/types.js';

/**
 * Reads all values from a reactive, driving fake timers until it completes
 */
async function collect<V>(rx: Reactive<V>) {
  const pending = toArray(rx);
  await vi.runAllTimersAsync();
  return pending;
}

describe('rx/from/array', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('array', () => {
    test('emits all values from array', async () => {
      const source = [1, 2, 3, 4, 5];
      const rx = array(source);
      
      const values = await collect(rx);
      expect(values).toEqual([1, 2, 3, 4, 5]);
    });

    test('last() returns most recent value', async () => {
      const source = [10, 20, 30];
      const rx = array(source);
      
      // Need to subscribe and wait for values
      const values: number[] = [];
      rx.onValue(v => values.push(v));
      
      // Default interval is 5ms: after 10ms, two values emitted
      await vi.advanceTimersByTimeAsync(10);
      expect(values).toEqual([10, 20]);
      expect(rx.last()).toBe(20);

      await vi.advanceTimersByTimeAsync(5);
      expect(values).toEqual([10, 20, 30]);
      expect(rx.last()).toBe(30);
    });

    test('isDone() returns true when array exhausted', async () => {
      const source = [1, 2];
      const rx = array(source);
      
      expect(rx.isDone()).toBe(false);
      
      // Consume all values
      await collect(rx);
      
      expect(rx.isDone()).toBe(true);
    });

    test('disposes after completing', async () => {
      const source = [1, 2];
      const rx = array(source);
      
      expect(rx.isDisposed()).toBe(false);
      
      await collect(rx);
      
      expect(rx.isDisposed()).toBe(true);
    });

  });

  describe('of', () => {
    test('creates array reactive from array', async () => {
      const source = [1, 2, 3];
      const rx = of(source);
      
      const values = await collect(rx!);
      expect(values).toEqual([1, 2, 3]);
    });

    test('returns undefined for non-array iterables', () => {
      function* gen() {
        yield 1;
        yield 2;
      }
      
      const rx = of(gen());
      expect(rx).toBeUndefined();
    });

  });
});