#!/usr/bin/env python3
"""Turns public map data into the two real places in the game.

  python3 tools/bake/places.py lake   -> public/data/norman.json   (Lake Norman, NC, true size)
  python3 tools/bake/places.py ocean  -> public/data/socal.json    (Dana Point to Catalina and San Clemente Island)

Sources, all fetched beforehand into $GEO (default /tmp/geo):
  Overture Maps, December 2026 (shorelines, buildings, piers, land use; includes OpenStreetMap, ODbL)
  NOAA National Bathymetric Source / BlueTopo (seafloor)
  USGS 3DEP through the AWS terrain tiles, and the 2011 California topobathy lidar (land)

Game axes: x runs WEST, z runs NORTH, y is up, all in metres. That keeps the sun in the south at -z.
Lake Norman is true size. At sea, Dana Point Harbor, Avalon and Pyramid Cove are true size too, and the open water
between them is drawn in: `warp` maps a game position to its real one, and every depth is the real depth there.
"""
import base64, json, math, os, sys, zlib
import numpy as np, pyarrow.parquet as pq, rasterio.features, shapely
from rasterio.transform import from_origin
from rasterio.warp import transform
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter, map_coordinates, median_filter
from shapely.ops import nearest_points, unary_union

GEO = os.environ.get('GEO', '/tmp/geo')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'data')
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t


# ---------------------------------------------------------------- packing
def pack(blobs):
    return base64.b64encode(zlib.compress(b''.join(blobs), 9)).decode()


def delta(a):
    """predict each sample from its left, upper and upper-left neighbours, then split the zigzag codes into two byte planes"""
    a = a.astype(np.int32); p = np.pad(a, ((1, 0), (1, 0)))
    r = p[1:, 1:] - p[1:, :-1] - p[:-1, 1:] + p[:-1, :-1]
    z = np.where(r >= 0, r * 2, -r * 2 - 1).astype(np.uint16)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


Q = 40  # heights are stored as signed square roots: centimetres at the waterline, a metre or two in the deep
enc = lambda h: np.round(np.sign(h) * np.sqrt(np.abs(h)) * Q).astype(np.int32)


# ---------------------------------------------------------------- reading
def rows(r, t):
    for x in pq.read_table(f'{GEO}/{r}_{t}.parquet').to_pylist():
        x['g'] = shapely.from_wkb(x['geometry']); x['n'] = (x.get('names') or {}).get('primary'); yield x


def proj(g, crs):
    return shapely.transform(g, lambda c: np.stack(transform('EPSG:4326', crs, c[:, 0], c[:, 1]), 1))


class Raster:
    """a UTM raster with north up, sampled by easting and northing"""
    def __init__(s, a, x0, y1, r): s.a, s.x0, s.y1, s.r = a, x0, y1, r
    def __call__(s, e, n, order=1):
        return map_coordinates(s.a, [(s.y1 - n) / s.r - .5, (e - s.x0) / s.r - .5], order=order, mode='nearest', output=np.float32)


def terrarium(name, crs, box, r):
    d = np.load(f'{GEO}/{name}.npz'); a = d['a'].astype(np.float32); z = int(d['z']); a[a < -4500] = 0
    x0, y0, x1, y1 = box; W, H = round((x1 - x0) / r), round((y1 - y0) / r)
    e, n = np.meshgrid(x0 + (np.arange(W) + .5) * r, y1 - (np.arange(H) + .5) * r)
    lo, la = transform(crs, 'EPSG:4326', e.ravel(), n.ravel()); lo, la = np.array(lo), np.radians(la)
    X = ((lo + 180) / 360 * 2 ** z - d['x0']) * 256 - .5; Y = ((1 - np.arcsinh(np.tan(la)) / math.pi) / 2 * 2 ** z - d['y0']) * 256 - .5
    return Raster(map_coordinates(a, [Y, X], order=1, mode='nearest').reshape(H, W), x0, y1, r)


def burn(geoms, box, r, touched=False):
    x0, y0, x1, y1 = box; W, H = round((x1 - x0) / r), round((y1 - y0) / r); geoms = [g for g in geoms if not g.is_empty]
    if not geoms: return np.zeros((H, W), bool)
    return rasterio.features.rasterize([(g, 1) for g in geoms], (H, W), transform=from_origin(x0, y1, r, r), all_touched=touched).astype(bool)


def signed(water, r):
    """distance to the shoreline in metres, positive in the water"""
    return (edt(water) - edt(~water)).astype(np.float32) * r


