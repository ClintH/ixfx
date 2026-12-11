import { expect, test } from "vitest";
import * as R from '../src/index.js';

test(`mersenne-twister-seed`, () => {
  const tests = 10_000;
  const mt1 = R.mersenneTwister(100);
  const r1: number[] = [];
  for (let index = 0; index < tests; index++) {
    r1.push(mt1.float());
  }

  const mt2 = R.mersenneTwister(100);
  const r2: number[] = [];
  for (let index = 0; index < tests; index++) {
    r2.push(mt2.float());
  }

  // Single array comparison (calling expect() 10k times is the slow part)
  expect(r1).toEqual(r2);
})

test(`mersenne-twister-integer`, () => {
  const mt = R.mersenneTwister();
  const tests = 10_000;
  // Collect all values, then assert once per batch rather than 10k expect() calls
  const upTo10: number[] = [];
  for (let index = 0; index < tests; index++) upTo10.push(mt.integer(10));
  expect(upTo10.filter(v => !(v < 10))).toEqual([]);

  const from5: number[] = [];
  for (let index = 0; index < tests; index++) from5.push(mt.integer(10, 5));
  expect(from5.filter(v => !(v >= 5 && v < 10))).toEqual([]);
});