import { describe, expect, it, vi } from 'vitest';
import { manual } from '../src/index.js';
import { wrap } from '../src/wrap.js';

describe(`rx/wrap`, () => {
  it(`math ops`, async () => {
    const source = manual<number>();
    const w = wrap(source);

    const sums: number[] = [];
    w.sum().onValue(v => sums.push(v));
    const averages: number[] = [];
    w.average().onValue(v => averages.push(v));
    const tallies: number[] = [];
    w.tally().onValue(v => tallies.push(v));

    source.set(2);
    source.set(4);
    await vi.waitFor(() => {
      expect(sums.length).toBe(2);
    });
    expect(sums).toEqual([2, 6]);
    expect(averages).toEqual([2, 3]);
    expect(tallies).toEqual([1, 2]);
  });

  it(`field extracts a property`, async () => {
    const source = manual<{ name: string; value: number }>();
    const names: string[] = [];
    wrap(source).field(`name`).onValue(v => names.push(v));
    source.set({ name: `a`, value: 1 });
    source.set({ name: `b`, value: 2 });
    await vi.waitFor(() => {
      expect(names.length).toBe(2);
    });
    expect(names).toEqual([`a`, `b`]);
  });

  it(`tapStream duplicates values to a diverged stream`, async () => {
    const source = manual<number>();
    const diverged = manual<number>();
    const divergedSeen: number[] = [];
    diverged.onValue(v => divergedSeen.push(v));

    const passthrough: number[] = [];
    wrap(source).tapStream(diverged).onValue(v => passthrough.push(v));

    source.set(5);
    source.set(6);
    await vi.waitFor(() => {
      expect(divergedSeen.length).toBe(2);
    });
    expect(divergedSeen).toEqual([5, 6]);
    expect(passthrough).toEqual([5, 6]);
  });
});
