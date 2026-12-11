import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { count } from '../../src/from/count.js';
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

describe('rx/from/count', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('emits incrementing numbers starting from 0', async () => {
    const rx = count({ interval: 1, amount: 5 });
    const values = await collect(rx);
    expect(values).toEqual([0, 1, 2, 3, 4]);
  });

  test('respects limit option', async () => {
    const rx = count({ interval: 1, amount: 3 });
    const values = await collect(rx);
    expect(values).toEqual([0, 1, 2]);
  });

  test('stops when signal is aborted', async () => {
    const ac = new AbortController();
    const rx = count({ interval: 5, amount: 100, signal: ac.signal });

    const values: number[] = [];
    rx.onValue(v => values.push(v));

    await vi.advanceTimersByTimeAsync(10);
    ac.abort('test');
    expect(values).toEqual([0, 1]);

    // Next tick notices the abort, disposes and emits nothing more
    await vi.advanceTimersByTimeAsync(1000);
    expect(values).toEqual([0, 1]);
    expect(rx.isDisposed()).toBe(true);
  });

  test('isDisposed after completing', async () => {
    const rx = count({ interval: 1, amount: 3 });
    expect(rx.isDisposed()).toBe(false);
    await collect(rx);
    expect(rx.isDisposed()).toBe(true);
  });

  test('lazy initial option defers counting', async () => {
    const rx = count({ interval: 1, amount: 3, lazy: 'initial' });
    expect(rx.isDisposed()).toBe(false);

    // Nothing is counted until there is a subscriber
    await vi.advanceTimersByTimeAsync(1000);

    const values: number[] = [];
    rx.onValue(v => values.push(v));
    await vi.advanceTimersByTimeAsync(1);
    expect(values).toEqual([0]);
    await vi.advanceTimersByTimeAsync(2);
    expect(values).toEqual([0, 1, 2]);
    expect(rx.isDisposed()).toBe(true);
  });

  test('lazy very option stops when no subscribers', async () => {
    const rx = count({ interval: 10, amount: 100, lazy: 'very' });

    // Does not start until subscribed
    await vi.advanceTimersByTimeAsync(100);

    const values: number[] = [];
    const unsub = rx.onValue(v => values.push(v));
    await vi.advanceTimersByTimeAsync(35);
    expect(values).toEqual([0, 1, 2]);

    // No subscribers: counting stops
    unsub();
    await vi.advanceTimersByTimeAsync(1000);
    expect(values).toEqual([0, 1, 2]);
    expect(vi.getTimerCount()).toBe(0);

    // A new subscriber restarts the timer. Counter state is retained
    const afterResubscribe: number[] = [];
    rx.onValue(v => afterResubscribe.push(v));
    await vi.advanceTimersByTimeAsync(25);
    expect(afterResubscribe).toEqual([3, 4]);
    expect(values).toEqual([0, 1, 2]);
  });
});
