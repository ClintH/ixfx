import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { func } from '../../src/from/function.js';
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

describe('rx/from/function', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('emits result of function', async () => {
    const fn = vi.fn().mockReturnValue(42);
    const rx = func(fn, { interval: 1, maximumRepeats: 3 });

    const values = await collect(rx);
    expect(values).toEqual([42, 42, 42]);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  test('manual mode does not auto-call function', async () => {
    const fn = vi.fn().mockReturnValue(42);
    const rx = func(fn, { manual: true });

    expect(fn).toHaveBeenCalledTimes(0);
  });

  test('interval controls timing', async () => {
    const fn = vi.fn().mockReturnValue(1);
    const rx = func(fn, { interval: 10, maximumRepeats: 3 });

    const start = Date.now();
    const stamps: number[] = [];
    rx.onValue(() => stamps.push(Date.now() - start));
    await vi.advanceTimersByTimeAsync(9);
    expect(stamps).toEqual([]);
    await vi.advanceTimersByTimeAsync(100);

    expect(stamps).toEqual([10, 20, 30]);
  });

  test('predelay delays first call', async () => {
    const fn = vi.fn().mockReturnValue(1);
    const rx = func(fn, { interval: 1, predelay: 20, maximumRepeats: 2 });

    const start = Date.now();
    const stamps: number[] = [];
    rx.onValue(() => stamps.push(Date.now() - start));
    await vi.advanceTimersByTimeAsync(20);
    expect(stamps).toEqual([]);
    await vi.advanceTimersByTimeAsync(100);

    // Predelay is applied before every call, plus the 1ms interval
    expect(stamps).toEqual([21, 42]);
  });

  test('signal aborts execution', async () => {
    const ac = new AbortController();
    const fn = vi.fn().mockImplementation(() => {
      if (ac.signal.aborted) throw new Error('aborted');
      return 1;
    });

    const rx = func(fn, { interval: 5, signal: ac.signal, maximumRepeats: 100 });

    const values: number[] = [];
    rx.onValue(v => values.push(v));

    await vi.advanceTimersByTimeAsync(10);
    ac.abort('test');
    expect(values).toEqual([1, 1]);
    await vi.advanceTimersByTimeAsync(1000);

    // No further values after abort
    expect(values).toEqual([1, 1]);
    expect(rx.isDisposed()).toBe(true);
  });

  test('abort callback stops execution', async () => {
    let shouldContinue = true;
    const fn = vi.fn().mockImplementation((abort) => {
      if (!shouldContinue) {
        abort('stopped');
        return 0;
      }
      return 1;
    });

    const rx = func(fn, { interval: 1, maximumRepeats: 100 });

    const values: number[] = [];
    rx.onValue(v => values.push(v));

    await vi.advanceTimersByTimeAsync(5);
    shouldContinue = false;
    expect(values).toEqual([1, 1, 1, 1, 1]);

    // The call that triggers abort still emits its own return value, then stops
    await vi.advanceTimersByTimeAsync(1000);
    expect(values).toEqual([1, 1, 1, 1, 1, 0]);
    expect(rx.isDisposed()).toBe(true);
  });

  test('lazy very option stops when no subscribers', async () => {
    const fn = vi.fn().mockReturnValue(1);
    const rx = func(fn, { interval: 1, maximumRepeats: 100, lazy: 'very' });

    const unsub = rx.onValue(() => {});
    expect(fn).toHaveBeenCalledTimes(0);
    await vi.advanceTimersByTimeAsync(5);
    unsub();

    const callsAfterUnsub = fn.mock.calls.length;
    expect(callsAfterUnsub).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(1000);

    expect(fn.mock.calls.length).toBe(callsAfterUnsub);
  });

  test('throws error when manual and interval both set', () => {
    const fn = () => 1;

    expect(() => func(fn, { manual: true, interval: 100 })).toThrow();
  });
});
