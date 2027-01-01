# Playground

Every parameter of `PerlinNoise`, `ValueNoise` and `fbm2D`, live. The images below are computed in your browser by the library itself, straight from the sources of this repository.

## 2D noise

<NoiseExplorer />

Things to try:

- **Algorithm**: switch between Perlin and value noise with the same seed. With a single octave, value noise shows blockier features aligned on the grid.
- **Single octave**: the smooth, blobby base layer. Zoom in and out to change how many grid cells span the picture.
- **fBm with one octave** is the same as single octave. Add octaves and watch detail accumulate.
- **Fractal type**: `ridged` draws thin crests, `turbulence` and `billow` dark creases between rounded bumps. The colours are fitted to each type's values (for `turbulence` and `billow`, the lower half of their range, where most of them are), so these two, which only differ by their range, look the same here.
- **Persistence** near `1` makes every octave count equally, giving a rough, noisy look. Near `0.1`, higher octaves barely register.
- **Seed**: a different seed gives a completely different landscape, always the same for a given number.

## 1D Perlin noise

<NoiseCurve />
