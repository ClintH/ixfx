import { describe, test, expect } from 'vitest';
import { movingAverageLight, movingAverage, movingAverageWithContext, noiseFilter } from '../src/moving-average.js';

describe('moving-average', () => {
  describe('movingAverageLight', () => {
    test('basic functionality', () => {
      const ma = movingAverageLight(5);
      expect(ma(1)).toBe(1);
      expect(ma(2)).toBe(1.5);
      expect(ma(3)).toBe(2);
      expect(ma(4)).toBe(2.5);
      expect(ma(5)).toBe(3);
    });

    test('handles undefined and NaN', () => {
      const ma = movingAverageLight(5);
      ma(5);
      expect(ma()).toBe(5); // Returns last average
      expect(ma(Number.NaN)).toBe(5);
    });

    test('saturates with repeated values', () => {
      const ma = movingAverageLight(5);
      expect(ma(1)).toBe(1);
      expect(ma(2)).toBe(1.5);
      expect(ma(3)).toBe(2);
      expect(ma(4)).toBe(2.5);
      expect(ma(5)).toBe(3);
      ma(5);
      ma(5);
      const result = ma(5);
      expect(result).toBeGreaterThan(3); // Should increase towards 5
      expect(result).toBeLessThan(5);
    });

    test('creates with default scaling', () => {
      const ma = movingAverageLight();
      expect(ma(10)).toBe(10);
    });

    test('with scaling of 1 returns last value', () => {
      const ma = movingAverageLight(1);
      expect(ma(10)).toBe(10);
      expect(ma(20)).toBe(20);
      expect(ma(30)).toBe(30);
    });

    test('throws on invalid scaling', () => {
      expect(() => movingAverageLight(0)).toThrow();
      expect(() => movingAverageLight(-1)).toThrow();
    });

    test('handles consecutive same values', () => {
      const ma = movingAverageLight();
      expect(ma(5)).toBe(5);
      expect(ma(5)).toBe(5);
      expect(ma(5)).toBe(5);
    });
  });

  describe('movingAverage', () => {
    test('creates with sample count', () => {
      const ma = movingAverage(3);
      expect(ma(10)).toBe(10);
      expect(ma(20)).toBe(15); // (10+20)/2
      expect(ma(30)).toBe(20); // (10+20+30)/3
    });

    test('maintains fixed window size', () => {
      const ma = movingAverage(3);
      ma(10);
      ma(20);
      ma(30);
      expect(ma(40)).toBe(30); // (20+30+40)/3
      expect(ma(50)).toBe(40); // (30+40+50)/3
    });

    test('calculates running average', () => {
      const ma = movingAverage(3);
      expect(ma(10)).toBe(10);
      expect(ma(20)).toBe(15);
      expect(ma(30)).toBe(20);
      expect(ma(40)).toBe(30);
    });
  });

  describe('movingAverageWithContext', () => {
    test('starts empty', () => {
      const ctx = movingAverageWithContext(3);
      expect(ctx.data).toEqual([]);
      expect(ctx.average).toBeNaN();
    });

    test('data property returns copy', () => {
      const ctx = movingAverageWithContext(3);
      ctx.seen(10);
      ctx.seen(20);
      const data1 = ctx.data;
      const data2 = ctx.data;
      expect(data1).toEqual([10, 20]);
      expect(data1).not.toBe(data2);
    });

    test('average property calculates average', () => {
      const ctx = movingAverageWithContext(3);
      ctx.seen(10);
      ctx.seen(20);
      ctx.seen(30);
      expect(ctx.average).toBe(20);
    });

    test('throws on NaN with throw policy', () => {
      const ctx = movingAverageWithContext({ samples: 3, nanPolicy: 'throw' });
      expect(() => ctx.seen(NaN)).toThrow('Value is NaN');
    });

    test('ignores NaN with ignore policy', () => {
      const ctx = movingAverageWithContext({ samples: 3, nanPolicy: 'ignore' });
      ctx.seen(10);
      ctx.seen(NaN);
      expect(ctx.data).toEqual([10]);
    });
  });

  describe('noiseFilter', () => {
    test('filters noise', () => {
      const nf = noiseFilter(1, 0, 1);
      const noisySignal = [10, 12, 9, 11, 10, 12, 9, 11, 10];
      const filtered = noisySignal.map(v => nf(v));
      
      const inputVariance = calculateVariance(noisySignal);
      const outputVariance = calculateVariance(filtered);
      expect(outputVariance).toBeLessThanOrEqual(inputVariance);
    });

    test('first sample passes through unchanged', () => {
      expect(noiseFilter(1, 0, 1)(10, 1000)).toBe(10);
      expect(noiseFilter(1, 0, 1)(10)).toBe(10);
    });

    test('first sample at timestamp 0 does not produce NaN', () => {
      const nf = noiseFilter(1, 0, 1);
      expect(nf(10, 0)).toBe(10);
      expect(Number.isNaN(nf(20, 1))).toBe(false);
      expect(Number.isNaN(nf(30, 2))).toBe(false);
    });

    test('first sample of 0 at timestamp 0 does not produce NaN', () => {
      const nf = noiseFilter(1, 0, 1);
      expect(nf(0, 0)).toBe(0);
      expect(nf(5, 1)).toBeGreaterThan(0);
    });

    test('repeated timestamp returns previous output', () => {
      const nf = noiseFilter(1, 0, 1);
      nf(10, 0);
      const second = nf(20, 100);
      expect(nf(30, 100)).toBe(second);
      expect(Number.isNaN(nf(30, 200))).toBe(false);
    });

    test('large time delta tracks input almost exactly', () => {
      // a = r/(r+1), r = 2*PI*cutoff*timeDelta; with delta 1000, a ~= 0.99984
      const nf = noiseFilter(1, 0, 1);
      nf(10, 0);
      expect(nf(20, 1000)).toBeCloseTo(19.99841, 4);
    });

    test('small time delta smooths strongly', () => {
      // r = 2*PI*0.001 -> a ~= 0.00624, so output barely moves from 10
      const nf = noiseFilter(1, 0, 1);
      nf(10, 0);
      expect(nf(20, 0.001)).toBeCloseTo(10.0624, 3);
    });
  });
});

function calculateVariance(data: number[]): number {
  const mean = data.reduce((a, b) => a + b) / data.length;
  const squaredDiffs = data.map(v => Math.pow(v - mean, 2));
  return squaredDiffs.reduce((a, b) => a + b) / data.length;
}
