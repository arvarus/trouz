# How it works

trouz implements classic Perlin noise and value noise, generalized to 1 to 10 dimensions.

## Perlin noise

1. **A grid of gradients.** At construction, every node of the grid (`gridSize`) receives a random unit vector, drawn from a seeded pseudo-random generator. This is why a given seed always yields the same noise.
2. **Dot products.** To compute the noise at a point, the library finds the cell containing it, which has 2<sup>n</sup> corners in n dimensions. For each corner, it takes the dot product between the corner's gradient and the vector from that corner to the point.
3. **Smooth interpolation.** The 2<sup>n</sup> values are blended with a smoothstep curve, `t² (3 − 2t)`, whose slope is zero at both ends. This is what removes visible grid lines.

A consequence of this design: the noise is exactly `0` at integer coordinates, and its slope at each node follows the node's gradient.

## Value noise

Value noise skips the gradients. Each grid node receives a random value in `[-1, 1]`, from the same seeded generator, and the values of the 2<sup>n</sup> corners of a cell are blended directly with the same smoothstep curve. The noise therefore equals the node's value at integer coordinates, and its slope is zero there along each axis, which is why it looks blockier than Perlin noise.

The value grid holds exactly `gridSize[i]` nodes along dimension `i`: the node after the last one is the first one again, so the field is continuous across the tile seam.

## Wrapping

Coordinates are wrapped with a modulo on `gridSize` before the lookup, so the field repeats every `gridSize[i]` units along dimension `i`. That makes tileable textures free, and also means a larger grid does not make the field "bigger", only less repetitive.

## fBm

Fractional Brownian motion sums octaves of the same noise, Perlin or value:

```
fbm(p) = Σ amplitude_k · noise(p · lacunarity^k) / Σ amplitude_k
amplitude_k = persistence^k
```

Dividing by the total amplitude keeps the result in the same range as a single octave.

The [fractal variants](./getting-started#fractal-variants) apply a function to each noise value before the sum: `1 − |n|` (ridged), `|n|` (turbulence) or `2|n| − 1` (billow). The absolute value folds the noise where it crosses zero, which creates the sharp lines typical of these variants.

## A 1D example

In one dimension the whole mechanism is visible: values are zero on whole numbers, and smooth in between. Add octaves to see detail build up.

<NoiseCurve />
