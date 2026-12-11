import type { AngleDirection } from '../angles.js';
import type { CirclePositioned } from '../circle/circle-type.js';
import type { Line } from '../line/line-type.js';
import type { Path } from '../path/path-type.js';
import type { Point } from '../point/point-type.js';
import type { Rect, RectPositioned } from '../rect/rect-types.js';
import type { Arc, ArcInterpolate, ArcPositioned, ArcSvgOpts } from './arc-type.js';
import { degreeToRadian, radianArc } from '../angles.js';
import { fromPoints as LinesFromPoints } from '../line/from-points.js';
import { piPi } from '../pi.js';
import { bbox as pointsBbox } from '../point/bbox.js';
import { distance as pointsDistance } from '../point/distance.js';
import { guard as guardPoint, isPoint } from '../point/guard.js';
import { toCartesian } from '../polar/index.js';

export type * from './arc-type.js';

/**
 * Returns true if parameter is an arc
 * @param p Arc or number
 * @returns Boolean
 */
export const isArc = (p: unknown): p is Arc => typeof (p as Arc).startRadian !== `undefined` && typeof (p as Arc).endRadian !== `undefined` && typeof (p as Arc).clockwise !== `undefined`;

/**
 * Returns true if parameter has a positioned (x,y)
 * @param p Point, Arc or ArcPositiond
 * @returns Boolean
 */
export const isPositioned = (p: Point | Arc | ArcPositioned): p is Point => typeof (p as Point).x !== `undefined` && typeof (p as Point).y !== `undefined`;

// const piPi = Math.PI * 2;

/**
 * Returns an arc from degrees, rather than radians
 * @param radius Radius of arc
 * @param startDegrees Start angle in degrees
 * @param endDegrees End angle in degrees
 * @returns Arc
 */
export function fromDegrees(radius: number, startDegrees: number, endDegrees: number, clockwise: boolean): Arc;

/**
 * Returns an arc from degrees, rather than radians
 * @param radius Radius of arc
 * @param startDegrees Start angle in degrees
 * @param endDegrees End angle in degrees
 * @param clockwise Whether arc moves in clockwise direction
 * @param origin Optional center of arc
 * @returns Arc
 */export function fromDegrees(radius: number, startDegrees: number, endDegrees: number, clockwise: boolean, origin: Point): ArcPositioned;

/**
 * Returns an arc from degrees, rather than radians
 * @param radius Radius of arc
 * @param startDegrees Start angle in degrees
 * @param endDegrees End angle in degrees
 * @param clockwise Whether arc moves in clockwise direction
 * @param origin Optional center of arc
 * @returns Arc
 */
export function fromDegrees(radius: number, startDegrees: number, endDegrees: number, clockwise: boolean, origin?: Point): Arc | ArcPositioned {
  const a: Arc = {
    radius,
    startRadian: degreeToRadian(startDegrees),
    endRadian: degreeToRadian(endDegrees),
    clockwise,
  };
  if (isPoint(origin)) {
    guardPoint(origin);
    const ap: ArcPositioned = {
      ...a,
      x: origin.x,
      y: origin.y,
    };
    return Object.freeze(ap);
  } else {
    return Object.freeze(a);
  }
}

/**
 * Returns a {@link Line} linking the start and end points of an {@link ArcPositioned}.
 *
 * @param arc
 * @returns Line from start to end of arc
 */
export function toLine(arc: ArcPositioned): Line {
  return LinesFromPoints(
    point(arc, arc.startRadian),
    point(arc, arc.endRadian),
  );
}

/**
 * Return start and end points of `arc`.
 * `origin` will override arc's origin, if defined.
 *
 * See also:
 * {@link point} - get point on arc by angle
 * {@link interpolate} - get point on arc by interpolation percentage
 * @param arc
 * @param origin
 * @returns Points
 */
export function getStartEnd(arc: ArcPositioned | Arc, origin?: Point): [ start: Point, end: Point ] {
  guard(arc);
  const start = point(arc, arc.startRadian, origin);
  const end = point(arc, arc.endRadian, origin);
  return [start, end];
}

