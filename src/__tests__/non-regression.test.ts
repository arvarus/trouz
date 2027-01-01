import { describe, expect, it } from 'vitest';

import { PerlinNoise, type FBMOptions, type PerlinNoiseOptions } from '../index';

// Values computed with trouz 2.1.0, before fBm and the grid helpers were shared with ValueNoise.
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
    noise: 0.05247004115226367,
    fbm: -0.06885864654778213,
  },
  {
    options: { seed: 42, gridSize: [8, 8] },
    point: [1.5, 2.25],
    noise: -0.44793700327562136,
    fbm: -0.1887132385103552,
  },
  {
    options: { seed: 123, gridSize: [5, 9] },
    point: [-3.3, 21.9],
    fbmOptions: { octaves: 6, lacunarity: 3, persistence: 0.4 },
    noise: -0.13787247825832977,
    fbm: -0.14432838651630883,
  },
  {
    options: { seed: 7 },
    point: [10.5, 20.3, 30.7],
    fbmOptions: { octaves: 3, lacunarity: 2.5, persistence: 0.8 },
    noise: -0.1338023845040122,
    fbm: 0.009033974953124697,
  },
  {
    options: { seed: -100, gridSize: [4, 4, 4] },
    point: [1.2, -2.6, 3.9],
    noise: -0.09002208133178219,
    fbm: -0.016935247295354547,
  },
  {
    options: { seed: 2024, gridSize: [3, 3, 3, 3, 3] },
    point: [0.4, 1.7, -2.2, 5.5, 0.9],
    fbmOptions: { octaves: 2 },
    noise: 0.1930133342327396,
    fbm: 0.0897208766524218,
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