# ---------------------------------------------------------------- buildings
def wings(g):
    """split a footprint into up to three straight wings: [cx, cy, width, depth, angle]"""
    m = g.minimum_rotated_rectangle
    if m.geom_type != 'Polygon': return []
    c = np.array(m.exterior.coords)[:4]; e = c[1] - c[0]; f = c[2] - c[1]
    if np.hypot(*f) > np.hypot(*e): e = f
    a = math.atan2(e[1], e[0]); o = np.array([g.centroid.x, g.centroid.y]); ca, sa = math.cos(a), math.sin(a)
    P = shapely.transform(g, lambda q: np.stack([(q[:, 0] - o[0]) * ca + (q[:, 1] - o[1]) * sa, -(q[:, 0] - o[0]) * sa + (q[:, 1] - o[1]) * ca], 1))
    x0, y0, x1, y1 = P.bounds
    if P.area / max(1e-6, (x1 - x0) * (y1 - y0)) > .86: R = [(x0, y0, x1, y1)]
    else:
        s = max(.75, math.sqrt((x1 - x0) * (y1 - y0) / 1600)); W, H = max(1, round((x1 - x0) / s)), max(1, round((y1 - y0) / s))
        k = rasterio.features.rasterize([(P, 1)], (H, W), transform=rasterio.transform.from_bounds(x0, y0, x1, y1, W, H)); left = k.copy(); R = []
        for _ in range(3): # the largest rectangle inside the footprint that still covers new ground
            best = (0,); h = np.zeros(W, int)
            for j in range(H):
                h = np.where(k[j] > 0, h + 1, 0)
                for i in range(W):
                    if not h[i]: continue
                    m2 = h[i]
                    for q in range(i, W):
                        if not h[q]: break
                        m2 = min(m2, h[q]); gain = left[j - m2 + 1:j + 1, i:q + 1].sum() if m2 * (q - i + 1) > best[0] * .6 else 0
                        v = gain - .15 * (m2 * (q - i + 1) - gain)
                        if v > best[0]: best = (v, i, j - m2 + 1, q + 1, j + 1)
            if best[0] * s * s < 9: break
            _, a0, b0, a1, b1 = best; left[b0:b1, a0:a1] = 0; dx, dy = (x1 - x0) / W, (y1 - y0) / H
            R.append((x0 + a0 * dx, y1 - b1 * dy, x0 + a1 * dx, y1 - b0 * dy))
    out = []
    for p, q, r, t in R:
        X, Y = (p + r) / 2, (q + t) / 2; out.append((o[0] + X * ca - Y * sa, o[1] + X * sa + Y * ca, r - p, t - q, a))
    return out


HOUSE, SHOP, BIG, SHED, FLAT = range(5)  # pitched house, low commercial, large flat-roofed block, small outbuilding, apartments


def kind(b, area):
    c, s = b['class'] or '', b['subtype'] or ''
    if c in ('garage', 'garages', 'shed', 'roof', 'carport', 'shelter', 'hut', 'static_caravan') or area < 45: return SHED
    if s in ('industrial', 'transportation') or c in ('industrial', 'warehouse') or area > 2600: return BIG
    if s in ('commercial', 'medical', 'education', 'civic', 'entertainment') and area > 220: return SHOP
    if c in ('apartments', 'hotel') or area > 760: return FLAT
    return HOUSE


def height(b, k, area, feet):
    h = b['height'] or 0
    if feet and h > 12.5: h /= 3.28084  # this county's records are in feet
    if not h and b['num_floors']: h = b['num_floors'] * 3.1 + 1
    if not h: h = [5.4 + min(3.4, area / 90), 5.5, 10, 3, 9.5][k]
    return min(max(h, 2.6), [11.5, 12, 30, 4.4, 24][k])


def blocks(src, crs, keep, feet, tosea):
    """every building near the water as straight wings in game coordinates"""
    B = [[] for _ in range(7)]; foot = []
    for b in src:
        if b.get('is_underground'): continue
        g = proj(b['g'], crs)
        if g.geom_type != 'Polygon' or not keep(g.centroid.x, g.centroid.y): continue
        A = g.area
        if A < 14: continue
        k = kind(b, A); h = height(b, k, A, feet); foot.append((g, k))
        for i, (e, n, w, d, a) in enumerate(wings(g)):
            x, z = tosea(e, n)
            for q, v in zip(B, (x, z, w, d, a, h if i == 0 else max(2.7, h * .86), k)): q.append(v)
    return B, foot


