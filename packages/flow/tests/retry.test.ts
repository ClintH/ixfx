import { test, expect, assert, vi, afterEach } from 'vitest';
import { retryFunction, backoffGenerator } from '../src/index.js';

afterEach(() => {
  vi.useRealTimers();
});

test('backoffGenerator', async () => {
  // Use 1 as value, 1.1 as power
  const g1 = [ ...backoffGenerator({ limitAttempts: 5 }) ];
  expect(g1).toEqual([
    1,
    2,
    4.143546925072586,
    8.920043687189214,
    20.02210648475953
  ]);

  // Test count, initialValue
  const g2 = [ ...backoffGenerator({ limitAttempts: 4, startAt: 10 }) ];
  expect(g2).toEqual([
    10,
    22.589254117941675,
    53.441876248368075,
    132.99731344369667
  ]);

  // Test power
  const g3 = [ ...backoffGenerator({ limitAttempts: 4, startAt: 1, power: 2 }) ];
  expect(g3).toEqual([ 1, 2, 6, 42 ]);

  // @ts-expect-error
  expect(() => [ ...backoffGenerator({ limitAttempts: `hi` }) ]).toThrow();
  expect(() => [ ...backoffGenerator({ limitAttempts: Number.NaN }) ]).toThrow();
  expect(() => [ ...backoffGenerator({ limitValue: Number.NaN }) ]).toThrow();
  expect(() => [ ...backoffGenerator({ power: Number.NaN }) ]).toThrow();
});

/**
 * Tests returning an eventual value
 */
test('basic', async () => {
  const expectedCount = 3;
  let timesInvoked = 0;
  const fn = async () => {
    timesInvoked++;
    if (timesInvoked === expectedCount) return { name: 'Sue' };
  };

  vi.useFakeTimers();
  const pending = retryFunction(fn, { limitAttempts: expectedCount * 2, startAt: 100 });
  await vi.runAllTimersAsync();
  const result = await pending;
  expect(timesInvoked).toBe(expectedCount);
  expect(result.attempts).toBe(expectedCount);
  expect(result.success).toBe(true);

  expect(result.value).toEqual({ name: 'Sue' });
});

/**
 * Tests that 'count' opt is honoured
 */
test('count', async () => {
  //t.timeout(4 * 1000);
  const expectedCount = 3;
  let timesInvoked = 0;
  const fn = async () => {
    timesInvoked++;
  };
  vi.useFakeTimers();
  const pending = retryFunction(fn, { limitAttempts: expectedCount, startAt: 100 });
  await vi.runAllTimersAsync();
  const result = await pending;
  expect(timesInvoked).toBe(expectedCount);
  expect(result.attempts).toBe(expectedCount);
  expect(result.success).toBe(false);
  // Sleeps between attempts: 100ms, then ~258.5ms (timer-rounded); none after the final attempt
  expect(result.elapsed).toBe(358);
  expect(result.value === undefined).toBe(true);

  // Test parameter sanitising
  await expect(retryFunction(fn, { limitAttempts: 0 })).rejects.toThrowError();
  await expect(retryFunction(fn, { limitAttempts: -1 })).rejects.toThrowError();
  await expect(retryFunction(fn, { limitAttempts: Number.NaN })).rejects.toThrowError();

  //await t.throwsAsync(retryFunction(fn, { limitAttempts: 0 }));
  //await t.throwsAsync(retryFunction(fn, { limitAttempts: -1 }));
  //await t.throwsAsync(retryFunction(fn, { limitAttempts: Number.NaN }));
});

/**
 * Tests aborting retry after some iterations
 */
test('abort', async () => {
  const abortController = new AbortController();
  let timesInvoked = 0;
  const abortAfter = 5;
  const fn = async () => {
    timesInvoked++;
    if (timesInvoked === abortAfter) {
      abortController.abort('Test abort');
    }
  };
  vi.useFakeTimers();
  const pending = retryFunction(fn, {
    limitAttempts: 15,
    abort: abortController.signal,
    startAt: 1,
  });
  await vi.runAllTimersAsync();
  const result = await pending;

  expect(result.attempts).toBe(abortAfter);
  expect(result.success).toBe(false);
  expect(result.value).toBe(undefined);
  expect(result.message).toBe('Test abort');
});

/**
 * Tests that predelay opt is honoured
 */
test('predelay', async () => {
  vi.useFakeTimers();
  let invokedAt: number | undefined;
  const startedAt = performance.now();
  const predelayMs = 200;
  const fn = async () => {
    // Record when fn first runs, to test that predelayMs has elapsed
    invokedAt ??= performance.now();
  };
  // @ts-expect-error
  const pending = retryFunction(fn, { limitAttempts: 3, startAt: 1, predelayMs, taskValueFallback: 5 });
  await vi.advanceTimersByTimeAsync(predelayMs - 1);
  expect(invokedAt).toBeUndefined();
  await vi.runAllTimersAsync();
  const r = await pending;
  expect(invokedAt! - startedAt).toBe(predelayMs);

  // 'fn' above never returns a value, so we'd expect a fail result
  expect(r.success).toBe(false);
});

/**
 * Tests aborting during predelay and fallback value
 */
test('predelay-abort', async () => {
  vi.useFakeTimers();
  const predelayMs = 5000;
  const abort = new AbortController();
  const fn = async () => {
    // no-op
    assert.fail(`Should not be executed`);
  };

  setTimeout(() => {
    abort.abort(`test`);
  }, 200);
  // @ts-expect-error
  const pending = retryFunction<string>(fn, { count: 3, startAt: 1, taskValueFallback: `hello`, predelayMs, abort: abort.signal });
  await vi.advanceTimersByTimeAsync(200);
  const r = await pending;
  expect(r.success).toBe(false);
  expect(r.value).toBe(`hello`);
});

test('basic real-timer smoke', async () => {
  let timesInvoked = 0;
  const fn = async () => {
    timesInvoked++;
    if (timesInvoked === 2) return `ok`;
  };
  const result = await retryFunction(fn, { limitAttempts: 3, startAt: 5 });
  expect(result.success).toBe(true);
  expect(result.value).toBe(`ok`);
});