/**
 * Calculates a coordinate on an arc, based on an angle.
 * `origin` will override arc's origin, if defined.
 *
 * See also:
 * {@link getStartEnd} - get start and end of arc
 * {@link interpolate} - get point on arc by interpolation percentage
 * @param arc Arc
 * @param angleRadian Angle of desired coordinate
 * @param origin Origin of arc (0,0 used by default)
 * @returns Coordinate
 */
export function point(arc: Arc | ArcPositioned, angleRadian: number, origin?: Point): Point {
  if (typeof origin === `undefined`) {
    origin = isPositioned(arc) ? arc : { x: 0, y: 0 };
  }
  return {
    x: (Math.cos(angleRadian) * arc.radius) + origin.x,
    y: (Math.sin(angleRadian) * arc.radius) + origin.y,
  };
}

/**
 * Throws an error if arc instance is invalid
 * @param arc
 */
export function guard(arc: Arc | ArcPositioned): void {
  if (typeof arc === `undefined`)
    throw new TypeError(`Arc is undefined`);
  if (isPositioned(arc)) {
    guardPoint(arc, `arc`);
  }
  if (typeof arc.radius === `undefined`)
    throw new TypeError(`Arc radius is undefined (${JSON.stringify(arc)})`);
  if (typeof arc.radius !== `number`)
    throw new TypeError(`Radius must be a number`);
  if (Number.isNaN(arc.radius))
    throw new TypeError(`Radius is NaN`);
  if (arc.radius <= 0)
    throw new TypeError(`Radius must be greater than zero`);

  if (typeof arc.startRadian === `undefined`)
    throw new TypeError(`Arc is missing 'startRadian' field`);
  if (typeof arc.endRadian === `undefined`)
    throw new TypeError(`Arc is missing 'endRadian' field`);
  if (Number.isNaN(arc.endRadian))
    throw new TypeError(`Arc endRadian is NaN`);
  if (Number.isNaN(arc.startRadian))
    throw new TypeError(`Arc startRadian is NaN`);
  if (!Number.isFinite(arc.startRadian))
    throw new TypeError(`Arc startRadian must be finite`);
  if (!Number.isFinite(arc.endRadian))
    throw new TypeError(`Arc endRadian must be finite`);

  if (typeof arc.clockwise === `undefined`)
    throw new TypeError(`Arc is missing 'clockwise field`);
  // Note: no ordering is required of startRadian/endRadian. The arc's direction
  // (`clockwise`) decides which way it travels, so eg. 315deg -> 45deg is valid.
}

/**
 * Compute relative position on arc.
 *
 * See also:
 * {@link getStartEnd} - get start and end of arc
 * {@link point} - get point on arc by angle
 * @param amount Relative position 0-1
 * @param arc Arc
 * @param allowOverflow If _true_ allows point to overflow arc dimensions (default: _false_)
 * @param origin If arc is not positioned, pass in an origin
 * @returns Point on arc
 */
export const interpolate: ArcInterpolate = (amount: number, arc: ArcPositioned | Arc, allowOverflow?: boolean, origin?: Point): Point => {
  guard(arc);
  const overflowOk = allowOverflow ?? false;
  if (!overflowOk) {
    if (amount < 0)
      throw new Error(`Param 'amount' is under zero, and overflow is not allowed`);
    if (amount > 1)
      throw new Error(`Param 'amount' is above 1 and overflow is not allowed`);
  }
  const span = angularSize(arc); // angular size
  // `span` is signed: positive for counter-clockwise, negative for clockwise,
  // so adding it always moves in the arc's direction.
  const angle = arc.startRadian + (span * amount);
  return point(arc, angle, origin);
};

/**
 * Returns the angular size of arc.
 * Eg if arc runs from 45-315deg in clockwise direction, size will be 90deg.
 * @param arc
 * @param direction Optionally specify direction to calculate size in. If not specified, will use arc's clockwise property to determine direction.
 */
export function angularSize(arc: Arc, direction?: AngleDirection): number {
  return radianArc(arc.startRadian, arc.endRadian, direction ?? (arc.clockwise ? `cw` : `ccw`));
}

/**
 * Creates a {@link Path} instance from the arc. This wraps up some functions for convienence.
 * @param arc
 * @returns Path
 */
