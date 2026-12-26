"""The shaped jigsaw puzzles: cartoon art, a sticker-like outline and rounded interlocking pieces, or loose bones.
Run: python3 tools/jigsaws.py   (needs numpy, scipy, shapely; writes app/src/main/assets/jigsaws.js)"""
import json, pathlib
import shapely.ops
from kit import *
sin, cos, pi = math.sin, math.cos, math.pi
rr = lambda x0, y0, x1, y1, r: box(x0 + r, y0 + r, x1 - r, y1 - r).buffer(r, 16)
soft = lambda g, r: g.buffer(-r, 16).buffer(2 * r, 16).buffer(-r, 16)

_band = band
def band(p, a, b): return fuse(_band(p, a, b), ell(*p[0], a / 2), ell(*p[-1], b / 2))   # round ends

class Jig:
    def __init__(s, name, n, pad=15, close=26, seed=1): s.name, s.n, s.pad, s.close, s.seed, s.a, s.bones = name, n, pad, close, seed, [], []
    def add(s, g, c, o=1, clip=None): s.a.append((g if clip is None else g.intersection(clip), c, o))
    def eye(s, x, y, r, look=(.15, 0), lid=None):
        s.add(ell(x, y, r, r * 1.12), '#ffffff'); X, Y = x + r * look[0], y + r * look[1]; s.add(ell(X, Y, r * .66, r * .76), '#2b2540'); s.add(ell(X - r * .2, Y - r * .28, r * .24), '#ffffff'); s.add(ell(X + r * .22, Y + r * .28, r * .12), '#ffffff', .8)
    def smile(s, x, y, w, h, c='#2b2540', t=7): s.add(curve((x - w, y), (x - w * .5, y + h * .8), (x, y + h), (x + w * .5, y + h * .8), (x + w, y)).buffer(t / 2), c)
    def cheek(s, x, y, r): s.add(ell(x, y, r, r * .7), '#ff8fb0', .8)
    def shine(s, pts, w, o=.45): s.add(curve(*pts).buffer(w / 2), '#ffffff', o)
    def bone(s, g, c='#fff3d6', extra=()):  # a loose piece
        g = max(parts(g.buffer(2.5, 8).buffer(-2.5, 8)), key=lambda p: p.area); low = g.difference(A.translate(g, -3, -6)).buffer(-.3)
        s.bones.append((g, [(g, c, 1), (low, '#e3cd9c' if c == '#fff3d6' else '#bfae93', 1), *[(e.intersection(g), k, 1) for e, k in extra]]))
    def shape(s):
        u = unary_union([g for g, *_ in s.a]); u = u.buffer(s.pad, 16).buffer(s.close, 16).buffer(-s.close, 16); g = max(parts(u), key=lambda p: p.area); return Polygon(g.exterior, [h for h in g.interiors if Polygon(h).buffer(-14).area > 300]).buffer(-6).buffer(12).buffer(-6).simplify(.4)
    def pieces(s):
        S = s.shape()
        if s.bones: print(f'{s.name:18} bones {len(s.bones)}'); return S, [b[0] for b in s.bones]
        rnd = np.random.default_rng(s.seed); x0, y0, x1, y1 = S.bounds; best = None
        q = rnd.uniform((x0, y0), (x1, y1), (26000, 2)); q = q[shapely.contains_xy(S, q[:, 0], q[:, 1])]
        for trial in range(14):
            c = q[rnd.choice(len(q), s.n, replace=False)]
            for _ in range(60):
                k = ((q[:, None] - c[None]) ** 2).sum(2).argmin(1) if len(q) * s.n < 4e6 else None; c = np.array([q[k == i].mean(0) if (k == i).any() else c[i] for i in range(s.n)])
            far = np.array([[-9e3, 0], [9e3, 0], [0, -9e3], [0, 9e3]]); v = Voronoi(np.vstack([c, far])); C = [Polygon(v.vertices[v.regions[v.point_region[i]]]).buffer(0).intersection(S) for i in range(s.n)]
            loose = []
            for i in range(s.n):  # a cell in two bits gives the small bit to its neighbour
                p = sorted(parts(C[i]), key=lambda g: -g.area); C[i] = p[0]; loose += p[1:]
            for g in loose: j = max(range(s.n), key=lambda j: C[j].buffer(.5).intersection(g).area); C[j] = max(parts(C[j].union(g.buffer(.05))), key=lambda p: p.area)
            score = min(shapely.maximum_inscribed_circle(g, tolerance=2).length for g in C)
            if best is None or score > best[0]: best = (score, C)
        C = best[1]; size = math.sqrt(S.area / s.n); P = list(C); knobs = 0
        for i in range(s.n):
            for j in range(i + 1, s.n):
                e = C[i].buffer(.2).intersection(C[j].buffer(.2))
                if e.is_empty or e.length < size * .7: continue
                h = e.minimum_rotated_rectangle; b = list(h.exterior.coords); m = max(range(2), key=lambda t: math.dist(b[t], b[t + 1])); L = math.dist(b[m], b[m + 1]); d = ((b[m + 1][0] - b[m][0]) / L, (b[m + 1][1] - b[m][1]) / L); mx, my = h.centroid.coords[0]
                for a, z in rnd.permutation([(i, j), (j, i)]):
                    ok = False; nx, ny = -d[1], d[0]; ca = C[a].centroid
                    if (mx - ca.x) * nx + (my - ca.y) * ny < 0: nx, ny = -nx, -ny
                    for k in (1, .85, .7):
                        r = min(size * .15, L * .24) * k; head = ell(mx + nx * r * 1.15, my + ny * r * 1.15, r); neck = LineString([(mx - nx * r * .5, my - ny * r * .5), (mx + nx * r, my + ny * r)]).buffer(r * .56, cap_style=2); kn = soft(head.union(neck), r * .12)
                        if P[z].buffer(-r * .35).union(C[a].buffer(r * .5).intersection(S.buffer(-r * .3))).contains(kn): ok = True; break
                    if ok: P[a] = P[a].union(kn); P[z] = P[z].difference(kn); knobs += 1; break
        for i in range(s.n):
            q = sorted(parts(P[i]), key=lambda g: -g.area); P[i] = q[0]
            for g in q[1:]:
                if g.area > 3: j = max((j for j in range(s.n) if j != i), key=lambda j: P[j].buffer(1).intersection(g.buffer(1)).area); P[j] = max(parts(P[j].buffer(.3).union(g.buffer(.3)).difference(P[i])), key=lambda p: p.area)
        out = []
        for g in P:
            g = max(parts(g), key=lambda p: p.area)
            for f in (.075, .062, .05, .035, .02):  # the roundest corners that cost no knob or slim part
                r = size * f; q = parts(g.buffer(-r, 8)); h = max(q, key=lambda p: p.area).buffer(r + size * .028, 8).buffer(-size * .028 - .5, 8) if len(q) == 1 else None
                if h is not None and h.geom_type == 'Polygon' and g.difference(h.buffer(1.2)).area < g.area * .022: break
            out.append(h)
        assert sum(g.area for g in out) > S.area * .95, (s.name, sum(g.area for g in out) / S.area); print(f'{s.name:18} pieces {len(out)}  knobs {knobs}  narrowest {best[0]:.0f}  size {size:.0f}'); return S, out

