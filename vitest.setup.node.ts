// Setup for the `node` project, which runs with `isolate: false` (module graph
// shared between files in a worker — ~3x faster). Anything a test changes
// globally must therefore be undone here, not left to each author.
import { afterEach, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
