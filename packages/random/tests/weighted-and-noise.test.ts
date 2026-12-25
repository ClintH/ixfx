import { test, expect } from 'vitest';
import { weightedIndex } from '../src/weighted-index.js';
import { weighted, weightedSource } from '../src/weighted.js';
import { weightedInteger, weightedIntegerSource } from '../src/weighted-integer.js';
import { minutesMs, minutesMsSource, secondsMs, secondsMsSource } from '../src/time.js';
import { gaussian, gaussianSource } from '../src/gaussian.js';
import { noise2d, noise3d } from '../src/noise.js';
import { clamp } from '../src/util/clamp.js';

// Deterministic random source cycling through given values
const source = (...values: number[]) => {
  let i = 0;
  return () => values[ i++ % values.length ];
};

test(`weightedIndex`, () => {
  // Distribution boundaries: 0.2 / 0.5 / 0.3
  // weightedIndex returns a generator function; bind the source value
  const at = (v: number) => weightedIndex([ 0.2, 0.5, 0.3 ], () => v)();
  // Cumulative bounds are inclusive on the upper edge
  expect(at(0)).toBe(0);
  expect(at(0.2)).toBe(0);
  expect(at(0.21)).toBe(1);
  expect(at(0.7)).toBe(1);
  expect(at(0.71)).toBe(2);
  expect(at(0.999)).toBe(2);

  // Weightings must total 1
  expect(() => weightedIndex([ 0.5, 0.5 ], () => 0.5)).not.toThrow();
  expect(() => weightedIndex([ 0.2, 0.5 ], () => 0.5)).toThrow(/Weightings should add up to 1/);
});

test(`weighted and weightedSource`, () => {
  // Applies the easing function to the raw source value
  expect(weighted({ easingFunction: (v) => v * 2, source: source(0.25) })).toBe(0.5);
  expect(weighted({ easingFunction: () => 0.9, source: source(0.1) })).toBe(0.9);

  const f = weightedSource({ easingFunction: (v) => 1 - v, source: source(0.3, 0.6) });
  expect(f()).toBe(0.7);
  expect(f()).toBe(0.4);

  // Named easings belong to @ixfx/modulation
  expect(() => weighted({ easing: `quadIn`, easingFunction: (v) => v } as any)).toThrow();
  expect(() => weightedSource({ easingFunction: undefined } as any)).toThrow(/easingFunction/);
});

test(`weightedInteger`, () => {
  // Easing output clamped to 0..1, then scaled to range
  const r = weightedInteger({ min: 20, max: 30, easingFunction: (v) => v, source: source(0.55) });
  expect(r).toBe(25);

  // Easing results outside 0..1 are clamped. NB: clamping to exactly 1
  // can yield 'max' itself (boundary quirk).
  expect(weightedInteger({ min: 0, max: 10, easingFunction: () => 5, source: source(0.5) })).toBe(10);
  expect(weightedInteger({ min: 0, max: 10, easingFunction: () => -5, source: source(0.5) })).toBe(0);
  expect(weightedInteger({ min: 0, max: 10, easingFunction: (v) => v, source: source(0.999) })).toBe(9);

  const gen = weightedIntegerSource({ max: 100, easingFunction: (v) => v * v, source: source(0.5) });
  expect(gen()).toBe(25); // floor(0.25 * 100)

  // Bad ranges
  expect(() => weightedIntegerSource({ min: 5, max: 5, easingFunction: (v) => v })).toThrow(/same as/);
  expect(() => weightedIntegerSource({ min: 10, max: 5, easingFunction: (v) => v })).toThrow(/greater than/);
  expect(() => weightedIntegerSource({ min: 0, max: 5 } as any)).toThrow(/easingFunction/);
});

test(`minutesMs and secondsMs`, () => {
  // Deterministic via injected source: integer() = floor(v * (max-min)) + min
  expect(minutesMs({ min: 1, max: 5, source: source(0.5) })).toBe(3 * 60 * 1000);
  expect(minutesMsSource(5, )()).toBeGreaterThan(-1);

  expect(secondsMs({ min: 1, max: 5, source: source(0.5) })).toBe(3000);
  expect(secondsMs(5)).toBeGreaterThanOrEqual(0);
  expect(secondsMs(5)).toBeLessThan(5000);
});

test(`gaussian`, () => {
  const r = gaussianSource();
  for (let i = 0; i < 200; i++) {
    const v = r();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(1);
  }

  // Skewing applies a power curve: skew > 1 pushes values toward 0
  const skewHigh = gaussianSource(10);
  let sum = 0;
  for (let i = 0; i < 100; i++) sum += skewHigh();
  expect(sum / 100).toBeLessThan(0.5);
  expect(gaussian(1)).toBeGreaterThanOrEqual(0);
});

