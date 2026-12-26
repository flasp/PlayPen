"""Drawing kit for the detailed color-by-number pictures. Shapes go on back to front; visible areas, their numbers and
where to print them are worked out here. Areas too small for a finger come already colored."""
import math, random
import numpy as np
import shapely
from scipy.spatial import Voronoi
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, split as shp_split
from shapely import affinity as A

W, H = 1600, 1000
TINY = 10          # smallest half-width of a tappable area, in picture units
PAGE = box(0, 0, W, H)

def smooth(pts, closed=True, n=10):
    P = [np.array(p, float) for p in pts]; out = []; m = len(P)
    for i in range(m if closed else m - 1):
        g = (lambda k: P[k % m]) if closed else (lambda k: P[min(max(k, 0), m - 1)])
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    if not closed: out.append(tuple(P[-1]))
    return out
def blob(*pts): return Polygon(smooth(pts)).buffer(0)
def poly(*pts): return Polygon(pts).buffer(0)
def ell(x, y, a, b=None, rot=0): return A.rotate(A.scale(Point(x, y).buffer(1, 24), a, b or a), rot)
def curve(*pts): return LineString(smooth(pts, False))
def line(*pts): return LineString(pts)
def fuse(*g): return unary_union(list(g))
def mirror(g, x=W / 2): return A.scale(g, -1, 1, origin=(x, 0))
def tube(pts, widths, n=10):  # body along a curve with a changing width: (upper half, lower half, function giving a cut across at t)
    c = np.array(smooth(pts, False, n)); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
    nrm = np.stack([-d[:, 1], d[:, 0]], 1); w = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(widths)), widths)[:, None] / 2
    l, r = c - nrm * w, c + nrm * w; f = lambda a, b: Polygon([*map(tuple, a), *map(tuple, b[::-1])]).buffer(0)
    def across(t, lean=0):
        i = min(len(c) - 1, max(0, int(t * (len(c) - 1)))); j = min(len(c) - 1, max(0, i + int(lean * len(c)))); k = 60 / max(w[i][0], 1) + 1
        return LineString([tuple(c[j] - nrm[j] * w[j] * k), tuple(c[i]), tuple(c[j] + nrm[j] * w[j] * k)])
    return f(l, c), f(c, r), across
