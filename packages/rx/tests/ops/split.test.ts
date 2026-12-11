import { describe, test, expect } from 'vitest';
import { split, splitLabelled } from '../../src/ops/split.js';
import { manual } from '../../src/index.js';

describe('rx/ops/split', () => {
  describe('split', () => {
    test('creates specified number of streams', () => {
      const source = manual<number>();
      const streams = split(source, { quantity: 3 });

      expect(streams).toHaveLength(3);
    });

    test('defaults to 2 streams', () => {
      const source = manual<number>();
      const streams = split(source, {});

      expect(streams).toHaveLength(2);
    });

    test('each stream receives every source value', () => {
      const source = manual<number>();
      const streams = split(source, { quantity: 2 });
      const a: number[] = [];
      const b: number[] = [];
      streams[0].onValue(v => a.push(v));
      streams[1].onValue(v => b.push(v));

      source.set(1);
      source.set(2);

      expect(a).toEqual([1, 2]);
      expect(b).toEqual([1, 2]);
    });

    test('streams dispose when source is done', async () => {
      const source = manual<number>();
      const streams = split(source, { quantity: 2 });

      // Subscribe to activate
      streams[0].on(() => {});
      streams[1].on(() => {});

      source.dispose('done');

      // Give time for disposal to propagate
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(streams[0].isDisposed()).toBe(true);
      expect(streams[1].isDisposed()).toBe(true);
    });
  });

  describe('splitLabelled', () => {
    test('creates labelled streams', () => {
      const source = manual<number>();
      const streams = splitLabelled(source, ['a', 'b', 'c']);

      expect(Object.keys(streams)).toEqual(['a', 'b', 'c']);
      const got: number[] = [];
      streams.c.onValue(v => got.push(v));
      source.set(7);
      expect(got).toEqual([7]);
    });

    test('works with symbol labels', () => {
      const source = manual<number>();
      const sym1 = Symbol('stream1');
      const sym2 = Symbol('stream2');
      
      const streams = splitLabelled(source, [sym1, sym2]);

      const got1: number[] = [];
      const got2: number[] = [];
      streams[sym1].onValue(v => got1.push(v));
      streams[sym2].onValue(v => got2.push(v));
      source.set(3);
      expect(got1).toEqual([3]);
      expect(got2).toEqual([3]);
    });

    test('labelled streams dispose when source is done', async () => {
      const source = manual<number>();
      const { a, b } = splitLabelled(source, ['a', 'b']);

      // Subscribe to activate
      a.on(() => {});
      b.on(() => {});

      source.dispose('done');

      // Give time for disposal to propagate
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(a.isDisposed()).toBe(true);
      expect(b.isDisposed()).toBe(true);
    });
  });
});