# ---------------------------------------------------------------- one place
class Place:
    def __init__(s, name, x0, z0, size, n):
        s.meta = dict(x0=x0, z0=z0, size=size, layers=[], arrays={}); s.blobs = []; s.name = name
    def raw(s, name, arr):
        s.meta['arrays'][name] = [arr.dtype.str[1:], int(arr.size)]; s.blobs.append(arr.tobytes())
    def layer(s, x0, z0, w, d, r, sample):
        W, D = round(w / r) + 1, round(d / r) + 1; x, z = np.meshgrid(x0 + np.arange(W) * r, z0 + np.arange(D) * r); h, c = sample(x, z)
        s.meta['layers'].append(dict(x0=x0, z0=z0, w=W, d=D, r=r)); s.blobs.append(delta(enc(h)))
        c = c[::2, ::2]; s.meta['layers'][-1]['cw'] = c.shape[1]; s.meta['layers'][-1]['cd'] = c.shape[0]; s.blobs.append(c.astype(np.uint8).tobytes()); return h
    def houses(s, B):
        x, z, w, d, a, h, k = [np.array(q, float) for q in B]; x0, z0 = s.meta['x0'], s.meta['z0']
        s.raw('bx', np.round((x - x0) * 6).astype('<u2')); s.raw('bz', np.round((z - z0) * 6).astype('<u2'))
        s.raw('bw', np.clip(np.round(w * 2), 1, 255).astype('u1')); s.raw('bd', np.clip(np.round(d * 2), 1, 255).astype('u1'))
        s.raw('ba', np.round(np.mod(a, math.pi) / math.pi * 255).astype('u1')); s.raw('bh', np.round(h * 5).astype('u1')); s.raw('bk', k.astype('u1'))
    def lines(s, name, L):
        """a list of short records, one decimal of a metre is plenty"""
        s.meta[name] = [[round(float(v), 1) if not isinstance(v, str) else v for v in q] for q in L]
    def save(s):
        s.meta['bin'] = pack(s.blobs); p = os.path.join(OUT, s.name + '.json')
        with open(p, 'w') as f: json.dump(s.meta, f, separators=(',', ':'))
        print(s.name, round(os.path.getsize(p) / 1e6, 2), 'MB', {k: len(v) for k, v in s.meta.items() if isinstance(v, list)}, len(s.blobs))


# land cover codes used by the ground shader, the trees and the shore dressing
WOOD, YARD, LAWN, PAVE, SAND, ROCK, SCRUB = range(7)


def slips(lines, wet, box, r, gap=5.2, boat=(7, 12), seed=3, skip=.16):
    """boats side by side along both sides of every long marina dock, wherever there is water for them"""
    R = np.random.default_rng(seed); out, fingers = [], []; x0, _, _, y1 = box; used = []
    tree = shapely.STRtree(lines)
    for i, l in enumerate(lines):
        if l.length < 26: continue
        for t in np.arange(gap * .8, l.length - 2, gap):
            p, q = l.interpolate(t), l.interpolate(t + .5); a = math.atan2(q.y - p.y, q.x - p.x)
            for sd in (1, -1):
                L = R.uniform(*boat); nx, ny = -math.sin(a) * sd, math.cos(a) * sd; cx, cy = p.x + nx * (L / 2 + 1.7), p.y + ny * (L / 2 + 1.7)
                ok = True
                for f in (0, .5, 1):
                    j, k = int((y1 - (p.y + ny * (1.9 + L * f * 1.1))) / r), int((p.x + nx * (1.9 + L * f * 1.1) - x0) / r)
                    if not (0 <= j < wet.shape[0] and 0 <= k < wet.shape[1]) or not wet[j, k]: ok = False
                if not ok: continue
                P = shapely.Point(cx, cy).buffer(L * .42)
                if any(k != i and lines[k].distance(P) < .9 for k in tree.query(P.buffer(1))) or any(abs(u - cx) < 9 and math.hypot(u - cx, v - cy) < gap * .86 for u, v in used[-90:]): continue
                used.append((cx, cy)); f = .5
                if int(t / gap) % 2 == 0: b = t + gap / 2; m = l.interpolate(b); fingers.append(shapely.LineString([(m.x, m.y), (m.x + nx * L * .85, m.y + ny * L * .85)]))
                if R.random() < skip: continue
                out.append((cx, cy, math.atan2(ny, nx) + (math.pi if R.random() < .4 else 0), L, 1 if R.random() < .52 else 0))
    return out, fingers


