/**
 * Grid options, validation and coordinate wrapping shared by the noise classes
 * Internal module: only `PerlinNoiseOptions` is part of the public API
 */

/**
 * Configuration options for PerlinNoise
 */
export interface PerlinNoiseOptions {
  /**
   * Seed for random number generation: any number, including negative and non-integer ones
   */
  seed?: number;
  /**
   * Grid size for each dimension (default: [64, 64, 64])
   * The grid will wrap around, so values can be smaller for repeating patterns
   * Supports 1 to 10 dimensions
   */
  gridSize?: number[];
}

/**
 * Applies the default options and validates the grid size
 * The grid size is copied, so later mutations of the option have no effect
 */
export function resolveOptions(options?: PerlinNoiseOptions): Required<PerlinNoiseOptions> {
  const seed = options?.seed ?? Math.floor(Math.random() * 1000000);
  const gridSize = [...(options?.gridSize ?? [64, 64, 64])];

  if (gridSize.length < 1 || gridSize.length > 10) {
    throw new Error(`Grid size array length must be between 1 and 10, got ${gridSize.length}`);
  }

  if (gridSize.some((size) => !Number.isInteger(size) || size < 1)) {
    throw new Error(`Grid sizes must be positive integers, got [${gridSize.join(', ')}]`);
  }

  return { seed, gridSize };
}

/**
 * Wraps each coordinate into [0, size) for its dimension
 *
 * @throws Error if the number of coordinates does not match the grid dimension
 */
export function wrapCoordinates(coordinates: number[], gridSize: number[]): number[] {
  if (coordinates.length !== gridSize.length) {
    throw new Error(
      `Coordinates array length (${coordinates.length}) must match grid dimension (${gridSize.length})`,
    );
  }

  return coordinates.map((coord, i) => {
    const size = gridSize[i];
    return ((coord % size) + size) % size;
  });
}

/**
 * Ensures a 2D convenience method is called on a 2D grid
 *
 * @throws Error if the dimension is not 2
 */
export function assert2D(method: string, dimension: number): void {
  if (dimension !== 2) {
    throw new Error(`${method} requires a 2D grid, but grid dimension is ${dimension}`);
  }
}
