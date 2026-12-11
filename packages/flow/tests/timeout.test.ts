import { test, expect, vi, afterEach } from 'vitest';
import { timeout } from '../src/timeout.js';

afterEach(() => {
  vi.useRealTimers();
});

/**
 * Tests a single firing
 */
test('basic', async () => {
  vi.useFakeTimers();
  const delay = 100;
  let fired = false;
  const a = timeout(() => {
    fired = true;
  }, delay);

  expect(a.startCount).toBe(0);
  expect(a.runState).toBe(`idle`);
  expect(fired).toBe(false);
  a.start();
  expect(a.runState).toBe(`scheduled`);
  expect(a.startCount).toBe(0);

  await vi.advanceTimersByTimeAsync(delay - 1);
  expect(fired).toBe(false);
  expect(a.runState).toBe(`scheduled`);
  await vi.advanceTimersByTimeAsync(1);
  expect(fired).toBe(true);
  expect(a.runState).toBe(`idle`);
  expect(a.startCount).toBe(1);
});

test(`args`, async () => {
  vi.useFakeTimers();
  const delay = 100;
  //expect.assertions(2);
  let triggered = false;
  let elapsedValue: number | undefined;
  const a = timeout((elapsed, args) => {
    triggered = true;
    expect(args).toEqual(`hello`);
    elapsedValue = elapsed;
  }, delay);
  a.start(undefined, [ `hello` ]);
  await vi.advanceTimersByTimeAsync(delay);
  expect(triggered).toBeTruthy();
  expect(elapsedValue).toBe(delay);
});

test(`start`, async () => {
  vi.useFakeTimers();
  const delay = 10;
  const delayChange = 200;
  let aFired = 0;
  let start = Date.now();
  let stop = 0;
  const a = timeout(() => {
    aFired++;
    stop = Date.now();
  }, delay);
  a.start(delayChange);

  expect(a.runState).toBe(`scheduled`);
  await vi.advanceTimersByTimeAsync(delayChange);
  const elapsed = stop - start;
  expect(elapsed).toBe(delayChange);
  expect(aFired).toBe(1);
  expect(a.runState).toBe(`idle`);

  // Test starting again
  start = Date.now();
  a.start();
  expect(a.runState).toBe(`scheduled`);
  // start() without args uses the original delay
  await vi.advanceTimersByTimeAsync(delay);
  expect(stop - start).toBe(delay);
  expect(aFired).toBe(2);
  expect(a.runState).toBe(`idle`);

})


test(`basic real-timer smoke`, async () => {
  let fired = false;
  const a = timeout(() => {
    fired = true;
  }, 5);
  a.start();
  await new Promise(resolve => setTimeout(resolve, 40));
  expect(fired).toBe(true);
});
