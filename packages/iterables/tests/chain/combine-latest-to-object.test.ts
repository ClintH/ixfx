import { describe, test, expect } from 'vitest';
import { combineLatestToObject } from '../../src/chain/combine-latest-to-object.js';
import { sleep } from '@ixfx/core';

describe('combineLatestToObject', () => {
  test('combines multiple sources into object', async () => {
    const gen = combineLatestToObject({
      numbers: [1, 2, 3],
      letters: ['a', 'b', 'c']
    });
    
    const results: Array<{ numbers: number; letters: string }> = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    // Should get combinations as values arrive
    expect(results).toEqual([{ numbers: 1, letters: 'a' }, { numbers: 2, letters: 'b' }, { numbers: 3, letters: 'c' }]);
    expect(results[0]).toHaveProperty('numbers');
    expect(results[0]).toHaveProperty('letters');
  });

  test('handles single source', async () => {
    const gen = combineLatestToObject({
      values: [1, 2, 3]
    });
    
    const results: Array<{ values: number }> = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([{ values: 1 }, { values: 2 }, { values: 3 }]);
    expect(results[0]).toHaveProperty('values');
  });

  test('handles empty object', async () => {
    // Zero sources yield an empty stream (guards against Promise.race([]) hang)
    const gen = combineLatestToObject({});
    
    const results: any[] = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([]);
  });

  test('handles sources of different lengths', async () => {
    const gen = combineLatestToObject({
      short: [1, 2],
      long: ['a', 'b', 'c', 'd']
    });
    
    const results: Array<{ short: number; long: string }> = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([{ short: 1, long: 'a' }, { short: 2, long: 'b' }]);
    const last = results[results.length - 1];
    expect(last.short).toBe(2);
  });

  test('with onSourceDone: break stops when source completes', async () => {
    async function* fast() {
      yield 1;
      await sleep(10);
      yield 2;
    }
    
    async function* slow() {
      yield 'a';
      await sleep(100);
      yield 'b';
    }
    
    const gen = combineLatestToObject({
      nums: fast(),
      strs: slow()
    }, { onSourceDone: 'break' });
    
    const results: any[] = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([{ nums: 1, strs: 'a' }, { nums: 2, strs: 'a' }]);
  });

  test('with onSourceDone: allow continues after source completes', async () => {
    const gen = combineLatestToObject({
      a: [1, 2],
      b: ['x', 'y', 'z']
    }, { onSourceDone: 'allow' });
    
    const results: any[] = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([{ a: 1, b: 'x' }, { a: 2, b: 'y' }, { b: 'z' }]);
  });

  test('with finalValue: last keeps last value after done', async () => {
    const gen = combineLatestToObject({
      a: [1, 2],
      b: ['x', 'y', 'z']
    }, { 
      onSourceDone: 'allow',
      finalValue: 'last'
    });
    
    const results: any[] = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([{ a: 1, b: 'x' }, { a: 2, b: 'y' }, { a: 2, b: 'z' }]);
  });

  test('with afterEmit: undefined clears values', async () => {
    const gen = combineLatestToObject({
      a: [1, 2],
      b: ['x', 'y']
    }, { 
      afterEmit: 'undefined'
    });
    
    const results: any[] = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([{ a: 1, b: 'x' }, { a: 2, b: 'y' }]);
  });

  test('yields unique combinations only', async () => {
    const gen = combineLatestToObject({
      a: [1, 1, 1],
      b: ['x', 'x', 'x']
    });
    
    const results: any[] = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    // Should deduplicate identical combinations
    expect(results).toEqual([{ a: 1, b: 'x' }]);
  });

  test('values come from the corresponding sources', async () => {
    const gen = combineLatestToObject({
      count: [10, 20, 30],
      name: ['alice', 'bob'],
      active: [true, false]
    });
    
    const results: Array<{ count: number; name: string; active: boolean }> = [];
    for await (const v of gen) {
      results.push(v);
    }
    
    expect(results).toEqual([
      { count: 10, name: 'alice', active: true },
      { count: 20, name: 'bob', active: false },
      { count: 30 }
    ]);
  });
});
