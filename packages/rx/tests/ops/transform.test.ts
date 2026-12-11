import { describe, test, expect, vi } from 'vitest';
import { transform } from '../../src/ops/transform.js';
import { manual } from '../../src/index.js';
import { toArray } from '../../src/to-array.js';

describe('rx/ops/transform', () => {

  test('traceInput logs input values', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const source = manual<number>();

    const transformed = transform(source, (v) => v * 2, { traceInput: true });
    transformed.onValue(() => {});

    source.set(5);

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('input'));
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('5'));

    consoleSpy.mockRestore();
  });

  test('traceOutput logs output values', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const source = manual<number>();

    const transformed = transform(source, (v) => v * 2, { traceOutput: true });
    transformed.onValue(() => {});

    source.set(5);

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('output'));
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('10'));

    consoleSpy.mockRestore();
  });

  test('traceInput and traceOutput together log both', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const source = manual<number>();

    const transformed = transform(source, (v) => v * 2, { 
      traceInput: true, 
      traceOutput: true 
    });
    transformed.onValue(() => {});

    source.set(3);

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('input'));
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('output'));

    consoleSpy.mockRestore();
  });
});