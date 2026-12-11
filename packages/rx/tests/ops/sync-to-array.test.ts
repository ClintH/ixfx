import { test, expect, describe } from 'vitest';
import { syncToArray } from '../../src/ops/sync-to-array.js';
import { manual } from '../../src/index.js';
import { sleep } from '@ixfx/core';

describe('syncToArray', () => {

  test('emits array with latest values', async () => {
    const source1 = manual<number>();
    const source2 = manual<number>();
    
    const synced = syncToArray([source1, source2]);
    const values: any[] = [];
    
    synced.onValue(v => values.push(v));
    
    source1.set(10);
    source2.set(20);
    await sleep(10);
    
    source1.set(100);
    source2.set(200);
    await sleep(10);
    
    expect(values).toEqual([[10, 20], [100, 200]]);
  });

  test('disposes when a source completes (default onSourceDone: break)', async () => {
    const source1 = manual<number>();
    const source2 = manual<number>();
    const synced = syncToArray([source1, source2]);
    synced.onValue(() => {});

    source1.dispose('test');
    await sleep(10);

    expect(synced.isDisposed()).toBe(true);
  });

  test('onSourceDone: allow keeps emitting from remaining sources', async () => {
    const source1 = manual<number>();
    const source2 = manual<number>();
    const synced = syncToArray([source1, source2], { onSourceDone: 'allow' });
    const values: any[] = [];
    synced.onValue(v => values.push(v));

    source1.set(1);
    source1.dispose('test');
    await sleep(10);
    expect(synced.isDisposed()).toBe(false);

    source2.set(2);
    await sleep(10);
    expect(values).toEqual([[undefined, 2]]);
  });
});
