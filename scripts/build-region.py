#!/usr/bin/env python3
"""Bakes one region's real relief and land cover into two PNGs.

  python3 scripts/build-region.py <cache dir>

Relief: Terrain Tiles on AWS (terrarium). Cover: ESA WorldCover 2021, CC BY 4.0.
<name>-relief.png  R,G height in 1/16 m + 1024 m;  B signed coast distance, 128 +- 127 sqrt(d / 4 km)
<name>-cover.png   R woods, G built, B fields, blurred by a texel or so
"""
import concurrent.futures, json, math, os, subprocess, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

NAME, WEST, NORTH, EAST, SOUTH = 'mallorca', 2.26, 40.02, 3.54, 39.2
W, H, ZOOM = 1792, 1490, 11
CACHE = os.path.abspath(sys.argv[1])
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data')
os.makedirs(os.path.join(CACHE, 't'), exist_ok=True)
N = 2 ** ZOOM

def tx(lon): return (lon + 180) / 360 * N
def ty(lat): return (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * N

x0, x1, y0, y1 = int(tx(WEST)), int(tx(EAST)) + 1, int(ty(NORTH)), int(ty(SOUTH)) + 1

def tile(job):
    path = os.path.join(CACHE, 't', '%d_%d.png' % job)
    if not os.path.exists(path):
        url = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png' % (ZOOM, *job)
        open(path, 'wb').write(urllib.request.urlopen(url, timeout=30).read())
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float64)
    return job, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

mosaic = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256))
with concurrent.futures.ThreadPoolExecutor(8) as pool:
    for (x, y), a in pool.map(tile, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]):
        mosaic[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a

lon = WEST + (np.arange(W) + .5) / W * (EAST - WEST)
lat = NORTH - (np.arange(H) + .5) / H * (NORTH - SOUTH)
px, py = (tx(lon) - x0) * 256 - .5, (ty(lat) - y0) * 256 - .5
ix, iy = np.floor(px).astype(int), np.floor(py).astype(int)
fx, fy = (px - ix)[None], (py - iy)[:, None]
g = lambda dy, dx: mosaic[np.ix_(iy + dy, ix + dx)]
height = (g(0, 0) * (1 - fx) + g(0, 1) * fx) * (1 - fy) + (g(1, 0) * (1 - fx) + g(1, 1) * fx) * fy

run = lambda *a: subprocess.run([str(v) for v in a], check=True, cwd=CACHE, stdout=subprocess.DEVNULL)
if not os.path.exists(os.path.join(CACHE, 'wc.tif')):
    base = '/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_%s_Map.tif'
    run('gdalbuildvrt', '-q', '-overwrite', 'wc.vrt', base % 'N39E000', base % 'N39E003')
    run('gdal_translate', '-q', '-projwin', WEST, NORTH, EAST, SOUTH, '-outsize', W, H, '-r', 'mode', 'wc.vrt', 'wc.tif')
cover = np.asarray(Image.open(os.path.join(CACHE, 'wc.tif')))
water = Image.fromarray((((cover == 80) | (cover == 0)) * 255).astype(np.uint8)).copy()
ImageDraw.floodfill(water, (0, 0), 128)
land = np.asarray(water) != 128  # a reservoir is land: only what the border reaches is sea

def distance(mask, reach=66):
    """Texels to the nearest set one, exact, capped at `reach`."""
    column = np.where(mask, 0., 1e3)
    for y in range(1, H): column[y] = np.minimum(column[y], column[y - 1] + 1)
    for y in range(H - 2, -1, -1): column[y] = np.minimum(column[y], column[y + 1] + 1)
    square = np.pad(column ** 2, ((0, 0), (reach, reach)), constant_values=1e6)
    best = np.min([square[:, reach + d:reach + d + W] + d * d for d in range(-reach, reach + 1)], axis=0)
    return np.minimum(np.sqrt(best), reach)

metres = (EAST - WEST) / W * 111320 * math.cos(math.radians((NORTH + SOUTH) / 2))
coast = np.where(land, distance(~land) - .5, .5 - distance(land)) * metres
height = np.where(land, np.maximum(height, 1), 0)
h16 = np.clip((height + 1024) * 16, 0, 65535).astype(np.uint16)
b = np.clip(128.5 + np.sign(coast) * np.sqrt(np.abs(coast) / 4000) * 127, 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([(h16 >> 8).astype(np.uint8), (h16 & 255).astype(np.uint8), b])).save(os.path.join(OUT, NAME + '-relief.png'), optimize=True)
soft = lambda m, r: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))
Image.fromarray(np.dstack([soft(cover == 10, 1), soft(cover == 50, .8), soft(cover == 40, 1.2)])).save(os.path.join(OUT, NAME + '-cover.png'), optimize=True)
json.dump(dict(west=WEST, north=NORTH, east=EAST, south=SOUTH, width=W, height=H, metresPerTexel=metres), open(os.path.join(OUT, NAME + '.json'), 'w'))
print('peak', height.max(), 'land', land.mean(), {int(c): round(float((cover == c).mean()), 3) for c in np.unique(cover)})
