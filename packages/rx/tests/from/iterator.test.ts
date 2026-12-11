import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { iterator } from '../../src/from/iterator.js';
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

describe('rx/from/iterator', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('dispose stops iteration', async () => {
    function* gen() {
      for (let i = 0; i < 100; i++) {
        yield i;
      }
    }

    const rx = iterator(gen());
    const values: number[] = [];

    rx.onValue(v => values.push(v));

    // Reads at 0ms, 5ms, 10ms
    await vi.advanceTimersByTimeAsync(10);
    expect(values).toEqual([0, 1, 2]);
    rx.dispose('test');

    await vi.advanceTimersByTimeAsync(1000);

    expect(values).toEqual([0, 1, 2]);
  });

  test('respects signal option', async () => {
    const ac = new AbortController();
    function* gen() {
      for (let i = 0; i < 100; i++) {
        yield i;
      }
    }

    const rx = iterator(gen(), { signal: ac.signal });
    const values: number[] = [];

    rx.onValue(v => values.push(v));

    await vi.advanceTimersByTimeAsync(10);
    ac.abort('test');
    expect(values).toEqual([0, 1, 2]);
    await vi.advanceTimersByTimeAsync(1000);

    expect(values).toEqual([0, 1, 2]);
  });
});
