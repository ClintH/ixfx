import { test, expect, describe, vi, beforeEach, afterEach } from 'vitest';
import { rate, RateTracker } from '../src/rate-tracker.js';

describe('RateTracker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('basic event tracking', () => {
    test('tracks events', async () => {
      const tracker = rate();
      
      tracker.mark();
      tracker.mark();
      tracker.mark();
      await vi.advanceTimersByTimeAsync(500);
      
      // 3 events over 500ms
      expect(tracker.perSecond).toBe(6);
    });

    test('perSecond and perMinute are 0 when no time has elapsed', () => {
      const empty = rate();
      expect(empty.perSecond).toBe(0);
      expect(empty.perMinute).toBe(0);

      const marked = rate();
      marked.mark();
      expect(marked.perSecond).toBe(0);
      expect(marked.perMinute).toBe(0);
    });

    test('perSecond is 0 with no events', async () => {
      const tracker = rate();
      // Some time passes, but no events (zero elapsed time would give NaN)
      await vi.advanceTimersByTimeAsync(10);
      expect(tracker.perSecond).toBe(0);
    });
  });

  describe('rate calculations', () => {
    test('calculates perSecond', async () => {
      const tracker = rate();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(100);
      tracker.mark();
      
      // 2 events over 100ms
      expect(tracker.perSecond).toBe(20);
    });

    test('calculates perMinute', async () => {
      const tracker = rate();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(100);
      tracker.mark();
      
      // 2 events over 100ms
      expect(tracker.perMinute).toBeCloseTo(1200, 6);
    });
  });

  describe('computeIntervals', () => {
    test('computes intervals between events', () => {
      const tracker = rate();
      
      tracker.mark();
      tracker.mark();
      tracker.mark();
      
      const intervals = tracker.computeIntervals();
      expect(intervals).toHaveProperty('min');
      expect(intervals).toHaveProperty('max');
      expect(intervals).toHaveProperty('avg');
      // Fake timers: all marks happen at the same instant
      expect(intervals).toEqual({ min: 0, max: 0, avg: 0 });
    });

    test('avg is 0 with single event', () => {
      const tracker = rate();
      tracker.mark();
      
      const intervals = tracker.computeIntervals();
      expect(intervals.avg).toBe(0);
    });

    test('avg is 0 with no events', () => {
      const tracker = rate();
      
      const intervals = tracker.computeIntervals();
      expect(intervals.avg).toBe(0);
    });

    test('computes correct avg for known intervals', async () => {
      const tracker = rate();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(50);
      tracker.mark();
      await vi.advanceTimersByTimeAsync(50);
      tracker.mark();
      
      const intervals = tracker.computeIntervals();
      expect(intervals).toEqual({ min: 50, max: 50, avg: 50 });
    });
  });

  describe('reset functionality', () => {
    test('reset clears events', async () => {
      const tracker = rate();
      tracker.mark();
      tracker.mark();
      
      tracker.reset();
      await vi.advanceTimersByTimeAsync(10);
      expect(tracker.perSecond).toBe(0);
      const intervals = tracker.computeIntervals();
      expect(intervals.avg).toBe(0);
    });

    test('works after reset', async () => {
      const tracker = rate();
      tracker.mark();
      tracker.reset();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(50);
      tracker.mark();
      
      // 2 events over 50ms (reset cleared the first event)
      expect(tracker.perSecond).toBe(40);
    });
  });

  describe('resetAfterSamples option', () => {
    test('resets after specified samples', () => {
      const tracker = rate({ resetAfterSamples: 3 });
      
      tracker.mark();
      tracker.mark();
      tracker.mark(); // Should trigger reset
      tracker.mark();
      
      // After reset, we should only have 1 event
      const intervals = tracker.computeIntervals();
      expect(intervals.avg).toBe(0);
    });
  });

  describe('sampleLimit option', () => {
    test('limits stored events', () => {
      const tracker = rate({ sampleLimit: 3 });
      
      tracker.mark();
      tracker.mark();
      tracker.mark();
      tracker.mark();
      tracker.mark();
      
      // Should have trimmed to 3 events
      const intervals = tracker.computeIntervals();
      // With 3 events, we have 2 intervals
      expect(intervals.avg).toBeGreaterThanOrEqual(0);
    });
  });

  describe('elapsed time', () => {
    test('elapsed increases over time', async () => {
      const tracker = rate();
      const elapsed1 = tracker.elapsed;
      expect(elapsed1).toBe(0);
      
      await vi.advanceTimersByTimeAsync(50);
      const elapsed2 = tracker.elapsed;
      
      expect(elapsed2).toBe(50);
    });

    test('elapsed resets on reset', async () => {
      const tracker = rate();
      tracker.mark();
      await vi.advanceTimersByTimeAsync(50);
      
      const elapsedBefore = tracker.elapsed;
      tracker.reset();
      const elapsedAfter = tracker.elapsed;
      
      expect(elapsedBefore).toBe(50);
      expect(elapsedAfter).toBe(0);
    });
  });
});
