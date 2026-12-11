import { test, expect, describe } from 'vitest';
import {
  triangleShape,
  squareShape,
  sineShape,
  arcShape,
  sineBipolarShape,
  wave,
  waveFromSource
} from '../src/waveforms.js';
import * as Sources from '../src/source.js';

describe('waveforms', () => {
  describe('triangleShape', () => {

    test('custom period 2 repeats twice as fast', () => {
      const shape = triangleShape(2);
      expect(shape(0)).toBeCloseTo(0.25, 10);
      expect(shape(0.125)).toBeCloseTo(0.125, 10);
      expect(shape(0.25)).toBeCloseTo(0, 10);
      expect(shape(0.5)).toBeCloseTo(0.25, 10);
    });

    test('values outside 0-1 wrap by modulo', () => {
      const shape = triangleShape();
      expect(shape(2)).toBe(0.5);
      expect(shape(1.5)).toBe(0);
      expect(shape(-1)).toBe(0.5);
    });
  });

  describe('squareShape', () => {
    test('default period: 1 for first half, 0 for second half', () => {
      const shape = squareShape();
      expect([0, 0.25, 0.49, 0.5, 0.75, 1].map(t => shape(t))).toEqual([1, 1, 1, 0, 0, 1]);
    });

    test('custom period 2 toggles every quarter', () => {
      const shape = squareShape(2);
      expect([0, 0.2, 0.25, 0.4, 0.5].map(t => shape(t))).toEqual([1, 1, 0, 0, 1]);
    });

    test('duty cycle is 50%', () => {
      const shape = squareShape();
      let ones = 0;
      for (let i = 0; i < 100; i++) if (shape(i / 100) === 1) ones++;
      expect(ones).toBe(50);
    });
  });

  describe('arcShape', () => {
    test('golden values: |sin|, 0 at ends, 1 in the middle', () => {
      const shape = arcShape();
      expect(shape(0)).toBeCloseTo(0, 10);
      expect(shape(0.25)).toBeCloseTo(1, 10);
      expect(shape(0.5)).toBeCloseTo(0, 10);
      expect(shape(0.75)).toBeCloseTo(1, 10);
      expect(shape(1 / 12)).toBeCloseTo(0.5, 10);
    });

    test('custom period 2 peaks at 0.125', () => {
      const shape = arcShape(2);
      expect(shape(0.125)).toBeCloseTo(1, 10);
      expect(shape(0.25)).toBeCloseTo(0, 10);
    });
  });

  describe('sineBipolarShape', () => {
    test('golden values over one cycle (-1..1 range)', () => {
      const shape = sineBipolarShape();
      expect(shape(0)).toBeCloseTo(0, 10);
      expect(shape(0.25)).toBeCloseTo(1, 10);
      expect(shape(0.5)).toBeCloseTo(0, 10);
      expect(shape(0.75)).toBeCloseTo(-1, 10);
      expect(shape(1 / 12)).toBeCloseTo(0.5, 10);
    });

    test('custom period 2', () => {
      const shape = sineBipolarShape(2);
      expect(shape(0.125)).toBeCloseTo(1, 10);
      expect(shape(0.375)).toBeCloseTo(-1, 10);
    });
  });

  describe('wave', () => {
    // Custom source returning a fixed position makes shape output deterministic
    const at = (v: number) => () => v;

    test('default shape is sine', () => {
      expect(wave({ source: at(0.25) })()).toBeCloseTo(1, 10);
      expect(wave({ source: at(0.75) })()).toBeCloseTo(0, 10);
    });

    test('each shape maps the source value through its shaper', () => {
      expect(wave({ shape: 'sine', source: at(0.25) })()).toBeCloseTo(1, 10);
      expect(wave({ shape: 'sine-bipolar', source: at(0.75) })()).toBeCloseTo(-1, 10);
      expect(wave({ shape: 'triangle', source: at(0.25) })()).toBeCloseTo(0.25, 10);
      expect(wave({ shape: 'square', source: at(0.75) })()).toBe(0);
      expect(wave({ shape: 'square', source: at(0.25) })()).toBe(1);
      expect(wave({ shape: 'saw', source: at(0.3) })()).toBe(0.3);
      expect(wave({ shape: 'arc', source: at(0.25) })()).toBeCloseTo(1, 10);
    });

    test('throws for unknown shape', () => {
      expect(() => wave({ shape: 'unknown' as any })).toThrow("Unknown wave shape");
    });

    test('period option is passed to the shaper', () => {
      // sine period 2: peak at 0.125
      expect(wave({ period: 2, shape: 'sine', source: at(0.125) })()).toBeCloseTo(1, 10);
    });

    test('throws for invalid period', () => {
      expect(() => wave({ period: 0, shape: 'sine' })).toThrow();
      expect(() => wave({ period: -1, shape: 'sine' })).toThrow();
    });

    test('ticks option: saw wave steps through 0..1', () => {
      const w = wave({ shape: 'saw', ticks: 4 });
      expect([w(), w(), w(), w(), w(), w()]).toEqual([0, 0.25, 0.5, 0.75, 1, 0]);
    });

    test('time-based options (secs, hertz, millis) start at the start of the cycle', () => {
      expect(wave({ shape: 'saw', secs: 2 })()).toBeCloseTo(0, 1);
      expect(wave({ shape: 'saw', hertz: 1 })()).toBeCloseTo(0, 1);
      expect(wave({ shape: 'saw', millis: 1000 })()).toBeCloseTo(0, 1);
    });

    test('invert option returns 1 - value', () => {
      const normal = wave({ shape: 'saw', ticks: 4 });
      const inverted = wave({ shape: 'saw', ticks: 4, invert: true });
      const n = [normal(), normal(), normal()];
      const i = [inverted(), inverted(), inverted()];
      expect(n).toEqual([0, 0.25, 0.5]);
      expect(i).toEqual([1, 0.75, 0.5]);
    });
  });

  describe('waveFromSource', () => {
    test('applies shaper to source value', () => {
      const w = waveFromSource(() => 0.25, sineShape());
      expect(w()).toBeCloseTo(1, 10);
    });

    test('invert gives 1 - shaped value', () => {
      const w = waveFromSource(() => 0.25, sineShape(), true);
      expect(w()).toBeCloseTo(0, 10);
    });

    test('override replaces the source value', () => {
      const w = waveFromSource(Sources.hertz(1), sineShape());
      expect(w({ override: 0.25 })).toBeCloseTo(1, 10);
    });

    test('override of 0 replaces the source value', () => {
      // source says 0.25 (shaped: 1), override 0 shapes to 0.5
      const w = waveFromSource(() => 0.25, sineShape());
      expect(w({ override: 0 })).toBeCloseTo(0.5, 10);
      expect(w({ override: undefined })).toBeCloseTo(1, 10);
      expect(w({})).toBeCloseTo(1, 10);
    });

    test('override still calls the source so a clock keeps advancing', () => {
      let calls = 0;
      const w = waveFromSource(() => { calls++; return 0.25 }, sineShape());
      w({ override: 0 });
      expect(calls).toBe(1);
    });

    test('invert with override produces inverted value', () => {
      const w = waveFromSource(Sources.hertz(1), sineShape(), true);
      expect(w({ override: 0.25 })).toBeCloseTo(0, 10);
    });
  });
});
