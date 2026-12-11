import { describe, test, expect } from 'vitest';
import { boolean, number, string } from '../../src/from/index.js';
import { toArray } from '../../src/to-array.js';

describe('rx/from/primitives', () => {
  describe('boolean', () => {

    test('set updates value and emits', () => {
      const b = boolean(false);
      const values: boolean[] = [];

      b.onValue(v => values.push(v));

      b.set(true);
      b.set(false);
      b.set(true);

      expect(values).toEqual([true, false, true]);
      expect(b.last()).toBe(true);
    });

  test('set emits new value', () => {
    const b = boolean(false);
    const values: boolean[] = [];

    b.onValue(v => values.push(v));

    b.set(true);
    b.set(false);
    b.set(true);

    expect(values).toEqual([true, false, true]);
    expect(b.last()).toBe(true);
  });

    test('toggle switches value', () => {
      const b = boolean(true);
      const values: boolean[] = [];

      b.onValue(v => values.push(v));

      b.set(!b.last());
      b.set(!b.last());

      expect(values).toEqual([false, true]);
    });
  });

  describe('number', () => {

    test('set updates value and emits', () => {
      const n = number(0);
      const values: number[] = [];

      n.onValue(v => values.push(v));

      n.set(10);
      n.set(20);
      n.set(30);

      expect(values).toEqual([10, 20, 30]);
      expect(n.last()).toBe(30);
    });

  test('set emits new value', () => {
    const n = number(0);
    const values: number[] = [];

    n.onValue(v => values.push(v));

    n.set(10);
    n.set(20);
    n.set(30);

    expect(values).toEqual([10, 20, 30]);
    expect(n.last()).toBe(30);
  });

    test('handles numeric operations', () => {
      const n = number(0);
      const values: number[] = [];

      n.onValue(v => values.push(v));

      n.set(n.last()! + 5);
      n.set(n.last()! * 2);

      expect(values).toEqual([5, 10]);
    });
  });

  describe('string', () => {

    test('set updates value and emits', () => {
      const s = string('initial');
      const values: string[] = [];

      s.onValue(v => values.push(v));

      s.set('hello');
      s.set('world');

      expect(values).toEqual(['hello', 'world']);
      expect(s.last()).toBe('world');
    });

  test('set emits new value', () => {
    const s = string('initial');
    const values: string[] = [];

    s.onValue(v => values.push(v));

    s.set('hello');
    s.set('world');

    expect(values).toEqual(['hello', 'world']);
    expect(s.last()).toBe('world');
  });

    test('handles string concatenation', () => {
      const s = string('hello');
      const values: string[] = [];

      s.onValue(v => values.push(v));

      s.set(s.last() + ' world');
      s.set(s.last() + '!');

      expect(values).toEqual(['hello world', 'hello world!']);
    });
  });
});
