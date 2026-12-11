import { describe, test, expect } from 'vitest';
import { computeWithPrevious } from '../../src/ops/compute-with-previous.js';
import { manual } from '../../src/index.js';

describe('rx/ops/compute-with-previous', () => {

  test('ping triggers computation', () => {
    const source = manual<number>();
    const computed = computeWithPrevious(source, (prev, curr) => prev + curr);

    const values: number[] = [];
    computed.onValue((v) => values.push(v));

    source.set(10);
    source.set(20);
    expect(values).toEqual([10, 30]);

    // Ping should compute again with same target
    computed.ping();
    // prev=30, curr=20, result=50
    expect(values[2]).toBe(50);

    computed.ping();
    // prev=50, curr=20, result=70
    expect(values[3]).toBe(70);
  });
});
