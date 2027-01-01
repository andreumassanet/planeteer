#!/usr/bin/env python3
"""World land cover at web zoom 6, from the coarsest overview of every ESA WorldCover tile.

  python3 scripts/build-cover.py <cache dir>

public/data/cover/<x>-<y>.png   512 px grey tiles of a 32 x 32 Mercator grid, one class a pixel
public/data/cover/far/<x>-<y>.png   the same world at zoom 3, 4 x 4 tiles, for the charts that show all of it
public/data/cover/index.json    which of those exist, and which 3 degree source tiles exist
Classes: 0 sea, 1 woods, 2 scrub, 3 grass, 4 fields, 5 built, 6 bare, 7 snow, 8 water, 9 marsh.
"""
import concurrent.futures, json, math, os, re, struct, sys, time, urllib.request, zlib
import numpy as np
from PIL import Image, ImageDraw

CACHE = os.path.abspath(sys.argv[1]); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data', 'cover')
HOST = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/'
CODE = np.zeros(256, np.uint8)
for value, kind in {10: 1, 20: 2, 30: 3, 40: 4, 50: 5, 60: 6, 70: 7, 80: 8, 90: 9, 95: 1, 100: 3}.items(): CODE[value] = kind
os.makedirs(CACHE + '/o', exist_ok=True); os.makedirs(OUT, exist_ok=True)

def get(url, a=None, b=None):
    for attempt in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={} if a is None else {'Range': f'bytes={a}-{b}'}), timeout=30).read()
        except Exception:
            if attempt == 4: raise
            time.sleep(1 + attempt)

def names():
    path = CACHE + '/names.json'
    if os.path.exists(path): return json.load(open(path))
    found, token = [], ''
    while True:
        page = get(HOST + '?list-type=2&prefix=v200/2021/map/&max-keys=1000' + (f'&continuation-token={urllib.request.quote(token, safe="")}' if token else '')).decode()
        found += re.findall(r'v200_([NS]\d\d[EW]\d\d\d)_Map', page)
        more = re.search(r'<NextContinuationToken>(.*?)<', page)
        if not more: break
        token = more[1]
    json.dump(found, open(path, 'w')); return found

def overview(name):
    """The 562 x 562 overview: one deflated block, its place read from the last directory."""
    path = f'{CACHE}/o/{name}.npy'
    if os.path.exists(path): return name
    url = f'{HOST}v200/2021/map/ESA_WorldCover_10m_2021_v200_{name}_Map.tif'
    head = get(url, 0, 28671); at, = struct.unpack('<I', head[4:8]); tags = {}
    while at:
        count, = struct.unpack('<H', head[at:at + 2]); tags = {}
        for i in range(count):
            tag, kind, n, value = struct.unpack('<HHII', head[at + 2 + i * 12:at + 14 + i * 12])
            tags[tag] = value & 0xffff if kind == 3 and n == 1 else value
        at, = struct.unpack('<I', head[at + 2 + count * 12:at + 6 + count * 12])
    w, h, offset, size = tags[256], tags[257], tags[324], tags[325]
    block = np.frombuffer(zlib.decompress(get(url, offset, offset + size - 1)), np.uint8).reshape(1024, 1024)[:h, :w]
    np.save(path, CODE[block]); return name

if __name__ == '__main__':
    todo = names(); print(len(todo), 'tiles')
    began = time.time(); budget = float(sys.argv[2]) if len(sys.argv) > 2 else 1e9
    left = [n for n in todo if not os.path.exists(f'{CACHE}/o/{n}.npy')]
    with concurrent.futures.ThreadPoolExecutor(24) as pool:
        jobs = []
        for n in left: jobs.append(pool.submit(lambda n=n: overview(n) if time.time() - began < budget else None))
        for j in jobs: j.result()
    left = [n for n in todo if not os.path.exists(f'{CACHE}/o/{n}.npy')]
    if left: print(len(left), 'left'); sys.exit(0)
    size, world = 16384, np.zeros((16384, 16384), np.uint8)
    lat_of = lambda y: np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * y / size))))
    y_of = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * size
    for name in todo:
        lat = int(name[1:3]) * (1 if name[0] == 'N' else -1); lon = int(name[4:7]) * (1 if name[3] == 'E' else -1)
        a = np.load(f'{CACHE}/o/{name}.npy'); h, w = a.shape
        x0, x1 = round((lon + 180) / 360 * size), round((lon + 183) / 360 * size)
        y0, y1 = max(round(y_of(min(lat + 3, 85.05))), 0), round(y_of(lat))
        votes = np.zeros((10, y1 - y0, x1 - x0), np.uint8)
        for sy in range(4):
            v = np.clip(((lat + 3 - lat_of(np.arange(y0, y1) + (sy + .5) / 4)) / 3 * h).astype(int), 0, h - 1)
            for sx in range(4):
                u = np.clip((((np.arange(x0, x1) + (sx + .5) / 4) / size * 360 - 180 - lon) / 3 * w).astype(int), 0, w - 1)
                pick = a[np.ix_(v, u)]
                for k in range(10): votes[k] += pick == k
        votes[5] = votes[5] + votes[5] // 2  # a town is worth keeping when it fills a third of a pixel
        world[y0:y1, x0:x1] = votes.argmax(0)
    # What the survey leaves out (Antarctica, the far north) is ice where there is land.
    mask = Image.new('L', (size, size)); draw = ImageDraw.Draw(mask)
    for f in json.load(open(sys.argv[3] if len(sys.argv) > 3 else CACHE + '/../ne10.geojson'))['features']:
        g = f['geometry']
        for rings in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
            ring = [((x + 180) / 360 * size, y_of(max(min(y, 85.05), -85.05))) for x, y, *_ in rings[0]]
            if len(ring) > 2: draw.polygon(ring, fill=1)
    land = np.asarray(mask) > 0; rows = np.abs(lat_of(np.arange(size) + .5))[:, None]
    world = np.where((world == 0) & land, np.where(rows > 58, 7, 6), world).astype(np.uint8)
    kept = []
    for y in range(32):
        for x in range(32):
            t = world[y * 512:y * 512 + 512, x * 512:x * 512 + 512]
            if not np.any((t != 0) & (t != 8)): continue
            Image.fromarray(t * 25).save(f'{OUT}/{x}-{y}.png', optimize=True); kept.append(f'{x}-{y}')
    squares = world.reshape(2048, 8, 2048, 8)
    far = np.stack([(squares == k).sum((1, 3), dtype=np.uint8) for k in range(10)]).argmax(0).astype(np.uint8)
    os.makedirs(OUT + '/far', exist_ok=True)
    for y in range(4):
        for x in range(4): Image.fromarray(far[y * 512:y * 512 + 512, x * 512:x * 512 + 512] * 25).save(f'{OUT}/far/{x}-{y}.png', optimize=True)
    json.dump({'tiles': kept, 'sources': ' '.join(sorted(todo))}, open(OUT + '/index.json', 'w'), separators=(',', ':'))
    print(len(kept), 'tiles written')
