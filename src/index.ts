/**
 * @arvarus/trouz
 * Procedural noise toolkit in TypeScript: Perlin noise and value noise
 */

import { generateGradientGrid } from './grid.js';
import type { GradientVector } from './grid.js';
import { calculateScalarValues } from './scalar.js';
import { interpolateScalarValues } from './interpolation.js';
import { fbm, type FBMOptions, type NoiseGenerator } from './fractal.js';
import { assert2D, resolveOptions, wrapCoordinates, type PerlinNoiseOptions } from './lattice.js';

export { fbm, type FBMOptions, type FractalType, type NoiseGenerator } from './fractal.js';
export type { PerlinNoiseOptions } from './lattice.js';
export { ValueNoise, type ValueNoiseOptions } from './value.js';

/**
 * PerlinNoise class for generating Perlin noise values
 */
export class PerlinNoise implements NoiseGenerator {
  private readonly grid: Map<string, GradientVector>;
  private readonly seed: number;
  private readonly gridSize: number[];
  private readonly dimension: number;

  /**
   * Creates a new PerlinNoise instance
   *
   * @param options - Configuration options (seed and grid size)
   */
  constructor(options?: PerlinNoiseOptions) {
    const { seed, gridSize } = resolveOptions(options);
    this.seed = seed;
    this.gridSize = gridSize;
    this.dimension = gridSize.length;

    this.grid = generateGradientGrid(this.dimension, this.gridSize, this.seed);
  }

  /**
   * Generate noise value at given coordinates
   * Supports noise generation for any dimension (1 to 10)
   * Coordinates wrap around the grid bounds, producing a repeating pattern
   *
   * @param coordinates - Array of coordinates, length must match grid dimension
   * @returns Noise value in the range approximately [-1, 1]
   */
  noise(coordinates: number[]): number {
    const wrappedPoint = wrapCoordinates(coordinates, this.gridSize);

    const scalarValues = calculateScalarValues(this.grid, wrappedPoint);
    return interpolateScalarValues(scalarValues, wrappedPoint);
  }

  /**
   * Generate 2D noise value at given coordinates
   * Convenience method over `noise` for the common 2D case (e.g. terrain maps)
   * Requires the instance to have been created with a 2D grid
   *
   * @param x - X coordinate
   * @param y - Y coordinate
   * @returns Noise value in the range approximately [-1, 1]
   */
  noise2D(x: number, y: number): number {
    assert2D('noise2D', this.dimension);

    return this.noise([x, y]);
  }

  /**
   * Generate fractional Brownian motion (fBm) value at given coordinates
   * Sums several octaves of noise at increasing frequencies and decreasing
   * amplitudes, producing more natural-looking results than a single octave
   * (e.g. irregular coastlines on terrain maps)
   *
   * The result is normalized by the total amplitude. Same as the `fbm` function
   * applied to this instance
   *
   * @param coordinates - Array of coordinates, length must match grid dimension
   * @param options - fBm options (octaves, lacunarity, persistence, type)
   * @returns Normalized fBm value, approximately in [-1, 1], or in [0, 1] for
   * the 'ridged' and 'turbulence' types
   */
  fbm(coordinates: number[], options?: FBMOptions): number {
    return fbm(this, coordinates, options);
  }

  /**
   * Generate 2D fractional Brownian motion (fBm) value at given coordinates
   * Convenience method over `fbm` for the common 2D case (e.g. terrain maps)
   * Requires the instance to have been created with a 2D grid
   *
   * @param x - X coordinate
   * @param y - Y coordinate
   * @param options - fBm options (octaves, lacunarity, persistence, type)
   * @returns Normalized fBm value, in the same range as `fbm`
   */
  fbm2D(x: number, y: number, options?: FBMOptions): number {
    assert2D('fbm2D', this.dimension);

    return this.fbm([x, y], options);
  }
}
