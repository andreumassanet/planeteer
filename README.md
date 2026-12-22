# planeteer

Fly a small plane over the real Earth, painted like a travel poster.

This is a first study: one island, Mallorca, with its real relief, woods, fields and towns.

```sh
pnpm install
pnpm dev
```

The mouse steers. `W` `S` throttle, `Shift` boost, `V` cockpit, `1` `2` painted or pixel, `T` light, `R` restart, `H` hide.

`python3 scripts/build-region.py <cache dir>` bakes a region again; it needs GDAL, NumPy and Pillow. See [CREDITS.md](CREDITS.md) for the data.
