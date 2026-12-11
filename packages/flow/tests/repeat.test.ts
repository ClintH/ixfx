import { count } from '@ixfx/numbers';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { repeat } from '../src/repeat.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it(`function`, async () => {
  const rateMs = 50;
  const maxLoops = 5;
  let startCalled = 0;
  let completeCalled = 0;
  const randomGenerator = await repeat(Math.random, {
    delay: rateMs,
    onStart() {
      startCalled++;
    },
    onComplete() {
      completeCalled++;
    },
  });

  let produced = 0;
  const startedAt = performance.now();
  let finishedAt = -1;
  const consumer = (async () => {
    for await (const r of randomGenerator) {
      expect(r).toBeTypeOf(`number`);
      produced++;
      if (produced === maxLoops)
        break;
    }
    finishedAt = performance.now();
  })();

  await vi.advanceTimersByTimeAsync(maxLoops * rateMs - 1);
  expect(produced).toBe(maxLoops - 1);
  await vi.advanceTimersByTimeAsync(1);
  await consumer;

  expect(produced).toBe(maxLoops);
  expect(finishedAt - startedAt).toBe(maxLoops * rateMs);
  expect(startCalled).toBe(1);
  expect(completeCalled).toBe(1);
});

it(`array`, async () => {
  let startCalled = 0;
  let completeCalled = 0;
  let errors = 0;
  const opts = {
    delay: 50,
    delayWhen: `before`,
    onStart() {
      startCalled++;
    },
    onComplete(withError: boolean) {
      if (withError)
        errors++;
      completeCalled++;
    },
  } as const;
  const list = [`thom`, `jonny`, `colin`, `ed`, `phil`];
  const iterateResult: any[] = [];
  const startedAt = performance.now();
  let finishedAt = -1;
  const consumer = (async () => {
    for await (const index of repeat(list, opts)) {
      expect(index).toBeTypeOf(`string`);
      iterateResult.push(index);
    }
    finishedAt = performance.now();
  })();
  await vi.runAllTimersAsync();
  await consumer;

  expect(list).toEqual(iterateResult);
  expect(finishedAt - startedAt).toBe((list.length + 1) * opts.delay);

  expect(errors).toBe(0);
  expect(startCalled).toBe(1);
  expect(completeCalled).toBe(1);
});

it(`generator`, async () => {
  // A generator that counts to 5
  const counter = count(5);
  const created: any[] = [];
  // Use interval to loop over counter with delay
  const consumer = (async () => {
    for await (const v of repeat(counter, { delay: 50 })) {
      expect(v).toBeTypeOf(`number`);
      created.push(v);
    }
  })();
  await vi.runAllTimersAsync();
  await consumer;
  expect(created).toEqual([0, 1, 2, 3, 4]);
});

it(`delayWhen, while, delayMinimum options`, async () => {
  let produced = 0;
  let onCompleteError: boolean | undefined;
  const values: number[] = [];
  const consumer = (async () => {
    for await (const v of repeat(() => produced++, {
      delay: 5,
      delayMinimum: 20,
      delayWhen: `both`,
      while: loops => loops < 3,
      onComplete(withError) {
        onCompleteError = withError;
      },
    })) {
      values.push(v as number);
    }
  })();
  await vi.runAllTimersAsync();
  await consumer;
  expect(values).toEqual([0, 1, 2]);
  expect(onCompleteError).toBe(false);
});


it(`real-timer smoke`, async () => {
  vi.useRealTimers();
  const values: number[] = [];
  for await (const v of repeat(count(3), { delay: 5 })) {
    values.push(v);
  }
  expect(values).toEqual([0, 1, 2]);
});
