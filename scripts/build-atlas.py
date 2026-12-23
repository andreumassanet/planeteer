#!/usr/bin/env python3
"""What the world is called and which poster it belongs to, on a 0.1 degree grid.

  python3 scripts/build-atlas.py <dir with the sources>

atlas.png    3600 x 1800: R country, G mood, B climate (Koeppen, CHELSA kg0; 0 at sea)
regions.png  3600 x 1800: R,G named region or sea
atlas.json   countries, regions, the moods' order; places.tsv the towns; borders.json land frontiers
Sources: Natural Earth 1:10m, CHELSA V2.1 (CC0), GeoNames cities15000 and cities500 (CC BY 4.0).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data')
W, H = 3600, 1800
load = lambda n: json.load(open(os.path.join(SRC, n)))['features']
MOODS = 'riviera atlantic heartland alpine nordic taiga polar steppe sahara redrock savanna jungle lagoon ukiyo jade saffron altiplano autumn'.split()
M = {n: i for i, n in enumerate(MOODS)}
STYLES = 'mediterranean brick timber suburb latin medina tin bazaar stilt tong machiya block'.split()

def polygons(g):
    return [] if g is None else [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
def area(ring):
    a = np.asarray([p[:2] for p in ring]); x, y = a[:, 0], a[:, 1]
    return abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2
def burn(shapes, dtype):
    """Largest first, so an enclave or a small island lands on top of what surrounds it."""
    image = Image.new('I', (W, H)); draw = ImageDraw.Draw(image)
    rings = sorted(((area(p[0]), p[0], k) for g, k in shapes for p in polygons(g)), key=lambda r: -r[0])
    for size, ring, k in rings:
        pts = [((x + 180) * 10 - .5, (90 - y) * 10 - .5) for x, y, *_ in ring]
        if size < .012: x, y = np.mean(pts, axis=0); draw.point((round(x), round(y)), fill=k)
        else: draw.polygon(pts, fill=k, outline=k if size < .3 else None)
    return np.asarray(image).astype(dtype)

countries = load('ne10.geojson'); info = []
for f in countries:
    p = f['properties']; info.append(dict(iso=p.get('ISO_A2_EH') or p['ISO_A2'], a3=p['ADM0_A3'], name=p['NAME_LONG'], continent=p.get('CONTINENT', ''), sub=p.get('SUBREGION', ''), lon=round(p.get('LABEL_X') or 0, 2), lat=round(p.get('LABEL_Y') or 0, 2), rank=p.get('LABELRANK', 6)))
order = sorted(range(len(info)), key=lambda i: -sum(area(r[0]) for r in polygons(countries[i]['geometry'])))[:255]
info = [info[i] for i in order]
land = burn([(countries[i]['geometry'], k + 1) for k, i in enumerate(order)], np.uint8)

kg = np.zeros((H, W), np.uint8); kg[60:1800] = np.asarray(Image.open(os.path.join(SRC, 'kg.tif'))).astype(np.uint8)
regions = []; shapes = []; ranges = {}
SKIP = {'Continent', 'Geoarea', 'Dragons-be-here', 'Coast', 'Tundra', 'Lowland', 'Lake', 'Depression'}
for f in load('ne_10m_geography_regions_polys.geojson'):
    p = f['properties']; name = p.get('NAME_EN') or p['NAME']
    if p['FEATURECLA'] in SKIP or not name: continue
    name = name.title().replace("'S", "'s") if name.isupper() else name
    regions.append(name); shapes.append((f['geometry'], len(regions)))
    if p['FEATURECLA'] == 'Range/mtn': ranges[name] = len(regions)
seas = []
for f in load('ne_10m_geography_marine_polys.geojson'):
    p = f['properties']; name = p.get('name_en') or p['name']
    if not name or p['featurecla'] == 'generic': continue
    regions.append(name.title().replace("'S", "'s") if name.isupper() else name); seas.append((f['geometry'], len(regions)))
named = np.where(land > 0, burn(shapes, np.uint16), burn(seas, np.uint16))

# --- moods
iso = np.array([''] + [c['iso'] for c in info]); sub = np.array([''] + [c['sub'] for c in info]); cont = np.array([''] + [c['continent'] for c in info])
C, S, K = iso[land], sub[land], cont[land]
lat = 90 - (np.arange(H)[:, None] + .5) / 10; lon = (np.arange(W)[None] + .5) / 10 - 180
lat, lon = np.broadcast_to(lat, (H, W)), np.broadcast_to(lon, (H, W))
mood = np.full((H, W), 255, np.uint8)
def put(name, where): mood[where & (land > 0)] = M[name]
is_ = lambda *codes: np.isin(C, codes); kg_ = lambda *codes: np.isin(kg, codes)
europe = K == 'Europe'; tropic = np.abs(lat) < 24
put('heartland', land > 0)
put('jungle', kg_(1, 2) | (kg_(4, 3) & np.isin(S, ['South-Eastern Asia'])))
put('savanna', kg_(3, 4, 8) & (K == 'Africa')); put('savanna', kg_(3, 4, 15, 16) & np.isin(K, ['South America', 'Africa'])); put('savanna', kg_(3, 4, 8) & is_('AU'))
put('savanna', kg_(3, 4) & np.isin(K, ['North America']))
put('steppe', kg_(5, 7)); put('sahara', kg_(6)); put('sahara', kg_(8) & (K == 'Asia'))
put('sahara', (K == 'Africa') & kg_(5) & (lat > 0))
put('riviera', kg_(12, 13, 8, 7) & (lat > 28) & (lat < 46) & (lon > -12) & (lon < 42) & ~is_('SA', 'IQ', 'UA', 'RU'))
put('riviera', is_('IT', 'GR', 'ES', 'PT', 'HR', 'MT', 'CY', 'AL', 'ME') & ~kg_(18, 19, 20, 30)); put('riviera', kg_(12, 13) & np.isin(K, ['South America', 'Africa', 'Oceania', 'North America']) & (np.abs(lat) < 43))
put('atlantic', is_('GB', 'IE', 'NL', 'BE', 'LU', 'DK', 'IM', 'JE', 'GG')); put('atlantic', is_('FR') & (lat > 45.4) & ~kg_(12)); put('atlantic', is_('ES') & (lat > 42.6) & (lon < -1.2)); put('atlantic', is_('NZ')); put('atlantic', kg_(10) & (S == 'Australia and New Zealand'))
put('heartland', is_('DE', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'RS', 'UA', 'BY', 'LT', 'LV', 'EE', 'MD', 'AT', 'SI', 'BA') ); put('heartland', is_('RU') & (lat < 57) & (lon < 60)); put('heartland', is_('AR', 'UY') & kg_(9, 10))
put('taiga', kg_(19, 20, 21, 24, 25, 28, 29) & is_('RU', 'CA', 'US', 'KZ', 'MN', 'CN') & (lat > 49))
put('autumn', is_('US') & (lon > -98) & ~kg_(3, 4)); put('autumn', is_('CA') & (lat < 50) & (lon > -96)); put('autumn', is_('KP') )
put('steppe', is_('US', 'CA') & (lon > -112) & (lon <= -98) & (lat > 36.5) & (lat < 55)); put('steppe', is_('KZ', 'MN', 'KG', 'UZ', 'TM') & ~kg_(20, 30)); put('steppe', is_('CN') & kg_(5, 7, 26, 27) & (lat > 38))
put('redrock', is_('US', 'MX') & (lon < -102) & (lon > -121) & (lat < 41.5) & kg_(5, 6, 7, 8)); put('redrock', is_('AU') & kg_(5, 6, 7, 8)); put('redrock', is_('NA', 'BW', 'ZA') & kg_(5, 6, 7, 8))
put('nordic', is_('NO', 'IS', 'SE', 'FI', 'FO', 'AX', 'SJ', 'FK')); put('nordic', is_('GB') & (lat > 55.9)); put('nordic', is_('US', 'CA') & (lon < -118) & (lat > 47) & (lat < 61.5)); put('nordic', is_('CL', 'AR') & (lat < -43)); put('nordic', is_('NZ') & (lat < -43.8))
put('ukiyo', is_('JP', 'KR')); put('jade', is_('CN') & kg_(9, 10, 15, 16, 18, 1, 2, 4) & (lat < 38)); put('jade', is_('TW', 'HK', 'MO')); put('jade', is_('VN', 'LA') & (lat > 17))
put('saffron', is_('IN', 'BD', 'NP', 'BT', 'LK', 'PK') & ~kg_(30, 31, 5)); put('saffron', is_('IN') & (lat < 32))
put('altiplano', is_('PE', 'BO', 'CL', 'AR', 'EC', 'CO') & (kg_(5, 7, 16, 17, 30, 10, 11, 13) & (lat > -36) & (lon < -63) & ((lat > -17) | (lon > -71.2)) )); put('altiplano', is_('CN', 'IN', 'NP', 'BT', 'PK') & (lat < 39) & (lat > 26) & (lon < 103) & kg_(5, 7, 27, 29, 30)); put('altiplano', is_('ET', 'LS') & kg_(10, 13, 16))
for name in ranges:
    if any(k in name for k in ('Alps', 'Pyrenees', 'Dolomit', 'Caucasus', 'Rocky Mountains', 'Tian Shan', 'Tatra', 'Karakoram', 'Hindu Kush', 'Altai', 'Himalaya', 'Alaska Range')) and 'Japan' not in name and 'Australian' not in name:
        put('alpine', (named == ranges[name]) & kg_(10, 11, 18, 19, 20, 30, 31, 14, 17, 7, 9) )
put('alpine', is_('CH', 'LI', 'AD')); put('alpine', is_('AT') & (lon < 15.2))
put('polar', kg_(30, 31) & (np.abs(lat) > 63.5) & ~is_('NO', 'IS', 'SE', 'FI')); put('polar', is_('GL', 'AQ', 'SJ')); put('polar', (land > 0) & (np.abs(lat) > 74)); put('polar', land * (lat < -60) > 0)
small = {i + 1 for i, c in enumerate(info) if c['sub'] in ('Caribbean', 'Melanesia', 'Micronesia', 'Polynesia') and c['iso'] not in ('CU', 'DO', 'HT', 'PG')} | {i + 1 for i, c in enumerate(info) if c['iso'] in ('MV', 'SC', 'MU', 'KM', 'CV', 'CU', 'BS', 'RE', 'YT', 'IO', 'CX', 'CC')}
put('lagoon', np.isin(land, list(small)) & (np.abs(lat) < 30)); put('lagoon', is_('US') & (lon < -150) & (lat < 25)); put('lagoon', is_('US') & (lat < 26.4) & (lon > -82)); put('lagoon', is_('MX') & (lat > 20) & (lon > -88)); put('lagoon', is_('ID') & (lat < -7.8) & (lon > 114.4) & (lon < 120))
# At sea the nearest shore's poster holds; far out in the tropics it is the lagoon's, by the ice the poles'.
far = np.zeros((H, W), bool); step = 0
while (mood == 255).any() and step < 90:
    free = mood == 255
    for axis, by in ((1, 1), (1, -1), (0, 1), (0, -1)):
        near = np.roll(mood, by, axis); take = free & (mood == 255) & (near != 255); mood[take] = near[take]
    step += 1
mood[mood == 255] = M['atlantic']
open_sea = burn(seas, np.uint16) > 0
mood = np.where((land == 0) & (np.abs(lat) > 68), M['polar'], mood).astype(np.uint8)

# --- how each country builds
OVER = {'mediterranean': 'ES PT IT GR HR MT CY AL ME SM VA MC AD FR TR GI', 'brick': 'GB IE NL BE LU DE CH AT LI DK IM JE GG CZ SI', 'timber': 'NO SE FI IS FO GL AX SJ', 'suburb': 'US CA AU NZ PR GU', 'medina': 'MA DZ TN LY EG SA YE OM AE QA KW BH IQ SY JO LB IL PS IR AF MR EH SD TM UZ TJ', 'bazaar': 'IN PK BD NP LK MV BT', 'stilt': 'TH VN KH LA MM MY ID PH BN TL PG SG', 'tong': 'CN TW HK MO KR KP MN', 'machiya': 'JP', 'block': 'RU UA BY PL RO BG RS SK HU LT LV EE MD GE AM AZ KZ KG BA MK XK'}
by = {c: s for s, l in OVER.items() for c in l.split()}
for c in info:
    c['style'] = STYLES.index(by.get(c['iso'], 'tin' if c['continent'] == 'Africa' else 'latin' if c['continent'] in ('South America', 'North America') else 'stilt' if c['continent'] == 'Oceania' else 'mediterranean'))

Image.fromarray(np.dstack([land, mood, np.where(land > 0, kg, 0)]).astype(np.uint8)).save(f'{OUT}/atlas.png', optimize=True)
Image.fromarray(np.dstack([(named >> 8).astype(np.uint8), (named & 255).astype(np.uint8), np.zeros_like(land)])).save(f'{OUT}/regions.png', optimize=True)
json.dump(dict(moods=MOODS, styles=STYLES, countries=[[c['name'], c['iso'], c['style'], c['lat'], c['lon'], c['rank']] for c in info], regions=regions), open(f'{OUT}/atlas.json', 'w'), separators=(',', ':'), ensure_ascii=False)
rows = []
for line in open(os.path.join(SRC, 'cities15000.txt'), encoding='utf8'):
    t = line.rstrip('\n').split('\t')
    if t[7] in ('PPLX', 'PPLQ', 'PPLH', 'PPLW'): continue
    rows.append((int(t[14]), t[1], float(t[4]), float(t[5]), t[8], t[7] == 'PPLC'))
# Small places people dream of, whatever their size; the last few are too small for the list.
DREAMT = {'IT': 'Positano|Amalfi|Ravello|Portofino|Riomaggiore|Vernazza|Bellagio|San Gimignano|Alberobello|Burano', 'CH': 'Zermatt|Lauterbrunnen|Grindelwald|Gruyères', 'FR': 'Chamonix-Mont-Blanc|Gordes|Èze|Étretat|Riquewihr|Honfleur|Collioure', 'DE': 'Rothenburg ob der Tauber|Cochem', 'GB': 'Portree|Tobermory|St Ives|Whitby', 'IE': 'Dingle|Cobh', 'NL': 'Giethoorn', 'NO': 'Reine|Svolvær', 'IS': 'Seyðisfjörður', 'ME': 'Kotor|Perast', 'SI': 'Bled|Piran', 'CZ': 'Český Krumlov', 'ES': 'Valldemossa|Sóller|Deià|Cadaqués|Albarracín|Frigiliana', 'PT': 'Óbidos|Nazaré', 'GR': 'Mykonos', 'HR': 'Rovinj|Hvar|Korčula', 'TR': 'Göreme|Kaş|Ölüdeniz', 'NP': 'Namche Bazaar', 'CA': 'Banff|Jasper|Lunenburg|Tofino|Tadoussac', 'US': 'Carmel-by-the-Sea|Moab|Telluride|Bar Harbor|Mendocino', 'AR': 'El Chaltén', 'CL': 'San Pedro de Atacama|Hanga Roa', 'NZ': 'Akaroa|Wanaka|Queenstown', 'PF': 'Vaitape', 'GL': 'Ilulissat|Tasiilaq', 'PE': 'Ollantaytambo', 'JP': 'Hakone'}
dreamt = {(n, c) for c, l in DREAMT.items() for n in l.split('|')} - {(r[1], r[4]) for r in rows}
found = {}
for line in open(os.path.join(SRC, 'cities500.txt'), encoding='utf8'):
    t = line.rstrip('\n').split('\t')
    if (t[1], t[8]) in dreamt and int(t[14]) > found.get((t[1], t[8]), (0,))[0]: found[t[1], t[8]] = (int(t[14]), t[1], float(t[4]), float(t[5]), t[8], False)
rows += list(found.values()) + [(800, n, a, o, c, False) for n, a, o, c in (('Hallstatt', 47.562, 13.649, 'AT'), ('Flåm', 60.863, 7.114, 'NO'), ('Geiranger', 62.101, 7.205, 'NO'), ('Manarola', 44.107, 9.729, 'IT'), ('Húsavík', 66.044, -17.338, 'IS'), ('Vík', 63.419, -19.006, 'IS'), ('Shirakawa-gō', 36.257, 136.906, 'JP'), ('Lindos', 36.092, 28.087, 'GR'))]
rows.sort(key=lambda r: -r[0])
open(f'{OUT}/places.tsv', 'w').write('\n'.join(f'{n}\t{a:.3f}\t{o:.3f}\t{max(p // 1000, 1)}\t{c}{"*" if cap else ""}' for p, n, a, o, c, cap in rows))
lines = []
for f in load('ne_10m_admin_0_boundary_lines_land.geojson'):
    g = f['geometry']
    for l in ([] if g is None else [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
        kept = [l[0]]
        for p in l[1:-1]:
            if abs(p[0] - kept[-1][0]) + abs(p[1] - kept[-1][1]) > .03: kept.append(p)
        kept.append(l[-1]); q = [(round(p[0] * 100), round(p[1] * 100)) for p in kept]
        lines.append([v for i, p in enumerate(q) for v in (p if i == 0 else (p[0] - q[i - 1][0], p[1] - q[i - 1][1]))])
json.dump(lines, open(f'{OUT}/borders.json', 'w'), separators=(',', ':'))
print(len(info), 'countries', len(regions), 'regions', len(rows), 'places', len(lines), 'lines')
if len(sys.argv) > 2:
    P = np.array([[240,170,90],[130,190,150],[210,200,80],[90,120,220],[60,140,150],[40,90,60],[230,240,250],[220,200,140],[250,200,100],[230,90,50],[200,170,50],[10,120,50],[70,230,220],[200,60,120],[100,200,140],[250,140,30],[150,90,160],[180,80,30]], np.uint8)
    v = P[mood]; v[land == 0] = v[land == 0] // 2; Image.fromarray(v[::2, ::2]).save(sys.argv[2])
