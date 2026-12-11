import { test, expect, describe } from 'vitest';
import * as Circles from '../src/circle/index.js';

describe('circle', () => {
  describe('guard', () => {

    test('throws for negative radius', () => {
      expect(() => Circles.guard({ radius: -5 })).toThrow('radius must be greater than zero');
    });

    test('throws for zero radius', () => {
      expect(() => Circles.guard({ radius: 0 })).toThrow('radius must be greater than zero');
    });

    test('throws for NaN radius', () => {
      expect(() => Circles.guard({ radius: NaN })).toThrow('radius is NaN');
    });
  });

  describe('guardPositioned', () => {

    test('throws for non-positioned circle', () => {
      expect(() => Circles.guardPositioned({ radius: 5 } as any)).toThrow('positioned circle');
    });
  });

  describe('isNaN', () => {
    test('returns true for NaN radius', () => {
      expect(Circles.isNaN({ radius: NaN })).toBe(true);
    });

    test('returns true for NaN x in positioned circle', () => {
      expect(Circles.isNaN({ radius: 5, x: NaN, y: 10 })).toBe(true);
    });

    test('returns true for NaN y in positioned circle', () => {
      expect(Circles.isNaN({ radius: 5, x: 10, y: NaN })).toBe(true);
    });

    test('returns false for valid circle', () => {
      expect(Circles.isNaN({ radius: 5, x: 10, y: 10 })).toBe(false);
    });
  });

  describe('area', () => {
    test('calculates area of circle', () => {
      const circle = { radius: 5 };
      expect(Circles.area(circle)).toBeCloseTo(78.54, 1);
    });

    test('calculates area with different radius', () => {
      const circle = { radius: 10 };
      expect(Circles.area(circle)).toBeCloseTo(314.16, 1);
    });

    test('throws for invalid circle', () => {
      expect(() => Circles.area({ radius: -5 })).toThrow();
    });
  });

  describe('circumference', () => {
    test('calculates circumference', () => {
      const circle = { radius: 5 };
      expect(Circles.circumference(circle)).toBeCloseTo(31.42, 1);
    });
  });

  describe('pointOnPerimeter', () => {

    test('returns point at angle PI/2', () => {
      const circle = { radius: 5, x: 10, y: 10 };
      const point = Circles.pointOnPerimeter(circle, Math.PI / 2);
      expect(point.x).toBeCloseTo(10, 5);
      expect(point.y).toBeCloseTo(5, 5);
    });
  });

  describe('interpolate', () => {

    test('returns point at t=0.5', () => {
      const circle = { radius: 5, x: 10, y: 10 };
      const point = Circles.interpolate(circle, 0.5);
      expect(point.x).toBeCloseTo(5, 5);
      expect(point.y).toBeCloseTo(10, 5);
    });

    test('returns point at t=0.25', () => {
      const circle = { radius: 5, x: 10, y: 10 };
      const point = Circles.interpolate(circle, 0.25);
      expect(point.x).toBeCloseTo(10, 5);
      expect(point.y).toBeCloseTo(5, 5);
    });
  });

  describe('nearest', () => {
    test('returns nearest point on circle perimeter', () => {
      const circle = { radius: 5, x: 10, y: 10 };
      const point = { x: 20, y: 10 };
      const nearest = Circles.nearest(circle, point);
      expect(nearest.x).toBeCloseTo(15, 5);
      expect(nearest.y).toBeCloseTo(10, 5);
    });

    test('returns nearest from multiple circles', () => {
      const circles = [
        { radius: 5, x: 0, y: 0 },
        { radius: 5, x: 100, y: 0 }
      ];
      const point = { x: 80, y: 0 };
      const nearest = Circles.nearest(circles, point);
      // Should be closest to second circle
      expect(nearest.x).toBeCloseTo(95, 5);
      expect(nearest.y).toBeCloseTo(0, 5);
    });
  });

  describe('isEqual', () => {
    test('returns true for equal circles', () => {
      const a = { radius: 5 };
      const b = { radius: 5 };
      expect(Circles.isEqual(a, b)).toBe(true);
    });

    test('returns false for different radius', () => {
      const a = { radius: 5 };
      const b = { radius: 10 };
      expect(Circles.isEqual(a, b)).toBe(false);
    });

    test('returns true for equal positioned circles', () => {
      const a = { radius: 5, x: 10, y: 10 };
      const b = { radius: 5, x: 10, y: 10 };
      expect(Circles.isEqual(a, b)).toBe(true);
    });
  });

  describe('multiplyScalar', () => {
    test('scales circle radius', () => {
      const circle = { radius: 5 };
      const result = Circles.multiplyScalar(circle, 2);
      expect(result.radius).toBe(10);
    });

    test('scales position when circle has position', () => {
      const circle = { radius: 5, x: 10, y: 10 };
      const result = Circles.multiplyScalar(circle, 2) as any;
      expect(result.radius).toBe(10);
      expect(result.x).toBe(20);
      expect(result.y).toBe(20);
    });

    test('scales down with factor less than 1', () => {
      const circle = { radius: 10 };
      const result = Circles.multiplyScalar(circle, 0.5);
      expect(result.radius).toBe(5);
    });
  });
});