def ribbon(pts, w0, w1): a, b, _ = tube(pts, [w0, w1]); return [a, b]
def band(pts, w0, w1): return fuse(*ribbon(pts, w0, w1)).buffer(.3)
def parts(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']
def cut(shape, lines, key=None):
    out = parts(shape)
    for l in lines: out = [q for p in out for q in parts(shp_split(p, LineString(l.coords)))]
    return sorted(out, key={'x': lambda g: g.centroid.x, 'y': lambda g: g.centroid.y}[key]) if key else out
def vcuts(xs): return [line((x, -500), (x, 1500)) for x in xs]
def hcuts(ys): return [line((-500, y), (2100, y)) for y in ys]
def cells(shape, n, seed=1, relax=3):
    rnd = random.Random(seed); x0, y0, x1, y1 = shape.bounds; P = []
    while len(P) < n:
        p = (rnd.uniform(x0, x1), rnd.uniform(y0, y1))
        if shape.contains(Point(p)): P.append(p)
    s = max(x1 - x0, y1 - y0) * 4; far = [(x0 - s, y0), (x1 + s, y0), (x0, y0 - s), (x0, y1 + s)]
    for _ in range(relax + 1):
        v = Voronoi(P + far); C = []
        for i in range(len(P)):
            r = v.regions[v.point_region[i]]
            C.append(Polygon([v.vertices[k] for k in r]).buffer(0).intersection(shape) if -1 not in r else Polygon())
        P = [(c.centroid.x, c.centroid.y) if not c.is_empty else p for c, p in zip(C, P)]
    return [q for c in C for q in parts(c)]
def maths(n, top, minus):  # endless little sums that make n: 3+2, and with minus also 7−2 (never above top)
    plus = [f'{a}+{n - a}' for a in range(1, n)]; less = [f'{n + b}\u2212{b}' for b in range(1, 6) if n + b <= top] if minus else []
    rnd = random.Random(n); L = [L for L in (plus, less) if L] or [['1+0', '0+1']]; [rnd.shuffle(l) for l in L]; i = n
    while True: l = L[i % len(L)]; yield l[i // len(L) % len(l)]; i += 1
def fit(q, chars):  # biggest text of that many characters inside an area, up to 46: (x, y, size)
    m = shapely.maximum_inscribed_circle(q, tolerance=1).coords[0]; x0, y0, x1, y1 = q.bounds; best = (0, 0, 0); w, h = .29 * chars + .08, .42
    for x, y in sorted([m, *((x, y) for x in np.linspace(x0, x1, 26)[1:-1] for y in np.linspace(y0, y1, 26)[1:-1])], key=lambda c: math.dist(c, m)):
        while best[2] < 46 and q.contains(box(x - w * (best[2] + 1), y - h * (best[2] + 1), x + w * (best[2] + 1), y + h * (best[2] + 1))): best = (x, y, best[2] + 1)
    return best
def place(g, x, y, rot=0, s=1, flip=1): return A.translate(A.rotate(A.scale(g, s * flip, s, origin=(0, 0)), rot, origin=(0, 0)), x, y)

class Pic:  # maths: (highest number, with minus) prints little sums in place of the numbers
    def __init__(s, name, maths=None, **colors): s.name, s.maths, s.colors, s.items = name, maths, colors, []; s.key = {k: i + 1 for i, k in enumerate(colors)}
    def add(s, g, color, lw=2.6):
        for p in parts(g): s.items.append(('area', p, color, lw))
    def many(s, gs, colors, lw=2.6):
        for i, g in enumerate(gs): s.add(g, colors[i % len(colors)], lw)
    def ink(s, g, lw=3): s.items.append(('line', g, None, lw))
    def fixed(s, g, color): s.items.append(('fixed', g, color, 2.4))
    def black(s, g): s.fixed(g, '#15151a')
    def white(s, g): s.fixed(g, '#ffffff')

    # ---- ready-made things
    def rays(s, cx, cy, radii, n, tones, clip=PAGE, off=0):
        for i in range(len(radii) - 1):
            ring = ell(cx, cy, radii[i]).difference(ell(cx, cy, radii[i + 1])).intersection(clip)
            for k in range(n):
                a, b = (off + 2 * math.pi * (k + j) / n for j in (0, 1)); f = lambda t: (cx + 4000 * math.cos(t), cy + 4000 * math.sin(t))
                s.add(ring.intersection(poly((cx, cy), f(a), f((a + b) / 2), f(b))), tones[i][k % len(tones[i])])
    def cloud(s, x, y, k, a, b):
        g = fuse(*[ell(x + dx * k, y + dy * k, r * k) for dx, dy, r in ((-80, 10, 34), (-40, -14, 42), (12, -26, 50), (62, -4, 40), (100, 14, 28))], box(x - 90 * k, y + 5 * k, x + 108 * k, y + 42 * k)).buffer(4).buffer(-4)
        s.many(cut(g, [curve((x - 140 * k, y + 24 * k), (x - 40 * k, y + 6 * k), (x + 30 * k, y + 24 * k), (x + 150 * k, y + 2 * k))], 'y'), [a, b])
    def leaf(s, x, y, L, w, ang, c1, c2, veins=2):
        g = blob((0, 0), (L * .25, -w * .42), (L * .6, -w * .46), (L, 0), (L * .6, w * .46), (L * .25, w * .42)); L0 = [line((-50, 0), (L + 50, 0))]
        for i in range(veins): q = L * (i + 1) / (veins + 1); L0 += [line((q - 5, sg * -8), (q + w * .5, sg * w * .9)) for sg in (-1, 1)]
        up, dn = [cut(h, [], 'x') for h in (g.intersection(box(-9, -999, L + 9, 0)), g.intersection(box(-9, 0, L + 9, 999)))]
        for h, sg, cc in ((up, -1, (c1, c2)), (dn, 1, (c2, c1))):
            vs = [line((L * (i + 1) / (veins + 1) - 20, -sg * 20), (L * (i + 1) / (veins + 1) + w * .55, sg * w)) for i in range(veins)]
            s.many([place(q, x, y, ang) for q in cut(h[0], vs, 'x')], cc)
        s.ink(place(g, x, y, ang).exterior, 4)
    def flower(s, x, y, r, c, mid, n=5, rot=0):
        for k in range(n): a = rot + 2 * math.pi * k / n; s.add(ell(x + math.cos(a) * r * .62, y + math.sin(a) * r * .62, r * .46, r * .4, math.degrees(a)), c)
        s.add(ell(x, y, r * .36), mid)
    def pine(s, x, y, h, c1, c2, trunk):
        s.add(box(x - h * .06, y - h * .15, x + h * .06, y), trunk)
        for i, (b, t, w) in enumerate(((.1, .55, .34), (.36, .78, .27), (.6, 1, .19))): g = poly((x - w * h, y - b * h), (x + w * h, y - b * h), (x, y - t * h)); s.many(cut(g, vcuts([x]), 'x'), [c1, c2] if h > 110 else [c1])
    def palm(s, x, y, h, lean, leaf_, l2, t1, t2, k=1):
        s.many(cut(band([(x, y), (x + lean * .35, y - h * .5), (x + lean, y - h)], 34 * k, 22 * k), hcuts([y - h * f for f in (.25, .5, .75)]), 'y'), [t1, t2])
        for i, a in enumerate((-170, -10, -140, -40, -90, 155, 25)):
            r = math.radians(a); X, Y = x + lean, y - h; q = [(X, Y), (X + 62 * k * math.cos(r), Y + 62 * k * math.sin(r) - 12 * k), (X + 130 * k * math.cos(r), Y + 118 * k * math.sin(r) + 34 * k)]; c = np.array(q)
            n = np.array([-(c[2] - c[0])[1], (c[2] - c[0])[0]]); n = n / np.linalg.norm(n) * 21 * k
            s.add(Polygon(smooth([q[0], tuple(c[1] - n), q[2]], False) + smooth([q[2], tuple(c[1] + n), q[0]], False)).buffer(0), (leaf_, l2)[i % 2])

    # ---- areas and numbers
    def data(s):
        cover = Polygon(); R, Z, X, small = [], [], [], 0; sums = s.maths and [maths(i + 1, *s.maths) for i in range(len(s.colors))]
        for kind, g, col, lw in reversed(s.items):
            v = g.intersection(PAGE).difference(cover)
            if kind == 'line':
                for q in ([v] if v.geom_type == 'LineString' else getattr(v, 'geoms', [])):
                    if q.geom_type == 'LineString' and q.length > 3: X.append((f'<path stroke-width="{lw * 2:g}" d="{path(q)}"/>'))
                continue
            if kind == 'fixed': Z.append((col, ''.join(path(q) for q in parts(v)))); cover = cover.union(g); continue
            for q in parts(v.buffer(-.05)):
                if q.area < 25: continue
                m = shapely.maximum_inscribed_circle(q, tolerance=1); r = m.length - lw / 2; x, y = m.coords[0]
                if s.maths:
                    t = next(sums[s.key[col] - 1]); x, y, f = fit(q.buffer(-lw / 2), len(t))
                    if f >= 24: R.append((s.key[col], path(q), round(x * 2), round(y * 2), f * 2, t)); continue
                    assert q.area < 1500, (s.name, col, 'too thin for a sum', f, q.bounds); Z.append((s.key[col], path(q))); small += 1; continue
                if r < TINY and not (r >= 6.5 and q.area > 1800): Z.append((s.key[col], path(q))); small += 1
                else: t = str(s.key[col]); R.append((s.key[col], path(q), round(x * 2), round(y * 2), round(min(64, r * 2 * (1.35 if len(t) == 1 else 1.08)))))
            cover = cover.union(g)
        R.reverse(); used = sorted({r[0] for r in R}); re = {k: i + 1 for i, k in enumerate(used)}; hexes = list(s.colors.values())
        assert not s.maths or len(used) == len(s.colors), (s.name, 'color not used')   # the sums were made for these numbers
        out = dict(n=s.name, c=[hexes[k - 1] for k in used], r=[[re[r[0]], r[1], list(r[2:])] for r in R], z=[[c if isinstance(c, str) else hexes[c - 1], d] for c, d in reversed(Z) if d], x=''.join(reversed(X)))
        print(f'{s.name:14} areas {len(R):4}  colored for you {small:4}  colors {len(used)}'); return out

def path(q):  # whole numbers in a 3200 x 2000 drawing
    out = ''
    for ring in ([q.exterior, *q.interiors] if q.geom_type == 'Polygon' else [q]):
        c = [(round(x * 2), round(y * 2)) for x, y in ring.simplify(.3).coords]; px, py = c[0]; out += f'M{px} {py}l'; first = True
        for x, y in c[1:]:
            if (x, y) == (px, py): continue
            a, b = x - px, y - py; out += ('' if first or a < 0 else ' ') + str(a) + ('' if b < 0 else ' ') + str(b); px, py, first = x, y, False
        if q.geom_type == 'Polygon': out += 'Z'
    return out
