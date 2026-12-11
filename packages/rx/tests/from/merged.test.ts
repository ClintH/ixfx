import { describe, test, expect } from 'vitest';
import { merged, mergedWithOptions } from '../../src/from/merged.js';
import { number } from '../../src/from/number.js';
import { toArray } from '../../src/to-array.js';
import { manual } from '../../src/index.js';

describe('rx/from/merged', () => {
  test('merges values from multiple sources', async () => {
    const s1 = manual<number>();
    const s2 = manual<number>();

    const merged$ = merged(s1, s2);
    const values: number[] = [];

    merged$.onValue(v => values.push(v));

    s1.set(1);
    s2.set(2);
    s1.set(3);

    expect(values).toEqual([1, 2, 3]);
  });

  test('merges string values', async () => {
    const s1 = manual<string>();
    const s2 = manual<string>();

    const merged$ = merged(s1, s2);
    const values: string[] = [];

    merged$.onValue(v => values.push(v));

    s1.set('a');
    s2.set('b');
    s1.set('c');

    expect(values).toEqual(['a', 'b', 'c']);
  });

  test('multiple subscribers receive values', async () => {
    const s1 = manual<number>();
    const s2 = manual<number>();

    const merged$ = merged(s1, s2);
    const values1: number[] = [];
    const values2: number[] = [];

    merged$.onValue(v => values1.push(v));
    merged$.onValue(v => values2.push(v));

    s1.set(1);
    s2.set(2);

    expect(values1).toEqual([1, 2]);
    expect(values2).toEqual([1, 2]);
  });
});
