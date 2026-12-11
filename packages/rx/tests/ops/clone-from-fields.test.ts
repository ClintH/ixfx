import { describe, test, expect } from 'vitest';
import { cloneFromFields } from '../../src/ops/clone-from-fields.js';
import { manual } from '../../src/index.js';

describe('rx/ops/clone-from-fields', () => {

  test('works with event-like objects', () => {
    const source = manual<any>();
    const cloned = cloneFromFields(source);

    const values: any[] = [];
    cloned.onValue((v) => values.push(v));

    // Simulate an event object
    const event = {
      target: { value: 'test' },
      type: 'input',
      bubbles: true,
      preventDefault: () => {}, // Method should be filtered
      stopPropagation: () => {} // Method should be filtered
    };

    source.set(event);

    expect(values[0]).toHaveProperty('target');
    expect(values[0]).toHaveProperty('type', 'input');
    expect(values[0]).toHaveProperty('bubbles', true);
    expect(values[0]).not.toHaveProperty('preventDefault');
    expect(values[0]).not.toHaveProperty('stopPropagation');
  });

  test('handles arrays', () => {
    const source = manual<any>();
    const cloned = cloneFromFields(source);

    const values: any[] = [];
    cloned.onValue((v) => values.push(v));

    source.set({
      items: [1, 2, 3],
      name: 'list'
    });

    expect(values[0]).toEqual({
      items: [1, 2, 3],
      name: 'list'
    });
  });

  test('preserves primitive values', () => {
    const source = manual<any>();
    const cloned = cloneFromFields(source);

    const values: any[] = [];
    cloned.onValue((v) => values.push(v));

    source.set({
      string: 'test',
      number: 42,
      boolean: true,
      nullValue: null,
      undefinedValue: undefined
    });

    expect(values[0].string).toBe('test');
    expect(values[0].number).toBe(42);
    expect(values[0].boolean).toBe(true);
    expect(values[0].nullValue).toBeNull();
    expect(values[0].undefinedValue).toBeUndefined();
  });
});