def whale():
    j = Jig('Whale', 10); body = blob((70, 400), (110, 270), (260, 190), (450, 180), (620, 250), (740, 370), (830, 400), (850, 450), (780, 520), (620, 590), (400, 620), (180, 580), (90, 500))
    j.add(blob((800, 430), (850, 330), (800, 230), (880, 220), (930, 290), (985, 250), (995, 330), (930, 420), (860, 480)), '#3f8fe0'); j.add(body, '#4aa3f0')
    belly = blob((60, 470), (240, 480), (460, 500), (700, 480), (820, 520), (600, 700), (200, 700)).intersection(body); j.add(belly, '#d9f1ff')
    for x in range(170, 640, 78): j.add(curve((x, 505), (x + 10, 560), (x + 40, 620)).buffer(4), '#a9d6f2', 1, belly)
    j.add(blob((430, 470), (540, 460), (570, 560), (520, 640), (440, 590)), '#3f8fe0'); j.eye(235, 390, 34, (-.1, 0)); j.smile(165, 450, 52, 30); j.cheek(290, 455, 32); j.shine([(230, 235), (330, 208), (440, 205)], 22)
    for x, y, r in ((520, 270, 18), (580, 310, 13), (470, 250, 10)): j.add(ell(x, y, r), '#7cc3fb')
    for q in ([(400, 195), (395, 130), (330, 80), (275, 110)], [(415, 195), (425, 130), (490, 80), (545, 110)]): j.add(band(q, 30, 22), '#8fd8fb')
    for x, y, r in ((268, 128, 30), (552, 128, 30), (408, 70, 26)): j.add(ell(x, y, r), '#bdeaff')
    return j
