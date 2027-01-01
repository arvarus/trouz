/**
 * Value noise: random scalar values at the grid vertices, interpolated with smoothstep
 */

import { fbm, type FBMOptions, type NoiseGenerator } from './fractal.js';
import { createSeededRNG, randomRange } from './grid.js';
import { interpolateScalarValues } from './interpolation.js';
import { assert2D, resolveOptions, wrapCoordinates, type PerlinNoiseOptions } from './lattice.js';

/**
 * Configuration options for ValueNoise, the same as for PerlinNoise
 */
export type ValueNoiseOptions = PerlinNoiseOptions;

/**
 * Generates the vertex values of a periodic grid, in [-1, 1]
 *
 * Unlike the gradient grid, there are exactly `size` points per dimension: index
 * `size` is index 0 again, so the noise is continuous across the tile seam.
 *
 * @param size - Number of points (and cells) per dimension
 * @param seed - Seed for random number generation
 * @returns Flat array in lexicographic order (last dimension varies fastest)
 */
function generateValueGrid(size: number[], seed: number): Float64Array {
  const rng = createSeededRNG(seed);
  // The generator returns values in (-1, 0] once its state is negative (negative
  // seeds): bring them back into [0, 1) so vertex values stay in [-1, 1]
  const unitRng = () => {
    const value = rng();
    return value - Math.floor(value);
  };

  const totalPoints = size.reduce((product, points) => product * points, 1);
  return Float64Array.from({ length: totalPoints }, () => randomRange(-1, 1, unitRng));
}

/**
 * ValueNoise class for generating value noise
 */
export class ValueNoise implements NoiseGenerator {
  private readonly grid: Float64Array;
  private readonly gridSize: number[];
  private readonly dimension: number;

  /**
   * Creates a new ValueNoise instance
   *
   * @param options - Configuration options (seed and grid size)
   */
  constructor(options?: ValueNoiseOptions) {
    const { seed, gridSize } = resolveOptions(options);
    this.gridSize = gridSize;
    this.dimension = gridSize.length;
    this.grid = generateValueGrid(gridSize, seed);
  }

  /**
   * Generate noise value at given coordinates
   * Supports noise generation for any dimension (1 to 10)
   * Coordinates wrap around the grid bounds, producing a repeating pattern
   *
   * @param coordinates - Array of coordinates, length must match grid dimension
   * @returns Noise value in the range [-1, 1]
   */
  noise(coordinates: number[]): number {
    const point = wrapCoordinates(coordinates, this.gridSize);
    return interpolateScalarValues(this.cellValues(point), point);
  }

  /**
   * Generate 2D noise value at given coordinates
   * Convenience method over `noise` for the common 2D case (e.g. terrain maps)
   * Requires the instance to have been created with a 2D grid
   *
   * @param x - X coordinate
   * @param y - Y coordinate
   * @returns Noise value in the range [-1, 1]
   */
  noise2D(x: number, y: number): number {
    assert2D('noise2D', this.dimension);
    return this.noise([x, y]);
  }

  /**
   * Generate fractional Brownian motion (fBm) value at given coordinates
   * Sums several octaves of noise at increasing frequencies and decreasing
   * amplitudes, normalized by the total amplitude
   *
   * @param coordinates - Array of coordinates, length must match grid dimension
   * @param options - fBm options (octaves, lacunarity, persistence, type)
   * @returns Normalized fBm value, in [-1, 1], or in [0, 1] for the 'ridged' and
   * 'turbulence' types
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

  /**
   * Values at the 2^n vertices of the cell containing the wrapped point, in the
   * order expected by `interpolateScalarValues` (dimension 0 is the lowest bit)
   */
  private cellValues(point: number[]): number[] {
    const cell = point.map((coord) => Math.floor(coord));

    return Array.from({ length: 2 ** this.dimension }, (_, vertex) => {
      let index = 0;
      for (let d = 0; d < this.dimension; d++) {
        const size = this.gridSize[d];
        index = index * size + ((cell[d] + ((vertex >> d) & 1)) % size);
      }
      return this.grid[index];
    });
  }
}