export function toPath(arc: ArcPositioned): Path {
  guard(arc);

  return Object.freeze({
    ...arc,
    nearest: (_point: Point) => {
      throw new Error(`not implemented`);
    },
    interpolate: (amount: number) => interpolate(amount, arc),
    bbox: () => bbox(arc) as RectPositioned,
    length: () => length(arc),
    toSvgString: () => toSvg(arc),
    relativePosition: (_point: Point, _intersectionThreshold: number) => {
      throw new Error(`Not implemented`);
    },
    distanceToPoint: (_point: Point): number => {
      throw new Error(`Not implemented`);
    },
    kind: `arc`,
  });
}

/**
 * Returns an arc based on a circle using start and end angles.
 * If you don't have the end angle, but rather the size of the arc, use {@link fromCircleAmount}
 * @param circle Circle
 * @param startRadian Start radian
 * @param endRadian End radian
 * @param clockwise Whether arc goes in a clockwise direction (default: true)
 * @returns ArcPositioned
 */
export function fromCircle(circle: CirclePositioned, startRadian: number, endRadian: number, clockwise = true): ArcPositioned {
  const a: ArcPositioned = Object.freeze({
    ...circle,
    endRadian,
    startRadian,
    clockwise,
  });
  return a;
}

/**
 * Returns an arc based on a circle, a start angle, and the size of the arc.
 * See {@link fromCircle} if you already have start and end angles.
 * @param circle Circle to base off
 * @param startRadian Starting angle
 * @param sizeRadian Size of arc (angular size, in radians)
 * @param clockwise Whether arc moves in clockwise direction (default: true).
 * Clockwise arcs travel towards decreasing angles, counter-clockwise towards increasing, so the
 * end angle is `startRadian - sizeRadian` or `startRadian + sizeRadian` respectively.
 * @returns ArcPositioned
 */
export function fromCircleAmount(circle: CirclePositioned, startRadian: number, sizeRadian: number, clockwise = true): ArcPositioned {
  const endRadian = clockwise ? startRadian - sizeRadian : startRadian + sizeRadian;
  return fromCircle(circle, startRadian, endRadian, clockwise);
}

/**
 * Calculates the length of the arc
 * @param arc
 * @returns Length
 */
export function length(arc: Arc): number {
  return arc.radius * Math.abs(angularSize(arc));
}

/**
 * Calculates the bounding box that exactly encloses the arc.
 * 
 * Includes the arc's start and end points, plus any of the circle's
 * extreme points (right, bottom, left, top) that the arc passes through.
 * 
 * For an unpositioned arc, size is returned (the arc is treated as centered at 0,0).
 * @param arc
 * @returns Rectangle encompassing arc.
 */
export function bbox(arc: ArcPositioned | Arc): RectPositioned | Rect {
  const positioned = isPositioned(arc);
  const origin = positioned ? arc : { x: 0, y: 0 };
  const span = angularSize(arc);

  // Is an angle within the arc's sweep?
  const mod = (n: number) => ((n % piPi) + piPi) % piPi;
  const inSweep = (radian: number): boolean => span >= 0 ? mod(radian - arc.startRadian) <= span : mod(arc.startRadian - radian) <= -span;

  const points = [
    point(arc, arc.startRadian, origin),
    point(arc, arc.endRadian, origin)
  ];
  for (let quarter = 0; quarter < 4; quarter++) {
    const radian = quarter * (Math.PI / 2);
    if (inSweep(radian)) points.push(point(arc, radian, origin));
  }
  const box = pointsBbox(...points);
  return positioned ? box : { width: box.width, height: box.height };
}

/**
 * Creates an SVG path snippet for arc, from its start to end point,
 * in the arc's direction (`clockwise`).
 * 
 * `sweep` and `largeArc` are worked out from the arc, but can be overridden via options.
 * Returns the path commands as an array of strings.
 * @returns
 */

