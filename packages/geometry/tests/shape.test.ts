import { test, expect } from 'vitest';

import * as Shape from '../src/shape/index.js';
import { Circles, Rects } from '../src/index.js';

test(`random-point`, () => {
  // @ts-expect-error
  expect(() => Shape.randomPoint({ x: 10, y: 20 })).toThrow();

  const shape1 = { x: 10, y: 10, radius: 10 };
  const r1 = Shape.randomPoint(shape1);
  expect(Shape.isIntersecting(shape1, r1)).toBe(true);

  const shape2 = { x: 10, y: 10, width: 5, height: 5 };
  const r2 = Shape.randomPoint(shape2);
  expect(Shape.isIntersecting(shape2, r2)).toBe(true);
});

test(`center`, () => {
  const shape1 = { x: 10, y: 10, radius: 10 };
  const r1 = Shape.center(shape1);
  expect(Circles.center(shape1)).toEqual(r1);

  const shape2 = { x: 10, y: 10, width: 5, height: 5 };
  const r2 = Shape.center(shape2);
  expect(Rects.center(shape2)).toEqual(r2);

});

test(`corners`, () => {

  // Rectangle -> Point
  expect(
    Shape.isIntersecting({ x: 100, y: 100, width: 5, height: 5 }, { x: 100, y: 100 })
  ).toBe(true);
  expect(
    Shape.isIntersecting({ x: 100, y: 100, width: 5, height: 5 }, { x: 101, y: 101 })
  ).toBe(true);
  expect(
    Shape.isIntersecting({ x: 100, y: 100, width: 5, height: 5 }, { x: 99, y: 99 })
  ).toBe(false);

  // Rectangle -> Circle
  expect(
    Shape.isIntersecting({ x: 100, y: 100, width: 5, height: 5 }, { x: 100, y: 100, radius: 5 })
  ).toBe(true);
  expect(
    Shape.isIntersecting({ x: 100, y: 100, width: 5, height: 5 }, { x: 101, y: 101, radius: 5 })
  ).toBe(true);
  expect(
    Shape.isIntersecting({ x: 100, y: 100, width: 5, height: 5 }, { x: 99, y: 99, radius: 5 })
  ).toBe(true);
  expect(
    Shape.isIntersecting({ x: 100, y: 100, width: 5, height: 5 }, { x: 90, y: 90, radius: 5 })
  ).toBe(false);

  // Circle -> Point
  expect(Shape.isIntersecting({ x: 100, y: 100, radius: 5 }, { x: 100, y: 100 })).toBe(true);
  expect(Shape.isIntersecting({ x: 100, y: 100, radius: 5 }, { x: 101, y: 101 })).toBe(true);
  expect(Shape.isIntersecting({ x: 100, y: 100, radius: 5 }, { x: 99, y: 99 })).toBe(true);
  expect(Shape.isIntersecting({ x: 100, y: 100, radius: 5 }, { x: 90, y: 90 })).toBe(false);

  // @ts-expect-error
  expect(() => Shape.isIntersecting(null, null)).toThrow();
  // @ts-expect-error
  expect(() => Shape.isIntersecting({ width: 10, height: 20 }, { x: 10, y: 20 })).toThrow();

});

test(`center - undefined returns default`, () => {
  expect(Shape.center(undefined)).toEqual({ x: 0.5, y: 0.5 });
});

test(`center - triangle`, () => {
  const center = Shape.center({ a: { x: 0, y: 0 }, b: { x: 10, y: 0 }, c: { x: 5, y: 10 } });
  expect(center.x).toBeCloseTo(5, 1);
  expect(center.y).toBeCloseTo(3.33, 1);
});

test(`isIntersecting - circle with circle`, () => {
  const circle1 = { x: 50, y: 50, radius: 25 };
  expect(Shape.isIntersecting(circle1, { x: 60, y: 60, radius: 25 })).toBe(true);
  expect(Shape.isIntersecting(circle1, { x: 200, y: 200, radius: 10 })).toBe(false);
});

test(`starburst`, () => {
  expect(Shape.starburst(100).length).toBe(14);
  expect(Shape.starburst(100, 4).length).toBe(11);

  const withOrigin = Shape.starburst(100, 5, 50, { x: 50, y: 50 });
  expect(withOrigin[0].x).toBeCloseTo(20.61, 2);
  expect(withOrigin[0].y).toBeCloseTo(9.55, 2);

  const withAngle = Shape.starburst(100, 5, 50, undefined, { initialAngleRadian: 0 });
  expect(withAngle[1]).toEqual({ x: 100, y: 0 });
});

test(`arrow`, () => {
  for (const kind of [`tip`, `tail`, `middle`] as const) {
    expect(Shape.arrow({ x: 100, y: 100 }, kind, {}).length).toBe(7);
  }
  // Tip of the arrow head sits on the origin when anchored at `tip`
  expect(Shape.arrow({ x: 100, y: 100 }, `tip`, {})[3]).toEqual({ x: 100, y: 100 });

  const custom = Shape.arrow({ x: 100, y: 100 }, `tip`, {
    tailLength: 20,
    arrowSize: 30,
    tailThickness: 10,
    angleRadian: Math.PI / 4
  });
  expect(custom.length).toBe(7);
});
