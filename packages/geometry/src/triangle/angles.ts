import type { Triangle } from "./triangle-type.js";
import type { Point } from "../point/point-type.js";
import { guard } from "./guard.js";
import { radianToDegree } from "../angles.js";

/**
 * Interior angle at `vertex` between the edges to `p` and `q`, in radians (0..Math.PI).
 * Uses atan2 of cross and dot product, which is stable for very flat angles
 * (unlike acos) and never returns a negative or reflex angle.
 */
const interiorAngle = (vertex: Point, p: Point, q: Point): number => {
  const ux = p.x - vertex.x;
  const uy = p.y - vertex.y;
  const vx = q.x - vertex.x;
  const vy = q.y - vertex.y;
  return Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy);
}

/**
 * Return the three interior angles of the triangle, in radians.
 * Returned in order of the vertices: the angle at `a`, at `b`, and at `c`.
 * They sum to Math.PI (for a non-degenerate triangle).
 * @param t
 * @returns
 */
export const angles = (t: Triangle): ReadonlyArray<number> => {
  guard(t);
  return [
    interiorAngle(t.a, t.b, t.c),
    interiorAngle(t.b, t.c, t.a),
    interiorAngle(t.c, t.a, t.b),
  ];
};

/**
 * Returns the three interior angles of the triangle, in degrees.
 * Order is the angle at `a`, `b` and `c`, summing to 180.
 * @param t
 * @returns
 */
export const anglesDegrees = (t: Triangle): ReadonlyArray<number> => {
  guard(t);
  return radianToDegree(angles(t));
};