def lake():
    crs = 'EPSG:26917'; lo, la = -80.9335, 35.4655; (ce,), (cn,) = transform('EPSG:4326', crs, [lo], [la]); S = 8192; r = 4
    box = (ce - S / 2 - 200, cn - S / 2 - 200, ce + S / 2 + 200, cn + S / 2 + 200); X0 = Z0 = -S / 2
    w = [x for x in rows('lkn', 'water')]; norman = proj(next(x['g'] for x in w if x['n'] == 'Lake Norman'), crs)
    catawba = unary_union([proj(x['g'], crs) for x in w if x['n'] == 'Catawba River' and x['g'].geom_type == 'LineString']); creeks = unary_union([proj(x['g'], crs) for x in w if x['class'] == 'stream' and x['g'].geom_type == 'LineString'])
    wet = burn([norman], box, r); sd = signed(wet, r); sd = gaussian_filter(sd, 1.1)
    line = lambda g: edt(~burn([g.buffer(3)], box, r, True)).astype(np.float32) * r
    river, creek = line(catawba), line(creeks)
    Y = np.linspace(1, 0, wet.shape[0])[:, None]  # 1 at the north edge, 0 at the dam
    deep = lerp(33.8, 21, np.clip(Y * 1.15, 0, 1))  # the old riverbed: about 110 ft at Cowans Ford Dam, shallower upstream
    rng = np.random.default_rng(5); n1 = gaussian_filter(rng.normal(size=wet.shape), 26); n1 /= n1.std(); n2 = gaussian_filter(rng.normal(size=wet.shape), 8); n2 /= n2.std()
    valley = 8.5 + 1.8 * n1 + (deep - 8.5) * np.exp(-(river / 330) ** 1.6) + 5.5 * np.exp(-(creek / 55) ** 2)
    D = valley * (1 - np.exp(-np.maximum(sd, 0) / (26 + valley * 2.3))) + n2 * .5 * smooth(6, 40, sd)
    shoals = unary_union([proj(x['g'], crs) for x in rows('lkn', 'land') if x['class'] in ('beach', 'sand') and x['g'].geom_type == 'Polygon'])
    q = line(shoals); D = np.where(sd > 0, lerp(np.minimum(D, 1.0 + q * .05), D, smooth(20, 90, q)), D)
    D = np.maximum(D, np.minimum(sd * .1, .6))
    dem = terrarium('lknt', crs, box, r); land = dem.a - 231.65; t = -sd
    prof = 1.0 * (1 - np.exp(-np.maximum(t, 0) / 2.4)) + t * .035
    L = np.maximum(lerp(prof, np.maximum(land, prof * .8), smooth(4, 34, t)), .02 + np.minimum(t, 30) * .035)
    H = Raster(np.where(sd > 0, -D - .02, L).astype(np.float32), box[0], box[3], r); wetR = Raster(sd, box[0], box[3], r)
    # land cover
    C = np.zeros(wet.shape, np.uint8)
    lu = [(x['class'], proj(x['g'], crs)) for x in rows('lkn', 'land_use') if x['g'].geom_type != 'Point']; ld = [(x['class'], proj(x['g'], crs)) for x in rows('lkn', 'land') if 'Polygon' in x['g'].geom_type]
    inf = [(x['class'], x['n'], proj(x['g'], crs), x) for x in rows('lkn', 'infrastructure')]
    tosea = lambda e, n: (-(e - ce), n - cn)
    keep = lambda e, n: abs(e - ce) < S / 2 - 60 and abs(n - cn) < S / 2 - 60 and -480 < wetR(np.array([e]), np.array([n]))[0]
    B, foot = blocks(rows('lkn', 'building'), crs, keep, True, tosea)
    C[burn([g.buffer(17) for g, k in foot], box, r)] = YARD
    C[burn([g for c, g in lu if c in ('golf_course', 'fairway', 'green', 'tee', 'rough', 'grass', 'pitch', 'park')], box, r) & ~burn([g for c, g in ld if c in ('wood', 'forest')], box, r)] = LAWN
    C[burn([g for c, g in lu if c in ('park',)], box, r)] = WOOD; C[burn([g for c, g in lu if c in ('industrial',)], box, r)] = LAWN
    roads = [(x['class'], proj(x['g'], crs)) for x in rows('lkn', 'segment') if x['class'] in ('motorway', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk', 'service')]
    C[burn([g.buffer({'residential': 4, 'service': 2.6}.get(c, 6)) for c, g in roads] + [g for c, _, g, _ in inf if c in ('parking', 'substation')] + [g.buffer(2) for g, k in foot if k in (SHOP, BIG)], box, r)] = PAVE
    C[burn([g.buffer(5) for c, g in ld if c in ('beach', 'sand')], box, r)] = SAND
    dam = [g for c, _, g, _ in inf if c == 'dam']; big = max((g for g in dam if g.geom_type == 'LineString'), key=lambda g: g.length)
    C[burn([g.buffer(26) for g in dam if g.distance(big) < 900], box, r)] = ROCK
    near = lambda e, n: abs(e - ce) < S / 2 - 40 and abs(n - cn) < S / 2 - 40
    # piers: the mapped ones, then a private dock for each waterfront house, as nearly every one here has
    piers = [g for c, _, g, _ in inf if c == 'pier' and g.geom_type == 'LineString' and near(g.centroid.x, g.centroid.y)]; decks = [g for c, _, g, _ in inf if c == 'pier' and g.geom_type == 'Polygon' and near(g.centroid.x, g.centroid.y)]
    boats, fingers = slips(piers, wet, box, r, 4.6, (6, 9.5), skip=.2)
    shore = norman.boundary; shapely.prepare(shore); docks = []; busy = [p.buffer(12) for p in piers + decks]; tree = shapely.STRtree(busy); spots = []
    for g, k in foot:
        if k != HOUSE: continue
        c = g.centroid; d = shore.distance(c)
        if d > 72: continue
        _, p = nearest_points(c, shore); ux, uy = (p.x - c.x) / d, (p.y - c.y) / d; f = lambda s: float(wetR(np.array([p.x + ux * s]), np.array([p.y + uy * s]))[0])
        if f(14) < 6.5 or len(tree.query(p, 'within')): continue
        ln = 13
        while ln < 30 and float(H(np.array([p.x + ux * ln]), np.array([p.y + uy * ln]))[0]) > -1.7: ln += 1.5
        if f(ln + 16) < 9 or any(abs(a - p.x) < 24 and abs(b - p.y) < 24 and math.hypot(a - p.x, b - p.y) < 23 for a, b in spots): continue
        spots.append((p.x, p.y)); x, z = tosea(p.x - ux * 1.5, p.y - uy * 1.5); docks.append((x, z, math.atan2(-ux, uy), ln + 1.5))
    P = Place('norman', X0, Z0, S, 1280)
    def sample(x, z): e, n = ce - x, cn + z; return H(e, n), C[np.clip(((box[3] - n) / r).astype(int), 0, C.shape[0] - 1), np.clip(((e - box[0]) / r).astype(int), 0, C.shape[1] - 1)]
    P.layer(X0, Z0, S, S, 6.4, sample); P.houses(B)
    ln = lambda gs: [[c for p in g.simplify(.4).coords for c in tosea(*p[:2])] for g in gs]
    P.lines('piers', ln([p for p in piers if p.length > 3])); P.lines('fingers', ln(fingers)); P.lines('docks', docks)
    P.lines('decks', [[c for p in g.simplify(.4).exterior.coords for c in tosea(*p[:2])] for g in decks])
    P.lines('boats', [[*tosea(e, n), math.degrees(math.atan2(-math.cos(a), math.sin(a))) % 360, L, t] for e, n, a, L, t in boats])
    P.lines('dam', ln([g for g in dam if g.geom_type == 'LineString' and g.distance(big) < 900]))
    ll = lambda lon, lat: [round(v) for v in tosea(*[q[0] for q in transform('EPSG:4326', crs, [lon], [lat])])]
    P.meta['at'] = {k: ll(*v) for k, v in dict(dam=(-80.9586, 35.4349), mcguire=(-80.9485, 35.4327), playground=(-80.9635, 35.4943), mojo=(-80.959, 35.4894), ramsey=(-80.902, 35.4641), jetton=(-80.9015, 35.4685), beatty=(-80.956, 35.4835), blythe=(-80.905, 35.436), peninsula=(-80.915, 35.4665)).items()}
    P.meta['origin'] = [lo, la]; P.save(); print(P.meta['at'], 'docks', len(docks), 'wings', len(B[0]), 'boats', len(boats))
    return P


# ---------------------------------------------------------------- the ocean
UTM = 'EPSG:26911'
SITES = [  # real easting, northing; radius that is true size; radius where the blend to the drawn-in sea ends
    ((435400, 3702200), 1350, 2300), ((376900, 3690400), 850, 1550), ((372500, 3632200), 1300, 2050)]
SHRINK = 14
# The shelf off Dana Point is 40 ft deep for the better part of a mile. True size stops soon after the breakwater there, so the
# crossing doesn't spend its first third on it: metres south of HINGE count SQUEEZE times over.
HINGE, SQUEEZE = [280, 0, 0], [10, 0, 0]
WORLD = [((e - 435400) / SHRINK, (n - 3702200) / SHRINK) for (e, n), _, _ in SITES]


def reach(dx, dy, hinge, squeeze): return np.hypot(dx, dy + np.minimum(0, dy + hinge) * squeeze)


def warp(x, z):
    """game position to real easting and northing, and the local scale (1 where true size)"""
    X, Y = -np.asarray(x, float), np.asarray(z, float); e, n = 435400 + X * SHRINK, 3702200 + Y * SHRINK; far = np.ones_like(X)
    E, N = e.copy(), n.copy()
    for ((a, b), r0, r1), (u, v), h, q in zip(SITES, WORLD, HINGE, SQUEEZE):
        f = 1 - smooth(r0, r1, reach(X - u, Y - v, h, q)); E += f * (a + X - u - e); N += f * (b + Y - v - n); far = far * (1 - f)
    return E, N, far


def unwarp(e, n):
    X, Y = (e - 435400) / SHRINK, (n - 3702200) / SHRINK
    for ((a, b), r0, _), (u, v), h, q in zip(SITES, WORLD, HINGE, SQUEEZE):
        if reach(e - a, n - b, h, q) < r0: return -(u + e - a), v + n - b
    x, z = -X, Y
    for _ in range(80):
        E, N, _ = warp(x, z); h = 1.; Ex, Nx, _ = warp(x + h, z); Ez, Nz, _ = warp(x, z + h); J = np.array([[Ex - E, Ez - E], [Nx - N, Nz - N]], float); d = np.linalg.solve(J, [e - E, n - N]); k = min(1, 60 / max(1e-6, np.hypot(*d))); x += d[0] * k; z += d[1] * k
        if np.hypot(e - E, n - N) < 1: break
    return float(x), float(z)


def ocean():
    base = np.load(f'{GEO}/b_base.npz'); a = base['a'].astype(np.float32); hole = np.isnan(a); bx0, by1, br = float(base['x0']), float(base['y1']), float(base['res'])
    m = median_filter(np.nan_to_num(a, nan=0), 5); a = np.where(np.abs(np.nan_to_num(a) - m) > 25, m, a); H, W = a.shape; bb = (bx0, by1 - H * br, bx0 + W * br, by1)
    land = terrarium('socal', UTM, bb, br).a; g = np.where(np.isnan(a) & (land > .5), np.maximum(land, 4), np.where(np.isnan(a), -3, np.minimum(a, -.5)))
    base = Raster(g, bx0, by1, br); soft = Raster(gaussian_filter(g, 1.6), bx0, by1, br); hills = Raster(gaussian_filter(np.maximum(g, 0), 7), bx0, by1, br)
    P = Place('socal', -1696, -6692, 8192, 512); patches = []; allB = [[] for _ in range(7)]; piers = []; fingers = []; decks = []; boats = []; trees = []
    for reg, (e0, n0), R, dem, bn, rr, flat in [('dana', (435400, 3702200), 2500, 'danadem', 'b_dana', 3, 4.2), ('ava', (376900, 3690400), 1700, 'avalon', 'b_ava', 3, 6), ("sci", (372500, 3632200), 2150, 'sci', 'b_sci', 4, 6)]:
        box = (e0 - R, n0 - R, e0 + R, n0 + R); sea = np.load(f'{GEO}/{bn}.npz'); sa = sea['a'].astype(np.float32); sb = Raster(sa, float(sea['x0']), float(sea['y1']), float(sea['res'])); N = round(2 * R / rr)
        E, No = np.meshgrid(e0 - R + (np.arange(N) + .5) * rr, n0 + R - (np.arange(N) + .5) * rr); ho = np.isnan(sa); fl = sa.copy()
        if ho.any(): i = edt(ho, return_distances=False, return_indices=True); fl = sa[tuple(i)]
        dep = -Raster(fl, sb.x0, sb.y1, sb.r)(E, No); known = Raster((~ho).astype(np.float32), sb.x0, sb.y1, sb.r)(E, No) > .6
        if dem == 'danadem':
            d = np.load(f'{GEO}/danadem.npz'); q = d['a'].astype(np.float32); b = d['b']; q[q < -100] = np.nan; ter = Raster(np.nan_to_num(q, nan=0), b[0], b[3], (b[2] - b[0]) / q.shape[1])(E, No); t2 = terrarium('danat', UTM, box, rr).a; inn = (E > b[0] + 9) & (E < b[2] - 9) & (No > b[1] + 9) & (No < b[3] - 9); ter = np.where(inn & (ter > .3), ter, t2)
        else: ter = terrarium(dem, UTM, box, rr).a
        if reg == 'sci': wet = gaussian_filter(1 - Raster(ho.astype(np.float32), sb.x0, sb.y1, sb.r)(E, No) * (ter > .4), 1.5) > .5; inf = []; wall = np.zeros_like(wet)
        else:
            w = [proj(x['g'], UTM) for x in rows(reg, 'water') if x['class'] == 'ocean' or (x['class'] == 'water' and reg == 'dana' and x['g'].distance(shapely.Point(-117.699, 33.4605)) < .012)]
            inf = [(x['class'], x['n'], proj(x['g'], UTM), x) for x in rows(reg, 'infrastructure')]; walls = [q for c, _, q, _ in inf if c in ('breakwater', 'groyne')]; wall = burn(walls, box, rr); wet = burn(w, box, rr) & ~wall
        sd = gaussian_filter(signed(wet, rr), .8); harbor = np.zeros_like(wet)
        if reg == 'dana':  # inside the breakwaters the walls drop straight to about 14 ft
            hb = proj(shapely.Polygon([(-117.7075, 33.4603), (-117.7046, 33.4581), (-117.6946, 33.4557), (-117.6914, 33.4545), (-117.692, 33.4568), (-117.6898, 33.458), (-117.6896, 33.4635), (-117.707, 33.4642)]), UTM); harbor = burn([hb], box, rr)
        D = np.where(known, np.maximum(dep, .3), np.minimum(np.maximum(dep, 1.5), flat)); D = np.where(harbor, np.maximum(D, 3.6), D); D = gaussian_filter(D, 1)
        slope = np.where(harbor | (reg != 'dana'), .42, .11); D = np.maximum(np.minimum(D, np.maximum(sd, 0) * slope + .02), np.minimum(np.maximum(sd, 0) * .07, .9))
        t = -sd; prof = np.where(harbor, 2.1 * (1 - np.exp(-np.maximum(t, 0) / 1.6)), 1.4 * (1 - np.exp(-np.maximum(t, 0) / 5))) + t * .01
        L = np.where(wall, 2.9 * (1 - np.exp(-np.maximum(t, 0) / 1.8)), np.maximum(lerp(prof, np.maximum(ter, prof), smooth(2, 16, t)), .02 + np.minimum(t, 30) * .04))
        Hh = Raster(np.where(sd > 0, -D - .02, L).astype(np.float32), box[0], box[3], rr)
        C = np.full(wet.shape, SCRUB, np.uint8); foot = []
        lx, lz = WORLD[len(patches)]; tosea = lambda e, n, e0=e0, n0=n0, lx=lx, lz=lz: (-(lx + e - e0), lz + n - n0)
        if reg != 'sci':
            sdR = Raster(sd, box[0], box[3], rr); R1 = SITES[len(patches)][1] * 1.12
            keep = lambda e, n: math.hypot(e - e0, n - n0) < R1 and sdR(np.array([e]), np.array([n]))[0] > (-1000 if reg == 'dana' else -900) and sdR(np.array([e]), np.array([n]))[0] < 6
            B, foot = blocks(rows(reg, 'building'), UTM, keep, False, tosea)
            for q, v in zip(allB, B): q.extend(v)
            C[burn([q.buffer(13) for q, k in foot], box, rr)] = YARD
            lu = [(x['class'], proj(x['g'], UTM)) for x in rows(reg, 'land_use') if 'Polygon' in x['g'].geom_type]; ld = [(x['class'], proj(x['g'], UTM), x) for x in rows(reg, 'land')]
            C[burn([q for c, q in lu if c in ('park', 'grass', 'pitch', 'fairway', 'green', 'golf_course', 'garden')], box, rr)] = LAWN; C[burn([q for c, q, _ in ld if c in ('scrub', 'heath') and 'Polygon' in q.geom_type], box, rr)] = SCRUB
            road = [(x['class'], proj(x['g'], UTM)) for x in rows(reg, 'segment') if x['class'] in ('motorway', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk', 'service')]
            C[burn([q.buffer({'residential': 4, 'service': 2.6}.get(c, 7)) for c, q in road] + [q for c, _, q, _ in inf if c == 'parking'] + [q.buffer(2) for q, k in foot if k in (SHOP, BIG)], box, rr)] = PAVE
            C[burn([q.buffer(3) for c, q, _ in ld if c in ('beach', 'sand') and 'Polygon' in q.geom_type], box, rr)] = SAND; C[wall] = ROCK
            pr = [q for c, _, q, _ in inf if c == 'pier' and q.geom_type == 'LineString' and math.hypot(q.centroid.x - e0, q.centroid.y - n0) < R1]; pl = [q for c, _, q, _ in inf if c == 'pier' and q.geom_type == 'Polygon' and math.hypot(q.centroid.x - e0, q.centroid.y - n0) < R1]
            flatten = lambda q: [c for p in q.simplify(.4).coords for c in tosea(*p[:2])]
            piers += [flatten(q) for q in pr if q.length > 3]; decks += [flatten(q.exterior) for q in pl]
            if reg == 'dana':
                bo, fi = slips(pr, wet, box, rr, 5.0, (8, 13.5)); fingers += [flatten(q) for q in fi]
            else:  # Avalon's mooring field: rows of boats lying to the same breeze
                bo = []; rg = np.random.default_rng(8); bay = proj(shapely.Polygon([(-118.3265, 33.3485), (-118.3248, 33.3484), (-118.3222, 33.3453), (-118.3236, 33.3447), (-118.3262, 33.3452), (-118.3272, 33.3468)]), UTM); x0, y0, x1, y1 = bay.bounds; c, s_ = math.cos(.62), math.sin(.62)
                for i in range(-14, 15):
                    for j in range(-14, 15):
                        u, v = i * 19 + rg.uniform(-2, 2), j * 27 + rg.uniform(-2, 2); e, n = bay.centroid.x + u * c - v * s_, bay.centroid.y + u * s_ + v * c
                        if bay.contains(shapely.Point(e, n)) and sdR(np.array([e]), np.array([n]))[0] > 12 and all(q.distance(shapely.Point(e, n)) > 16 for q in pr + pl) and rg.random() < .74: bo.append((e, n, .62 + math.pi / 2 + rg.normal() * .07, rg.uniform(8, 14), 1 if rg.random() < .6 else 0))
            boats += [[*tosea(e, n), math.degrees(math.atan2(-math.cos(a), math.sin(a))) % 360, L_, t_] for e, n, a, L_, t_ in bo]
            trees += [list(tosea(q.x, q.y)) for c, q, _ in ld if c == 'tree' and math.hypot(q.x - e0, q.y - n0) < R1]
        patches.append((box, rr, Hh, C, R)); print(reg, 'wet', wet.mean().round(3), 'houses', len(foot), 'boats', len(boats))
    def sample(x, z):
        E, N, far = warp(x, z); big = far > .02; h = np.where(big, soft(E, N), base(E, N)); up = np.minimum(np.maximum(hills(E, N), 8), np.maximum(h, 0) * 1.5); h = np.where(big & (h > 0), lerp(h, up, smooth(.02, .4, far)), h); c = np.full(h.shape, SCRUB, np.uint8)
        for (e0, _, _, n1), rr, Hh, C, R in patches:
            cx, cy = e0 + R, n1 - R; k = 1 - smooth(R - 420, R - 60, np.maximum(np.abs(E - cx), np.abs(N - cy))); v = Hh(E, N); h = np.where(k > 0, lerp(h, v, k), h); i, j = ((n1 - N) / rr).astype(int), ((E - e0) / rr).astype(int); o = (k > .5); c[o] = C[np.clip(i[o], 0, C.shape[0] - 1), np.clip(j[o], 0, C.shape[1] - 1)]
        return np.where(h > 0, h * lerp(1, .42, far), h), c   # drawn-in hills are lowered so their slopes stay believable
    S = P.meta; h0 = P.layer(S['x0'], S['z0'], 8192, 8192, 16, sample)
    c = [(-u, v) for u, v in WORLD]; P.layer(-1500, -1000, 2700, 2100, 3, sample); P.layer(round(c[1][0]) - 850, round(c[1][1]) - 850, 1700, 1700, 3.4, sample); P.layer(round(c[2][0]) - 1200, round(c[2][1]) - 1200, 2400, 2400, 5, sample)
    P.houses(allB); P.lines('piers', piers); P.lines('fingers', fingers); P.lines('decks', decks); P.lines('boats', boats); P.lines('trees', trees); P.meta['docks'] = []
    # the chart: real north-up bathymetry, and where each game position falls on it
    e0, n0, cr = 341000, 3617500, 300; CW, CH = 356, 306; e, n = np.meshgrid(e0 + (np.arange(CW) + .5) * cr, n0 + CH * cr - (np.arange(CH) + .5) * cr); P.meta['chart'] = dict(e0=e0, n0=n0, r=cr, w=CW, h=CH); P.blobs.append(delta(enc(soft(e, n))))
    P.meta['sites'] = [[*s[0], round(-w[0], 2), round(w[1], 2), s[1], s[2], h, q] for s, w, h, q in zip(SITES, WORLD, HINGE, SQUEEZE)]; P.meta['shrink'] = SHRINK
    ll = lambda lon, lat: tuple(q[0] for q in transform('EPSG:4326', UTM, [lon], [lat])); marks = {}
    for k, v in dict(lasuen=(407000, 3696500), crespi=(418500, 3664500), emery=(370000, 3655200), catbasin=(371000, 3672000), sanpedro=(361000, 3722000), sdtrough=(437000, 3634000), avalonbank=(386000, 3697000), farnsworth=ll(-118.517, 33.343), slide=(388500, 3680500), escarp=(361000, 3685500), scescarp=(363000, 3650000), thirty=(425000, 3627000), valiant=ll(-118.3262, 33.3512), casino=ll(-118.3256, 33.3489), danahead=ll(-117.7135, 33.4590), doheny=ll(-117.683, 33.4595), jetty=ll(-117.697, 33.4560), sanmateo=(436500, 3694500), pyramidhead=(374700, 3631500), pyramidcove=(371200, 3631700)).items():
        x, z = unwarp(*v); E, N, far = warp(x, z); marks[k] = [round(x), round(z), round(float(sample(np.array([[x]]), np.array([[z]]))[0][0, 0])), round(float(base(np.array([v[0]]), np.array([v[1]]))[0])), round(float(far), 2)]
    P.meta['at'] = {k: v[:2] for k, v in marks.items()}; P.save(); print(marks, 'wings', len(allB[0]))
    np.savez('/tmp/geo/preview.npz', h=h0)
    return P


if __name__ == '__main__': {'lake': lake, 'ocean': ocean}[sys.argv[1]]()
