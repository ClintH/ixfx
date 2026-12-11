import { test, expect, vi, afterEach } from "vitest";
import { sleep } from "../src/sleep.js";

afterEach(() => {
  vi.useRealTimers();
});

test(`sleep aborts via signal`, async () => {
  vi.useFakeTimers();
  const ac = new AbortController();

  setTimeout(() => {
    ac.abort(`test abort`);
  }, 200);

  const assertion = expect(sleep({ secs: 60, signal: ac.signal })).rejects.toThrowError(`test abort`);
  await vi.advanceTimersByTimeAsync(199);
  expect(ac.signal.aborted).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  await assertion;
  // Abort cleared the long timer
  expect(vi.getTimerCount()).toBe(0);
});

test(`sleep resolves with value at exact time`, async () => {
  vi.useFakeTimers();
  let result: string | undefined;
  const p = sleep({ millis: 100, value: `hello` }).then(v => { result = v; });
  await vi.advanceTimersByTimeAsync(99);
  expect(result).toBeUndefined();
  await vi.advanceTimersByTimeAsync(1);
  await p;
  expect(result).toBe(`hello`);
});

test(`sleep real-timer smoke`, async () => {
  const start = performance.now();
  expect(await sleep({ millis: 10, value: 1 })).toBe(1);
  const elapsed = performance.now() - start;
  expect(elapsed).toBeGreaterThanOrEqual(5);
  expect(elapsed).toBeLessThan(500);
});
