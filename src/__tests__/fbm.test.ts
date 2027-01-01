import { describe, expect, it } from 'vitest';

import {
  fbm,
  PerlinNoise,
  ValueNoise,
  type FBMOptions,
  type FractalType,
  type NoiseGenerator,
} from '../index';

const TYPES: FractalType[] = ['fbm', 'ridged', 'turbulence', 'billow'];

const SHAPES: Record<FractalType, (n: number) => number> = {
  fbm: (n) => n,
  ridged: (n) => 1 - Math.abs(n),
  turbulence: (n) => Math.abs(n),
  billow: (n) => 2 * Math.abs(n) - 1,
};

const RANGES: Record<FractalType, [number, number]> = {
  fbm: [-1, 1],
  ridged: [0, 1],
  turbulence: [0, 1],
  billow: [-1, 1],
};

const GENERATORS = [
  { name: 'PerlinNoise', Noise: PerlinNoise },
  { name: 'ValueNoise', Noise: ValueNoise },
];

/** Points spread over several tiles, with dyadic coordinates so that scaling and shifting are exact */
const POINTS = Array.from({ length: 200 }, (_, i) => [
  ((i * 37) % 128) / 8 - 8,
  ((i * 53) % 96) / 8 - 6,
]);

/** A generator returning a constant, to check the octave transformations on chosen values */
const constant = (value: number): NoiseGenerator => ({
  noise: () => value,
  noise2D: () => value,
});

describe.each(GENERATORS)('fbm with $name', ({ Noise }) => {
  const noise = new Noise({ seed: 42, gridSize: [4, 6] });

  it('should give the same values as the fbm and fbm2D methods', () => {
    for (const type of TYPES) {
      const options: FBMOptions = { octaves: 3, type };
      expect(noise.fbm([2.3, 4.7], options)).toBe(fbm(noise, [2.3, 4.7], options));
      expect(noise.fbm2D(2.3, 4.7, options)).toBe(fbm(noise, [2.3, 4.7], options));
    }
  });

  it('should default to the fbm type', () => {
    expect(fbm(noise, [2.3, 4.7])).toBe(fbm(noise, [2.3, 4.7], { type: 'fbm' }));
  });

  it.each(TYPES)('should transform and weight each octave for type %s', (type) => {
    const options: FBMOptions = { octaves: 3, lacunarity: 3, persistence: 0.4, type };
    const shape = SHAPES[type];
    const expected =
      (shape(noise.noise([1.3, 2.7])) +
        0.4 * shape(noise.noise([1.3 * 3, 2.7 * 3])) +
        0.4 * 0.4 * shape(noise.noise([1.3 * 9, 2.7 * 9]))) /
      (1 + 0.4 + 0.4 * 0.4);
    expect(fbm(noise, [1.3, 2.7], options)).toBeCloseTo(expected, 12);
  });

  it.each(TYPES)('should stay within its range for type %s', (type) => {
    const [min, max] = RANGES[type];
    for (const point of POINTS) {
      const value = fbm(noise, point, { type });
      expect(value).toBeGreaterThanOrEqual(min);
      expect(value).toBeLessThanOrEqual(max);
    }
  });

  it.each(TYPES)('should be deterministic for type %s', (type) => {
    const other = new Noise({ seed: 42, gridSize: [4, 6] });
    for (const point of POINTS) {
      expect(fbm(other, point, { type })).toBe(fbm(noise, point, { type }));
    }
  });

  it.each(TYPES)('should stay tileable with an integer lacunarity for type %s', (type) => {
    for (const lacunarity of [2, 3]) {
      for (const [x, y] of POINTS) {
        const options: FBMOptions = { lacunarity, type };
        const value = fbm(noise, [x, y], options);
        expect(fbm(noise, [x + 4, y], options)).toBe(value);
        expect(fbm(noise, [x, y - 6], options)).toBe(value);
      }
    }
  });
});

describe('fbm', () => {
  it.each([
    ['fbm', -0.25],
    ['ridged', 0.75],
    ['turbulence', 0.25],
    ['billow', -0.5],
  ] as const)('should work with any generator (type %s)', (type, expected) => {
    expect(fbm(constant(-0.25), [1, 2, 3], { type })).toBe(expected);
  });

  it.each(['noise', 'toString', ''])('should throw for an unknown type (%j)', (type) => {
    expect(() => fbm(constant(0), [1], { type: type as FractalType })).toThrow(
      `Type must be one of fbm, ridged, turbulence, billow, got ${type}`,
    );
  });

  it.each([
    [{ octaves: 0 }, 'Octaves must be a positive integer, got 0'],
    [{ octaves: 1.5 }, 'Octaves must be a positive integer, got 1.5'],
    [{ lacunarity: 0 }, 'Lacunarity must be a positive number, got 0'],
    [{ persistence: -1 }, 'Persistence must be a positive number, got -1'],
  ])('should throw for invalid options %o', (options, message) => {
    expect(() => fbm(constant(0), [1], options)).toThrow(message);
  });
});
