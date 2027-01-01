# Getting started

## Install

```bash
npm install @arvarus/trouz
```

trouz ships both ES modules and CommonJS, with TypeScript declarations for each, and needs Node.js 18 or later.

```ts
import { PerlinNoise } from '@arvarus/trouz'; // ESM
// const { PerlinNoise } = require('@arvarus/trouz'); // CommonJS
```

## Your first noise value

```ts
const noise = new PerlinNoise({
  seed: 42, // optional: same seed, same pattern
  gridSize: [64, 64], // optional: one size per dimension (default: [64, 64, 64])
});

const value = noise.noise([10.5, 20.3]); // approximately in [-1, 1]
```

The number of entries in `gridSize` is the number of dimensions, from 1 to 10. `noise()` then expects one coordinate per dimension. For the common 2D case, `noise2D(x, y)` is a shorthand.

## Natural-looking terrain

A single octave of noise looks smooth and blobby. Summing several octaves at increasing frequencies and decreasing amplitudes (fractional Brownian motion) gives irregular, natural shapes:

```ts
const noise = new PerlinNoise({ seed: 42, gridSize: [64, 64] });

const elevation = noise.fbm2D(x, y, { octaves: 5, lacunarity: 2, persistence: 0.5 });
const terrain = elevation < -0.1 ? 'sea' : elevation < 0.3 ? 'land' : 'mountain';
```

| Option        | Default | Effect                                                            |
| ------------- | ------- | ----------------------------------------------------------------- |
| `octaves`     | `4`     | Number of layers. More octaves add finer detail, at a higher cost |
| `lacunarity`  | `2`     | Frequency multiplier between octaves                              |
| `persistence` | `0.5`   | Amplitude multiplier between octaves. Lower is smoother           |
| `type`        | `'fbm'` | How each octave is transformed before the sum (see below)         |

The result is normalized by the total amplitude. Use the [playground](./playground) to see each option at work.

### Fractal variants

`type` changes what each octave contributes, `n` being its noise value:

| `type`         | Per octave   | Range     | Look                                       |
| -------------- | ------------ | --------- | ------------------------------------------ |
| `'fbm'`        | `n`          | `[-1, 1]` | Natural relief, the default                |
| `'ridged'`     | `1 - \|n\|`  | `[0, 1]`  | Sharp crests: mountain ridges, veins       |
| `'turbulence'` | `\|n\|`      | `[0, 1]`  | Creases: smoke, marble, fire               |
| `'billow'`     | `2\|n\| - 1` | `[-1, 1]` | Rounded bumps: clouds, turbulence rescaled |

```ts
const ridges = noise.fbm2D(x, y, { octaves: 5, type: 'ridged' }); // in [0, 1]
```

The ranges assume that the noise itself stays in `[-1, 1]`; `PerlinNoise` can slightly exceed it above 4 dimensions.

### With any generator

The `fbm` function does the same sum for any `NoiseGenerator`, an object with `noise(coordinates)` and `noise2D(x, y)` methods. `PerlinNoise`, `ValueNoise` and your own classes qualify:

```ts
import { fbm, ValueNoise } from '@arvarus/trouz';

const value = fbm(new ValueNoise({ seed: 42 }), [1.5, 2.5, 3.5], { type: 'turbulence' });
```

With a tileable generator and an integer `lacunarity`, the result is tileable too, whatever the type.

## Value noise

`ValueNoise` is a drop-in alternative to `PerlinNoise`, with the same options and methods:

```ts
import { ValueNoise } from '@arvarus/trouz';

const noise = new ValueNoise({ seed: 42, gridSize: [64, 64] });

const value = noise.noise2D(10.5, 20.3); // in [-1, 1]
```

It places a random value, rather than a gradient, at each grid node. The result is simpler and blockier, with features aligned on the grid, and it is not `0` at integer coordinates. See [how it works](./how-it-works#value-noise).

## Reproducible and tileable

```ts
const a = new PerlinNoise({ seed: 42, gridSize: [64, 64] });
const b = new PerlinNoise({ seed: 42, gridSize: [64, 64] });

a.noise([5.5, 5.5]) === b.noise([5.5, 5.5]); // true
```

Coordinates wrap around the grid: with `gridSize: [16, 16]`, `noise([17.5, 3])` equals `noise([1.5, 3])`. Use a small grid when you want a texture that repeats seamlessly.

## Errors

Both classes share the same errors. The constructor throws if `gridSize` has fewer than 1 or more than 10 entries, or anything other than positive integers. `noise()` throws if the number of coordinates does not match the grid dimension, and `noise2D()` and `fbm2D()` throw on a grid that is not 2D. See the [API reference](/reference/api/) for the full contract.
