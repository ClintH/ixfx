import { describe, test, expect } from 'vitest';
import { combineLatestToObject } from '../../src/ops/combine-latest-to-object.js';
import { manual } from '../../src/index.js';

describe('rx/ops/combine-latest-to-object', () => {

  test('provides hasSource method', () => {
    const sourceA = manual<number>();
    const sourceB = manual<string>();

    const combined = combineLatestToObject({ a: sourceA, b: sourceB });

    expect(combined.hasSource('a')).toBe(true);
    expect(combined.hasSource('b')).toBe(true);
    expect(combined.hasSource('c')).toBe(false);
  });

  test('provides setWith method to update writable sources', () => {
    const sourceA = manual<number>();
    const sourceB = manual<string>();

    const combined = combineLatestToObject({ a: sourceA, b: sourceB });

    combined.onValue(() => {});

    const result = combined.setWith({ a: 100 });
    expect(result).toEqual({ a: 100 });

    const lastValue = combined.last();
    expect(lastValue.a).toBe(100);
  });

  test('provides replaceSource method', () => {
    const sourceA = manual<number>();
    const sourceB = manual<string>();

    const combined = combineLatestToObject({ a: sourceA, b: sourceB });

    combined.onValue(() => {});

    const newSource = manual<number>();
    combined.replaceSource('a', newSource);

    newSource.set(999);
    const lastValue = combined.last();
    expect(lastValue.a).toBe(999);
  });

  test('disposes when a source completes', () => {
    const sourceA = manual<number>();
    const sourceB = manual<string>();

    const combined = combineLatestToObject({ a: sourceA, b: sourceB });

    combined.on(() => {});

    expect(combined.isDisposed()).toBe(false);

    sourceA.dispose('done');

    expect(combined.isDisposed()).toBe(true);
  });
});
