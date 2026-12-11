import { test, expect } from 'vitest';
import { trimStack, push, pop, peek, isEmpty, isFull } from '../../src/stack/StackFns.js';

test('peek returns undefined on empty stack', () => {
  const result = peek({}, []);
  expect(result).toBeUndefined();
});

test('isFull returns true at capacity', () => {
  expect(isFull({ capacity: 3 }, [1, 2, 3])).toBe(true);
});

test('isFull returns false below capacity', () => {
  expect(isFull({ capacity: 5 }, [1, 2, 3])).toBe(false);
});

test('trimStack - additions policy when completely full', () => {
  const result = trimStack(
    { capacity: 3, discardPolicy: 'additions' },
    [1, 2, 3],
    [4, 5]
  );
  expect(result).toEqual([1, 2, 3]);
});

test('trimStack - older policy', () => {
  const result = trimStack(
    { capacity: 4, discardPolicy: 'older' },
    [1, 2, 3],
    [4, 5]
  );
  expect(result).toEqual([2, 3, 4, 5]);
});

test('trimStack - older policy complete flush', () => {
  const result = trimStack(
    { capacity: 4, discardPolicy: 'older' },
    [1, 2],
    [3, 4, 5, 6, 7]
  );
  expect(result).toEqual([4, 5, 6, 7]);
});

test('trimStack - newer policy', () => {
  const result = trimStack(
    { capacity: 4, discardPolicy: 'newer' },
    [1, 2, 3],
    [4, 5]
  );
  expect(result).toEqual([1, 2, 4, 5]);
});

test('trimStack - newer policy complete flush', () => {
  const result = trimStack(
    { capacity: 4, discardPolicy: 'newer' },
    [1, 2],
    [3, 4, 5, 6, 7]
  );
  expect(result).toEqual([4, 5, 6, 7]);
});

test('trimStack throws on unknown policy', () => {
  expect(() => 
    trimStack(
      { capacity: 3, discardPolicy: 'unknown' as any },
      [1, 2],
      [3, 4]
    )
  ).toThrow('Unknown discard policy unknown');
});

test('push respects capacity with additions policy', () => {
  const result = push(
    { capacity: 3, discardPolicy: 'additions' },
    [1, 2],
    3, 4, 5
  );
  expect(result).toEqual([1, 2, 3]);
});

import { vi } from 'vitest';
