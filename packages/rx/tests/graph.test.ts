import { describe, expect, it } from 'vitest';
import { manual } from '../src/index.js';
import { prepare } from '../src/graph.js';

describe(`rx/prepare (graph)`, () => {
  it(`can be disposed (prepare is currently a stub: graph is not built)`, () => {
    const source = manual<number>();
    const p = prepare({ size: 10, name: `x`, source });
    expect(p.isDisposed()).toBe(false);
    p.dispose();
    expect(p.isDisposed()).toBe(true);
  });
});
