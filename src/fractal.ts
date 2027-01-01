/**
 * Fractional Brownian motion (fBm) shared by the noise classes
 * Internal module: only `FBMOptions` is part of the public API
 */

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
}

/**
 * Sums octaves of `noise` and normalizes the result by the total amplitude
 *
 * @throws Error if the options are invalid
 */
export function fractalSum(
  noise: (coordinates: number[]) => number,
  coordinates: number[],
  options?: FBMOptions,
): number {
  const octaves = options?.octaves ?? 4;
  const lacunarity = options?.lacunarity ?? 2;
  const persistence = options?.persistence ?? 0.5;

  if (!Number.isInteger(octaves) || octaves < 1) {
    throw new Error(`Octaves must be a positive integer, got ${octaves}`);
  }

  if (!(lacunarity > 0)) {
    throw new Error(`Lacunarity must be a positive number, got ${lacunarity}`);
  }

  if (!(persistence > 0)) {
    throw new Error(`Persistence must be a positive number, got ${persistence}`);
  }

  let frequency = 1;
  let amplitude = 1;
  let total = 0;
  let totalAmplitude = 0;

  for (let octave = 0; octave < octaves; octave++) {
    total += amplitude * noise(coordinates.map((coord) => coord * frequency));
    totalAmplitude += amplitude;
    frequency *= lacunarity;
    amplitude *= persistence;
  }

  return total / totalAmplitude;
}