describe('circle (distance, interpolation, intersections)', () => {
  type Positioned = { radius: number, x: number, y: number };

  describe('distanceFromExterior', () => {
    test('between two circles', () => {
      const a: Positioned = { radius: 5, x: 0, y: 0 };
      expect(Circles.distanceFromExterior(a, { radius: 5, x: 20, y: 0 })).toBeCloseTo(10, 1);
    });

    test('returns 0 for overlapping, enclosed and tangent circles', () => {
      const a: Positioned = { radius: 5, x: 0, y: 0 };
      expect(Circles.distanceFromExterior(a, { radius: 5, x: 5, y: 0 })).toBe(0);
      expect(Circles.distanceFromExterior({ radius: 10, x: 0, y: 0 }, a)).toBe(0);
      expect(Circles.distanceFromExterior(a, { radius: 5, x: 10, y: 0 })).toBe(0);
    });

    test('from circle to point', () => {
      const circle: Positioned = { radius: 5, x: 10, y: 10 };
      expect(Circles.distanceFromExterior(circle, { x: 20, y: 10 })).toBeCloseTo(10, 1);
      expect(Circles.distanceFromExterior(circle, { x: 10, y: 10 })).toBe(0);
    });
  });

  describe('interpolate (additional)', () => {
    test('quarter positions around the circle', () => {
      const circle: Positioned = { radius: 5, x: 10, y: 10 };
      const at = (t: number) => Circles.interpolate(circle, t);
      expect(at(0.75).x).toBeCloseTo(10, 1);
      expect(at(0.75).y).toBeCloseTo(15, 1);
      expect(at(1).x).toBeCloseTo(15, 1);
      expect(at(1).y).toBeCloseTo(10, 1);
    });
  });

  describe('intersectionLine', () => {
    const circle: Positioned = { radius: 5, x: 5, y: 5 };

    test('line crossing circle', () => {
      expect(Circles.intersectionLine(circle, { a: { x: 0, y: 5 }, b: { x: 10, y: 5 } }).length).toBe(2);
    });

    test('vertical line', () => {
      expect(Circles.intersectionLine(circle, { a: { x: 5, y: 0 }, b: { x: 5, y: 10 } }).length).toBe(2);
    });

    test('line missing circle', () => {
      const pts = Circles.intersectionLine({ radius: 1, x: 5, y: 5 }, { a: { x: 0, y: 0 }, b: { x: 1, y: 1 } });
      expect(pts).toEqual([]);
    });

    test('tangent line touches at a single (repeated) point', () => {
      const pts = Circles.intersectionLine(circle, { a: { x: 0, y: 10 }, b: { x: 10, y: 10 } });
      expect(pts).toEqual([{ x: 5, y: 10 }, { x: 5, y: 10 }]);
    });
  });

  describe('intersections', () => {
    test('overlapping circles', () => {
      expect(Circles.intersections({ radius: 5, x: 0, y: 0 }, { radius: 5, x: 8, y: 0 }).length).toBe(2);
    });

    test('separate, enclosed and identical circles', () => {
      const a: Positioned = { radius: 5, x: 0, y: 0 };
      expect(Circles.intersections(a, { radius: 5, x: 20, y: 0 })).toEqual([]);
      expect(Circles.intersections({ radius: 10, x: 0, y: 0 }, a)).toEqual([]);
      expect(Circles.intersections(a, a)).toEqual([]);
    });

    test('tangent circles touch at a single (repeated) point', () => {
      const pts = Circles.intersections({ radius: 5, x: 0, y: 0 }, { radius: 5, x: 10, y: 0 });
      expect(pts).toEqual([{ x: 5, y: 0 }, { x: 5, y: 0 }]);
    });
  });
});
