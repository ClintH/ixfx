
import { test, expect, describe } from 'vitest';
import { isColourish, tryParseObjectToRgb, tryParseObjectToHsl } from '../src/colour/guards.js';
import * as Colour from '../src/colour/index.js';

test(`is-hsl`, () => {
  expect(Colour.isHsl(Colour.HslSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeTruthy();
  expect(Colour.isHsl(Colour.HslSpace.absolute(100, 0.2, 0.3, 0.4))).toBeTruthy();
  expect(Colour.isHsl(Colour.OklchSpace.absolute(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isHsl(Colour.OklchSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isHsl(Colour.SrgbSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isHsl(Colour.SrgbSpace.eightBit(10, 20, 30, 50))).toBeFalsy();
});

test(`is-oklch`, () => {
  expect(Colour.isOkLch(Colour.HslSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isOkLch(Colour.HslSpace.absolute(100, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isOkLch(Colour.OklchSpace.absolute(0.1, 0.2, 0.3, 0.4))).toBeTruthy();
  expect(Colour.isOkLch(Colour.OklchSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeTruthy();
  expect(Colour.isOkLch(Colour.SrgbSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isOkLch(Colour.SrgbSpace.eightBit(10, 20, 30, 50))).toBeFalsy();
});

test(`is-rgb`, () => {
  expect(Colour.isRgb(Colour.HslSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isRgb(Colour.HslSpace.absolute(100, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isRgb(Colour.OklchSpace.absolute(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isRgb(Colour.OklchSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeFalsy();
  expect(Colour.isRgb(Colour.SrgbSpace.scalar(0.1, 0.2, 0.3, 0.4))).toBeTruthy();
  expect(Colour.isRgb(Colour.SrgbSpace.eightBit(10, 20, 30, 50))).toBeTruthy();
});

describe(`guards-non-colour-input`, () => {
  test(`isRgb and isOkLch return false for null and non-objects`, () => {
    for (const v of [ null, undefined, 123, `red`, true ]) {
      expect(Colour.isRgb(v)).toBe(false);
      expect(Colour.isOkLch(v)).toBe(false);
    }
  });

  test(`isHsl`, () => {
    expect(Colour.isHsl(`red`)).toBe(false);
    expect(Colour.isHsl(undefined)).toBe(false);
    expect(Colour.isHsl(123)).toBe(false);
    expect(Colour.isHsl(null)).toBe(false);
    expect(Colour.isHsl({ s: 0.5, l: 0.5 })).toBe(false);
    expect(Colour.isHsl({ h: 0.5, s: 0.5, l: 0.5, space: `srgb`, unit: `scalar` })).toBe(false);
  });

  test(`isRgb`, () => {
    expect(Colour.isRgb(`red`)).toBe(false);
    expect(Colour.isRgb({ g: 0.5, b: 0.5 })).toBe(false);
    expect(Colour.isRgb({ r: 0.5, g: 0.5, b: 0.5, space: `hsl`, unit: `scalar` })).toBe(false);
  });

  test(`isOkLch`, () => {
    expect(Colour.isOkLch(`red`)).toBe(false);
    expect(Colour.isOkLch({ c: 0.1, h: 0.2 })).toBe(false);
    // Both `lch` and `oklch` space names are accepted
    expect(Colour.isOkLch({ l: 0.5, c: 0.1, h: 0.2, space: `lch`, unit: `scalar` })).toBe(true);
    expect(Colour.isOkLch({ l: 0.5, c: 0.1, h: 0.2, space: `oklch`, unit: `scalar` })).toBe(true);
  });
});

describe(`guards`, () => {
  describe(`isColourish`, () => {
    test(`returns true for string`, () => {
      expect(isColourish(`red`)).toBe(true);
    });

    test(`returns true for Hsl`, () => {
      const hsl = Colour.HslSpace.scalar(0.5, 0.5, 0.5, 1);
      expect(isColourish(hsl)).toBe(true);
    });

    test(`returns true for Rgb`, () => {
      const rgb = Colour.SrgbSpace.scalar(0.5, 0.5, 0.5, 1);
      expect(isColourish(rgb)).toBe(true);
    });

    test(`returns true for OkLch`, () => {
      const oklch = Colour.OklchSpace.scalar(0.5, 0.1, 0.2, 1);
      expect(isColourish(oklch)).toBe(true);
    });

    test(`returns false for number`, () => {
      expect(isColourish(123)).toBe(false);
    });

    test(`returns false for null`, () => {
      expect(isColourish(null)).toBe(false);
    });

    test(`returns false for undefined`, () => {
      expect(isColourish(undefined)).toBe(false);
    });

    test(`returns false for plain object`, () => {
      expect(isColourish({})).toBe(false);
    });

    test(`returns false for object with random properties`, () => {
      expect(isColourish({ foo: `bar` })).toBe(false);
    });
  });

  describe(`tryParseObjectToRgb`, () => {
    test(`parses valid RGB scalar object`, () => {
      const result = tryParseObjectToRgb({ r: 0.5, g: 0.3, b: 0.2 });
      expect(result?.r).toBe(0.5);
      expect(result?.g).toBe(0.3);
      expect(result?.b).toBe(0.2);
      expect(result?.unit).toBe(`scalar`);
      expect(result?.space).toBe(`srgb`);
    });

    test(`parses valid RGB 8bit object`, () => {
      const result = tryParseObjectToRgb({ r: 128, g: 64, b: 32 });
      expect(result?.r).toBe(128);
      expect(result?.unit).toBe(`8bit`);
    });

    test(`parses RGB object without unit`, () => {
      const result = tryParseObjectToRgb({ r: 0.5, g: 0.5, b: 0.5 });
      expect(result?.unit).toBe(`scalar`);
    });

    test(`returns undefined for missing r property`, () => {
      const result = tryParseObjectToRgb({ g: 0.5, b: 0.5 });
      expect(result).toBeUndefined();
    });

    test(`returns undefined for missing g property`, () => {
      const result = tryParseObjectToRgb({ r: 0.5, b: 0.5 });
      expect(result).toBeUndefined();
    });

    test(`returns undefined for missing b property`, () => {
      const result = tryParseObjectToRgb({ r: 0.5, g: 0.5 });
      expect(result).toBeUndefined();
    });

    test(`throws for non-object input`, () => {
      expect(() => tryParseObjectToRgb(`red`)).toThrow();
    });

    test(`returns undefined when values exceed 255`, () => {
      const result = tryParseObjectToRgb({ r: 256, g: 0, b: 0 });
      expect(result).toBeUndefined();
    });

    test(`preserves existing unit`, () => {
      const result = tryParseObjectToRgb({ r: 0.5, g: 0.5, b: 0.5, unit: `8bit` });
      expect(result?.unit).toBe(`8bit`);
    });

    test(`preserves existing space`, () => {
      const result = tryParseObjectToRgb({ r: 0.5, g: 0.5, b: 0.5, space: `srgb` });
      expect(result?.space).toBe(`srgb`);
    });

    test(`handles opacity property`, () => {
      const result = tryParseObjectToRgb({ r: 0.5, g: 0.5, b: 0.5, opacity: 0.8 });
      expect(result?.opacity).toBe(0.8);
    });
  });

  describe(`tryParseObjectToHsl`, () => {
    test(`parses valid HslScalar object`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, s: 0.5, l: 0.5 });
      expect(result?.h).toBe(0.5);
      expect(result?.s).toBe(0.5);
      expect(result?.l).toBe(0.5);
      expect(result?.unit).toBe(`scalar`);
      expect(result?.space).toBe(`hsl`);
    });

    test(`parses valid HslAbsolute object`, () => {
      const result = tryParseObjectToHsl({ h: 180, s: 50, l: 50 });
      expect(result?.unit).toBe(`absolute`);
    });

    test(`returns undefined for missing h property`, () => {
      const result = tryParseObjectToHsl({ s: 0.5, l: 0.5 });
      expect(result).toBeUndefined();
    });

    test(`returns undefined for missing s property`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, l: 0.5 });
      expect(result).toBeUndefined();
    });

    test(`returns undefined for missing l property`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, s: 0.5 });
      expect(result).toBeUndefined();
    });

    test(`returns undefined when saturation > 100`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, s: 150, l: 0.5 });
      expect(result).toBeUndefined();
    });

    test(`returns undefined when lightness > 100`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, s: 0.5, l: 150 });
      expect(result).toBeUndefined();
    });

    test(`preserves existing unit`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, s: 0.5, l: 0.5, unit: `absolute` });
      expect(result?.unit).toBe(`absolute`);
    });

    test(`preserves existing space`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, s: 0.5, l: 0.5, space: `hsl` });
      expect(result?.space).toBe(`hsl`);
    });

    test(`handles opacity property`, () => {
      const result = tryParseObjectToHsl({ h: 0.5, s: 0.5, l: 0.5, opacity: 0.8 });
      expect(result?.opacity).toBe(0.8);
    });
  });
});
