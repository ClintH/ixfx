/* eslint-disable unicorn/prevent-abbreviations */
import { test, expect } from 'vitest';
import * as Easings from '../src/easing.js';
import { repeatSync } from '@ixfx/flow';

test(`tick`, async () => {
  const e1 = Easings.tickEasing(`sineIn`, 10);
  expect(e1.isDone).toBeFalsy();

  const e1D = await Array.fromAsync(repeatSync(() => e1.compute(), { count: 11 }));
  expect(e1.isDone).toBeTruthy();
  // sineIn: 1 - cos(progress * PI/2)
  expect(e1D.length).toBe(11);
  // First compute() is already tick 1 of 10
  expect(e1D[0]).toBeCloseTo(1 - Math.cos(Math.PI / 20), 5);
  expect(e1D[4]).toBeCloseTo(1 - Math.cos(Math.PI / 4), 5);
  // Reaches 1 at tick 10 and is clamped afterwards
  expect(e1D[9]).toBeCloseTo(1, 5);
  expect(e1D[10]).toBeCloseTo(1, 5);
})