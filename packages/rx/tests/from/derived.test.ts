import { describe, test, expect } from 'vitest';
import { derived } from '../../src/from/derived.js';
import { manual } from '../../src/index.js';
import type { Reactive } from '../../src/types.js';

describe('rx/from/derived', () => {

  test('derived with boolean sources', async () => {
    const flag = manual<boolean>();

    const negated = derived<boolean, Record<string, Reactive<any>>>((combined) => {
      return !(combined.flag as boolean);
    }, { flag });

    const values: boolean[] = [];
    negated.onValue(v => values.push(v));

    flag.set(true);
    flag.set(false);

    expect(values).toContain(false);
    expect(values).toContain(true);
  });

  test('computed value uses current source values', async () => {
    const x = manual<number>();
    const y = manual<number>();

    const sum = derived<number, Record<string, Reactive<any>>>((combined) => {
      return (combined.x as number) + (combined.y as number);
    }, { x, y });

    x.set(10);
    y.set(20);

    expect(sum.last()).toBe(30);
  });

  test('derived with three sources', async () => {
    const a = manual<number>();
    const b = manual<number>();
    const c = manual<number>();

    const total = derived<number, Record<string, Reactive<any>>>((combined) => {
      return (combined.a as number) + (combined.b as number) + (combined.c as number);
    }, { a, b, c });

    a.set(1);
    b.set(2);
    c.set(3);

    expect(total.last()).toBe(6);
  });
});
