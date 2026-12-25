import type { RandomSource } from './types.js';
import { integerTest, numberTest, resultThrow } from '@ixfx/guards';
import { createNoise2D, createNoise3D } from './contrib/simplex.js';

export type NoiseKind = `simplex`;

/**
 * Options for creating a noise function.
 *
 * Use `octaves` to layer several samples of the noise field at increasing
 * frequency, known as 'fractal noise' or 'fBm'. This adds finer detail.
 */
export type NoiseOptions = Readonly<{
  /**
   * Random number generator, used once to set up the noise field.
   * Use a seeded source for a reproducible field.
   * Defaults to `Math.random`
   */
  source?: RandomSource;
  /**
   * Number of layers of noise to combine. Must be an integer, at least 1.
   * Computation time increases with each octave.
   * Defaults to 1: plain noise.
   */
  octaves?: number;
  /**
   * How much the amplitude is multiplied by for each successive octave.
   * Higher values give a rougher result. Must be at least 0.
   * Defaults to 0.5: each octave has half the strength of the one before.
   */
  gain?: number;
  /**
   * How much the frequency is multiplied by for each successive octave.
   * Must be above 0.
   * Defaults to 2: each octave has twice the frequency of the one before.
   */
  lacunarity?: number;
}>;

/**
 * Samples the noise field in two dimensions
 *
 * Coordinates should be finite, bigger than -2^31 and smaller than 2^31.
 * When using octaves, this applies to coordinates after they are scaled by `lacunarity`.
 * @param x
 * @param y
 * @returns a number in the interval [-1, 1]
 */
export type NoiseFunction2d = (x: number, y: number) => number;

/**
 * Samples the noise field in three dimensions
 *
 * Coordinates should be finite, bigger than -2^31 and smaller than 2^31.
 * When using octaves, this applies to coordinates after they are scaled by `lacunarity`.
 * @param x
 * @param y
 * @param z
 * @returns a number in the interval [-1, 1]
 */
export type NoiseFunction3d = (x: number, y: number, z: number) => number;

/**
 * Returns a function that samples a noise field in two dimensions.
 *
 * ```js
 * const f = noise2d(`simplex`);
 * const v = f(0.5, 0.5); // Get noise value at this location, -1 to 1
 * ```
 *
 * @example Fractal noise, combining several octaves
 * ```js
 * const f = noise2d(`simplex`, { octaves: 4, gain: 0.5, lacunarity: 2 });
 * const v = f(0.5, 0.5);
 * ```
 *
 * Results are in the range -1 to 1, regardless of the number of octaves.
 * @param fn Name of noise function to use. Currently only `simplex` is supported.
 * @param sourceOrOptions Random number generator, or options
 * @returns Function to compute noise
 */
export function noise2d(fn: NoiseKind, sourceOrOptions: RandomSource | NoiseOptions = {}): NoiseFunction2d {
  throwIfUnknownKind(fn);
  const options = toOptions(sourceOrOptions);
  const layers = createLayers(options);
  const noise = createNoise2D(options.source);
  if (layers.length === 1) return noise;

  return (x, y) => {
    let total = 0;
    for (const { amplitude, frequency, offset } of layers) {
      total += amplitude * noise(x * frequency + offset, y * frequency + offset);
    }
    return total;
  };
}

/**
 * Returns a function that samples a noise field in three dimensions.
 *
 * ```js
 * const f = noise3d(`simplex`);
 * const v = f(0.5, 0.5, 0.5); // Get noise value at this location, -1 to 1
 * ```
 *
 * @example Use the third dimension as time, to smoothly vary a 2D field
 * ```js
 * const f = noise3d(`simplex`);
 * const v = f(x, y, performance.now() / 1000);
 * ```
 *
 * @example Noise on the surface of a sphere, without seams
 * ```js
 * const f = noise3d(`simplex`, { octaves: 4 });
 * const v = f(
 *   Math.cos(latitude) * Math.cos(longitude),
 *   Math.cos(latitude) * Math.sin(longitude),
 *   Math.sin(latitude)
 * );
 * ```
 *
 * Results are in the range -1 to 1, regardless of the number of octaves.
 * @param fn Name of noise function to use. Currently only `simplex` is supported.
 * @param sourceOrOptions Random number generator, or options
 * @returns Function to compute noise
 */
export function noise3d(fn: NoiseKind, sourceOrOptions: RandomSource | NoiseOptions = {}): NoiseFunction3d {
  throwIfUnknownKind(fn);
  const options = toOptions(sourceOrOptions);
  const layers = createLayers(options);
  const noise = createNoise3D(options.source);
  if (layers.length === 1) return noise;

  return (x, y, z) => {
    let total = 0;
    for (const { amplitude, frequency, offset } of layers) {
      total += amplitude * noise(x * frequency + offset, y * frequency + offset, z * frequency + offset);
    }
    return total;
  };
}

type Layer = Readonly<{ amplitude: number; frequency: number; offset: number }>;

// Simplex noise is always zero at the origin. Without shifting each octave,
// they would all be zero there, leaving a visible artefact.
const OctaveOffset = 17.137;

const throwIfUnknownKind = (fn: NoiseKind): void => {
  if (fn !== `simplex`) {
    throw new Error(`Unknown noise kind '${ String(fn) }'. Expecting: simplex`);
  }
};

const toOptions = (sourceOrOptions: RandomSource | NoiseOptions): NoiseOptions =>
  typeof sourceOrOptions === `function` ? { source: sourceOrOptions } : sourceOrOptions;

/**
 * Computes settings for each octave. Amplitudes sum to 1, so
 * the combined noise stays within the range of a single octave.
 */
const createLayers = (options: NoiseOptions): readonly Layer[] => {
  const { octaves = 1, gain = 0.5, lacunarity = 2 } = options;
  resultThrow(
    integerTest(octaves, `aboveZero`, `octaves`),
    numberTest(gain, `positive`, `gain`),
    numberTest(gain, `finite`, `gain`),
    numberTest(lacunarity, `aboveZero`, `lacunarity`),
    numberTest(lacunarity, `finite`, `lacunarity`),
  );

  const amplitudes = Array.from({ length: octaves }, (_, index) => gain ** index);
  const totalAmplitude = amplitudes.reduce((sum, amplitude) => sum + amplitude, 0);
  return amplitudes.map((amplitude, index) => ({
    amplitude: amplitude / totalAmplitude,
    frequency: lacunarity ** index,
    offset: index * OctaveOffset,
  }));
};
