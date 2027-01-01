import { describe, expect, it } from 'vitest';

import { PerlinNoise, type FBMOptions, type PerlinNoiseOptions } from '../index';

// Values computed with trouz 3.0.0, which replaced the seeded random generator (mulberry32).
// A change here means that users no longer get the same noise for a given seed.
const FROZEN: {
  options: PerlinNoiseOptions;
  point: number[];
  fbmOptions?: FBMOptions;
  noise: number;
  fbm: number;
}[] = [
  {
    options: { seed: 42, gridSize: [16] },
    point: [3.7],
    noise: -0.07695287442728904,
    fbm: -0.04499387521207357,
  },
  {
    options: { seed: 42, gridSize: [8, 8] },
    point: [1.5, 2.25],
    noise: -0.2985597992728015,
    fbm: -0.0620755918967913,
  },
  {
    options: { seed: 123, gridSize: [5, 9] },
    point: [-3.3, 21.9],
    fbmOptions: { octaves: 6, lacunarity: 3, persistence: 0.4 },
    noise: 0.20765095580406712,
    fbm: 0.1984299529572625,
  },
  {
    options: { seed: 7 },
    point: [10.5, 20.3, 30.7],
    fbmOptions: { octaves: 3, lacunarity: 2.5, persistence: 0.8 },
    noise: 0.034851298049570496,
    fbm: -0.0839523452004552,
  },
  {
    options: { seed: -100, gridSize: [4, 4, 4] },
    point: [1.2, -2.6, 3.9],
    noise: -0.13325483270702082,
    fbm: -0.03354186884737397,
  },
  {
    options: { seed: 2024, gridSize: [3, 3, 3, 3, 3] },
    point: [0.4, 1.7, -2.2, 5.5, 0.9],
    fbmOptions: { octaves: 2 },
    noise: -0.023356539453867415,
    fbm: -0.011695107741985336,
  },
];

describe('PerlinNoise non-regression', () => {
  it.each(FROZEN)(
    'should keep the same values for $options',
    ({ options, point, fbmOptions, noise, fbm }) => {
      const perlin = new PerlinNoise(options);
      expect(perlin.noise(point)).toBe(noise);
      expect(perlin.fbm(point, fbmOptions)).toBe(fbm);
    },
  );
});
