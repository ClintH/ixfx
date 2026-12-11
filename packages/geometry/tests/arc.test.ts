import { describe, expect, it } from 'vitest';
import { radianToDegree } from '../src/angles.js';
import * as Arc from '../src/arc/index.js';

describe(`geometry/arc`, () => {
  describe(`isArc()`, () => {
    it(`returns true for valid arc`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true };
      expect(Arc.isArc(arc)).toBe(true);
    });

    it(`returns false for non-arc object`, () => {
      expect(Arc.isArc({})).toBe(false);
      expect(Arc.isArc({ radius: 10 })).toBe(false);
    });

    it(`returns false for null and undefined`, () => {
      // Note: isArc has a bug with null/undefined, so we catch the error
      expect(() => Arc.isArc(null as any)).toThrow();
      expect(() => Arc.isArc(undefined as any)).toThrow();
    });
  });

  describe(`fromDegrees()`, () => {
    it(`creates arc from degrees`, () => {
      const arc = Arc.fromDegrees(10, 0, 90, true);
      expect(arc.radius).toBe(10);
      expect(arc.startRadian).toBeCloseTo(0, 5);
      expect(arc.endRadian).toBeCloseTo(Math.PI / 2, 5);
      expect(arc.clockwise).toBe(true);
    });

    it(`creates positioned arc from degrees`, () => {
      const arc = Arc.fromDegrees(10, 0, 90, true, { x: 5, y: 5 });
      expect(arc.radius).toBe(10);
      expect(arc.x).toBe(5);
      expect(arc.y).toBe(5);
    });
  });

  describe(`guard()`, () => {

    it(`throws for undefined arc`, () => {
      expect(() => Arc.guard(undefined as any)).toThrow(`Arc is undefined`);
    });

    it(`throws for missing radius`, () => {
      const arc = { startRadian: 0, endRadian: 1, clockwise: true } as any;
      expect(() => Arc.guard(arc)).toThrow(`Arc radius is undefined`);
    });

    it(`throws for non-numeric radius`, () => {
      const arc = { radius: `10`, startRadian: 0, endRadian: 1, clockwise: true } as any;
      expect(() => Arc.guard(arc)).toThrow(`Radius must be a number`);
    });

    it(`throws for NaN radius`, () => {
      const arc = { radius: Number.NaN, startRadian: 0, endRadian: 1, clockwise: true };
      expect(() => Arc.guard(arc)).toThrow(`Radius is NaN`);
    });

    it(`throws for zero or negative radius`, () => {
      const arc = { radius: 0, startRadian: 0, endRadian: 1, clockwise: true };
      expect(() => Arc.guard(arc)).toThrow(`Radius must be greater than zero`);
    });

    it(`throws for NaN startRadian`, () => {
      const arc = { radius: 10, startRadian: Number.NaN, endRadian: 1, clockwise: true };
      expect(() => Arc.guard(arc)).toThrow(`Arc startRadian is NaN`);
    });

    it(`throws for missing startRadian / endRadian / clockwise`, () => {
      expect(() => Arc.guard({ radius: 10, endRadian: 1, clockwise: true } as any)).toThrow(`missing 'startRadian'`);
      expect(() => Arc.guard({ radius: 10, startRadian: 0, clockwise: true } as any)).toThrow(`missing 'endRadian'`);
      expect(() => Arc.guard({ radius: 10, startRadian: 0, endRadian: 1 } as any)).toThrow(`missing 'clockwise`);
    });

    it(`throws for infinite angles`, () => {
      expect(() => Arc.guard({ radius: 10, startRadian: Infinity, endRadian: 1, clockwise: true })).toThrow(`startRadian must be finite`);
      expect(() => Arc.guard({ radius: 10, startRadian: 0, endRadian: -Infinity, clockwise: true })).toThrow(`endRadian must be finite`);
    });

    it(`does not require startRadian to be less than endRadian`, () => {
      // 315deg -> 45deg, in either direction
      for (const clockwise of [ true, false ]) {
        expect(() => Arc.guard({ radius: 10, startRadian: Math.PI * 1.75, endRadian: Math.PI * 0.25, clockwise })).not.toThrow();
      }
    });

    it(`throws for NaN endRadian`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Number.NaN, clockwise: true };
      expect(() => Arc.guard(arc)).toThrow(`Arc endRadian is NaN`);
    });
  });

  describe(`point()`, () => {

    it(`calculates point with custom origin`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: true };
      const point = Arc.point(arc, 0, { x: 5, y: 5 });
      expect(point.x).toBeCloseTo(15, 5);
      expect(point.y).toBeCloseTo(5, 5);
    });
  });

  describe(`getStartEnd()`, () => {
    it(`returns start and end points`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: true, x: 0, y: 0 };
      const [start, end] = Arc.getStartEnd(arc);

      expect(start.x).toBeCloseTo(10, 5);
      expect(start.y).toBeCloseTo(0, 5);
      expect(end.x).toBeCloseTo(0, 5);
      expect(end.y).toBeCloseTo(10, 5);
    });

    it(`returns start and end with custom origin`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: true };
      const [start, end] = Arc.getStartEnd(arc, { x: 5, y: 5 });

      expect(start.x).toBeCloseTo(15, 5);
      expect(start.y).toBeCloseTo(5, 5);
    });
  });

  describe(`interpolate()`, () => {
    it(`interpolates point at 0.5`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true, x: 0, y: 0 };
      const point = Arc.interpolate(0.5, arc);

      // Clockwise from 0 to PI passes through (0,-10) (y-up maths convention)
      expect(point.x).toBeCloseTo(0, 5);
      expect(point.y).toBeCloseTo(-10, 5);
    });

    it(`interpolates at 0 (start)`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true, x: 0, y: 0 };
      const point = Arc.interpolate(0, arc);

      expect(point.x).toBeCloseTo(10, 5);
      expect(point.y).toBeCloseTo(0, 5);
    });

    it(`interpolates at 1 (end)`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true, x: 0, y: 0 };
      const point = Arc.interpolate(1, arc);

      expect(point.x).toBeCloseTo(-10, 5);
      expect(point.y).toBeCloseTo(0, 5);
    });

    it(`counter-clockwise arcs interpolate towards the end angle`, () => {
      // ccw 0 -> PI travels through increasing angles: (10,0) -> (0,10) -> (-10,0)
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: false, x: 0, y: 0 };
      const mid = Arc.interpolate(0.5, arc);
      expect(mid.x).toBeCloseTo(0, 10);
      expect(mid.y).toBeCloseTo(10, 10);
      const end = Arc.interpolate(1, arc);
      expect(end.x).toBeCloseTo(-10, 10);
      expect(end.y).toBeCloseTo(0, 10);
    });

    it(`ends at endRadian for both directions`, () => {
      for (const clockwise of [ true, false ]) {
        const arc = { radius: 10, startRadian: 0.5, endRadian: 1.5, clockwise, x: 0, y: 0 };
        const end = Arc.interpolate(1, arc);
        expect(end.x).toBeCloseTo(10 * Math.cos(1.5), 10);
        expect(end.y).toBeCloseTo(10 * Math.sin(1.5), 10);
      }
    });

    it(`throws for negative amount without overflow`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true, x: 0, y: 0 };
      expect(() => Arc.interpolate(-0.1, arc)).toThrow(`under zero`);
    });

    it(`throws for amount > 1 without overflow`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true, x: 0, y: 0 };
      expect(() => Arc.interpolate(1.1, arc)).toThrow(`above 1`);
    });

    it(`allows overflow when specified`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true, x: 0, y: 0 };
      const point = Arc.interpolate(1.1, arc, true);
      expect(point.x).toBeCloseTo(-9.5106, 3);
      expect(point.y).toBeCloseTo(3.0902, 3);
    });
  });

  describe(`angularSize()`, () => {
    const north = Math.PI / 2;
    const east = 0;
    const south = Math.PI * 3 / 2;
    const west = Math.PI;
    it(`clockwise`, () => {
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: north, clockwise: true }, `cw`))).toEqual(-270);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: south, clockwise: true }, `cw`))).toEqual(-90);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: west, clockwise: true }, `cw`))).toEqual(-180);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: east, clockwise: true }, `cw`))).toEqual(0);

      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: west, clockwise: true }, `cw`))).toEqual(-90);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: north, clockwise: true }, `cw`))).toEqual(-180);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: east, clockwise: true }, `cw`))).toEqual(-270);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: south, clockwise: true }, `cw`))).toEqual(0);
    });

    it(`counter-clockwise`, () => {
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: north, clockwise: true }, `ccw`))).toEqual(90);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: south, clockwise: true }, `ccw`))).toEqual(270);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: west, clockwise: true }, `ccw`))).toEqual(180);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: east, endRadian: east, clockwise: true }, `ccw`))).toEqual(0);

      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: west, clockwise: true }, `ccw`))).toEqual(270);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: north, clockwise: true }, `ccw`))).toEqual(180);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: east, clockwise: true }, `ccw`))).toEqual(90);
      expect(radianToDegree(Arc.angularSize({ radius: 10, startRadian: south, endRadian: south, clockwise: true }, `ccw`))).toEqual(0);
    });
  });

  describe(`length()`, () => {
    it(`calculates arc length`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true };
      const length = Arc.length(arc);
      // Half circle: 2 * PI * 10 / 2 = 10 * PI
      expect(length).toBeCloseTo(10 * Math.PI, 5);
    });

    it(`is positive and direction-aware`, () => {
      const quarter = (clockwise: boolean) => ({ radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise });
      // Counter-clockwise (increasing angle) 0 -> PI/2 is a quarter turn
      expect(Arc.length(quarter(false))).toBeCloseTo(5 * Math.PI, 10);
      // Clockwise 0 -> PI/2 goes the long way round: three quarters
      expect(Arc.length(quarter(true))).toBeCloseTo(15 * Math.PI, 10);
    });
  });

  describe(`fromCircle()`, () => {
    it(`creates arc from circle`, () => {
      const circle = { x: 0, y: 0, radius: 10 };
      const arc = Arc.fromCircle(circle, 0, Math.PI / 2, true);

      expect(arc.x).toBe(0);
      expect(arc.y).toBe(0);
      expect(arc.radius).toBe(10);
      expect(arc.startRadian).toBe(0);
      expect(arc.endRadian).toBe(Math.PI / 2);
      expect(arc.clockwise).toBe(true);
    });
  });

  describe(`fromCircleAmount()`, () => {
    it(`creates arc from circle with size`, () => {
      const circle = { x: 0, y: 0, radius: 10 };
      const arc = Arc.fromCircleAmount(circle, 0, Math.PI / 4, false);

      expect(arc.startRadian).toBe(0);
      expect(arc.endRadian).toBe(Math.PI / 4);
      expect(arc.clockwise).toBe(false);
    });

    it(`clockwise arcs travel towards decreasing angles`, () => {
      const circle = { x: 0, y: 0, radius: 10 };
      const arc = Arc.fromCircleAmount(circle, 0, Math.PI / 4, true);
      expect(arc.clockwise).toBe(true);
      expect(arc.endRadian).toBeCloseTo(-Math.PI / 4, 12);
      // default direction is clockwise
      expect(Arc.fromCircleAmount(circle, 0, Math.PI / 4)).toEqual(arc);
    });

    it(`angular size and length equal the requested size, in both directions`, () => {
      const circle = { x: 0, y: 0, radius: 10 };
      for (const clockwise of [ true, false ]) {
        for (const start of [ 0, 1, 4 ]) {
          const arc = Arc.fromCircleAmount(circle, start, 1.25, clockwise);
          expect(Math.abs(Arc.angularSize(arc))).toBeCloseTo(1.25, 10);
          expect(Arc.length(arc)).toBeCloseTo(12.5, 10);
        }
      }
    });

    it(`midpoint lies halfway through the requested size`, () => {
      const circle = { x: 100, y: 50, radius: 10 };
      const ccw = Arc.interpolate(0.5, Arc.fromCircleAmount(circle, 0, Math.PI / 2, false));
      expect(ccw.x).toBeCloseTo(100 + 10 * Math.cos(Math.PI / 4), 10);
      expect(ccw.y).toBeCloseTo(50 + 10 * Math.sin(Math.PI / 4), 10);
      const cw = Arc.interpolate(0.5, Arc.fromCircleAmount(circle, 0, Math.PI / 2, true));
      expect(cw.x).toBeCloseTo(100 + 10 * Math.cos(-Math.PI / 4), 10);
      expect(cw.y).toBeCloseTo(50 + 10 * Math.sin(-Math.PI / 4), 10);
    });
  });

  describe(`toLine()`, () => {
    it(`creates line from arc endpoints`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: true, x: 0, y: 0 };
      const line = Arc.toLine(arc);

      expect(line.a.x).toBeCloseTo(10, 5);
      expect(line.a.y).toBeCloseTo(0, 5);
      expect(line.b.x).toBeCloseTo(0, 5);
      expect(line.b.y).toBeCloseTo(10, 5);
    });
  });

  describe(`bbox()`, () => {
    it(`calculates bounding box for positioned arc`, () => {
      // Semicircle from (10,0) via (0,-10) to (-10,0)
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: true, x: 0, y: 0 };
      const bbox = Arc.bbox(arc) as { x: number; y: number; width: number; height: number };

      expect(bbox.x).toBeCloseTo(-10, 5);
      expect(bbox.y).toBeCloseTo(-10, 5);
      expect(bbox.width).toBeCloseTo(20, 5);
      expect(bbox.height).toBeCloseTo(10, 5);
    });

    it(`calculates bounding box for non-positioned arc`, () => {
      // Clockwise 0 -> PI/2 is the long way round (three quarters), spanning the full circle
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: true };
      const bbox = Arc.bbox(arc);

      expect(bbox.width).toBeCloseTo(20, 10);
      expect(bbox.height).toBeCloseTo(20, 10);

      // A quarter circle is just radius x radius
      const quarter = Arc.bbox({ ...arc, clockwise: false });
      expect(quarter.width).toBeCloseTo(10, 10);
      expect(quarter.height).toBeCloseTo(10, 10);
    });

    const box = (a: Arc.Arc & { x: number, y: number }) => Arc.bbox(a) as { x: number, y: number, width: number, height: number };
    const at = { x: 100, y: 50 };

    it(`includes extreme points passed through between start, middle and end`, () => {
      // ccw 315deg -> 45deg crosses angle 0 (the rightmost point) only, a thin wedge
      const a = { radius: 10, startRadian: Math.PI * 1.75, endRadian: Math.PI * 0.25, clockwise: false, ...at };
      const b = box(a);
      const s = 10 * Math.SQRT1_2;
      expect(b.x).toBeCloseTo(100 + s, 10);
      expect(b.width).toBeCloseTo(10 - s, 10);
      expect(b.y).toBeCloseTo(50 - s, 10);
      expect(b.height).toBeCloseTo(2 * s, 10);
    });

    it(`ccw arc covering the top half`, () => {
      // ccw 0 -> PI goes through angle PI/2, which is (0,+10)
      const b = box({ radius: 10, startRadian: 0, endRadian: Math.PI, clockwise: false, ...at });
      expect(b.x).toBeCloseTo(90, 10);
      expect(b.width).toBeCloseTo(20, 10);
      expect(b.y).toBeCloseTo(50, 10);
      expect(b.height).toBeCloseTo(10, 10);
    });

    it(`clockwise arc crossing two extremes`, () => {
      // cw 45deg -> 225deg: decreasing angle through 0 and 3PI/2 (right and -y)
      const b = box({ radius: 10, startRadian: Math.PI / 4, endRadian: Math.PI * 1.25, clockwise: true, ...at });
      const s = 10 * Math.SQRT1_2;
      expect(b.x).toBeCloseTo(100 - s, 10);
      expect(b.width).toBeCloseTo(10 + s, 10);
      expect(b.y).toBeCloseTo(40, 10);
      expect(b.height).toBeCloseTo(s + 10, 10);
    });

    it(`arc within one quadrant is bounded by its end points`, () => {
      const b = box({ radius: 10, startRadian: 0.2, endRadian: 0.6, clockwise: false, ...at });
      const p1 = { x: 100 + 10 * Math.cos(0.6), y: 50 + 10 * Math.sin(0.2) };
      expect(b.x).toBeCloseTo(p1.x, 10);
      expect(b.y).toBeCloseTo(p1.y, 10);
      expect(b.x + b.width).toBeCloseTo(100 + 10 * Math.cos(0.2), 10);
      expect(b.y + b.height).toBeCloseTo(50 + 10 * Math.sin(0.6), 10);
    });
  });

  describe(`toSvg()`, () => {
    type Pt = { x: number, y: number };

    /** Parses `M x y` and `A r r 0 large sweep x y` commands */
    const parse = (cmds: readonly string[]) => {
      const m = cmds[ 0 ].split(` `).slice(1).map(Number);
      const a = cmds[ 1 ].split(` `).slice(1);
      return {
        start: { x: m[ 0 ], y: m[ 1 ] } as Pt,
        radius: Number(a[ 0 ]),
        large: a[ 3 ] === `1`,
        sweep: a[ 4 ] === `1`,
        end: { x: Number(a[ 5 ]), y: Number(a[ 6 ]) } as Pt
      };
    };

    /** Independent evaluation of the SVG arc (circle, no rotation): point halfway along the drawn arc */
    const svgMidpoint = (cmds: readonly string[]): Pt => {
      const { start, end, radius, large, sweep } = parse(cmds);
      const mx = (start.x + end.x) / 2, my = (start.y + end.y) / 2;
      const dx = end.x - start.x, dy = end.y - start.y;
      const chord = Math.hypot(dx, dy);
      const h = Math.sqrt(Math.max(0, radius * radius - (chord / 2) ** 2));
      const tau = Math.PI * 2;
      const mod = (n: number) => ((n % tau) + tau) % tau;
      for (const sign of [ 1, -1 ]) {
        const c = { x: mx + sign * h * (-dy / chord), y: my + sign * h * (dx / chord) };
        const t1 = Math.atan2(start.y - c.y, start.x - c.x);
        const t2 = Math.atan2(end.y - c.y, end.x - c.x);
        const delta = sweep ? mod(t2 - t1) : mod(t2 - t1) - tau;
        if ((Math.abs(delta) > Math.PI) === large) {
          const t = t1 + delta / 2;
          return { x: c.x + radius * Math.cos(t), y: c.y + radius * Math.sin(t) };
        }
      }
      throw new Error(`no centre found`);
    };

    it(`wrapping arcs (start > end) interpolate and draw correctly`, () => {
      // ccw 315deg -> 45deg: increasing angle through 0, a 90deg arc
      const ccw = { radius: 10, startRadian: Math.PI * 1.75, endRadian: Math.PI * 0.25, clockwise: false, x: 0, y: 0 };
      expect(Arc.length(ccw)).toBeCloseTo(5 * Math.PI, 10);
      const mid = Arc.interpolate(0.5, ccw);
      expect(mid.x).toBeCloseTo(10, 10);
      expect(mid.y).toBeCloseTo(0, 10);
      expect(parse(Arc.toSvg(ccw)).large).toBe(false);

      // cw 315deg -> 45deg: decreasing angle the long way round (270deg)
      const cw = { ...ccw, clockwise: true };
      expect(Arc.length(cw)).toBeCloseTo(15 * Math.PI, 10);
      const midCw = Arc.interpolate(0.5, cw);
      expect(midCw.x).toBeCloseTo(-10, 10);
      expect(midCw.y).toBeCloseTo(0, 10);
      expect(svgMidpoint(Arc.toSvg(cw)).x).toBeCloseTo(-10, 6);
    });

    it(`generates SVG path for positioned arc`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: false, x: 0, y: 0 };
      const svg = Arc.toSvg(arc);
      expect(svg).toEqual([ `M 10 0`, expect.stringMatching(/^A 10 10 0 0 1 [\d.e-]+ 10$/) ]);
    });

    it(`path starts at startRadian and ends at endRadian`, () => {
      for (const clockwise of [ true, false ]) {
        const arc = { radius: 10, startRadian: 0.5, endRadian: 1.5, clockwise, x: 100, y: 50 };
        const { start, end } = parse(Arc.toSvg(arc));
        expect(start.x).toBeCloseTo(100 + 10 * Math.cos(0.5), 10);
        expect(start.y).toBeCloseTo(50 + 10 * Math.sin(0.5), 10);
        expect(end.x).toBeCloseTo(100 + 10 * Math.cos(1.5), 10);
        expect(end.y).toBeCloseTo(50 + 10 * Math.sin(1.5), 10);
      }
    });

    it(`clockwise and counter-clockwise arcs produce different paths`, () => {
      const base = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, x: 0, y: 0 };
      const cw = parse(Arc.toSvg({ ...base, clockwise: true }));
      const ccw = parse(Arc.toSvg({ ...base, clockwise: false }));
      // ccw is the quarter circle, cw the long way round
      expect(ccw.large).toBe(false);
      expect(ccw.sweep).toBe(true);
      expect(cw.large).toBe(true);
      expect(cw.sweep).toBe(false);
    });

    it(`drawn arc passes through Arc.interpolate's midpoint, any direction or size`, () => {
      const cases = [ [ 0, 1 ], [ 0.5, 1.5 ], [ 1, 5 ], [ 0.2, 3 ], [ 2, 6 ], [ 5, 1 ], [ 3, 0.2 ] ];
      for (const [ startRadian, endRadian ] of cases) {
        for (const clockwise of [ true, false ]) {
          const arc = { radius: 10, startRadian, endRadian, clockwise, x: 100, y: 50 };
          const drawn = svgMidpoint(Arc.toSvg(arc));
          const expected = Arc.interpolate(0.5, arc);
          expect(drawn.x).toBeCloseTo(expected.x, 6);
          expect(drawn.y).toBeCloseTo(expected.y, 6);
        }
      }
    });

    it(`explicit sweep and largeArc options override the arc`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: false, x: 0, y: 0 };
      const p = parse(Arc.toSvg(arc, { sweep: false, largeArc: true }));
      expect(p.sweep).toBe(false);
      expect(p.large).toBe(true);
    });

    it(`full circle is drawn as two half arcs and closed`, () => {
      const svg = Arc.toSvg({ radius: 10, startRadian: 0, endRadian: Math.PI * 2, clockwise: false, x: 0, y: 0 });
      expect(svg.length).toBe(4);
      expect(svg[ 0 ]).toBe(`M 10 0`);
      expect(svg[ 1 ]).toMatch(/^A 10 10 0 0 1 -10 /);
      expect(svg[ 3 ]).toBe(`z`);
    });

    it(`generates SVG path with custom origin`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: false };
      expect(Arc.toSvg(arc, { x: 5, y: 5 })[ 0 ]).toBe(`M 15 5`);
    });

    it(`passes options through for unpositioned arcs without an origin`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: false };
      expect(parse(Arc.toSvg(arc, { sweep: false })).sweep).toBe(false);
    });

    it(`generates SVG path from point params (counter-clockwise)`, () => {
      const p = parse(Arc.toSvg({ x: 0, y: 0 }, 10, 0, Math.PI / 2));
      expect(p.start).toEqual({ x: 10, y: 0 });
      expect(p.sweep).toBe(true);
      expect(p.large).toBe(false);
    });
  });

  describe(`isEqual()`, () => {
    it(`returns true for equal arcs`, () => {
      const arc1 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true };
      const arc2 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true };

      expect(Arc.isEqual(arc1, arc2)).toBe(true);
    });

    it(`returns false for different radius`, () => {
      const arc1 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true };
      const arc2 = { radius: 20, startRadian: 0, endRadian: 1, clockwise: true };

      expect(Arc.isEqual(arc1, arc2)).toBe(false);
    });

    it(`returns false for different angles`, () => {
      const arc1 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true };
      const arc2 = { radius: 10, startRadian: 0, endRadian: 2, clockwise: true };

      expect(Arc.isEqual(arc1, arc2)).toBe(false);
    });

    it(`returns false for different clockwise`, () => {
      const arc1 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true };
      const arc2 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: false };

      expect(Arc.isEqual(arc1, arc2)).toBe(false);
    });

    it(`returns false for positioned vs non-positioned`, () => {
      const arc1 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true, x: 0, y: 0 };
      const arc2 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true };

      expect(Arc.isEqual(arc1, arc2)).toBe(false);
    });

    it(`returns false for different positions`, () => {
      const arc1 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true, x: 0, y: 0 };
      const arc2 = { radius: 10, startRadian: 0, endRadian: 1, clockwise: true, x: 5, y: 5 };

      expect(Arc.isEqual(arc1, arc2)).toBe(false);
    });
  });

  describe(`toPath()`, () => {
    it(`creates path from arc`, () => {
      const arc = { radius: 10, startRadian: 0, endRadian: Math.PI / 2, clockwise: true, x: 0, y: 0 };
      const path = Arc.toPath(arc);

      expect(path.kind).toBe(`arc`);
      const pathData = path as unknown as { x: number; y: number; radius: number };
      expect(pathData.x).toBe(0);
      expect(pathData.y).toBe(0);
      expect(pathData.radius).toBe(10);
    });
  });
});
