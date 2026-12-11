import { describe, test, expect } from 'vitest';
import { Kalman1dFilter, kalman1dFilter } from '../src/kalman.js';

describe('kalman', () => {
  describe('Kalman1dFilter', () => {
    test('creates filter with default options', () => {
      const kf = new Kalman1dFilter();
      expect(kf.R).toBe(1);
      expect(kf.Q).toBe(1);
      expect(kf.A).toBe(1);
      expect(kf.C).toBe(1);
      expect(kf.B).toBe(0);
    });

    test('creates filter with custom options', () => {
      const kf = new Kalman1dFilter({ r: 0.5, q: 0.3, a: 2, b: 1, c: 1.5 });
      expect(kf.R).toBe(0.5);
      expect(kf.Q).toBe(0.3);
      expect(kf.A).toBe(2);
      expect(kf.B).toBe(1);
      expect(kf.C).toBe(1.5);
    });

    test('filters single value', () => {
      const kf = new Kalman1dFilter();
      const result = kf.filter(10);
      expect(result).toBe(10);
    });

    test('filters multiple values', () => {
      const kf = new Kalman1dFilter();
      const results: number[] = [];
      results.push(kf.filter(10));
      results.push(kf.filter(11));
      results.push(kf.filter(12));
      results.push(kf.filter(13));
      
      // Hand-computed with R=Q=1: gain 2/3, 5/8, 0.619...
      expect(results[0]).toBe(10);
      expect(results[1]).toBeCloseTo(10.66667, 4);
      expect(results[2]).toBeCloseTo(11.5, 4);
      expect(results[3]).toBeCloseTo(12.42857, 4);
    });

    test('smooths noisy data', () => {
      const kf = new Kalman1dFilter({ r: 0.1, q: 0.1 });
      const trueValue = 10;
      const noisyData = [9, 11, 8, 12, 10, 11, 9, 10, 12, 8];
      
      const filtered = noisyData.map(v => kf.filter(v));
      
      // Filtered values should be closer to each other than noisy input
      const inputVariance = calculateVariance(noisyData);
      const outputVariance = calculateVariance(filtered);
      expect(outputVariance).toBeLessThan(inputVariance);
    });

    test('predict returns predicted value', () => {
      const kf = new Kalman1dFilter();
      kf.filter(10);
      expect(kf.predict()).toBe(10); // A * x
    });

    test('predict with control input', () => {
      const kf = new Kalman1dFilter({ b: 1 });
      kf.filter(10);
      const prediction = kf.predict(5);
      expect(prediction).toBe(15); // x + B*u = 10 + 1*5
    });

    test('uncertainty returns uncertainty value', () => {
      const kf = new Kalman1dFilter();
      kf.filter(10);
      const uncertainty = kf.uncertainty();
      expect(uncertainty).toBe(2); // A*cov*A + R = 1 + 1
    });

    test('lastMeasurement returns last filtered value', () => {
      const kf = new Kalman1dFilter();
      kf.filter(10);
      const lastResult = kf.filter(20);
      expect(lastResult).toBeCloseTo(16.66667, 4); // 10 + 2/3 * (20 - 10)
      expect(kf.lastMeasurement()).toBe(lastResult);
    });

    test('setMeasurementNoise updates Q', () => {
      const kf = new Kalman1dFilter();
      kf.setMeasurementNoise(0.5);
      expect(kf.Q).toBe(0.5);
    });

    test('setProcessNoise updates R', () => {
      const kf = new Kalman1dFilter();
      kf.setProcessNoise(0.3);
      expect(kf.R).toBe(0.3);
    });

    test('handles zero values', () => {
      const kf = new Kalman1dFilter();
      expect(kf.filter(0)).toBe(0);
      expect(kf.filter(0)).toBe(0);
    });

    test('handles negative values', () => {
      const kf = new Kalman1dFilter();
      const results: number[] = [];
      results.push(kf.filter(-10));
      results.push(kf.filter(-11));
      results.push(kf.filter(-12));
      
      expect(results[0]).toBe(-10);
      expect(results[1]).toBeCloseTo(-10.66667, 4);
      expect(results[2]).toBeCloseTo(-11.5, 4);
    });
  });

  describe('kalman1dFilter factory', () => {
    test('filter function works', () => {
      const filter = kalman1dFilter();
      expect(filter(10)).toBe(10);
      expect(filter(11)).toBeCloseTo(10.66667, 4);
    });

    test('accepts options', () => {
      const filter = kalman1dFilter({ r: 0.5, q: 0.3 });
      expect(filter(10)).toBe(10);
      // predCov = 0.3 + 0.5 = 0.8, K = 0.8/1.1; x = 10 + K*(11-10)
      expect(filter(11)).toBeCloseTo(10.72727, 4);
    });

    test('accepts control input', () => {
      const filter = kalman1dFilter({ b: 1 });
      filter(10);
      // Second call with control input
      const result = filter(10, 5);
      // predicted 10 + 1*5 = 15, K = 2/3: 15 + 2/3 * (10 - 15)
      expect(result).toBeCloseTo(11.66667, 4);
    });
  });
});

function calculateVariance(data: number[]): number {
  const mean = data.reduce((a, b) => a + b) / data.length;
  const squaredDiffs = data.map(v => Math.pow(v - mean, 2));
  return squaredDiffs.reduce((a, b) => a + b) / data.length;
}
