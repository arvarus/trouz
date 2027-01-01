import { describe, expect, it } from 'vitest';

import { createSeededRNG } from '../grid';
import { ValueNoise, type FBMOptions, type ValueNoiseOptions } from '../index';

/** Deterministic points spread over several tiles, including negative coordinates */
function samplePoints(count: number, dimension: number): number[][] {
  const rng = createSeededRNG(1);
  return Array.from({ length: count }, () =>
    Array.from({ length: dimension }, () => rng() * 40 - 20),
  );
}

/** Vertex values expected for a seed, in lexicographic order (last dimension fastest) */
function expectedValues(seed: number, count: number): number[] {
  const rng = createSeededRNG(seed);
  return Array.from({ length: count }, () => -1 + rng() * 2);
}

describe('ValueNoise', () => {
  describe('constructor', () => {
    it('should default to a 3D grid of 64 points per axis and a random seed', () => {
      const noise = new ValueNoise();
      const value = noise.noise([1.25, 2.5, 3.75]);
      expect(Math.abs(value)).toBeLessThanOrEqual(1);
      expect(noise.noise([65.25, 66.5, 67.75])).toBe(value);
    });

    it('should not be affected by later mutations of the gridSize option', () => {
      const options: ValueNoiseOptions = { seed: 123, gridSize: [10, 10] };
      const noise = new ValueNoise(options);
      const before = noise.noise([12.5, 3.5]);
      (options.gridSize as number[])[0] = 999;
      expect(noise.noise([12.5, 3.5])).toBe(before);
    });

    it.each([[[]], [Array<number>(11).fill(2)]])(
      'should throw for an invalid dimension (%j)',
      (gridSize) => {
        expect(() => new ValueNoise({ gridSize })).toThrow(
          `Grid size array length must be between 1 and 10, got ${gridSize.length}`,
        );
      },
    );

    it.each([[[0]], [[10, -5]], [[10, 2.5]], [[NaN]]])(
      'should throw for an invalid gridSize (%j)',
      (gridSize) => {
        expect(() => new ValueNoise({ gridSize })).toThrow('Grid sizes must be positive integers');
      },
    );
  });

  describe('seed', () => {
    it('should give the same values for the same seed', () => {
      const a = new ValueNoise({ seed: 42, gridSize: [8, 8] });
      const b = new ValueNoise({ seed: 42, gridSize: [8, 8] });
      for (const point of samplePoints(100, 2)) {
        expect(a.noise(point)).toBe(b.noise(point));
      }
    });

    it('should give different values for different seeds', () => {
      const a = new ValueNoise({ seed: 42, gridSize: [8, 8] });
      const b = new ValueNoise({ seed: 43, gridSize: [8, 8] });
      for (const point of samplePoints(100, 2)) {
        expect(a.noise(point)).not.toBe(b.noise(point));
      }
    });
  });

  describe('range', () => {
    it.each([
      { gridSize: [64], samples: 5000 },
      { gridSize: [16, 16], samples: 5000 },
      { gridSize: [8, 8, 8], samples: 3000 },
      { gridSize: Array<number>(10).fill(2), samples: 300 },
    ])('should stay within [-1, 1] for $gridSize', ({ gridSize, samples }) => {
      // A negative seed drives the shared generator below zero
      for (const seed of [5, -100, -987654]) {
        const noise = new ValueNoise({ seed, gridSize });
        for (const point of samplePoints(samples, gridSize.length)) {
          expect(Math.abs(noise.noise(point))).toBeLessThanOrEqual(1);
          expect(Math.abs(noise.fbm(point, { octaves: 2 }))).toBeLessThanOrEqual(1);
        }
      }
    });
  });

  describe('grid values', () => {
    it('should return the grid value at integer vertices', () => {
      const noise = new ValueNoise({ seed: 123, gridSize: [3, 4] });
      const values = expectedValues(123, 12);
      for (let x = 0; x < 3; x++) {
        for (let y = 0; y < 4; y++) {
          expect(noise.noise([x, y])).toBe(values[x * 4 + y]);
        }
      }
      expect(values.every((value) => value !== 0)).toBe(true);
    });

    it('should interpolate between neighbouring vertices with smoothstep', () => {
      const noise = new ValueNoise({ seed: 123, gridSize: [4] });
      const [a, b, , d] = expectedValues(123, 4);
      const s = 0.25 * 0.25 * (3 - 2 * 0.25);
      expect(noise.noise([0.25])).toBeCloseTo(a + s * (b - a), 12);
      // The last cell joins the last vertex to the first one
      expect(noise.noise([3.25])).toBeCloseTo(d + s * (a - d), 12);
    });
  });

  describe('tiling and continuity', () => {
    const gridSize = [4, 5, 3];
    const noise = new ValueNoise({ seed: 7, gridSize });
    const axes = [0, 1, 2];
    const base = [1.25, 2.5, 0.75];
    const at = (axis: number, coord: number, point = base) =>
      noise.noise(point.map((value, i) => (i === axis ? coord : value)));

    it.each(axes)('should repeat every gridSize units along axis %i', (axis) => {
      // Dyadic coordinates, so that adding the period is exact in floating point
      for (const offset of [0, 0.25, 1.5, 2.75]) {
        const value = at(axis, offset);
        expect(at(axis, offset + gridSize[axis])).toBe(value);
        expect(at(axis, offset - gridSize[axis])).toBe(value);
      }
    });

    it.each(axes)('should be continuous across cells and the tile seam on axis %i', (axis) => {
      const eps = 1e-9;
      for (const point of samplePoints(20, 3)) {
        for (let boundary = 0; boundary <= gridSize[axis]; boundary++) {
          const value = at(axis, boundary, point);
          expect(at(axis, boundary - eps, point)).toBeCloseTo(value, 6);
          expect(at(axis, boundary + eps, point)).toBeCloseTo(value, 6);
        }
        expect(at(axis, gridSize[axis] - eps, point)).toBeCloseTo(at(axis, 0, point), 6);
      }
    });
  });

  describe('noise', () => {
    it('should throw for a wrong number of coordinates', () => {
      const noise = new ValueNoise({ seed: 1, gridSize: [4, 4] });
      for (const coordinates of [[1], [1, 2, 3]]) {
        const message = `Coordinates array length (${coordinates.length}) must match grid dimension (2)`;
        expect(() => noise.noise(coordinates)).toThrow(message);
        expect(() => noise.fbm(coordinates)).toThrow(message);
      }
    });
  });

  describe('noise2D', () => {
    it('should return the same value as noise([x, y])', () => {
      const noise = new ValueNoise({ seed: 123, gridSize: [10, 10] });
      expect(noise.noise2D(-1.5, 12.3)).toBe(noise.noise([-1.5, 12.3]));
    });

    it('should throw when the grid is not 2D', () => {
      const noise = new ValueNoise({ seed: 123, gridSize: [10] });
      expect(() => noise.noise2D(1, 1)).toThrow('noise2D requires a 2D grid');
    });
  });

  describe('fbm', () => {
    const noise = new ValueNoise({ seed: 123, gridSize: [10, 10] });

    it('should equal single-octave noise when octaves is 1', () => {
      expect(noise.fbm([2.3, 4.7], { octaves: 1 })).toBe(noise.noise([2.3, 4.7]));
    });

    it('should sum octaves normalized by the total amplitude, with the same defaults', () => {
      const defaults: FBMOptions = { octaves: 4, lacunarity: 2, persistence: 0.5 };
      const expected =
        [1, 2, 4, 8].reduce((sum, f) => sum + noise.noise([2.3 * f, 4.7 * f]) / f, 0) / 1.875;
      expect(noise.fbm([2.3, 4.7])).toBeCloseTo(expected, 12);
      expect(noise.fbm([2.3, 4.7])).toBe(noise.fbm([2.3, 4.7], defaults));
    });

    it.each([
      [{ octaves: 0 }, 'Octaves'],
      [{ lacunarity: 0 }, 'Lacunarity'],
      [{ persistence: NaN }, 'Persistence'],
    ])('should throw for invalid options %o', (options, message) => {
      expect(() => noise.fbm([1, 1], options)).toThrow(message);
    });
  });

  describe('fbm2D', () => {
    it('should return the same value as fbm([x, y])', () => {
      const noise = new ValueNoise({ seed: 123, gridSize: [10, 10] });
      const options: FBMOptions = { octaves: 6, lacunarity: 3, persistence: 0.4 };
      expect(noise.fbm2D(1.5, 2.3, options)).toBe(noise.fbm([1.5, 2.3], options));
    });

    it('should throw when the grid is not 2D', () => {
      const noise = new ValueNoise({ seed: 123, gridSize: [10, 10, 10] });
      expect(() => noise.fbm2D(1, 1)).toThrow('fbm2D requires a 2D grid');
    });
  });
});
