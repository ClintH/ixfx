import { describe, expect, it, vi } from 'vitest';
import { manual } from '../../src/index.js';
import { debounce } from '../../src/reactives/debounce.js';

describe(`rx/reactives/debounce`, () => {
  it(`waits for quiet before emitting the last value`, async () => {
    vi.useFakeTimers();
    const source = manual<number>();
    const seen: number[] = [];
    debounce(source, { elapsed: 100 }).onValue(v => seen.push(v));

    source.set(1);
    source.set(2);
    source.set(3);
    await vi.advanceTimersByTimeAsync(50);
    expect(seen).toEqual([]);

    await vi.advanceTimersByTimeAsync(100);
    expect(seen).toEqual([3]);
    vi.useRealTimers();
  });
});
