import { describe, test, expect } from 'vitest';
import { interpolate } from '../../src/ops/interpolate.js';
import { manual } from '../../src/index.js';

describe('rx/ops/interpolate', () => {
  test('interpolates towards target value', () => {
    const source = manual<number>();
    const interpolated = interpolate(source, { amount: 0.5 });

    const values: number[] = [];
    interpolated.onValue((v) => values.push(v));

    // First value is emitted as-is (no previous)
    source.set(100);
    expect(values).toEqual([100]);

    // Second value interpolates from 100 towards 200
    source.set(200);
    // With amount=0.5, we go halfway: 100 + (200-100)*0.5 = 150
    expect(values[1]).toBe(150);
  });

  test('continues interpolating on subsequent values', () => {
    const source = manual<number>();
    const interpolated = interpolate(source, { amount: 0.5 });

    const values: number[] = [];
    interpolated.onValue((v) => values.push(v));

    source.set(0);
    source.set(100);
    source.set(100); // Same target, should interpolate from 50 towards 100
    
    expect(values[0]).toBe(0);
    expect(values[1]).toBe(50); // 0 + (100-0)*0.5
    expect(values[2]).toBe(75); // 50 + (100-50)*0.5
  });

  test('ping triggers interpolation step', () => {
    const source = manual<number>();
    const interpolated = interpolate(source, { amount: 0.5 });

    const values: number[] = [];
    interpolated.onValue((v) => values.push(v));

    source.set(0);
    source.set(100);
    
    expect(values).toEqual([0, 50]);
    
    // Ping should interpolate another step
    interpolated.ping();
    expect(values[2]).toBe(75); // 50 + (100-50)*0.5
    
    interpolated.ping();
    expect(values[3]).toBe(87.5); // 75 + (100-75)*0.5
  });

  test('handles decreasing values', () => {
    const source = manual<number>();
    const interpolated = interpolate(source, { amount: 0.5 });

    const values: number[] = [];
    interpolated.onValue((v) => values.push(v));

    source.set(100);
    source.set(0);
    
    expect(values[0]).toBe(100);
    expect(values[1]).toBe(50); // 100 + (0-100)*0.5
  });
});
