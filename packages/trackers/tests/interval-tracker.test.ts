import { test, expect, describe, vi, beforeEach, afterEach } from 'vitest';
import { interval, IntervalTracker } from '../src/interval-tracker.js';

describe(`IntervalTracker`, () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe(`basic tracking`, () => {
    test(`first mark only sets lastMark`, () => {
      const tracker = interval();
      tracker.mark();
      
      expect(tracker.size).toBe(0);
      expect(Number.isNaN(tracker.avg)).toBe(true);
    });

    test(`first mark at time 0 counts as a mark`, async () => {
      // Fake performance.now() starts at 0
      expect(performance.now()).toBe(0);
      const tracker = interval();
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      expect(tracker.size).toBe(1);
      expect(tracker.avg).toBe(10);
    });

    test(`records interval between marks`, async () => {
      const tracker = interval();
      tracker.mark();
      
      await vi.advanceTimersByTimeAsync(10);
      
      tracker.mark();
      
      expect(tracker.size).toBe(1);
      expect(tracker.avg).toBe(10);
    });

    test(`tracks multiple marks`, async () => {
      const tracker = interval();
      tracker.mark();
      await vi.advanceTimersByTimeAsync(1);
      tracker.mark();
      await vi.advanceTimersByTimeAsync(1);
      tracker.mark();
      
      expect(tracker.size).toBe(2);
    });
  });

  describe(`interval calculations`, () => {
    test(`calculates min interval`, async () => {
      const tracker = interval({ storeIntermediate: true });
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(5);
      tracker.mark();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(15);
      tracker.mark();
      
      // Intervals: 5, 0 (back-to-back marks), 15
      expect(tracker.size).toBe(3);
      expect(tracker.min).toBe(0);
    });

    test(`calculates max interval`, async () => {
      const tracker = interval({ storeIntermediate: true });
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(20);
      tracker.mark();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(5);
      tracker.mark();
      
      // Intervals: 20, 0, 5
      expect(tracker.size).toBe(3);
      expect(tracker.max).toBe(20);
    });

    test(`calculates avg interval`, async () => {
      const tracker = interval();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      
      // Intervals: 10, 0, 10
      expect(tracker.avg).toBeCloseTo(20 / 3, 10);
    });

    test(`avg is NaN with only one mark`, () => {
      const tracker = interval();
      tracker.mark();
      
      expect(Number.isNaN(tracker.avg)).toBe(true);
    });
  });

  describe(`last and initial`, () => {
    test(`tracks last value`, async () => {
      const tracker = interval();
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      
      expect(tracker.last).toBe(10);
    });

    test(`initial is undefined before second mark`, () => {
      const tracker = interval();
      tracker.mark();
      
      expect(tracker.initial).toBeUndefined();
    });
  });

  describe(`reset functionality`, () => {
    test(`reset clears intervals`, async () => {
      const tracker = interval({ storeIntermediate: true });
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      
      tracker.reset();
      
      expect(tracker.size).toBe(0);
      expect(Number.isNaN(tracker.avg)).toBe(true);
    });

    test(`works after reset`, async () => {
      const tracker = interval({ storeIntermediate: true });
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      
      tracker.reset();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      
      expect(tracker.size).toBe(1);
    });
  });

  describe(`options`, () => {
    test(`respects resetAfterSamples`, async () => {
      const tracker = interval({ resetAfterSamples: 3 });
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(1);
      tracker.mark();
      await vi.advanceTimersByTimeAsync(1);
      tracker.mark();
      await vi.advanceTimersByTimeAsync(1);
      tracker.mark();
      
      expect(tracker.size).toBe(3);
    });

    test(`respects sampleLimit`, async () => {
      const tracker = interval({ sampleLimit: 3, storeIntermediate: true });
      
      for (let i = 0; i < 10; i++) {
        tracker.mark();
        await vi.advanceTimersByTimeAsync(1);
        tracker.mark();
      }
      
      expect(tracker.size).toBeLessThanOrEqual(10);
    });

    test(`respects storeIntermediate`, async () => {
      const trackerWithStore = interval({ storeIntermediate: true });
      const trackerWithoutStore = interval();
      
      trackerWithStore.mark();
      await vi.advanceTimersByTimeAsync(1);
      trackerWithStore.mark();
      trackerWithoutStore.mark();
      await vi.advanceTimersByTimeAsync(1);
      trackerWithoutStore.mark();
      
      expect(trackerWithStore.size).toBe(1);
      expect(trackerWithoutStore.size).toBe(1);
    });
  });

  describe(`difference calculations`, () => {
    test(`calculates difference`, async () => {
      const tracker = interval();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(10);
      tracker.mark();
      
      tracker.mark();
      await vi.advanceTimersByTimeAsync(30);
      tracker.mark();

      // Latest interval (30) relative to the initial one (10)
      expect(tracker.difference()).toBe(20);
    });
  });

  describe(`edge cases`, () => {
    test(`handles rapid successive marks`, async () => {
      const tracker = interval({ storeIntermediate: true });
      
      for (let i = 0; i < 5; i++) {
        tracker.mark();
        await vi.advanceTimersByTimeAsync(0);
        tracker.mark();
      }
      
      expect(tracker.size).toBe(9);
    });
  });
});

describe(`interval factory`, () => {
  test(`creates IntervalTracker instance`, () => {
    const tracker = interval();
    expect(tracker).toBeInstanceOf(IntervalTracker);
  });

  test(`creates with custom id`, () => {
    const tracker = interval({ id: `custom-id` });
    expect(tracker.id).toBe(`custom-id`);
  });

  test(`creates with debug option`, () => {
    const tracker = interval({ debug: true });
    expect(tracker.id).toBe(`tracker`);
  });
});
