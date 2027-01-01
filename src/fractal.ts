/**
 * Fractional Brownian motion (fBm) and its fractal variants
 */

/**
 * A noise source that can be summed into fractal noise, such as `PerlinNoise` or `ValueNoise`
 */
export interface NoiseGenerator {
  /**
   * Noise value at the given coordinates, nominally in [-1, 1]
   *
   * @param coordinates - One value per dimension
   */
  noise(coordinates: number[]): number;

  /**
   * 2D noise value at the given coordinates
   *
   * @param x - X coordinate
   * @param y - Y coordinate
   */
  noise2D(x: number, y: number): number;
}

/**
 * How each octave contributes to the sum, `n` being the noise value of the octave:
 *
 * - `'fbm'`: `n`, classic fractional Brownian motion, in [-1, 1]
 * - `'ridged'`: `1 - |n|`, sharp crests where the noise crosses zero, in [0, 1]
 * - `'turbulence'`: `|n|`, creases where the noise crosses zero, in [0, 1]
 * - `'billow'`: `2|n| - 1`, turbulence rescaled to [-1, 1]
 *
 * The ranges hold as long as the noise stays in [-1, 1]
 */
export type FractalType = 'fbm' | 'ridged' | 'turbulence' | 'billow';

/**
 * Configuration options for fractional Brownian motion (fBm)
 */
export interface FBMOptions {
  /**
   * Number of noise layers to sum (default: 4)
   * More octaves add finer detail at increasing computational cost
   */
  octaves?: number;
  /**
   * Frequency multiplier between successive octaves (default: 2)
   * With integer values the summed noise still wraps seamlessly
   */
  lacunarity?: number;
  /**
   * Amplitude multiplier between successive octaves (default: 0.5)
   * Lower values make higher octaves fade faster, giving smoother results
   */
  persistence?: number;
  /**
   * Transformation applied to each octave before summing (default: 'fbm')
   */
  type?: FractalType;
}

const OCTAVE_SHAPES = new Map<FractalType, (value: number) => number>([
  ['fbm', (value) => value],
  ['ridged', (value) => 1 - Math.abs(value)],
  ['turbulence', (value) => Math.abs(value)],
  ['billow', (value) => 2 * Math.abs(value) - 1],
]);

/**
 * Sums several octaves of a noise generator at increasing frequencies and
 * decreasing amplitudes, normalized by the total amplitude
 *
 * Octave `k` samples `generator.noise` at the coordinates multiplied by
 * `lacunarity^k`, and has the amplitude `persistence^k`. The result repeats like
 * the generator does when `lacunarity` is an integer.
 *
 * The result is in [-1, 1] for the `'fbm'` and `'billow'` types, and in [0, 1]
 * for `'ridged'` and `'turbulence'`, as long as the noise stays in [-1, 1].
 * `PerlinNoise` can slightly exceed it above 4 dimensions, and so can the result.
 *
 * @param generator - Noise source, called once per octave
 * @param coordinates - Coordinates passed to the generator, scaled for each octave
 * @param options - fBm options (octaves, lacunarity, persistence, type)
 * @returns Normalized fractal noise value
 * @throws Error if the options are invalid
 */
export function fbm(
  generator: NoiseGenerator,
  coordinates: number[],
  options?: FBMOptions,
): number {
  const octaves = options?.octaves ?? 4;
  const lacunarity = options?.lacunarity ?? 2;
  const persistence = options?.persistence ?? 0.5;
  const type = options?.type ?? 'fbm';
  const shape = OCTAVE_SHAPES.get(type);

  if (!Number.isInteger(octaves) || octaves < 1) {
    throw new Error(`Octaves must be a positive integer, got ${octaves}`);
  }

  if (!(lacunarity > 0)) {
    throw new Error(`Lacunarity must be a positive number, got ${lacunarity}`);
  }

  if (!(persistence > 0)) {
    throw new Error(`Persistence must be a positive number, got ${persistence}`);
  }

  if (!shape) {
    const types = [...OCTAVE_SHAPES.keys()].join(', ');
    throw new Error(`Type must be one of ${types}, got ${type}`);
  }

  let frequency = 1;
  let amplitude = 1;
  let total = 0;
  let totalAmplitude = 0;

  for (let octave = 0; octave < octaves; octave++) {
    total += amplitude * shape(generator.noise(coordinates.map((coord) => coord * frequency)));
    totalAmplitude += amplitude;
    frequency *= lacunarity;
    amplitude *= persistence;
  }

  return total / totalAmplitude;
}
