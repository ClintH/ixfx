import { describe, expect, it } from 'vitest';
import { manual } from '../src/index.js';
import { toGenerator } from '../src/to-generator.js';

describe(`rx/toGenerator`, () => {
  it(`iterates values from a source`, async () => {
    const source = manual<number>();
    const gen = toGenerator(source);

    const results: number[] = [];
    const consume = (async () => {
      for await (const v of gen) {
        results.push(v);
        if (results.length >= 3)
          break;
      }
    })();
    // Give the consumer a beat to start awaiting
    await new Promise(resolve => setTimeout(resolve, 20));

    source.set(1);
    source.set(2);
    source.set(3);
    await consume;
    expect(results).toEqual([1, 2, 3]);
  });

  it(`ends when the source completes`, async () => {
    const source = manual<number>();
    const gen = toGenerator(source);

    const results: number[] = [];
    const consume = (async () => {
      for await (const v of gen) {
        results.push(v);
      }
    })();
    await new Promise(resolve => setTimeout(resolve, 20));

    source.set(`a`);
    source.set(`b`);
    // Completion arrives via disposal
    source.dispose();
    await expect(consume).rejects.toThrow(/Source has completed/);
    expect(results).toEqual([`a`, `b`]);
  });
});
