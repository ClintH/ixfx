import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { filter, drop } from '../../src/ops/filter.js';
import { manual } from '../../src/index.js';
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

describe('rx/ops/filter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('filter', () => {

    test('throws if predicate is not a function', () => {
      const source = manual<number>();
      
      expect(() => filter(source, null as any, {})).toThrow(TypeError);
      expect(() => filter(source, 'not a function' as any, {})).toThrow(TypeError);
      expect(() => filter(source, 123 as any, {})).toThrow(TypeError);
    });

    test('works with arrays as source', async () => {
      const source = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const filtered = filter(source, (v) => v % 2 === 0, {});
      
      const values = await collect(filtered);
      expect(values).toEqual([2, 4, 6, 8, 10]);
    });
  });

  describe('drop', () => {
    test('drops values matching predicate', async () => {
      const source = manual<number>();
      const values: number[] = [];

      const dropped = drop(source, (v) => v < 5, {});
      dropped.onValue(v => values.push(v));

      source.set(3);
      source.set(7);
      source.set(2);
      source.set(8);
      source.set(1);

      expect(values).toEqual([7, 8]);
    });

    test('throws if predicate is not a function', () => {
      const source = manual<number>();
      
      expect(() => drop(source, null as any, {})).toThrow(TypeError);
      expect(() => drop(source, undefined as any, {})).toThrow(TypeError);
    });

    test('works with arrays as source', async () => {
      const source = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const dropped = drop(source, (v) => v % 2 === 0, {});
      
      const values = await collect(dropped);
      expect(values).toEqual([1, 3, 5, 7, 9]);
    });

    test('filter and drop are opposites', () => {
      const source = manual<number>();
      const filteredValues: number[] = [];
      const droppedValues: number[] = [];

      const predicate = (v: number) => v > 5;

      const filtered = filter(source, predicate, {});
      const dropped = drop(source, predicate, {});

      filtered.onValue(v => filteredValues.push(v));
      dropped.onValue(v => droppedValues.push(v));

      source.set(3);
      source.set(7);
      source.set(10);
      source.set(2);

      // Values > 5 go to filtered
      expect(filteredValues).toEqual([7, 10]);
      // Values <= 5 go to dropped
      expect(droppedValues).toEqual([3, 2]);
    });
  });
});