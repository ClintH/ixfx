import { describe, test, expect } from 'vitest';
import { isFunction, functionTest } from '../src/function.js';

describe('guards/function', () => {
  describe('isFunction', () => {
    test('returns true for regular functions', () => {
      function namedFn() {}
      expect(isFunction(namedFn)).toBe(true);
    });

    test('returns true for arrow functions', () => {
      const arrowFn = () => {};
      expect(isFunction(arrowFn)).toBe(true);
    });

    test('returns true for class constructors', () => {
      class MyClass {}
      expect(isFunction(MyClass)).toBe(true);
    });

    test('returns true for built-in functions', () => {
      expect(isFunction(Array.isArray)).toBe(true);
      expect(isFunction(parseInt)).toBe(true);
      expect(isFunction(Date)).toBe(true);
    });

    test('returns false for non-functions', () => {
      expect(isFunction(42)).toBe(false);
      expect(isFunction('string')).toBe(false);
      expect(isFunction({})).toBe(false);
      expect(isFunction([])).toBe(false);
      expect(isFunction(null)).toBe(false);
      expect(isFunction(undefined)).toBe(false);
    });

    test('returns false for objects with function-like properties', () => {
      const obj = { call: () => {} };
      expect(isFunction(obj)).toBe(false);
    });
  });

  describe('functionTest', () => {
    test('returns success for functions', () => {
      const fn = () => 42;
      const result = functionTest(fn);
      expect(result).toEqual({ success: true, value: fn });
    });

    test('returns error for undefined', () => {
      const result = functionTest(undefined);
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('undefined') });
    });

    test('returns error for null', () => {
      const result = functionTest(null);
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('null') });
    });

    test('returns error for non-function types', () => {
      const result = functionTest(42, 'myCallback');
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('myCallback') });
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('number') });
    });

    test('returns error for objects', () => {
      const result = functionTest({});
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('object') });
    });

    test('accepts async functions', () => {
      const asyncFn = async () => 'test';
      const result = functionTest(asyncFn);
      expect(result.success).toBe(true);
    });

    test('accepts generator functions', () => {
      function* genFn() { yield 1; }
      const result = functionTest(genFn);
      expect(result.success).toBe(true);
    });

    test('uses default parameter name', () => {
      const result = functionTest(42);
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('?') });
    });

    test('includes custom parameter name in error', () => {
      const result = functionTest('not a function', 'handler');
      expect(result).toMatchObject({ success: false, error: expect.stringContaining('handler') });
    });
  });
});