def ladybug():
    j = Jig('Ladybug', 14); j.add(blob((20, 610), (180, 545), (500, 530), (820, 540), (985, 600), (820, 665), (480, 690), (170, 670)), '#7ccb58'); j.add(curve((30, 612), (300, 608), (650, 600), (970, 602)).buffer(5), '#5aa942')
    for x in (200, 360, 520, 680, 820): j.add(curve((x, 606), (x + 40, 570), (x + 84, 556)).buffer(3.5), '#5aa942'); j.add(curve((x, 606), (x + 34, 636), (x + 74, 654)).buffer(3.5), '#5aa942')
    for x in (330, 480, 630): j.add(band([(x, 470), (x - 20, 530), (x - 50, 575)], 34, 30), '#3b3350')
    for a, b in (((770, 230), (800, 130)), ((840, 240), (900, 160))): j.add(band([a, ((a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2), b], 16, 14), '#3b3350'); j.add(ell(*b, 25), '#ffcf3f')
    dome = blob((120, 500), (130, 330), (250, 160), (430, 95), (610, 150), (720, 300), (740, 500), (430, 530)); j.add(ell(790, 370, 128, 140), '#4a4168'); j.add(ell(815, 395, 88, 92), '#5c5280'); j.add(dome, '#f0484a'); j.add(blob((120, 470), (420, 500), (740, 460), (740, 510), (430, 540), (120, 510)), '#c93340', 1, dome); j.add(curve((430, 80), (460, 300), (470, 540)).buffer(5), '#a92436', 1, dome)
    for x, y, r in ((290, 260, 50), (230, 420, 44), (370, 400, 48), (560, 240, 48), (600, 400, 50), (430, 150, 34)): j.add(ell(x, y, r), '#3b3350', 1, dome)
    j.eye(790, 355, 34); j.eye(872, 362, 28); j.smile(835, 425, 34, 22, '#ffffff'); j.cheek(770, 425, 22); j.shine([(200, 260), (260, 190), (340, 145)], 24); return j
def elephant():
    j = Jig('Elephant', 18); A_, B_, D_ = '#8fa8d8', '#7891c6', '#6a80b6'
    j.add(band([(118, 330), (70, 380), (60, 460)], 22, 16), B_); j.add(ell(58, 478, 20, 28), D_)
    for x in (270, 590): j.add(rr(x, 440, x + 120, 665, 42), D_)
    body = blob((110, 400), (140, 260), (290, 190), (480, 190), (640, 240), (700, 360), (670, 500), (500, 560), (270, 560), (140, 510)); j.add(body, A_)
    for x in (160, 480): j.add(rr(x, 420, x + 130, 670, 46), A_); [j.add(ell(x + 28 + k * 37, 656, 15, 13), '#f6e9da') for k in range(3)]
    j.add(blob((240, 190), (400, 178), (560, 200), (580, 330), (550, 420), (400, 440), (250, 420), (222, 320)), '#f2607d', 1, body.buffer(4)); j.add(curve((226, 392), (400, 410), (572, 392)).buffer(9), '#ffd34d', 1, body.buffer(4)); [j.add(ell(x, 300 + (i % 2) * 40, 22), '#ffd34d') for i, x in enumerate((280, 340, 400, 460, 520))]
    j.add(band([(830, 330), (900, 420), (960, 400), (950, 290), (905, 215)], 110, 48), A_); [j.add(line((x, y), (x + a, y + b)).buffer(3.5), D_) for x, y, a, b in ((880, 432, 26, -36), (918, 446, 18, -44), (940, 400, 36, 6), (928, 340, 46, -4))]
    j.add(ell(740, 300, 150, 145), A_); j.add(blob((820, 380), (880, 400), (850, 450), (800, 420)), '#fff7e6'); j.add(blob((560, 190), (650, 170), (720, 240), (720, 360), (650, 440), (560, 400), (520, 290)), B_); j.add(blob((580, 220), (650, 205), (695, 255), (692, 350), (645, 405), (580, 375), (552, 290)), '#f5b3cb')
    j.eye(790, 280, 27, (.2, 0)); j.cheek(770, 345, 26); j.shine([(170, 300), (200, 250), (232, 226)], 18); j.add(curve((720, 160), (730, 125), (755, 110)).buffer(6), D_); j.add(curve((745, 158), (765, 130), (790, 125)).buffer(6), D_)
    for x, y in ((880, 150), (930, 120), (840, 100)): j.add(blob((x, y), (x + 18, y + 26), (x, y + 44), (x - 18, y + 26)), '#79cdf5')
    return j
def rocket():
    j = Jig('Rocket', 22, close=34); T = lambda g: place(g, 540, 330, 58)
    def add(g, c, o=1): j.add(T(g), c, o)
    for x, y, r, c in ((-10, 380, 86, '#e8eefc'), (-86, 400, 70, '#d5def6'), (76, 410, 74, '#d5def6'), (-20, 450, 80, '#f5f8ff'), (60, 470, 64, '#e8eefc'), (-96, 470, 58, '#e8eefc')): add(ell(x, y, r), c)
    add(blob((-56, 205), (56, 205), (72, 290), (0, 400), (-72, 290)), '#ff8a2f'); add(blob((-34, 205), (34, 205), (42, 270), (0, 340), (-42, 270)), '#ffd84a')
    for s in (-1, 1): add(blob((s * 90, 40), (s * 180, 130), (s * 190, 260), (s * 120, 220), (s * 80, 200)), '#3f74dc'); add(blob((s * 108, 80), (s * 160, 145), (s * 166, 215), (s * 118, 185)), '#6a9af0')
    body = blob((0, -330), (80, -230), (118, -80), (112, 90), (76, 210), (0, 224), (-76, 210), (-112, 90), (-118, -80), (-80, -230)); add(body, '#ffffff'); j.add(T(blob((30, -300), (90, -210), (124, -70), (118, 90), (80, 214), (30, 224), (62, 60), (62, -120))).intersection(T(body)), '#dfe6f5'); j.add(T(box(-200, -400, 200, -170)).intersection(T(body)), '#f0484a'); j.add(T(box(-200, -172, 200, -146)).intersection(T(body)), '#ffcf3f'); j.add(T(box(-200, 128, 200, 172)).intersection(T(body)), '#f0484a'); j.add(T(box(-200, 172, 200, 190)).intersection(T(body)), '#ffcf3f')
    add(ell(0, -50, 76), '#3f74dc'); add(ell(0, -50, 58), '#a8e2fb'); add(ell(0, -30, 42, 38).intersection(ell(0, -50, 58)), '#ffb35c')
    for s in (-1, 1): add(poly((s * 14, -62), (s * 40, -84), (s * 40, -44)).buffer(4), '#ffb35c')
    j.a[-1:]; [add(ell(s * 15, -34, 6.5, 8), '#2b2540') for s in (-1, 1)]; add(ell(0, -20, 6, 4.5), '#f2607d'); add(blob((0, 62), (28, 84), (0, 110), (-28, 84)), '#ffcf3f')
    for x, y, r in ((110, 130, 34), (250, 90, 24), (900, 480, 34), (790, 600, 26), (130, 300, 20)): pass
    return j
def racecar():
    j = Jig('Race car', 26, close=20)
    for x, y, r in ((52, 500, 42), (98, 470, 46), (90, 545, 40), (30, 550, 28)): j.add(ell(x, y, r), '#e3e8f4')
    j.add(rr(90, 215, 250, 262, 20), '#2f3a66'); j.add(poly((160, 258), (200, 258), (230, 360), (180, 360)).buffer(6), '#3d4a80')
    body = blob((110, 470), (120, 370), (230, 330), (420, 320), (600, 325), (760, 365), (900, 420), (985, 490), (960, 560), (600, 590), (200, 575), (120, 540)); j.add(body, '#f0484a'); j.add(blob((90, 500), (400, 520), (700, 505), (1000, 520), (980, 620), (100, 620)), '#c93340', 1, body)
    j.add(blob((100, 400), (300, 400), (560, 430), (800, 470), (980, 500), (980, 530), (760, 500), (500, 474), (300, 455), (100, 465)), '#ffcf3f', 1, body)
    j.add(blob((330, 330), (380, 210), (500, 160), (620, 190), (700, 290), (730, 360), (520, 370)), '#f0484a'); win = blob((375, 325), (410, 235), (505, 195), (600, 220), (660, 300), (682, 345), (520, 352)); j.add(win, '#a8e2fb'); j.add(ell(505, 300, 62, 60), '#3f74dc', 1, win); j.add(rr(505, 276, 572, 318, 18), '#fff4dc', 1, win); [j.add(ell(x, 297, 5.5, 7), '#2b2540') for x in (530, 554)]; j.add(curve((440, 262), (470, 235), (510, 232)).buffer(6), '#ffffff', .7, win)
    j.add(ell(420, 440, 62), '#ffffff'); q = [(420 + cos(pi * k / 5 - pi / 2) * (46 if k % 2 == 0 else 23), 442 + sin(pi * k / 5 - pi / 2) * (46 if k % 2 == 0 else 23)) for k in range(10)]; j.add(Polygon(q).buffer(-3).buffer(6), '#3f74dc'); j.add(blob((900, 440), (950, 470), (962, 500), (910, 490)), '#fff3a8'); j.smile(900, 520, 34, 18, '#7d1f33', 8)
    for x in (255, 775): j.add(ell(x, 565, 104), '#2f3350'); j.add(ell(x, 565, 72), '#eef1f8'); [j.add(ell(x + 45 * cos(a), 565 + 45 * sin(a), 14), '#aab4cc') for a in np.linspace(0, 2 * pi, 6)[:-1]]; j.add(ell(x, 565, 23), '#ffcf3f'); j.shine([(x - 78, 520), (x - 55, 495), (x - 25, 482)], 9, .4)
    j.shine([(240, 362), (300, 350), (340, 348)], 14); return j
def butterfly():
    j = Jig('Butterfly', 30, close=22)
    for s in (-1, 1):
        F = lambda g: g if s == 1 else mirror(g, 500)
        lo = blob((520, 390), (640, 380), (790, 430), (820, 540), (740, 640), (620, 630), (540, 520)); up = blob((515, 350), (560, 200), (690, 70), (860, 50), (965, 150), (950, 290), (840, 390), (660, 420))
        j.add(F(lo), '#ff9a3d'); j.add(F(soft(lo.buffer(-30), 4)), '#ffc24d'); j.add(F(up), '#8c5cd6'); j.add(F(soft(up.buffer(-32), 4)), '#b98af2')
        for x, y, r, c in ((820, 180, 62, '#ff7fb0'), (690, 230, 48, '#6fd6e8'), (770, 310, 34, '#ffe066'), (900, 270, 24, '#ffe066'), (720, 130, 22, '#ffe066')): j.add(F(ell(x, y, r)), c); j.add(F(ell(x, y, r * .5)), '#ffffff', .65)
        for x, y, r, c in ((700, 510, 48, '#f0484a'), (620, 450, 26, '#ff7fb0'), (640, 570, 22, '#ff7fb0')): j.add(F(ell(x, y, r)), c); j.add(F(ell(x, y, r * .5)), '#ffffff', .6)
        j.add(F(curve((512, 170), (550, 90), (610, 50)).buffer(7)), '#4a3f6b'); j.add(F(ell(616, 46, 20)), '#ffcf3f')
    b = blob((500, 200), (540, 280), (544, 420), (520, 570), (500, 620), (480, 570), (456, 420), (460, 280)); j.add(b, '#5f5288'); [j.add(rr(430, y, 570, y + 26, 10), '#7c6ca8', 1, b) for y in (330, 390, 450, 510)]; j.add(ell(500, 220, 70, 66), '#5f5288'); j.eye(476, 212, 21, (.1, 0)); j.eye(526, 212, 21, (-.1, 0)); j.smile(500, 246, 20, 13, '#ffffff', 6); return j
def octopus():
    j = Jig('Octopus', 35, close=30); c1, c2, c3 = '#ef6fae', '#d9549a', '#ffb3d6'
    legs = [[(400, 430), (260, 450), (150, 400), (70, 430), (60, 520), (120, 540)], [(420, 470), (330, 560), (220, 540), (130, 600), (170, 665), (230, 645)], [(460, 480), (430, 590), (350, 660), (390, 690)], [(500, 480), (500, 600), (470, 680), (540, 690)]]
    legs += [[(1000 - x, y) for x, y in q] for q in legs[:3]]
    for i, q in enumerate(legs): j.add(band(q, 100, 40), c2 if i % 2 else c1)
    for i, q in enumerate(legs):
        p = smooth(q, False); L = LineString(p).parallel_offset(14, 'left' if i in (0, 1, 2) else 'right')
        for t in np.linspace(.32, .94, 6 if i % 3 != 2 else 4): z = L.interpolate(t, normalized=True); j.add(ell(z.x, z.y, 13 * (1.2 - t * .6)), c3)
    j.add(blob((500, 60), (660, 100), (740, 230), (710, 390), (600, 500), (400, 500), (290, 390), (260, 230), (340, 100)), c1); [j.add(ell(x, y, r), c2, .7) for x, y, r in ((340, 190, 24), (380, 140, 16), (655, 180, 22), (320, 250, 14), (690, 250, 15))]
    j.add(blob((300, 135), (335, 40), (420, 5), (500, -6), (580, 5), (665, 40), (700, 135), (500, 150)), '#3b3350'); j.add(blob((290, 130), (400, 100), (500, 108), (600, 100), (710, 130), (640, 152), (500, 140), (360, 152)), '#4a4168'); j.add(ell(500, 62, 26, 23), '#ffffff'); j.add(rr(486, 74, 514, 94, 6), '#ffffff'); [j.add(ell(x, 62, 7), '#3b3350') for x in (490, 510)]
    j.eye(420, 290, 52, (.12, .05)); j.eye(580, 290, 52, (-.12, .05)); j.smile(500, 370, 62, 42, t=9); j.cheek(345, 370, 34); j.cheek(655, 370, 34); j.shine([(300, 300), (296, 240), (316, 200)], 14, .4); return j
def firetruck():
    j = Jig('Fire truck', 40, close=16); j.add(rr(40, 300, 650, 580, 34), '#ee4444'); cab = blob((640, 580), (640, 230), (670, 190), (820, 185), (900, 220), (950, 350), (975, 430), (975, 560), (940, 584)); j.add(cab, '#ee4444'); j.add(box(0, 470, 1000, 512), '#ffffff', 1, fuse(cab, rr(40, 300, 650, 580, 34))); j.add(box(0, 540, 1000, 620), '#c93340', 1, fuse(cab, rr(40, 300, 650, 580, 34)))
    j.add(rr(690, 235, 780, 380, 20), '#a8e2fb'); j.add(blob((805, 240), (870, 245), (905, 340), (912, 380), (805, 380)), '#a8e2fb'); j.add(ell(738, 338, 38, 42), '#ffcf9a', 1, rr(690, 235, 780, 380, 20)); j.add(blob((694, 318), (712, 284), (740, 274), (768, 286), (782, 318), (738, 312)), '#ffcf3f', 1, rr(690, 235, 780, 380, 20)); [j.add(ell(x, 336, 4.5, 6), '#2b2540') for x in (726, 752)]; j.smile(739, 350, 12, 8, t=4)
    for x, w in ((80, 150), (250, 150), (420, 190)): j.add(rr(x, 340, x + w, 455, 16), '#f7f9ff'); j.add(rr(x + 12, 352, x + w - 12, 443, 10), '#cfd8ea'); [j.add(box(x + 12, y, x + w - 12, y + 6), '#aab6d2') for y in (374, 396, 418)] if x != 420 else None
    j.add(ell(515, 398, 42), '#ffcf3f'); j.add(ell(515, 398, 27), '#f0a92e'); j.add(ell(515, 398, 12), '#ffffff'); T = lambda g: place(g, 60, 262, -9)
    for y in (0, 58): j.add(T(rr(0, y - 10, 720, y + 14, 11)), '#dfe5f2')
    for x in range(40, 700, 62): j.add(T(rr(x, 0, x + 20, 60, 6)), '#b9c4dc')
    j.add(rr(120, 262, 190, 312, 12), '#5c6684'); j.add(rr(470, 240, 540, 312, 12), '#5c6684'); j.add(rr(770, 146, 850, 194, 18), '#3f8ff0'); j.shine([(786, 168), (800, 160), (815, 160)], 8, .7)
    j.add(rr(930, 425, 988, 470, 16), '#fff3a8'); j.add(rr(900, 548, 996, 590, 16), '#dfe5f2')
    for x in (190, 440, 800): j.add(ell(x, 582, 84), '#2f3350'); j.add(ell(x, 582, 54), '#eef1f8'); j.add(ell(x, 582, 34), '#ee4444'); j.add(ell(x, 582, 14), '#ffcf3f'); j.shine([(x - 62, 545), (x - 44, 526), (x - 20, 515)], 8, .4)
    j.shine([(66, 322), (200, 316), (330, 316)], 9, .5); return j
def trex():
    j = Jig('T. rex', 22, pad=13, close=20); far = '#d9c9ab'; dark = '#3f3d7d'; T = A.translate
    def limb(p, q, w, k=1.0):  # a cartoon bone with two knuckles at each end
        dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy); nx, ny = -dy / L * w * .42, dx / L * w * .42
        return fuse(LineString([p, q]).buffer(w * .36), *[ell(a + t * nx, b + t * ny, w * .5 * f) for (a, b), f in ((p, 1), (q, k)) for t in (-1, 1)]).buffer(4).buffer(-4)
    spine = LineString(smooth([(268, 178), (318, 222), (368, 270), (440, 304), (530, 318), (640, 312), (740, 292), (840, 246), (920, 196), (990, 176)], False, 14)); E = spine.length
    def vert(at, w, h):
        p, q = spine.interpolate(at - 1), spine.interpolate(at + 1); a = math.degrees(math.atan2(q.y - p.y, q.x - p.x)); g = fuse(rr(-w / 2, -h * .3, w / 2, h * .42, min(w, h) * .28), poly((-w * .3, 0), (w * .3, 0), (w * .34, -h * .72), (-w * .02, -h * .78)).buffer(3)); c = spine.interpolate(at); return place(g, c.x, c.y, a)
    def chunk(L):  # neighbouring bones joined into one piece; L = [(place on the spine, vertebra, rib or None)]
        strip = shapely.ops.substring(spine, L[0][0], L[-1][0]).buffer(9); bones = [b for _, v, r in L for b in (r, v) if b is not None]; whole = fuse(strip, *bones)
        extra = [(whole, '#c9b183')]
        for b in bones: extra += [(b, '#fff3d6'), (b.difference(A.translate(b, -3, -6)).buffer(-.3), '#e3cd9c'), (b.exterior.buffer(1.1), '#9c8560')]
        j.bone(whole, extra=extra)
    at, neck, back, tail = 26, [], [], []
    for i in range(4): neck.append((at, vert(at, 33, 46 + i * 3), None)); at += 38
    for i in range(7):
        c = spine.interpolate(at); L = (92, 122, 142, 150, 144, 126, 98)[i]; rib = fuse(_band([(c.x + 2, c.y + 22), (c.x + 18, c.y + 32 + L * .45), (c.x - 8, c.y + 32 + L)], 25, 17), ell(c.x - 8, c.y + 32 + L, 9)); back.append((at, vert(at, 33, 58), rib)); at += 37
    at += 62
    for i in range(10): w = 39 - i * 2.3; tail.append((at, vert(at, w, 56 - i * 4), None)); at += w * .5 + (39 - (i + 1) * 2.3) * .5 + 5.5
    for L in (neck, back[:4], back[4:], tail[:3], tail[3:6], tail[6:]): chunk(L)
    # far limbs, darker
    j.bone(limb((688, 372), (752, 470), 44), far); j.bone(limb((748, 500), (716, 588), 36), far); j.bone(fuse(limb((716, 612), (742, 652), 27), blob((772, 648), (770, 678), (700, 684), (646, 682), (650, 664), (700, 652))), far)
    j.bone(fuse(limb((342, 484), (300, 532), 21), *[band([(296, 532), (274, 530 + k * 18), (258, 538 + k * 22)], 13, 8) for k in range(2)]), far)
    # hips and near leg
    j.bone(blob((602, 312), (660, 296), (712, 318), (706, 362), (668, 398), (622, 392), (592, 356)), extra=[(ell(660, 352, 17, 15), dark)])
    j.bone(limb((632, 412), (572, 512), 52)); j.bone(limb((572, 542), (606, 616), 41)); j.bone(limb((604, 642), (572, 672), 30))
    j.bone(fuse(ell(540, 682, 26, 18), *[band([(545, 684), (500, 672 + k * 14), (466 + k * 6, 682 + k * 10)], 22, 13) for k in range(2)], band([(548, 678), (520, 662), (492, 656)], 18, 11)))
    # shoulder and little arm
    j.bone(blob((352, 330), (378, 322), (384, 352), (366, 410), (338, 440), (322, 424), (336, 376))); j.bone(limb((318, 448), (276, 482), 26)); j.bone(limb((250, 480), (212, 462), 21))
    j.bone(fuse(ell(194, 454, 14), *[band([(194, 454), (172, 446 + k * 20), (156, 454 + k * 26)], 14, 9) for k in range(2)]))
    j.bone(_band([(388, 498), (440, 520), (505, 512)], 20, 17).union(ell(388, 498, 12)).union(ell(505, 512, 11)))
    # skull and jaw
    teeth = lambda x0, n, y, h, st, sl: [poly((x0 + k * st, y + k * sl), (x0 + k * st + st * .84, y + (k + .84) * sl), (x0 + k * st + st * .36, y + (k + .4) * sl + h)).buffer(2.5) for k in range(n)]
    up = blob((22, 158), (34, 92), (92, 58), (160, 26), (228, 34), (262, 84), (262, 150), (236, 190), (180, 188), (110, 196), (44, 200)); t1 = teeth(44, 7, 188, 34, 25, -1.4)
    j.bone(fuse(up, *t1), extra=[(fuse(*t1).difference(up.buffer(-6)), '#ffffff'), (ell(176, 100, 35, 33), dark), (ell(171, 102, 15), '#ffcf3f'), (ell(167, 97, 5), '#ffffff'), (blob((84, 116), (118, 98), (132, 130), (100, 146)), dark), (ell(46, 130, 9, 7), dark), (blob((222, 92), (244, 104), (240, 142), (220, 130)), dark)])
    lo = blob((52, 262), (120, 262), (190, 246), (246, 206), (268, 222), (250, 268), (190, 296), (110, 302), (58, 290)); t2 = teeth(66, 5, 262, -28, 25, -3)
    j.bone(fuse(lo, *t2), extra=[(fuse(*t2).difference(lo.buffer(-6)), '#ffffff')])
    flesh = unary_union([b[0] for b in j.bones]).buffer(23).buffer(22).buffer(-34).buffer(12); flesh = Polygon(flesh.exterior); j.add(flesh, '#5a59a6'); j.add(soft(flesh.buffer(-9), 5), '#6766b8'); return j
