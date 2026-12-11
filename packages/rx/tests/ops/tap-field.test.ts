import { test, expect, describe } from 'vitest';
import { tapStream } from '../../src/ops/tap.js';
import { field } from '../../src/ops/field.js';
import { manual } from '../../src/index.js';

describe('rx/ops tap & field', () => {
  describe('tapStream', () => {
    test('taps values to diverged stream', () => {
      const source = manual<number>();
      const diverged = manual<number>();
      
      const tapped: number[] = [];
      diverged.onValue(v => tapped.push(v as number));
      
      tapStream(source, diverged);
      
      source.set(5);
      source.set(10);
      
      expect(tapped).toEqual([5, 10]);
    });
  });

  describe('field', () => {

    test('uses fallback field value', () => {
      const source = manual<{ name?: string }>();
      const nameStream = field(source, 'name', { fallbackFieldValue: 'Unknown' });
      
      const values: string[] = [];
      nameStream.onValue(v => values.push(v as string));
      
      source.set({ name: 'Alice' });
      source.set({});
      
      expect(values).toEqual(['Alice', 'Unknown']);
    });
  });
});
