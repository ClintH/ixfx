import { describe, expect, it, vi } from 'vitest';
import { manual } from '../../src/index.js';
import * as Rx from '../../src/index.js';
import { tapOps, tapProcess } from '../../src/ops/tap.js';

describe(`rx/ops/tap`, () => {
  it(`tapProcess runs side processors without changing the stream`, async () => {
    const source = manual<number>();
    const processed: number[] = [];
    const seen: number[] = [];

    const stream = tapProcess(source, (v) => {
      processed.push(v * 10);
    });
    stream.onValue(v => seen.push(v));

    source.set(1);
    source.set(2);
    await vi.waitFor(() => {
      expect(processed.length).toBe(2);
    });
    expect(processed).toEqual([10, 20]);
    expect(seen).toEqual([1, 2]);
  });

  it(`tapOps chains ops into the input stream`, async () => {
    const source = manual<number>();
    const doubled: number[] = [];
    const downstream = tapOps(
      source,
      Rx.Ops.transform((v: number) => v * 2),
    );
    downstream.onValue(v => doubled.push(v));

    source.set(3);
    await vi.waitFor(() => {
      expect(doubled.length).toBe(1);
    });
    expect(doubled).toEqual([6]);
  });
});
