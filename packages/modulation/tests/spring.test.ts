import { test, expect, describe } from 'vitest';
import { spring, springValue, springShape } from '../src/spring.js';

/** Timer whose elapsed time (ms) is controlled by the test */
const fakeTimer = (elapsed: number) => ({ reset: () => { }, elapsed });

describe('springShape', () => {

  test('soft spring (critically damped) does not overshoot', () => {
    const soft = springShape({ damping: 10, soft: true });
    const hard = springShape({ damping: 10, soft: false });
    expect(soft(0.3)).toBeCloseTo(0.80235, 4);
    expect(hard(0.3)).toBeCloseTo(1.12569, 4);
    // soft never exceeds 1
    for (const t of [0.1, 0.5, 1, 2, 5]) expect(soft(t)).toBeLessThanOrEqual(1);
  });

  test('damping ratio >= 1 uses critically-damped curve regardless of soft flag', () => {
    const soft = springShape({ damping: 20, soft: true });
    const hard = springShape({ damping: 20, soft: false });
    expect(hard(0.1)).toBeCloseTo(0.26792, 4);
    expect(hard(0.3)).toBeCloseTo(0.80235, 4);
    expect(soft(0.1)).toBeCloseTo(hard(0.1), 10);
  });

  test('mass changes response', () => {
    expect(springShape({ mass: 0.5 })(0.2)).toBeCloseTo(0.93449, 4);
    expect(springShape({ mass: 5 })(0.2)).toBeCloseTo(0.34377, 4);
  });
});

describe('spring generator', () => {
  test('yields shape values for elapsed time (ms -> seconds)', () => {
    const s = spring({}, fakeTimer(100));
    const r = s.next();
    expect(r.done).toBe(false);
    expect(r.value).toBeCloseTo(0.34563, 4);
  });

  test('uses custom options', () => {
    const s = spring({ mass: 5 }, fakeTimer(200));
    expect(s.next().value).toBeCloseTo(0.34377, 4);
  });

  test('numeric frequency creates a timer that starts at 0', () => {
    const s = spring({}, 1000);
    // frequency timer elapsed starts at ~0, so value starts near 0
    expect(s.next().value).toBeCloseTo(0, 1);
  });

  test('settled spring yields 1 `countdown` times then completes', () => {
    const s = spring({ countdown: 3 }, fakeTimer(1_000_000));
    expect([...s]).toEqual([1, 1, 1]);
  });

  test('default countdown is 10', () => {
    const s = spring({}, fakeTimer(1_000_000));
    expect([...s].length).toBe(10);
  });

  test('unsettled spring keeps going', () => {
    const s = spring({ countdown: 1 }, fakeTimer(100));
    for (let i = 0; i < 20; i++) expect(s.next().done).toBe(false);
  });
});

describe('springValue', () => {
  test('returns spring values', () => {
    const s = springValue({}, fakeTimer(100));
    expect(s()).toBeCloseTo(0.34563, 4);
  });

  test('returns 1 once spring is done', () => {
    const s = springValue({ countdown: 1 }, fakeTimer(1_000_000));
    expect(s()).toBe(1); // last yielded value
    expect(s()).toBe(1); // done -> 1
    expect(s()).toBe(1);
  });
});