def dragon():
    j = Jig('Dragon', 50, close=14, seed=2); g1, g2, g3, ye = '#59c08a', '#43a676', '#8fe0b2', '#ffe39a'
    for s, q in ((1, [(610, 300), (700, 120), (860, 60), (985, 120), (950, 200), (975, 290), (880, 310), (850, 400), (740, 380)]), (-1, [(420, 290), (360, 130), (220, 50), (90, 100), (120, 190), (90, 280), (190, 310), (220, 400), (340, 370)])):
        w = blob(*q); j.add(w, '#ff9a3d'); j.add(soft(w.buffer(-26), 4), '#ffc05c'); sh = q[0]; [j.add(band([sh, ((sh[0] + z[0]) / 2, (sh[1] + z[1]) / 2 - 20), z], 20, 12), '#e87a24', 1, w) for z in ((q[3][0], q[3][1]), (q[5][0], q[5][1]), (q[7][0], q[7][1]))]
    j.add(band([(600, 580), (740, 640), (860, 600), (890, 500), (830, 460)], 120, 40), g1); j.add(blob((800, 470), (770, 410), (840, 380), (890, 430), (870, 480)), '#ff9a3d'); [j.add(poly((x - 18, y + 10), (x + 18, y + 4), (x + 8, y - 34)).buffer(6), '#ff9a3d') for x, y in ((700, 575), (762, 588), (818, 566))]
    for x in (360, 640): j.add(ell(x, 560, 100, 105), g2)
    body = blob((500, 290), (610, 340), (660, 470), (620, 610), (500, 655), (380, 610), (340, 470), (390, 340)); j.add(body, g1); belly = blob((500, 350), (575, 390), (600, 490), (570, 600), (500, 625), (430, 600), (400, 490), (425, 390)); j.add(belly, ye); [j.add(curve((380, y), (500, y + 14), (620, y)).buffer(4), '#f0c46a', 1, belly) for y in (430, 480, 530, 580)]
    for s in (-1, 1): X = 500 + s * 140; j.add(ell(X, 648, 82, 40), g1); [j.add(ell(X + d, 662, 15, 18), '#fff6df') for d in (-42, 0, 42)]; j.add(band([(500 + s * 110, 400), (500 + s * 150, 460), (500 + s * 95, 500)], 56, 50), g2)
    for s in (-1, 1): j.add(blob((500 + s * 90, 130), (500 + s * 150, 60), (500 + s * 140, 0), (500 + s * 190, 60), (500 + s * 150, 160)), '#fff0c2'); j.add(blob((500 + s * 140, 200), (500 + s * 230, 160), (500 + s * 240, 230), (500 + s * 160, 270)), g2)
    for x, y in ((500, 28), (450, 40), (550, 40)): j.add(poly((x - 20, y + 40), (x + 20, y + 40), (x, y - 18)).buffer(7), '#ff9a3d')
    j.add(blob((500, 50), (620, 80), (680, 180), (650, 290), (570, 350), (430, 350), (350, 290), (320, 180), (380, 80)), g1); j.add(blob((500, 220), (600, 235), (630, 290), (570, 345), (430, 345), (370, 290), (400, 235)), g3); [j.add(ell(500 + s * 40, 258, 10, 7), g2) for s in (-1, 1)]; j.smile(500, 290, 66, 30, t=8); [j.add(poly((x - 9, 306), (x + 9, 306), (x, 326)).buffer(2), '#ffffff') for x in (462, 538)]
    j.eye(425, 165, 42, (.15, 0)); j.eye(575, 165, 42, (-.15, 0)); j.cheek(365, 240, 26); j.cheek(635, 240, 26); [j.add(ell(x, y, r), g2, .7) for x, y, r in ((470, 95, 12), (530, 105, 15), (500, 130, 9))]; return j

ALL = [whale, ladybug, elephant, rocket, racecar, butterfly, octopus, firetruck, trex, dragon]
def one(f):  # paths are whole numbers in a drawing twice the size, like the pictures
    j = f(); S, P = j.pieces(); art = lambda L: [[''.join(path(q) for q in parts(g)), c, *([o] if o < 1 else [])] for g, c, o in L if parts(g)]; bb = lambda g: [round(v * 2) for v in g.bounds]
    d = dict(n=j.name, s=path(S), b=bb(S), a=art(j.a), p=[[path(g), *bb(g)] for g in P])
    if j.bones: d.update(o=[art(b[1]) for b in j.bones])   # o: each bone's own art
    return d
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(2) as pool: out = sorted(pool.map(one, ALL, 1), key=lambda d: len(d['p']))
    dst = pathlib.Path(__file__).parent.parent / 'app/src/main/assets/jigsaws.js'; dst.write_text('const JIGSAWS=' + json.dumps(out, separators=(',', ':')) + ';\n'); print(dst.stat().st_size // 1024, 'KB')
