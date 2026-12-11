import { describe, it, expect } from 'vitest';
import * as Circle from '../src/circle/index.js';

describe('circle.interiorPoints', () => {
  describe('interiorIntegerPoints', () => {
    it('generates points inside circle', () => {
      const circle = { x: 5, y: 5, radius: 5 };
      const points = [...Circle.interiorIntegerPoints(circle)];
      expect(points.length).toBeGreaterThan(0);
      points.forEach(pt => {
        const dist = Math.sqrt((pt.x - 5) ** 2 + (pt.y - 5) ** 2);
        expect(dist).toBeLessThanOrEqual(5);
      });
    });

    it('includes center point', () => {
      const circle = { x: 5, y: 5, radius: 5 };
      const points = [...Circle.interiorIntegerPoints(circle)];
      expect(points.some(p => p.x === 5 && p.y === 5)).toBe(true);
    });

    it('handles small radius', () => {
      const circle = { x: 0, y: 0, radius: 1 };
      const points = [...Circle.interiorIntegerPoints(circle)];
      expect(points.some(p => p.x === 0 && p.y === 0)).toBe(true);
    });
  });
});

describe('circle.exteriorPoints', () => {
  describe('exteriorIntegerPoints', () => {
    it('generates points on circle circumference', () => {
      const circle = { x: 5, y: 5, radius: 5 };
      const points = [...Circle.exteriorIntegerPoints(circle)];
      expect(points.length).toBeGreaterThan(0);
      points.forEach(pt => {
        const dist = Math.sqrt((pt.x - 5) ** 2 + (pt.y - 5) ** 2);
        expect(dist).toBeLessThanOrEqual(5.5);
      });
    });

    it('includes rightmost point', () => {
      const circle = { x: 5, y: 5, radius: 5 };
      const points = [...Circle.exteriorIntegerPoints(circle)];
      expect(points.some(p => p.x === 10 && p.y === 5)).toBe(true);
    });

    it('includes topmost point', () => {
      const circle = { x: 5, y: 5, radius: 5 };
      const points = [...Circle.exteriorIntegerPoints(circle)];
      expect(points.some(p => p.x === 5 && p.y === 10)).toBe(true);
    });
  });
});
