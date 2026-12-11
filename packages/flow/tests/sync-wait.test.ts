import { expect, describe, test, vi, beforeEach, afterEach } from "vitest";
import { SyncWait } from "../src/sync-wait.js";

describe('SyncWait', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('basic signal and wait', async () => {
    const sw = new SyncWait();
    let signalled = false;
    setTimeout(() => {
      signalled = true;
      sw.signal();
    }, 10);

    const waiting = sw.forSignal();
    await vi.advanceTimersByTimeAsync(9);
    expect(signalled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await waiting;
    expect(signalled).toBe(true);
  });

  test('signal before wait resolves immediately', async () => {
    const sw = new SyncWait();
    sw.signal();
    // Should resolve without waiting (no timers advanced)
    await expect(sw.forSignal()).resolves.toBeUndefined();
  });

  test('multiple signal/wait cycles', async () => {
    const sw = new SyncWait();
    
    // First cycle
    let signalled1 = false;
    setTimeout(() => {
      signalled1 = true;
      sw.signal();
    }, 10);
    const waiting1 = sw.forSignal();
    await vi.advanceTimersByTimeAsync(10);
    await waiting1;
    expect(signalled1).toBe(true);

    // Second cycle
    let signalled2 = false;
    setTimeout(() => {
      signalled2 = true;
      sw.signal();
    }, 10);
    const waiting2 = sw.forSignal();
    await vi.advanceTimersByTimeAsync(10);
    await waiting2;
    expect(signalled2).toBe(true);
  });

  test('forSignal throws on timeout', async () => {
    const sw = new SyncWait();
    const assertion = expect(sw.forSignal(50)).rejects.toContain('Timeout elapsed');
    await vi.advanceTimersByTimeAsync(50);
    await assertion;
  });

  test('timer is cleared when the signal wins', async () => {
    const sw = new SyncWait();
    const waiting = sw.forSignal(1000);
    sw.signal();
    await waiting;
    expect(vi.getTimerCount()).toBe(0);
  });

  test('wait after a timeout starts fresh instead of re-throwing', async () => {
    const sw = new SyncWait();
    const first = expect(sw.forSignal(50)).rejects.toContain('Timeout elapsed');
    await vi.advanceTimersByTimeAsync(50);
    await first;

    // Second wait must not see the first wait's rejected promise
    const second = sw.forSignal(1000);
    setTimeout(() => sw.signal(), 10);
    await vi.advanceTimersByTimeAsync(10);
    await expect(second).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  test('flush rejects pending waiters', async () => {
    const sw = new SyncWait();
    
    // Start waiting
    const waitPromise = sw.forSignal();
    
    // Flush while waiting
    setTimeout(() => {
      sw.flush();
    }, 10);

    // Should reject with 'Flushed'
    const assertion = expect(waitPromise).rejects.toBe('Flushed');
    await vi.advanceTimersByTimeAsync(10);
    await assertion;
  });

  test('flush without pending waiters', () => {
    const sw = new SyncWait();
    expect(() => sw.flush()).not.toThrow();
  });

  test('didSignal returns true when signalled', async () => {
    const sw = new SyncWait();
    
    setTimeout(() => {
      sw.signal();
    }, 10);

    const resultPromise = sw.didSignal(100);
    await vi.advanceTimersByTimeAsync(10);
    expect(await resultPromise).toBe(true);
  });

  test('didSignal returns false on timeout', async () => {
    const sw = new SyncWait();
    const resultPromise = sw.didSignal(50);
    await vi.advanceTimersByTimeAsync(50);
    expect(await resultPromise).toBe(false);
  });

  test('didSignal with signal before call', async () => {
    const sw = new SyncWait();
    sw.signal();
    const result = await sw.didSignal(100);
    expect(result).toBe(true);
  });

  test('multiple signals without wait', () => {
    const sw = new SyncWait();
    // Multiple signals should not cause issues
    expect(() => {
      sw.signal();
      sw.signal();
      sw.signal();
    }).not.toThrow();
  });

  test('flush resets state', async () => {
    const sw = new SyncWait();
    sw.signal();
    sw.flush();
    
    // After flush, should need a new signal
    let signalled = false;
    setTimeout(() => {
      signalled = true;
      sw.signal();
    }, 10);

    const waiting = sw.forSignal();
    await vi.advanceTimersByTimeAsync(9);
    expect(signalled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await waiting;
    expect(signalled).toBe(true);
  });

  test('forSignal with zero timeout', async () => {
    const sw = new SyncWait();
    // Zero timeout means no timeout
    let signalled = false;
    setTimeout(() => {
      signalled = true;
      sw.signal();
    }, 10);

    const waiting = sw.forSignal(0);
    await vi.advanceTimersByTimeAsync(10);
    await waiting;
    expect(signalled).toBe(true);
  });
});