test(`noise2d`, () => {
  // Seeded source: deterministic field
  const f = noise2d(`simplex`, source(0.1, 0.9, 0.3, 0.7));
  const a = f(0.5, 0.5);
  // Range -1..1
  expect(a).toBeGreaterThanOrEqual(-1);
  expect(a).toBeLessThanOrEqual(1);
  // Deterministic for the same coordinates
  expect(f(0.5, 0.5)).toBe(a);
  // Changes across the field (with overwhelming likelihood)
  const b = f(12.5, -3.5);
  expect(b).not.toBe(a);

  expect(() => noise2d(`perlin` as any)).toThrow(/Unknown noise kind/);
});

test(`noise3d`, () => {
  const f = noise3d(`simplex`, source(0.1, 0.9, 0.3, 0.7));
  const a = f(0.5, 0.4, 0.3);
  expect(f(0.5, 0.4, 0.3)).toBe(a);
  // Each axis has an effect
  expect(f(0.6, 0.4, 0.3)).not.toBe(a);
  expect(f(0.5, 0.5, 0.3)).not.toBe(a);
  expect(f(0.5, 0.4, 0.4)).not.toBe(a);
  // Continuous: a tiny step gives a tiny change
  expect(Math.abs(f(0.5, 0.4, 0.3001) - a)).toBeLessThan(0.01);

  expect(() => noise3d(`perlin` as any)).toThrow(/Unknown noise kind/);
});

test(`noise octaves`, () => {
  const seeded = () => source(0.1, 0.9, 0.3, 0.7);
  const plain2 = noise2d(`simplex`, seeded());
  const plain3 = noise3d(`simplex`, seeded());

  // One octave is the same as plain noise, as are octaves with no strength
  for (const options of [ { octaves: 1 }, { octaves: 3, gain: 0 } ]) {
    expect(noise2d(`simplex`, { source: seeded(), ...options })(1.2, 3.4)).toBe(plain2(1.2, 3.4));
    expect(noise3d(`simplex`, { source: seeded(), ...options })(1.2, 3.4, 5.6)).toBe(plain3(1.2, 3.4, 5.6));
  }

  // Each setting has an effect
  const sample = (options: object) => noise2d(`simplex`, { source: seeded(), ...options })(1.2, 3.4);
  const base = sample({ octaves: 3 });
  expect(base).toBe(sample({ octaves: 3, gain: 0.5, lacunarity: 2 }));
  expect(base).not.toBe(plain2(1.2, 3.4));
  expect(base).not.toBe(sample({ octaves: 4 }));
  expect(base).not.toBe(sample({ octaves: 3, gain: 0.7 }));
  expect(base).not.toBe(sample({ octaves: 3, lacunarity: 3 }));

  // Stays in range, even when later octaves are stronger
  const f2 = noise2d(`simplex`, { source: seeded(), octaves: 5, gain: 1.5 });
  const f3 = noise3d(`simplex`, { source: seeded(), octaves: 5, gain: 1.5 });
  let max = 0;
  for (let i = 0; i < 2000; i++) {
    max = Math.max(max, Math.abs(f2(i * 0.13, i * -0.07)), Math.abs(f3(i * 0.13, i * -0.07, i * 0.03)));
  }
  expect(max).toBeGreaterThan(0.1);
  expect(max).toBeLessThanOrEqual(1);

  // Octaves don't all cancel out at the origin
  expect(noise2d(`simplex`, { source: seeded(), octaves: 3 })(0, 0)).not.toBeCloseTo(0, 3);
  expect(noise3d(`simplex`, { source: seeded(), octaves: 3 })(0, 0, 0)).not.toBeCloseTo(0, 3);

  for (const create of [ noise2d, noise3d ]) {
    expect(() => create(`simplex`, { octaves: 0 })).toThrow(/octaves/);
    expect(() => create(`simplex`, { octaves: 1.5 })).toThrow(/octaves/);
    expect(() => create(`simplex`, { gain: -1 })).toThrow(/gain/);
    expect(() => create(`simplex`, { lacunarity: 0 })).toThrow(/lacunarity/);
  }
});

test(`clamp`, () => {
  expect(clamp(0.5)).toBe(0.5);
  expect(clamp(-1)).toBe(0);
  expect(clamp(2)).toBe(1);
  expect(clamp(5, 0, 10)).toBe(5);
  expect(clamp(-5, 0, 10)).toBe(0);
  expect(clamp(50, 0, 10)).toBe(10);
});
