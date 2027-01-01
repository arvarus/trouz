# @arvarus/trouz

[![CI](https://github.com/arvarus/trouz/actions/workflows/ci.yml/badge.svg)](https://github.com/arvarus/trouz/actions/workflows/ci.yml)

**trouz** (Breton for "noise") is a procedural noise toolkit in TypeScript. It provides Perlin noise and value noise, both supporting 1 to 10 dimensions.

> Formerly published as `@arvarus/perlin-noise`.

**[Documentation and interactive playground](https://trouz.arvarus.com/)**

- **N-dimensional**: generate noise in 1D, 2D, 3D... up to 10D
- **Deterministic**: same seed, same noise pattern
- **Repeating**: coordinates wrap around the grid, producing tileable patterns
- **Zero dependencies**, fully typed, 100% test coverage

## Installation

```bash
npm install @arvarus/trouz
```

## Usage

### Basic Example

```typescript
import { PerlinNoise } from '@arvarus/trouz';

// Create a Perlin noise instance
const noise = new PerlinNoise({
  seed: 42, // Optional: seed for reproducible results
  gridSize: [64, 64], // Optional: grid size per dimension (default: [64, 64, 64])
});

// Generate noise value at coordinates
const value = noise.noise([10.5, 20.3]);
console.log(value); // A value approximately in range [-1, 1]
```

### 1D Noise

```typescript
const noise = new PerlinNoise({
  seed: 123,
  gridSize: [100], // 1D grid
});

// Generate 1D noise along a line
for (let x = 0; x < 10; x += 0.1) {
  const value = noise.noise([x]);
  console.log(`x: ${x}, noise: ${value}`);
}
```

### Natural-Looking Terrain with fBm

For more natural results (irregular coastlines, fine detail), sum several octaves
of noise with fractional Brownian motion:

```typescript
const noise = new PerlinNoise({ seed: 42, gridSize: [8, 16] });

// 4 octaves by default; each octave doubles the frequency and halves the amplitude
const elevation = noise.fbm2D(x, y, { octaves: 4, lacunarity: 2, persistence: 0.5 });

// Map the value to a terrain type
const terrain = elevation < -0.1 ? 'sea' : elevation < 0.3 ? 'land' : 'mountain';
```

The `type` option gives fractal variants (`'ridged'`, `'turbulence'`, `'billow'`, see [`FBMOptions`](#fbmoptions)), and the [`fbm`](#fbm) function applies the same sum to any noise generator:

```typescript
import { fbm, ValueNoise } from '@arvarus/trouz';

const ridges = noise.fbm2D(x, y, { type: 'ridged' }); // in [0, 1]
const smoke = fbm(new ValueNoise({ seed: 42 }), [x, y, z], { type: 'turbulence' });
```

### Using a Fixed Seed for Reproducible Results

```typescript
// Same seed produces same noise pattern
const noise1 = new PerlinNoise({ seed: 42, gridSize: [64, 64] });
const noise2 = new PerlinNoise({ seed: 42, gridSize: [64, 64] });

const value1 = noise1.noise([5.5, 5.5]);
const value2 = noise2.noise([5.5, 5.5]);

console.log(value1 === value2); // true - same seed produces same result
```

### Value Noise

`ValueNoise` takes the same options and has the same methods as `PerlinNoise`. Instead of gradients, it draws a random value in `[-1, 1]` at each grid vertex and interpolates between them, giving a blockier, simpler noise:

```typescript
import { ValueNoise } from '@arvarus/trouz';

const noise = new ValueNoise({ seed: 42, gridSize: [64, 64] });

const value = noise.noise2D(10.5, 20.3); // in range [-1, 1]
const detailed = noise.fbm2D(10.5, 20.3, { octaves: 5 });
```

## Examples

Runnable examples live in the [examples/](examples/) directory:

```bash
npm run example:basic # Minimal 1D/2D/3D usage, seeding and wrapping
npm run example:ascii # Renders a 2D noise field as ASCII art in the terminal
npm run example:image # Writes a 256x256 grayscale image (examples/noise.pgm)
```

## API Reference

### `PerlinNoise`

Main class for generating Perlin noise values. Supports 1 to 10 dimensions.

#### Constructor

```typescript
new PerlinNoise(options?: PerlinNoiseOptions)
```

Creates a new PerlinNoise instance.

**Parameters:**

- `options` (optional): Configuration object
  - `seed?: number` - Seed for random number generation. Any number works, including negative and non-integer ones. If not provided, a random seed is used.
  - `gridSize?: number[]` - Grid size for each dimension. Default: `[64, 64, 64]`. Each size must be a positive integer, and the array length (the dimension) must be between 1 and 10. The grid wraps around, so smaller values can be used for repeating patterns.

**Example:**

```typescript
// Default 3D noise
const noise1 = new PerlinNoise();

// 2D noise with fixed seed
const noise2 = new PerlinNoise({ seed: 42, gridSize: [64, 64] });

// 1D noise
const noise3 = new PerlinNoise({ gridSize: [100] });
```

**Throws:**

- `Error` - If `gridSize` has fewer than 1 or more than 10 entries, or contains anything other than positive integers

#### Methods

##### `noise(coordinates: number[]): number`

Generates a noise value at the given coordinates.

**Parameters:**

- `coordinates: number[]` - Array of coordinates. The length must match the grid dimension specified in the constructor.

**Returns:**

- `number` - Noise value approximately in the range `[-1, 1]`. The value is exactly `0` at integer grid coordinates, as expected from Perlin noise.

**Example:**

```typescript
const noise = new PerlinNoise({ gridSize: [64, 64] });

// 2D coordinates for 2D grid
const value = noise.noise([10.5, 20.3]);

// Coordinates wrap around the grid bounds
const wrapped = noise.noise([100.0, 200.0]); // Wraps to [36, 8] for 64x64 grid
```

**Throws:**

- `Error` - If the coordinates array length doesn't match the grid dimension

##### `noise2D(x: number, y: number): number`

Convenience method over `noise` for the common 2D case (e.g. terrain maps). Requires the instance to have been created with a 2D grid.

**Parameters:**

- `x: number` - X coordinate
- `y: number` - Y coordinate

**Returns:**

- `number` - Noise value approximately in the range `[-1, 1]`, identical to `noise([x, y])`

**Throws:**

- `Error` - If the grid dimension is not 2

##### `fbm(coordinates: number[], options?: FBMOptions): number`

Generates a fractional Brownian motion (fBm) value by summing several octaves of noise at increasing frequencies and decreasing amplitudes. Produces more natural-looking results than a single octave (e.g. irregular coastlines on terrain maps).

**Parameters:**

- `coordinates: number[]` - Array of coordinates. The length must match the grid dimension specified in the constructor.
- `options` (optional): fBm configuration
  - `octaves?: number` - Number of noise layers to sum. Default: `4`. Must be a positive integer.
  - `lacunarity?: number` - Frequency multiplier between successive octaves. Default: `2`. Must be positive. With integer values the summed noise still wraps seamlessly.
  - `persistence?: number` - Amplitude multiplier between successive octaves. Default: `0.5`. Must be positive.
  - `type?: FractalType` - Fractal variant, see [`FBMOptions`](#fbmoptions). Default: `'fbm'`.

**Returns:**

- `number` - fBm value normalized by the total amplitude, approximately in the range `[-1, 1]`, or `[0, 1]` for the `'ridged'` and `'turbulence'` types

**Example:**

```typescript
const noise = new PerlinNoise({ gridSize: [64, 64] });

const value = noise.fbm([10.5, 20.3], { octaves: 6, persistence: 0.4 });
```

**Throws:**

- `Error` - If `octaves` is not a positive integer, `lacunarity` or `persistence` is not a positive number, or `type` is unknown
- `Error` - If the coordinates array length doesn't match the grid dimension

##### `fbm2D(x: number, y: number, options?: FBMOptions): number`

Convenience method over `fbm` for the common 2D case. Requires the instance to have been created with a 2D grid.

**Parameters:**

- `x: number` - X coordinate
- `y: number` - Y coordinate
- `options` (optional): Same fBm configuration as `fbm`

**Returns:**

- `number` - fBm value, identical to `fbm([x, y], options)`

**Throws:**

- `Error` - If the grid dimension is not 2, or if the options are invalid

### `ValueNoise`

Class for generating value noise: seeded random values at the grid vertices, interpolated with a smoothstep curve. Supports 1 to 10 dimensions.

```typescript
new ValueNoise(options?: ValueNoiseOptions)
```

The options, defaults, validations and errors are the same as for [`PerlinNoise`](#perlinnoise). The grid has `gridSize[i]` values along dimension `i` and repeats after that, so the noise is tileable and continuous across the tile seam.

| Method                       | Returns                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| `noise(coordinates)`         | Noise value in `[-1, 1]`. At integer coordinates it is the vertex value, usually not `0` |
| `noise2D(x, y)`              | Same as `noise([x, y])`; requires a 2D grid                                              |
| `fbm(coordinates, options?)` | fBm value, with the same [`FBMOptions`](#fbmoptions) and ranges as `PerlinNoise`         |
| `fbm2D(x, y, options?)`      | Same as `fbm([x, y], options)`; requires a 2D grid                                       |

The methods throw in the same cases as their `PerlinNoise` counterparts.

### `ValueNoiseOptions`

Configuration type for the `ValueNoise` constructor, identical to `PerlinNoiseOptions`.

### `fbm`

```typescript
fbm(generator: NoiseGenerator, coordinates: number[], options?: FBMOptions): number
```

Sums octaves of any noise generator, with the same options, ranges and errors as the `fbm` method of the classes, which delegates to it. The coordinates are scaled for each octave and passed to `generator.noise`, which validates them. With a tileable generator and an integer `lacunarity`, the result is tileable for every `type`.

### `NoiseGenerator`

Interface of the noise sources accepted by `fbm`. `PerlinNoise` and `ValueNoise` implement it.

```typescript
interface NoiseGenerator {
  noise(coordinates: number[]): number;
  noise2D(x: number, y: number): number;
}
```

### `PerlinNoiseOptions`

Configuration interface for the `PerlinNoise` constructor.

```typescript
interface PerlinNoiseOptions {
  seed?: number;
  gridSize?: number[];
}
```

**Properties:**

- `seed?: number` - Seed for random number generation. Same seed produces the same noise pattern.
- `gridSize?: number[]` - Grid size for each dimension. Default: `[64, 64, 64]`. Must be an array of 1 to 10 positive integers. The grid wraps around, allowing for repeating patterns.

### `FBMOptions`

Configuration interface for the `fbm` function and for the `fbm` and `fbm2D` methods of both classes.

```typescript
type FractalType = 'fbm' | 'ridged' | 'turbulence' | 'billow';

interface FBMOptions {
  octaves?: number;
  lacunarity?: number;
  persistence?: number;
  type?: FractalType;
}
```

**Properties:**

- `octaves?: number` - Number of noise layers to sum. Default: `4`. More octaves add finer detail at increasing computational cost.
- `lacunarity?: number` - Frequency multiplier between successive octaves. Default: `2`.
- `persistence?: number` - Amplitude multiplier between successive octaves. Default: `0.5`. Lower values make higher octaves fade faster, giving smoother results.
- `type?: FractalType` - Transformation of each octave's noise value `n` before the weighted sum. Default: `'fbm'`.

| `type`         | Per octave   | Range of the result |
| -------------- | ------------ | ------------------- |
| `'fbm'`        | `n`          | `[-1, 1]`           |
| `'ridged'`     | `1 - \|n\|`  | `[0, 1]`            |
| `'turbulence'` | `\|n\|`      | `[0, 1]`            |
| `'billow'`     | `2\|n\| - 1` | `[-1, 1]`           |

The ranges hold as long as the noise stays in `[-1, 1]`; `PerlinNoise` can slightly exceed it above 4 dimensions, and so can the result.

## Migrating from `@arvarus/perlin-noise`

The package was renamed to `@arvarus/trouz`. The API is unchanged: replace the dependency and the import path.

```bash
npm uninstall @arvarus/perlin-noise
npm install @arvarus/trouz
```

```diff
-import { PerlinNoise } from '@arvarus/perlin-noise';
+import { PerlinNoise } from '@arvarus/trouz';
```

## Migrating from 2.x

**Noise values change for a given seed**: 3.0.0 replaces the seeded random generator, so the same `seed` no longer produces the same noise as in 2.x. The API is unchanged. If you depend on the exact output of a seed (a saved world, reference images…), stay on 2.x or regenerate that data.

The previous generator handled negative seeds badly (in 1D, all Perlin gradients were negative) and repeated itself after at most 233280 draws, so seeds differing by 233280 gave the same noise.

## Migrating from 0.x

- **Noise values changed**: version 0.x interpolated dimensions in reversed order, which made the noise discontinuous across cell boundaries. This is fixed in 1.0, so values generated for a given seed differ from 0.x.
- **Trimmed exports**: the internal helpers `generateGradientGrid`, `getGradientAt`, `GridDimension` and `GradientVector` are no longer exported from the package root. The public API is `PerlinNoise`, `ValueNoise`, `PerlinNoiseOptions`, `ValueNoiseOptions`, `FBMOptions`, `FractalType`, `NoiseGenerator` and `fbm`.

## Development

```bash
npm install
npm test              # Run the test suite
npm run test:coverage # Run tests with coverage (100% enforced)
npm run lint          # ESLint
npm run format        # Prettier
npm run build         # Compile to dist/
```

## License

MIT

## Contributing

Commits and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) (`feat: …`, `fix: …`, `docs: …`, `ci: …`), checked by commitlint in CI. Pull requests are squash-merged, so the title becomes the commit message.

Releases are automated by [release-please](https://github.com/googleapis/release-please): a release pull request is kept open on `master` (version bump and `CHANGELOG.md` from the commits); merging it creates the tag and the GitHub release, then publishes the package to npm. Once it is published, the release is announced on the English and French Discord channels (message in English), through the webhooks in the repository secrets `DISCORD_WEBHOOK_URL_EN` and `DISCORD_WEBHOOK_URL_FR`; a missing one is skipped.
