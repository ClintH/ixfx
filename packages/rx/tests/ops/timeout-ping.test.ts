import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { timeoutPing } from '../../src/ops/timeout-ping.js';
import { manual } from '../../src/index.js';

describe('rx/ops/timeout-ping', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('resets timer when value is emitted', async () => {
    const { source, pings } = pingableSource();
    const pinged = timeoutPing(source, { millis: 100 });

    const values: number[] = [];
    pinged.onValue((v) => values.push(v));

    // Emit value - resets timer
    source.set(1);
    await vi.advanceTimersByTimeAsync(99);
    expect(values).toEqual([1]);
    expect(pings()).toBe(0);

    // Emit again, 99ms later: timer restarts again, still no ping
    source.set(2);
    await vi.advanceTimersByTimeAsync(99);
    expect(values).toEqual([1, 2]);
    expect(pings()).toBe(0);

    // Continue to emit values before timeout
    source.set(3);
    await vi.advanceTimersByTimeAsync(99);
    expect(values).toEqual([1, 2, 3]);
    expect(pings()).toBe(0);

    // Now let it time out: first ping at 100ms, then every 100ms
    await vi.advanceTimersByTimeAsync(1);
    expect(pings()).toBe(1);
    await vi.advanceTimersByTimeAsync(100);
    expect(pings()).toBe(2);
  });

  test('respects abort signal', async () => {
    const { source, pings } = pingableSource();
    const abortController = new AbortController();

    const pinged = timeoutPing(source, { millis: 50, abort: abortController.signal });

    const values: number[] = [];
    pinged.onValue((v) => values.push(v));

    // Emit value
    source.set(1);
    await vi.advanceTimersByTimeAsync(10);
    expect(values).toEqual([1]);

    // Pings while not aborted
    await vi.advanceTimersByTimeAsync(40);
    expect(pings()).toBe(1);

    // Abort: next scheduled ping is suppressed and no more are scheduled
    abortController.abort();
    await vi.advanceTimersByTimeAsync(500);
    expect(pings()).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  test('pings real-timer smoke', async () => {
    vi.useRealTimers();
    const { source, pings } = pingableSource();
    timeoutPing(source, { millis: 5 });
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(pings()).toBeGreaterThanOrEqual(1);
    source.dispose('done');
  });
});

/**
 * Manual reactive that counts calls to ping()
 */
function pingableSource() {
  let count = 0;
  const source = Object.assign(manual<number>(), {
    ping() {
      count++;
    },
  });
  return { source, pings: () => count };
}
