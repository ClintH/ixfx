import { test, expect } from 'vitest';

import { testPlainObjectOrPrimitive, testPlainObject } from '../src/object.js';

test('isPlainObjectOrPrimitive', () => {
  expect(testPlainObjectOrPrimitive(`hello`).success).toBeTruthy();
  expect(testPlainObjectOrPrimitive(10).success).toBeTruthy();
  expect(testPlainObjectOrPrimitive({ hello: `there` }).success).toBeTruthy();
  expect(testPlainObjectOrPrimitive(undefined).success).toBeFalsy();
  expect(testPlainObjectOrPrimitive(null).success).toBeFalsy();
  expect(testPlainObjectOrPrimitive(Number).success).toBeFalsy();
  expect(testPlainObjectOrPrimitive({ [Symbol.toStringTag]: `Window` }).success).toBeFalsy();

});

test('isPlainObject', () => {
  expect(testPlainObject(undefined).success).toBeFalsy();
  expect(testPlainObject(null).success).toBeFalsy();
  expect(testPlainObject(`hello`).success).toBeFalsy();
  expect(testPlainObject(10).success).toBeFalsy();
  expect(testPlainObject(Number).success).toBeFalsy();
  // Host-like objects (carry Symbol.toStringTag) are not plain; don't depend on a global window existing
  expect(testPlainObject({ [Symbol.toStringTag]: `Window` }).success).toBeFalsy();
  expect(testPlainObject(new Map()).success).toBeFalsy();
  expect(testPlainObject({ hello: `there` }).success).toBeTruthy();

});