export function toSvg(a: Point | Arc | ArcPositioned, b?: number | Point | ArcSvgOpts, c?: number | ArcSvgOpts, d?: number, e?: ArcSvgOpts): readonly string[] {
  if (isArc(a)) {
    if (isPositioned(a)) {
      if (isPoint(b)) {
        // Passing in a origin override
        return toSvgFull(b, a.radius, a.startRadian, a.endRadian, a.clockwise, c as ArcSvgOpts);
      } else {
        // Using origin in arc
        return toSvgFull(a, a.radius, a.startRadian, a.endRadian, a.clockwise, b as ArcSvgOpts);
      }
    } else {
      return isPoint(b) ? toSvgFull(b, a.radius, a.startRadian, a.endRadian, a.clockwise, c as ArcSvgOpts) : toSvgFull({ x: 0, y: 0 }, a.radius, a.startRadian, a.endRadian, a.clockwise, b as ArcSvgOpts);
    }
  } else {
    if (c === undefined)
      throw new Error(`startAngle undefined`);
    if (d === undefined)
      throw new Error(`endAngle undefined`);

    if (isPoint(a)) {
      if (typeof b === `number` && typeof c === `number` && typeof d === `number`) {
        // No arc given, so no direction: runs counter-clockwise (increasing angle)
        return toSvgFull(a, b, c, d, false, e);
      } else {
        throw new TypeError(`Expected (point, number, number, number). Missing a number param.`);
      }
    } else {
      throw new Error(`Expected (point, number, number, number). Missing first point.`);
    }
  }
};

function toSvgFull(origin: Point, radius: number, startRadian: number, endRadian: number, clockwise: boolean, opts?: ArcSvgOpts): readonly string[] {
  // https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorial/Paths
  // A rx ry x-axis-rotation large-arc-flag sweep-flag x y

  if (opts === undefined || typeof opts !== `object`)
    opts = {};

  // Signed angular size: positive for counter-clockwise (increasing angle), negative for clockwise
  const span = radianArc(startRadian, endRadian, clockwise ? `cw` : `ccw`);
  const flag = (b: boolean) => b ? `1` : `0`;
  const start = toCartesian(radius, startRadian, origin);

  // SVG sweep=1 means moving towards increasing angle, which is this library's counter-clockwise
  const { largeArc = Math.abs(span) > Math.PI, sweep = span > 0 } = opts;

  // A full circle has identical start and end points, which SVG can't draw as one arc.
  // Draw it as two half circles instead.
  if (Math.abs(span) >= piPi - 1e-9) {
    const half = toCartesian(radius, startRadian + (span > 0 ? Math.PI : -Math.PI), origin);
    return [
      `M ${ start.x } ${ start.y }`,
      `A ${ radius } ${ radius } 0 0 ${ flag(sweep) } ${ half.x } ${ half.y }`,
      `A ${ radius } ${ radius } 0 0 ${ flag(sweep) } ${ start.x } ${ start.y }`,
      `z`
    ];
  }

  const end = toCartesian(radius, endRadian, origin);
  return [
    `M ${ start.x } ${ start.y }`,
    `A ${ radius } ${ radius } 0 ${ flag(largeArc) } ${ flag(sweep) } ${ end.x } ${ end.y }`
  ];
}

/**
 * Calculates the distance between the centers of two arcs
 * @param a
 * @param b
 * @returns Distance
 */
export const distanceCenter = (a: ArcPositioned, b: ArcPositioned): number => pointsDistance(a, b);

/**
 * Returns true if the two arcs have the same values
 *
 * ```js
 * const arcA = { radius: 5, endRadian: 0, startRadian: 1 };
 * const arcA = { radius: 5, endRadian: 0, startRadian: 1 };
 * arcA === arcB; // false, because object identities are different
 * Arcs.isEqual(arcA, arcB); // true, because values are identical
 * ```
 * @param a
 * @param b
 * @returns Boolean
 */
export function isEqual(a: Arc | ArcPositioned, b: Arc | ArcPositioned): boolean {
  if (a.radius !== b.radius)
    return false;
  if (a.endRadian !== b.endRadian)
    return false;
  if (a.startRadian !== b.startRadian)
    return false;
  if (a.clockwise !== b.clockwise)
    return false;

  if (isPositioned(a) && isPositioned(b)) {
    if (a.x !== b.x)
      return false;
    if (a.y !== b.y)
      return false;
    if (a.z !== b.z)
      return false;
  } else if (!isPositioned(a) && !isPositioned(b)) {
    // no-op
  } else {
    return false;
  } // one is positioned one not

  return true;
}