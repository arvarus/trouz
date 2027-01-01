/**
 * Grid generation for Perlin noise
 * Generates a grid with random gradient vectors at each intersection
 */

export type GradientVector = number | number[];

/**
 * Generates a random number between min and max (inclusive)
 */
export function randomRange(min: number, max: number, rng: () => number): number {
  return min + rng() * (max - min);
}

/**
 * Scrambles a 32-bit integer (MurmurHash3 finalizer): one-to-one, and every input bit affects
 * every output bit
 */
function mix32(value: number): number {
  let h = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return h ^ (h >>> 16);
}

/**
 * Hashes all 64 bits of a seed into the 32-bit state of the generator
 */
function hashSeed(seed: number): number {
  const view = new DataView(new ArrayBuffer(8));
  // -0 and 0 are the same seed, but their bits differ
  view.setFloat64(0, seed === 0 ? 0 : seed);
  // The bits written for NaN depend on the platform: use a fixed pattern
  if (Number.isNaN(seed)) {
    view.setBigUint64(0, 0x7ff8000000000000n);
  }
  // DataView is big-endian by default, whatever the machine
  return mix32(mix32(view.getUint32(0)) ^ view.getUint32(4));
}

/**
 * Creates a seeded pseudo-random number generator (mulberry32) returning values in [0, 1)
 * Any number is a valid seed, and the sequence repeats only after 2^32 draws
 */
export function createSeededRNG(seed: number): () => number {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

/**
 * Normalizes a vector to unit length
 * A zero vector is returned unchanged (it has no direction)
 */
export function normalizeVector(vector: number[]): number[] {
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (magnitude === 0) {
    return vector.map(() => 0);
  }
  return vector.map((val) => val / magnitude);
}

/**
 * Generates a random unit-length gradient vector for the given dimension
 */
function generateUnitGradient(dimension: number, rng: () => number): number[] {
  const vector: number[] = [];

  for (let i = 0; i < dimension; i++) {
    vector.push(randomRange(-1, 1, rng));
  }

  return normalizeVector(vector);
}

/**
 * Generates a grid with gradient vectors at each intersection
 *
 * @param dimension - The dimension of the grid (any positive integer)
 * @param size - Array of sizes for each dimension (number of cells per dimension)
 * @param seed - Optional seed for random number generation
 * @returns A Map with grid coordinates as keys and gradient vectors as values
 */
export function generateGradientGrid(
  dimension: number,
  size: number[],
  seed: number = Math.floor(Math.random() * 1000000),
): Map<string, GradientVector> {
  if (!Number.isInteger(dimension) || dimension < 1) {
    throw new Error(`Dimension must be a positive integer, got ${dimension}`);
  }

  if (size.length !== dimension) {
    throw new Error(`Size array length (${size.length}) must match dimension (${dimension})`);
  }

  const grid = new Map<string, GradientVector>();
  const rng = createSeededRNG(seed);

  // Number of grid points for each dimension (size + 1 for intersections)
  const gridPoints = size.map((s) => s + 1);
  const totalPoints = gridPoints.reduce((product, points) => product * points, 1);

  // Iterate over every grid intersection in lexicographic order
  // (last dimension varies fastest)
  const coord = new Array<number>(dimension).fill(0);
  for (let n = 0; n < totalPoints; n++) {
    const gradient: GradientVector =
      dimension === 1
        ? // 1D case: random scalars between -1 and 1
          randomRange(-1, 1, rng)
        : // Multi-dimensional case: unit-length vectors
          generateUnitGradient(dimension, rng);

    grid.set(coord.join(','), gradient);

    for (let d = dimension - 1; d >= 0; d--) {
      coord[d]++;
      if (coord[d] < gridPoints[d]) {
        break;
      }
      coord[d] = 0;
    }
  }

  return grid;
}

/**
 * Gets the gradient vector at a specific grid intersection
 *
 * @param grid - The gradient grid
 * @param coordinates - The grid coordinates as an array
 * @returns The gradient vector at the specified coordinates, or undefined if not found
 */
export function getGradientAt(
  grid: Map<string, GradientVector>,
  coordinates: number[],
): GradientVector | undefined {
  return grid.get(coordinates.join(','));
}
