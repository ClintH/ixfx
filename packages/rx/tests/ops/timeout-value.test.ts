import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { timeoutValue } from '../../src/ops/timeout-value.js';
import { manual } from '../../src/index.js';
import { sleep } from '@ixfx/core';

describe('rx/ops/timeout-value', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('does not emit fallback if value emitted within interval', async () => {
    const source = manual<number>();
    const timeouted = timeoutValue(source, { value: 999, interval: { millis: 100 } });

    const values: (number | string)[] = [];
    timeouted.onValue((v) => values.push(v));

    // Emit before timeout
    source.set(1);
    await vi.advanceTimersByTimeAsync(10);
    expect(values).toEqual([1]);

    // Not timed out yet: 99ms since the emit
    await vi.advanceTimersByTimeAsync(89);
    expect(values).toEqual([1]);

    // Timeout fires 100ms after the emit
    await vi.advanceTimersByTimeAsync(1);
    expect(values).toEqual([1, 999]);
  });

  test('resets timer when value is emitted', async () => {
    const source = manual<number>();
    const timeouted = timeoutValue(source, { value: 999, interval: { millis: 100 } });

    const values: (number | string)[] = [];
    timeouted.onValue((v) => values.push(v));

    // Emit value
    source.set(1);
    await vi.advanceTimersByTimeAsync(10);
    expect(values).toEqual([1]);

    // Emit again - resets timer
    source.set(2);
    await vi.advanceTimersByTimeAsync(99);
    expect(values).toEqual([1, 2]);

    // Now timeout: 100ms after the second value
    await vi.advanceTimersByTimeAsync(1);
    expect(values).toEqual([1, 2, 999]);
  });

  test('emits fallback from function', async () => {
    const source = manual<number>();
    let callCount = 0;
    const timeouted = timeoutValue(source, {
      fn: () => {
        callCount++;
        return `fallback-${callCount}`;
      },
      interval: { millis: 50 },
    });

    const values: (number | string)[] = [];
    timeouted.onValue((v) => values.push(v));

    await vi.advanceTimersByTimeAsync(49);
    expect(values).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(values).toEqual(['fallback-1']);
  });

  test('supports repeat option', async () => {
    const source = manual<number>();
    const timeouted = timeoutValue(source, {
      value: 999,
      interval: { millis: 50 },
      repeat: true,
    });

    const values: (number | string)[] = [];
    timeouted.onValue((v) => values.push(v));

    // Wait for multiple timeouts
    await vi.advanceTimersByTimeAsync(49);
    expect(values).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(values).toEqual([999]);
    await vi.advanceTimersByTimeAsync(50);
    expect(values).toEqual([999, 999]);
    await vi.advanceTimersByTimeAsync(50);
    expect(values).toEqual([999, 999, 999]);
  });

  test('does not repeat when repeat is false', async () => {
    const source = manual<number>();
    const timeouted = timeoutValue(source, {
      value: 999,
      interval: { millis: 50 },
      repeat: false,
    });

    const values: (number | string)[] = [];
    timeouted.onValue((v) => values.push(v));

    await vi.advanceTimersByTimeAsync(49);
    expect(values).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(values).toEqual([999]);

    // Wait longer - should not repeat
    await vi.advanceTimersByTimeAsync(1000);
    expect(values).toEqual([999]);
  });

  test('throws if neither value nor fn provided', () => {
    const source = manual<number>();

    expect(() => timeoutValue(source, { interval: { millis: 50 } } as any)).toThrow(
      "Param 'options' does not contain trigger 'value' or 'fn' fields"
    );
  });

  test('respects immediate: false', async () => {
    const source = manual<number>();
    const timeouted = timeoutValue(source, {
      value: 999,
      interval: { millis: 50 },
      immediate: false,
    });

    const values: (number | string)[] = [];
    timeouted.onValue((v) => values.push(v));

    // With immediate=false, timer doesn't start until first value
    await vi.advanceTimersByTimeAsync(1000);
    expect(values).toEqual([]);

    // Now emit - timer starts
    source.set(1);
    expect(values).toEqual([1]);

    // Now it should timeout
    await vi.advanceTimersByTimeAsync(49);
    expect(values).toEqual([1]);
    await vi.advanceTimersByTimeAsync(1);
    expect(values).toEqual([1, 999]);
  });

  test('emits fallback real-timer smoke', async () => {
    vi.useRealTimers();
    const source = manual<number>();
    const timeouted = timeoutValue(source, { value: 999, interval: { millis: 5 } });
    const values: (number | string)[] = [];
    timeouted.onValue((v) => values.push(v));
    await sleep(40);
    expect(values).toEqual([999]);
    timeouted.dispose('done');
  });
});
