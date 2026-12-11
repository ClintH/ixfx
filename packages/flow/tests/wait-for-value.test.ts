import { expect, it, vi, afterEach } from 'vitest';
import * as Flow from "../src/index.js";

afterEach(() => {
  vi.useRealTimers();
});

it(`wait-for-value`, async () => {
  vi.useFakeTimers();
  const q1 = new Flow.WaitForValue<string>();

  let readValue = ``;
  const reader = setTimeout(async () => {
    readValue = await q1.get();
  }, 50);

  setTimeout(() => {
    q1.add(`hello`);
  }, 200);

  // Reader has started, but add timer has not fired: value not yet available
  await vi.advanceTimersByTimeAsync(199);
  expect(q1.isUsed).toBe(false);
  expect(readValue).toBe(``);

  // Add timer fires: reader is resolved
  await vi.advanceTimersByTimeAsync(1);
  expect(q1.isUsed).toBe(true);
  expect(readValue).toBe(`hello`);
  clearTimeout(reader);

  // Reusing the same instance: get() returns the already-resolved value
  // immediately, and a second add throws (first-write-wins)
  expect(await q1.get()).toBe(`hello`);
  expect(() => {
    q1.add(`there`);
  }).toThrow();
  expect(q1.isUsed).toBe(true);
});
