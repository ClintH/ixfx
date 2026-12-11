import { describe, test, expect } from 'vitest';
import { switcher } from '../../src/ops/switcher.js';
import { manual } from '../../src/index.js';

describe('rx/ops/switcher', () => {
  test('routes values to matching output streams', () => {
    const source = manual<number>();
    const switched = switcher(source, {
      even: (v) => v % 2 === 0,
      odd: (v) => v % 2 !== 0
    });

    const evens: number[] = [];
    const odds: number[] = [];

    switched.even.onValue((v) => evens.push(v));
    switched.odd.onValue((v) => odds.push(v));

    source.set(1);
    source.set(2);
    source.set(3);
    source.set(4);

    expect(evens).toEqual([2, 4]);
    expect(odds).toEqual([1, 3]);
  });

  test('defaults to first match only', () => {
    const source = manual<number>();
    const switched = switcher(source, {
      positive: (v) => v > 0,
      even: (v) => v % 2 === 0
    });

    const positives: number[] = [];
    const evens: number[] = [];

    switched.positive.onValue((v) => positives.push(v));
    switched.even.onValue((v) => evens.push(v));

    // 2 is both positive and even, but should only go to 'positive' (first match)
    source.set(2);
    source.set(-2);
    source.set(3);

    expect(positives).toEqual([2, 3]);
    expect(evens).toEqual([-2]); // -2 is not positive, but is even
  });

  test('can match all with match:all option', () => {
    const source = manual<number>();
    const switched = switcher(source, {
      positive: (v) => v > 0,
      even: (v) => v % 2 === 0
    }, { match: 'all' });

    const positives: number[] = [];
    const evens: number[] = [];

    switched.positive.onValue((v) => positives.push(v));
    switched.even.onValue((v) => evens.push(v));

    // 2 is both positive and even, should go to both
    source.set(2);
    source.set(-2);
    source.set(3);

    expect(positives).toEqual([2, 3]);
    expect(evens).toEqual([2, -2]); // 2 now goes to both
  });

  test('disposes all streams when source completes', () => {
    const source = manual<number>();
    const switched = switcher(source, {
      a: () => true,
      b: () => true
    });

    switched.a.on(() => {});
    switched.b.on(() => {});

    expect(switched.a.isDisposed()).toBe(false);
    expect(switched.b.isDisposed()).toBe(false);

    source.dispose('done');

    expect(switched.a.isDisposed()).toBe(true);
    expect(switched.b.isDisposed()).toBe(true);
  });
});
