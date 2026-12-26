"""The detailed color-by-number pictures. Run: python3 tools/pics.py  (needs numpy, scipy, shapely)"""
import json, pathlib, sys
from multiprocessing import Pool
from kit import *
sin, cos, pi = math.sin, math.cos, math.pi

def fish(p, x, y, s, rot, body, stripe, fin, flip=1):
    T = lambda g: place(g, x, y, rot, s, flip)
    p.add(T(blob((-48, 0), (-96, -42), (-82, 0), (-96, 42))), fin); p.add(T(blob((-25, -26), (-5, -62), (32, -50), (28, -24))), fin); p.add(T(blob((-18, 26), (0, 56), (26, 26))), fin)
    b = blob((-58, 0), (-25, -34), (25, -38), (68, -4), (25, 36), (-25, 32))
    p.many([T(g) for g in cut(b, [curve((-22, -60), (-12, 0), (-22, 60)), curve((14, -60), (26, 0), (14, 60))], 'x')], [body, stripe])
    p.white(T(ell(46, -8, 8))); p.black(T(ell(47, -8, 4)))

def turtle():
    p = Pic('Sea turtle', sea1='#b3ecff', sea2='#6fd0f2', sea3='#38a9dd', sea4='#1f7cc0', sand='#ffe3a8', sand2='#f2c078', green1='#c5e478', green2='#7fbf4d', green3='#3c8d40', shell1='#f0a848', shell2='#c4702c', red='#f0524f', pink='#f79ac0', purple='#8a5cc2', yellow='#ffd93b')
    rnd = random.Random(5); ys = [-40, 80, 190, 300, 410, 520, 640, 760, 900]
    row = lambda i: [(x, ys[i] + 26 * sin(x / 170 + i * 1.9) + 14 * sin(x / 71 + i)) for x in range(-20, W + 40, 20)]
    tones = ['sea1', 'sea2', 'sea1', 'sea2', 'sea3', 'sea2', 'sea3', 'sea4']
    for i in range(8):
        x = rnd.randint(120, 330); cuts = []
        while x < W: cuts.append(curve((x + 60, ys[i] - 90), (x, ys[i] + 40), (x - 50, ys[i + 1] + 90))); x += rnd.randint(260, 430)
        for j, q in enumerate(cut(Polygon(row(i) + row(i + 1)[::-1]).buffer(0), cuts, 'x')): p.add(q, tones[i] if j % 2 else tones[(i + 1) % 8])
    p.add(blob((-60, 1100), (-60, 850), (200, 800), (520, 868), (900, 830), (1250, 860), (1660, 800), (1660, 1100)), 'sand')
    for x, h, sw, c in ((66, 430, 1, ('green3', 'green2')), (140, 320, -1, ('green2', 'green1')), (1476, 470, -1, ('green3', 'green2')), (1556, 340, 1, ('green2', 'green1'))):
        pts = [(x + sw * 26 * sin(k * 1.25), 935 - h * k / 6) for k in range(7)]; w = 62
        for half, col, o in zip(ribbon(pts, w, 16), c, c[::-1]): p.many(cut(half, hcuts([935 - h * f for f in (.3, .62)]), 'y'), [col, o])
    def coral(x, y, size, seed, cols, n):
        r = random.Random(seed); G = []
        def grow(x, y, a, l, w, d):
            x2, y2 = x + cos(a) * l, y + sin(a) * l; G.append(line((x, y), (x2, y2)).buffer(w, 12))
            if d:
                for t in (-1, 1): grow(x2, y2, a + t * r.uniform(.36, .6), l * r.uniform(.78, .9), w * .88, d - 1)
        grow(x, y, -pi / 2, size, size * .22, 2); p.many(cells(fuse(*G).buffer(8).buffer(-8), n, seed), cols)
    coral(335, 910, 104, 3, ['red', 'pink', 'red'], 13); coral(1290, 905, 108, 8, ['purple', 'pink', 'purple'], 13)
    for x, h, w in ((212, 130, 32), (1190, 110, 32), (1120, 70, 30), (1400, 100, 32)):
        p.many(cut(poly((x - w * .85, 935), (x - w, 935 - h), (x + w, 935 - h), (x + w * .85, 935)), vcuts([x]), 'x'), ['yellow', 'shell1']); p.add(ell(x, 935 - h, w, 14), 'shell2')
    p.many(cut(blob((-60, 1100), (-60, 925), (160, 888), (420, 890), (640, 950), (900, 960), (1150, 892), (1420, 886), (1660, 925), (1660, 1100)), vcuts([420, 800, 1130]), 'x'), ['sand2', 'sand'])
    for x, y, a, b, n, sd in ((500, 945, 100, 58, 6, 2), (980, 945, 115, 54, 7, 4), (50, 965, 90, 52, 4, 6), (1540, 955, 100, 56, 5, 7)): p.many(cells(blob((x - a, y + b), (x - a * .8, y - b * .3), (x - a * .1, y - b), (x + a * .7, y - b * .5), (x + a, y + b)), n, sd), ['purple', 'sea3', 'sea4'])
    for x, y, r, rot in ((710, 925, 62, 8), (1245, 950, 48, 30)):
        q = [(x + cos(math.radians(rot + k * 36 - 90)) * r * (1 if k % 2 == 0 else .5), y + sin(math.radians(rot + k * 36 - 90)) * r * (1 if k % 2 == 0 else .5)) for k in range(10)]
        p.many([poly((x, y), q[k - 1], q[k], q[(k + 1) % 10]) for k in range(0, 10, 2)], ['red', 'shell1', 'red', 'shell1', 'yellow'])
    T = lambda g: place(g, 770, 482, -17, .99); skin = ['green2', 'green1', 'green3', 'green1', 'green2']
    limbs = [(blob((90, 130), (190, 95), (262, 150), (285, 255), (225, 345), (120, 400), (60, 392), (135, 320), (160, 235)), 17, 1), (blob((90, -130), (190, -95), (300, -165), (345, -270), (318, -372), (262, -418), (240, -400), (252, -300), (190, -215)), 17, 2),
             (blob((-205, 80), (-130, 140), (-190, 215), (-285, 262), (-330, 235), (-285, 165)), 9, 3), (blob((-205, -80), (-130, -140), (-205, -222), (-300, -240), (-335, -205), (-280, -155)), 9, 4), (blob((-240, -26), (-240, 26), (-326, 3)), 2, 5)]
    for g, n, sd in limbs: p.many([T(q) for q in cells(g, n, sd)], skin); p.ink(T(g).exterior, 5)
    head = blob((200, -55), (290, -66), (372, -60), (425, -18), (425, 16), (372, 56), (290, 62), (200, 55)); p.many([T(q) for q in cells(head, 12, 9)], skin); p.ink(T(head).exterior, 5)
    p.white(T(ell(370, 24, 17, 15))); p.black(T(ell(374, 25, 9.5)))
    egg = lambda k: Polygon([(262 * k * cos(t), 200 * k * sin(t) * (1 - .1 * cos(t))) for t in np.linspace(0, 2 * pi, 120, endpoint=False)])
    rim = egg(1).difference(egg(.82)); n = 20
    wedge = lambda a, b: poly((0, 0), (600 * cos(a), 600 * sin(a)), (600 * cos(b), 600 * sin(b)))
    p.many([T(rim.intersection(wedge(2 * pi * (i + .5) / n, 2 * pi * (i + 1.5) / n))) for i in range(n)], ['shell1', 'shell2'])
    inner = egg(.82); X = [-216, -136, -48, 44, 132, 216]; V = [poly((X[i], -34), ((X[i] + X[i + 1]) / 2, -62), (X[i + 1], -34), (X[i + 1], 34), ((X[i] + X[i + 1]) / 2, 62), (X[i], 34)).intersection(inner) for i in range(5)]
    L = [line(((X[i] + X[i + 1]) / 2, sg * 60), ((X[i] + X[i + 1]) * .71, sg * 260)) for i in range(5) for sg in (-1, 1)]
    for g in V + cut(inner.difference(fuse(*V)), L): p.add(T(g), 'shell2', 3.4); p.add(T(g.buffer(-26 if g.area > 5000 else -16)), 'yellow')
    p.ink(T(egg(1)).exterior, 6)
    fish(p, 250, 250, 1.3, 12, 'shell1', 'red', 'yellow'); fish(p, 1330, 510, 1.3, -8, 'yellow', 'purple', 'pink', -1); fish(p, 1395, 205, 1.25, 10, 'pink', 'purple', 'red', -1); fish(p, 325, 570, 1.15, -10, 'yellow', 'sea4', 'shell1'); fish(p, 1175, 740, 1.05, 4, 'shell1', 'red', 'yellow')
    for x, y, r in ((1236, 165, 28), (1262, 90, 20), (430, 160, 25), (468, 95, 19), (1530, 330, 28), (1480, 80, 22), (90, 170, 26), (60, 100, 18), (560, 200, 20), (120, 420, 24)): p.add(ell(x, y, r), 'sea1')
    return p

def ship():
    p = Pic('Pirate ship', sun='#fff2a6', gold='#ffd23e', orange='#ff9d3c', coral='#ff6f59', pink='#f58fb0', violet='#9a63b8', night='#5b4a9c', cream='#fff4dc', red='#d93636', wood1='#c98a4b', wood2='#9a5c2c', wood3='#64381b', sea1='#8fe0ea', sea2='#35a9c9', sea3='#1c6f9e', green='#4fa553')
    p.rays(800, 560, [1300, 760, 560, 390], 44, [('night', 'violet'), ('violet', 'pink'), ('coral', 'orange')], box(0, 0, W, 900))
    p.add(ell(800, 560, 390), 'gold'); p.add(ell(800, 560, 290), 'sun')
    p.cloud(210, 130, 1.25, 'cream', 'pink'); p.cloud(1390, 170, 1.35, 'cream', 'pink'); p.cloud(1480, 430, 1, 'sun', 'orange')
    p.many(cells(blob((-80, 860), (-60, 690), (60, 640), (170, 675), (270, 740), (360, 860)), 9, 4), ['green', 'wood1', 'green']); p.palm(110, 680, 210, 40, 'green', 'sea2', 'wood1', 'wood2', .95)
    deck = {560: 505, 805: 575, 1045: 530}; tops = {560: 150, 805: 62, 1045: 120}
    for a, b in (((1290, 392), (1045, 135)), ((1045, 135), (805, 80)), ((805, 80), (560, 165)), ((560, 165), (425, 470))): p.ink(line(a, b), 2)
    p.many(cut(poly((1130, 505), (1300, 372), (1318, 388), (1150, 545)), [line((1205, 380), (1240, 520))], 'x'), ['wood1', 'wood2'])
    for (a, b, d), c in ((((1292, 392), (1075, 180), (1130, 470)), ('cream', 'red')), (((1240, 432), (1072, 300), (1105, 505)), ('red', 'cream'))):
        g = Polygon(smooth([a, ((a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2 - 6), b], False) + smooth([b, ((b[0] + d[0]) / 2 + 22, (b[1] + d[1]) / 2), d], False)[1:] + smooth([d, ((a[0] + d[0]) / 2, (a[1] + d[1]) / 2 - 16), a], False)[1:]).buffer(0)
        p.many(cut(g, [line((1000, y), (1330, y + 70)) for y in range(180, 560, 62)], 'y'), c)
    sails = {560: ((190, 282, 62, 3), (302, 440, 88, 4)), 1045: ((165, 265, 66, 3), (285, 445, 94, 4)), 805: ((105, 200, 70, 3), (220, 350, 104, 6), (370, 520, 122, 6))}
    for m, L in sails.items():
        t, d = tops[m], deck[m] + 30; p.add(box(m - 13, t, m + 13, d), 'wood2')
        p.many(cut(Polygon(smooth([(m + 6, t - 10), (m + 40, t - 24), (m + 74, t - 6), (m + 112, t - 18)], False) + smooth([(m + 112, t + 28), (m + 74, t + 40), (m + 40, t + 22), (m + 6, t + 36)], False)).buffer(0), vcuts([m + 55]), 'x'), ['red', 'night']); p.add(ell(m, t - 10, 14), 'gold')
        for y0, y1, w, n in L:
            left = smooth([(m - w, y0), (m - w * 1.1, (y0 + y1) / 2), (m - w * 1.22, y1)], False); right = smooth([(m + w * 1.22, y1), (m + w * 1.1, (y0 + y1) / 2), (m + w, y0)], False); bot = smooth([(m - w * 1.22, y1), (m, y1 - 24), (m + w * 1.22, y1)], False)
            strips = cut(Polygon(left + bot[1:] + right[1:]).buffer(0), [curve((m + w * f, y0 - 20), (m + w * f * 1.12, (y0 + y1) / 2), (m + w * f * 1.22, y1 + 30)) for f in np.linspace(-1, 1, n + 1)[1:-1]], 'x')
            for i, q in enumerate(strips): p.many(cut(q, hcuts([(y0 + y1) / 2]) if y1 - y0 > 110 else [], 'y'), ['cream', 'red'] if i % 2 == 0 else ['red', 'cream'])
            p.add(box(m - w - 14, y0 - 11, m + w + 14, y0 + 11).buffer(3), 'wood1')
    x, y = 805, 282
    for a in (-32, 32): p.fixed(A.rotate(fuse(box(x - 74, y + 28, x + 74, y + 40), *[ell(x + sx * 76, y + 34 + sy * 8, 10) for sx in (-1, 1) for sy in (-1, 1)]), a, origin=(x, y + 34)), '#ffffff')
    p.fixed(fuse(ell(x, y - 8, 42, 38), box(x - 22, y + 14, x + 22, y + 48).buffer(4)).buffer(5).buffer(-5), '#ffffff')
    for s in (-1, 1): p.black(ell(x + s * 16, y - 4, 10.5, 12))
    p.black(poly((x, y + 10), (x - 6, y + 20), (x + 6, y + 20))); [p.ink(line((x + d, y + 32), (x + d, y + 50)), 2.4) for d in (-11, 0, 11)]
    p.add(fuse(ell(x, y - 30, 46, 26).intersection(box(0, 0, W, y - 24)), box(x - 52, y - 34, x + 52, y - 21).buffer(3)), 'red')
    p.add(poly((770, 92), (840, 92), (830, 132), (780, 132)), 'wood3')
    hull = Polygon([(418, 470), (500, 492), (598, 506), (602, 566), (800, 592), (985, 580), (990, 528), (1100, 512), (1205, 478)] + smooth([(1205, 478), (1180, 590), (1120, 710), (1050, 880)], False)[1:] + smooth([(520, 880), (462, 730), (430, 600), (418, 470)], False)).buffer(0)
    woods = ['wood1', 'wood2', 'wood1', 'wood3']
    for i, g in enumerate(cut(hull, [curve((380, 470 + o), (560, 520 + o), (800, 545 + o), (1040, 520 + o), (1260, 440 + o)) for o in range(-10, 330, 37)], 'y')):
        p.many(cut(g, [line((z, 0), (z - 6, 1000)) for z in range(400 + (i * 61) % 150, 1240, 150)], 'x'), woods[i % 4:] + woods[:i % 4])
    p.ink(hull.exterior, 6)
    for a, b, h in (((418, 474), (600, 510), 36), ((602, 570), (985, 586), 36), ((988, 532), (1207, 482), 36)):
        n = round((b[0] - a[0]) / 48); P = lambda t, d: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (12 * sin(pi * t) if b[0] - a[0] > 300 else 0) + d)
        p.many([poly(P(k / n, -h), P((k + 1) / n, -h), P((k + 1) / n, 0), P(k / n, 0)) for k in range(n)], ['gold', 'wood3'])
    for x, y in ((470, 570), (540, 586)): p.add(fuse(box(x - 26, y - 14, x + 26, y + 36), ell(x, y - 14, 26)), 'gold'); p.add(fuse(box(x - 14, y - 12, x + 14, y + 24), ell(x, y - 12, 14)), 'sun')
    for i, x in enumerate((665, 765, 865, 965, 1065)): y = 672 + 10 * sin(pi * i / 4); p.add(box(x - 30, y - 30, x + 30, y + 30), 'red'); p.add(ell(x, y, 20), 'night'); p.black(ell(x, y, 5))
    x, y = 1128, 596; p.add(fuse(line((x, y - 34), (x, y + 40)).buffer(11), line((x - 20, y - 18), (x + 20, y - 18)).buffer(9), curve((x - 34, y + 14), (x - 18, y + 38), (x, y + 44), (x + 18, y + 38), (x + 34, y + 14)).buffer(10)), 'night')
    p.add(box(-10, 850, W + 10, H + 10), 'sea3')
    for r in range(4):
        y, w = 860 + r * 58, 78
        for k in range(12): x = k * 2 * w - w * (r % 2) - 20; p.add(ell(x, y, w), ('sea2', 'sea3')[(r + k) % 2]); p.add(ell(x, y + 6, w * .5), ('sea1', 'sea1', 'cream')[(k + r) % 3])
    T = lambda g: place(g, 1385, 720, -14, 1.15)
    p.many([T(blob((-96, 10), (-150, 4), (-186, 34), (-140, 42), (-100, 36))), T(blob((-112, 22), (-146, 62), (-136, 104), (-104, 74), (-86, 32))), T(blob((-20, -52), (-14, -100), (8, -104), (34, -56)))], ['sea3'])
    p.many([T(g) for g in cut(blob((-122, 34), (-70, -28), (0, -66), (70, -48), (112, -8), (150, 6), (148, 20), (108, 24), (50, 12), (-20, 4), (-80, 36)), [curve((-140, 24), (-60, -4), (10, -24), (80, -4), (170, 12))], 'y')], ['sea2', 'cream']); p.add(T(blob((28, -8), (-4, 42), (18, 52), (62, 4))), 'sea3'); p.black(T(ell(98, -14, 5)))
    return p

def toucan():
    p = Pic('Jungle toucan', sky='#d9f4ff', water1='#a5e3f7', water2='#4fb9e3', water3='#2583bd', rock1='#b8aca0', rock2='#8a7c72', rock3='#5f544e', green1='#b7dd5b', green2='#5cb04a', green3='#2c7a3f', black='#3b3a5a', cream='#fff1c2', orange='#ff9a2e', red='#ef4b45', yellow='#ffd83d', pink='#f77fb0')
    p.rays(800, 180, [1200, 520, 330, 170], 22, [('water1', 'sky'), ('sky', 'water1'), ('cream', 'yellow')], box(0, 0, W, 330)); p.add(ell(800, 180, 170), 'yellow')
    for i, (y, c) in enumerate(((210, ('green1', 'green2')), (270, ('green2', 'green3')))):
        for k in range(11): x = k * 165 - 30 + i * 80; p.many(cut(ell(x, y, 105, 88), vcuts([x])), c)
    p.many(cells(blob((-60, 1050), (-60, 250), (120, 215), (330, 250), (430, 300), (470, 430), (440, 560), (480, 700), (460, 820), (380, 1050)), 34, 5), ['rock1', 'rock2', 'rock1', 'rock3']); p.many(cells(blob((720, 1050), (760, 760), (730, 560), (770, 420), (740, 300), (900, 230), (1200, 260), (1660, 220), (1660, 1050)), 34, 6), ['rock2', 'rock1', 'rock3', 'rock1'])
    fall = Polygon(smooth([(420, 292), (460, 430), (430, 560), (470, 700), (450, 860)], False) + smooth([(780, 860), (765, 700), (735, 560), (775, 420), (745, 292)], False)).buffer(0)
    for i, s in enumerate(cut(fall, [curve((x, 250), (x + 14, 420), (x - 10, 580), (x + 12, 720), (x, 900)) for x in range(472, 740, 46)], 'x')): p.many(cut(s, hcuts([330 + (i * 97) % 170 + 150 * j for j in range(4)]), 'y'), [('water1', 'cream', 'water2'), ('water2', 'water1', 'water3'), ('cream', 'water1', 'water2')][i % 3])
    pool = box(-10, 830, W + 10, H + 10); p.add(pool, 'water3')
    for i, (a, b) in enumerate(((760, 230), (610, 180), (460, 134), (310, 90))): p.many(cut(ell(610, 870, a, b).intersection(pool), vcuts([610 - a * .5, 610 + a * .5]) if i < 3 else [], 'x'), [('water2', 'water1'), ('water1', 'water2'), ('water3', 'water2'), ('water1',)][i])
    for x, y, r in ((440, 850, 46), (520, 868, 54), (610, 874, 60), (700, 866, 54), (780, 846, 46), (570, 830, 40), (660, 830, 40)): p.add(ell(x, y, r, r * .8), 'cream' if r != 54 else 'water1')
    for x, y, a, b, n, sd in ((90, 930, 150, 80, 6, 1), (330, 965, 90, 50, 4, 2), (880, 960, 110, 60, 5, 3)): p.many(cells(ell(x, y, a, b), n, sd), ['rock1', 'rock3', 'rock2'])
    p.many(cut(band([(860, 800), (1050, 742), (1300, 730), (1660, 640)], 84, 110), [line((x, 0), (x + 40, 1000)) for x in (960, 1090, 1210, 1340, 1480)], 'x'), ['rock3', 'rock2'])
    for i, (x, y, r) in enumerate(((1390, 905, 14), (1350, 925, 8), (1310, 920, 2))): p.many(cut(band([(1240, 610), (1300, 740), (x, y)], 74, 60), hcuts([770]), 'y'), ['black', ('red', 'yellow', 'orange')[i]])
    body = blob((1010, 330), (1050, 250), (1130, 232), (1200, 290), (1250, 420), (1310, 560), (1300, 670), (1200, 705), (1090, 660), (1035, 550), (1025, 430)); p.many(cells(body, 9, 4), ['black', 'water3', 'black']); p.ink(body.exterior, 6)
    p.many(cut(blob((1018, 350), (1060, 308), (1120, 340), (1140, 440), (1100, 530), (1046, 500), (1030, 420)), [curve((960, 430), (1060, 450), (1180, 420))], 'y'), ['cream', 'yellow'])
    wing = blob((1130, 400), (1210, 410), (1290, 540), (1345, 700), (1330, 760), (1240, 690), (1150, 590), (1115, 490)); rows = cut(wing, [curve((1040, 500), (1180, 520), (1330, 450)), curve((1060, 600), (1210, 620), (1360, 540)), curve((1100, 700), (1260, 700), (1400, 640))], 'y')
    for i, g in enumerate(rows): p.many(cut(g, [line((1120 + i * 40 + 58 * j, 300), (1180 + i * 40 + 58 * j, 900)) for j in range(-2, 4)], 'x'), [('water2', 'water3'), ('green2', 'water2'), ('water3', 'black'), ('black', 'water3')][i % 4])
    p.ink(wing.exterior, 5)
    up = blob((1052, 282), (960, 246), (850, 268), (775, 335), (752, 410), (800, 388), (900, 360), (1050, 356)); lo = blob((1050, 354), (900, 360), (815, 388), (850, 412), (950, 412), (1046, 394))
    p.many(cut(up, [curve((800, 200), (838, 300), (820, 440)), curve((880, 200), (915, 300), (900, 440)), curve((965, 200), (990, 300), (980, 440))], 'x'), ['red', 'orange', 'yellow', 'green1']); p.many(cut(lo, vcuts([930]), 'x'), ['orange', 'yellow']); p.ink(up.exterior, 5)
    p.add(ell(1100, 305, 36), 'orange'); p.white(ell(1100, 305, 17)); p.black(ell(1097, 305, 10))
    for x in (1120, 1150, 1205, 1235): p.add(ell(x, 738 - (x - 1120) * .05, 17, 32), 'orange')
    for a in ((-20, 60, 330, 130, 20, 'green3', 'green2'), (-20, 40, 300, 120, 62, 'green2', 'green1'), (150, -20, 280, 110, 80, 'green3', 'green2'), (1620, 40, 340, 130, 160, 'green3', 'green2'), (1620, 30, 310, 120, 118, 'green2', 'green1'), (1440, -30, 260, 110, 96, 'green3', 'green1'), (1630, 1010, 380, 140, 205, 'green2', 'green3'), (1630, 1020, 330, 130, 240, 'green1', 'green2'), (1300, 1040, 260, 110, 250, 'green3', 'green2'), (-20, 1010, 260, 110, 300, 'green2', 'green1'), (1080, 1040, 240, 100, 285, 'green2', 'green1')): p.leaf(*a[:5], a[5], a[6], 3)
    p.flower(300, 880, 62, 'pink', 'yellow'); p.flower(1420, 880, 66, 'red', 'yellow', rot=.4); p.flower(200, 170, 56, 'red', 'yellow', rot=.8); p.flower(980, 910, 56, 'pink', 'yellow', rot=.2)
    for sg in (-1, 1): p.add(place(blob((4, 0), (50, -62), (86, -40), (60, 4)), 610, 190, 0, 1, sg), 'orange'); p.add(place(blob((4, 4), (56, 8), (62, 48), (26, 50)), 610, 190, 0, 1, sg), 'yellow')
    p.black(ell(610, 192, 7, 36)); return p

def tiger():
    p = Pic('Tiger', sun='#fff0a0', gold='#ffce4a', peach='#ffb27a', pink='#ff8f8f', green1='#c3e05e', green2='#74bb48', green3='#3a8a45', green4='#1f5c3a', orange='#f98a26', orange2='#ffb04f', dark='#4a3344', cream='#fff5e0', nose='#f27a92', sky='#9be0ea', sky2='#58b8d0')
    p.rays(800, 420, [1300, 720, 480, 0.1], 26, [('sky', 'sky2'), ('gold', 'sky'), ('sun', 'gold')], off=.06)
    for a in ((-30, 30, 420, 150, 28, 'green3', 'green2'), (60, -40, 360, 140, 66, 'green4', 'green3'), (330, -50, 280, 120, 84, 'green3', 'green1'), (1630, 30, 420, 150, 152, 'green3', 'green2'), (1540, -40, 360, 140, 114, 'green4', 'green3'), (1270, -50, 280, 120, 96, 'green3', 'green1'), (-30, 420, 330, 130, 5, 'green2', 'green1'), (1630, 420, 330, 130, 175, 'green2', 'green1')): p.leaf(*a, 3)
    M = lambda g, c, lw=2.6: (p.add(g, c, lw), p.add(mirror(g), c, lw))
    body = blob((330, 1060), (350, 760), (440, 600), (600, 520), (1000, 520), (1160, 600), (1250, 760), (1270, 1060)); p.add(body, 'orange')
    for q in ([(1262, 760), (1180, 740), (1110, 760)], [(1268, 850), (1180, 820), (1100, 850)], [(1210, 660), (1140, 650), (1080, 690)], [(1275, 940), (1200, 910), (1120, 940)]): M(band(q, 48, 8), 'dark')
    p.ink(body.exterior, 6); chest = blob((640, 740), (960, 740), (990, 900), (940, 1060), (660, 1060), (610, 900)); p.many(cut(chest, [curve((560, 850), (800, 900), (1040, 850))], 'y'), ['cream', 'orange2'])
    for sg in (0, 1):
        F = (lambda g: g) if sg == 0 else mirror
        p.add(F(ell(1040, 262, 92, 90)), 'dark'); p.add(F(ell(1034, 270, 62, 62)), 'nose'); p.add(F(ell(1026, 290, 36, 40)), 'cream')
    head = blob((800, 212), (960, 236), (1080, 320), (1128, 460), (1110, 600), (1010, 720), (800, 775), (590, 720), (490, 600), (472, 460), (520, 320), (640, 236)); p.add(head, 'orange', 6)
    p.add(blob((800, 330), (860, 380), (872, 520), (800, 560), (728, 520), (740, 380)), 'orange2')
    M(blob((1110, 560), (1140, 650), (1060, 745), (930, 770), (880, 690), (960, 600)), 'cream'); M(blob((860, 372), (930, 330), (1010, 370), (1000, 420), (900, 430)), 'cream')
    p.add(band([(800, 222), (800, 290), (800, 360)], 44, 14), 'dark')
    for q in ([(872, 226), (900, 282), (892, 336)], [(950, 240), (990, 290), (990, 340)], [(1040, 290), (1064, 350), (1050, 410)], [(1124, 440), (1070, 446), (1012, 470)], [(1120, 520), (1060, 516), (990, 530)], [(1118, 610), (1060, 592), (1000, 606)], [(1085, 690), (1040, 660), (990, 668)]): M(band(q, 46, 10), 'dark')
    for sg in (0, 1):
        F = (lambda g: g) if sg == 0 else mirror
        p.add(F(place(blob((-62, 6), (-20, -34), (30, -34), (64, -10), (30, 28), (-20, 30)), 915, 462, 8)), 'green1', 5); p.black(F(ell(910, 460, 17, 22))); p.white(F(ell(916, 452, 6)))
    M(blob((800, 588), (880, 572), (940, 630), (910, 710), (830, 716), (800, 680)), 'cream'); p.add(blob((735, 712), (800, 700), (865, 712), (850, 778), (800, 796), (750, 778)), 'peach')
    p.add(blob((728, 548), (800, 536), (872, 548), (850, 592), (800, 624), (750, 592)), 'nose', 4); p.ink(line((800, 620), (800, 690)), 5); p.ink(curve((710, 690), (755, 715), (800, 690), (845, 715), (890, 690)), 5)
    for sg in (-1, 1): [p.black(ell(800 + sg * x, y, 4.5)) for x, y in ((60, 640), (90, 655), (64, 670))]; [p.ink(curve((800 + sg * 100, 640 + k * 18), (800 + sg * 210, 624 + k * 34), (800 + sg * 330, 640 + k * 52)), 2.4) for k in range(3)]
    for x in (560, 1040):
        paw = blob((x - 120, 960), (x - 100, 860), (x, 830), (x + 100, 860), (x + 120, 960), (x, 1010)); p.many(cut(paw, [curve((x - 160, 890), (x, 850), (x + 160, 890))], 'y'), ['orange', 'orange2']); [p.add(ell(x + d, 940, 38, 44), 'cream') for d in (-78, 0, 78)]
    rnd = random.Random(4)
    for k in range(30):
        x = k * 56 - 10 + rnd.randint(-10, 10); mid = abs(x - 800) / 800; h = 120 + 330 * mid ** 1.4 + rnd.randint(0, 70); l = rnd.randint(-60, 60); p.add(band([(x, 1040), (x + l * .3, 1010 - h * .5), (x + l, 1000 - h)], 62, 6), ('green2', 'green3', 'green1', 'green4')[rnd.randint(0, 3)])
    p.flower(150, 900, 60, 'pink', 'gold'); p.flower(1440, 880, 62, 'cream', 'gold', rot=.5); p.flower(330, 960, 48, 'cream', 'gold', rot=.3); p.flower(1290, 960, 50, 'pink', 'gold'); return p

def racecar():
    p = Pic('Race car', sky1='#cdefff', sky2='#8fd3f5', sun='#ffe066', city1='#b9b3dd', city2='#8d84c4', city3='#5f579b', lit='#fff3b0', red='#e83a3a', red2='#a8202c', white='#ffffff', yellow='#ffc92e', orange='#ff8a2a', grey1='#c3c8d2', grey2='#7f8696', dark='#3c4152', green='#62b553')
    p.rays(1250, 230, [1800, 620, 400, 230, 120], 22, [('sky1', 'sky2'), ('sky2', 'sky1'), ('sky1', 'sky2'), ('yellow', 'sun')], box(0, 0, W, 640)); p.add(ell(1250, 230, 120), 'sun'); p.cloud(300, 120, 1.3, 'white', 'city1'); p.cloud(880, 90, 1.05, 'white', 'city1')
    rnd = random.Random(8); x = -30; i = 0
    while x < W:
        w = rnd.choice((118, 156, 194)); h = rnd.randint(210, 430); c = ('city1', 'city2', 'city3')[i % 3]; p.add(box(x, 600 - h, x + w, 640), c)
        if i % 3 == 1: p.add(poly((x + 20, 600 - h), (x + w / 2, 540 - h), (x + w - 20, 600 - h)), 'orange')
        n = round((w - 4) / 38)
        for a in range(n):
            for b in range(int((h - 60) / 50)):
                if rnd.random() < .8: X, Y = x + 8 + a * (w - 12) / n, 622 - h + b * 50; p.add(box(X, Y, X + 26, Y + 33), rnd.choice(('lit', 'lit', 'sky2', 'yellow')))
        x += w + rnd.choice((0, 0, 14)); i += 1
    for k in range(9): x = k * 200 - 30; p.many(cut(ell(x, 610, 110, 60), vcuts([x])), ['green'])
    p.many([box(x, 600, x + 100, 668) for x in range(-20, W, 100)], ['white', 'red']); p.many([box(x, 668, x + 160, 706) for x in range(-60, W, 160)], ['grey1', 'yellow'])
    road = box(-10, 706, W + 10, 1010); p.many(cut(road, [line((-10, 790), (1610, 790)), line((-10, 930), (1610, 930))], 'y'), ['grey2', 'dark', 'grey2']); p.many([poly((x, 846), (x + 120, 846), (x + 100, 880), (x - 20, 880)) for x in range(30, W, 230)], ['white'])
    p.many([poly((x, 946), (x + 90, 946), (x + 74, 1010), (x - 16, 1010)) for x in range(-20, W + 40, 90)], ['red', 'white'])
    # finish banner
    for x in (70, 1490): p.many(cut(box(x, 330, x + 34, 706), hcuts([430, 530, 620]), 'y'), ['red', 'white'])
    for r in range(2): p.many([box(104 + k * 63, 318 + r * 48, 167 + k * 63, 366 + r * 48) for k in range(22)], ['white', 'dark'] if r else ['dark', 'white'])
    # car, facing right
    p.black(ell(810, 868, 600, 26)); p.many(cut(poly((215, 560), (380, 560), (392, 596), (225, 596)), vcuts([300]), 'x'), ['red2', 'yellow']); p.add(poly((290, 594), (330, 594), (350, 690), (305, 690)), 'dark')
    body = blob((232, 800), (222, 700), (290, 650), (470, 632), (600, 610), (820, 616), (1010, 640), (1210, 690), (1370, 760), (1400, 820), (1340, 850), (800, 862), (300, 852)); g = cut(body, [curve((150, 740), (500, 716), (900, 722), (1250, 760), (1500, 800)), curve((150, 806), (600, 790), (1000, 796), (1500, 838))], 'y')
    for r, q in enumerate(g): p.many(cut(q, [line((x + 40, 500), (x - 30, 950)) for x in ((470, 640, 850, 1080, 1230) if r == 0 else (560, 760, 960, 1120) if r == 1 else (620, 860))], 'x'), [('red', 'red', 'orange'), ('yellow', 'orange'), ('red2', 'dark')][r])
    p.ink(body.exterior, 6)
    top = blob((470, 640), (560, 548), (700, 506), (850, 520), (980, 590), (1030, 646), (760, 660)); p.add(top, 'red', 5)
    p.many(cut(blob((545, 622), (610, 556), (710, 532), (820, 542), (930, 596), (975, 634), (760, 640)), [line((700, 480), (680, 700)), line((838, 480), (868, 700))], 'x'), ['sky2', 'sky1', 'sky2'])
    p.add(ell(716, 742, 74, 62), 'white', 5); q = [(716 + cos(pi * k / 5 - pi / 2) * (50 if k % 2 == 0 else 22), 744 + sin(pi * k / 5 - pi / 2) * (50 if k % 2 == 0 else 22)) for k in range(10)]; p.add(Polygon(q), 'yellow')
    p.add(blob((1270, 716), (1340, 742), (1380, 784), (1330, 780), (1280, 752)), 'lit'); p.add(blob((226, 712), (262, 704), (266, 752), (226, 760)), 'orange'); p.add(poly((1180, 846), (1430, 846), (1420, 878), (1190, 878)), 'dark')
    for i, (y, l) in enumerate(((792, 150), (830, 110))): p.many(cut(band([(232, y), (170, y - 6), (222 - l, y + 4)], 44, 8), vcuts([165]), 'x'), ['yellow', 'red'] if i else ['orange', 'yellow'])
    for x in (420, 1140):
        p.add(ell(x, 822, 116), 'dark', 5); n = 12
        p.many([ell(x, 822, 116).difference(ell(x, 822, 84)).intersection(poly((x, 822), (x + 300 * cos(a), 822 + 300 * sin(a)), (x + 300 * cos(a + pi / n), 822 + 300 * sin(a + pi / n)))) for a in [2 * pi * k / n for k in range(n)]], ['grey2'])
        p.add(ell(x, 822, 84), 'grey1'); [p.add(ell(x, 822, 72).intersection(poly((x + 22 * cos(a + .55), 822 + 22 * sin(a + .55)), (x + 300 * cos(a), 822 + 300 * sin(a)), (x + 300 * cos(a + 1.05), 822 + 300 * sin(a + 1.05)))), 'grey2') for a in [2 * pi * k / 5 for k in range(5)]]; p.add(ell(x, 822, 20), 'red')
    return p

def dragon():
    p = Pic('Dragon castle', sky1='#ffe9b8', sky2='#ffc98a', sky3='#f79a86', sky4='#c97bb0', sky5='#8a63b0', stone1='#d8d0dc', stone2='#aea3bb', stone3='#7e7392', roof='#3f6fc4', roof2='#6ea3ea', green1='#9ad15c', green2='#4f9f4c', dragon1='#e2483f', dragon2='#a82a3c', belly='#ffd66b', fire='#ff8a1f')
    p.rays(1250, 260, [1700, 900, 650, 430, 250], 30, [('sky5', 'sky4'), ('sky4', 'sky3'), ('sky3', 'sky2'), ('sky2', 'sky1')], box(0, 0, W, 900)); p.add(ell(1250, 260, 250), 'sky1'); p.cloud(1430, 90, 1.1, 'sky1', 'sky2'); p.cloud(150, 330, 1.2, 'sky2', 'sky3')
    for q, c, xs in (([(-50, 1100), (-50, 640), (110, 540), (260, 640), (420, 560), (600, 700), (820, 640), (1000, 760), (1660, 640), (1660, 1100)], ('stone3', 'sky5'), range(80, W, 130)),): p.many(cut(poly(*q), [line((x, 400), (x - 120, 1100)) for x in xs], 'x'), c)
    hill = blob((-80, 1200), (-60, 880), (200, 820), (520, 800), (800, 730), (1150, 700), (1480, 740), (1680, 860), (1680, 1200)); p.many(cut(hill, [curve((-200, 960), (400, 880), (900, 880), (1800, 960)), curve((300, 700), (420, 860), (380, 1400)), curve((700, 700), (760, 860), (700, 1400)), curve((1350, 650), (1400, 860), (1460, 1400))]), ['green1', 'green2'])
    def tower(x, w, y0, y1, seed, top=True, roof=0):
        rows = round((y1 - y0) / 44); r = random.Random(seed)
        for k in range(rows):
            a, b = y0 + (y1 - y0) * k / rows, y0 + (y1 - y0) * (k + 1) / rows; n = max(2, round(w / 60)); off = (k % 2) * w / n / 2
            p.many(cut(box(x, a, x + w, b), vcuts([x + off + w / n * j for j in range(1 if not off else 0, n + 1)]), 'x'), r.sample(['stone1', 'stone2', 'stone1', 'stone3'], 4))
        p.ink(box(x, y0, x + w, y1).exterior, 5)
        if top: n = max(3, round(w / 46)); s = (w + 28) / (2 * n - 1); p.add(box(x - 14, y0 - 30, x + w + 14, y0 + 4), 'stone2'); [p.add(box(x - 14 + 2 * k * s, y0 - 62, x - 14 + (2 * k + 1) * s, y0 - 30), 'stone1') for k in range(n)]
        if roof: g = poly((x - 24, y0 - 28), (x + w + 24, y0 - 28), (x + w / 2, y0 - 28 - roof)); p.many(cut(g, [line((x + w / 2, y0 - 30 - roof), (x + w * f, y0)) for f in (.3, .7)] if w > 90 else vcuts([x + w / 2]), 'x'), ['roof2', 'roof', 'roof2']); p.ink(g.exterior, 5); X, Y = x + w / 2, y0 - 28 - roof; p.ink(line((X, Y), (X, Y - 60)), 5); p.add(poly((X, Y - 62), (X + 62, Y - 40), (X, Y - 18)), 'belly')
    win = lambda x, y, k=1: (p.add(fuse(box(x - 20 * k, y, x + 20 * k, y + 40 * k), ell(x, y, 20 * k)), 'sky5'), p.add(fuse(box(x - 11 * k, y + 2, x + 11 * k, y + 31 * k), ell(x, y + 2, 11 * k)), 'belly'))
    tower(1105, 150, 520, 720, 1, False, 110); win(1180, 545, 1.05); tower(900, 560, 620, 850, 2); tower(860, 120, 520, 870, 3, False, 160); win(920, 580); tower(1420, 120, 520, 870, 4, False, 160); win(1480, 580); tower(1000, 90, 560, 700, 5); tower(1290, 90, 560, 700, 6)
    p.add(fuse(box(1105, 760, 1255, 852), ell(1180, 760, 75)), 'stone3', 5); p.many(cut(fuse(box(1128, 764, 1232, 852), ell(1180, 764, 52)), vcuts([1162, 1198]) + hcuts([800])), ['dragon2', 'fire']); win(1010, 730); win(1350, 730)
    p.many(cut(poly((1105, 852), (1255, 852), (1330, 1010), (1010, 1010)), hcuts([890, 940]), 'y'), ['sky2', 'sky1', 'sky2'])
    for x, y, h in ((90, 960, 210), (230, 985, 170), (820, 970, 160), (1560, 960, 220), (1430, 985, 160), (380, 975, 150)): p.pine(x, y, h, 'green2', 'green1', 'dragon2')
    # dragon: far wing, tail and body, near wing, head, fire
    def wing(sx, sy, tips, cols):
        for i in range(len(tips) - 1):
            a, b = tips[i], tips[i + 1]; m = ((a[0] + b[0]) / 2 * .86 + sx * .14, (a[1] + b[1]) / 2 * .86 + sy * .14); g = Polygon([(sx, sy)] + smooth([a, m, b], False)).buffer(0); p.many(cut(g, [curve(*[(sx + (q[0] - sx) * .56, sy + (q[1] - sy) * .56) for q in ((a[0] * 1.2 - b[0] * .2, a[1] * 1.2 - b[1] * .2), m, (b[0] * 1.2 - a[0] * .2, b[1] * 1.2 - a[1] * .2))])]), cols[i % 2])
        for q in tips: p.fixed(band([(sx, sy), ((sx + q[0]) / 2 + 4, (sy + q[1]) / 2 - 4), q], 17, 5), '#7d1f33')
    wing(560, 330, [(700, 30), (800, 90), (850, 190), (820, 300)], (('belly', 'fire'), ('fire', 'belly')))
    up, lo, ac = tube([(70, 640), (130, 540), (230, 520), (330, 570), (430, 540), (520, 430), (640, 380), (740, 400), (800, 330), (830, 240)], [14, 44, 62, 80, 110, 170, 175, 130, 96, 92], 14)
    for t in np.linspace(.12, .93, 15): i = int(t * 125)
    crest = [ac(t) for t in np.linspace(.1, .95, 17)]
    for l in crest: a, m = l.coords[0], l.coords[1]; d = math.hypot(a[0] - m[0], a[1] - m[1]); u = ((a[0] - m[0]) / d, (a[1] - m[1]) / d); e = up.intersection(l); q = max(e.coords, key=lambda c: math.hypot(c[0] - m[0], c[1] - m[1])) if e.geom_type == 'LineString' and not e.is_empty else m; p.add(poly((q[0] + u[1] * 26 - u[0] * 8, q[1] - u[0] * 26 - u[1] * 8), (q[0] + u[0] * 44, q[1] + u[1] * 44), (q[0] - u[1] * 26 - u[0] * 8, q[1] + u[0] * 26 - u[1] * 8)), 'belly')
    p.add(blob((86, 640), (20, 640), (40, 720), (74, 770), (120, 720), (124, 650)), 'fire')
    legs = ((blob((520, 460), (610, 470), (620, 570), (570, 640), (510, 620), (500, 540)), (560, 650)), (blob((680, 430), (750, 430), (770, 520), (740, 580), (690, 560)), (742, 590)))
    for g, (x, y) in legs: p.many(cut(g, hcuts([540]), 'y'), ['dragon1', 'dragon2']); [p.add(poly((x + d - 16, y - 16), (x + d + 16, y - 16), (x + d, y + 34)), 'belly') for d in (-34, 0, 34)]
    p.many(cut(up, [ac(t, .012) for t in np.linspace(.08, .95, 17)]), ['dragon1', 'dragon2']); p.many(cut(lo, [ac(t) for t in np.linspace(.08, .95, 17)]), ['belly', 'sky2']); p.ink(fuse(up, lo).buffer(.5).exterior, 6)
    wing(600, 350, [(300, 60), (210, 170), (200, 300), (290, 400), (400, 430)], (('fire', 'belly'), ('belly', 'fire')))
    p.add(blob((770, 190), (720, 130), (700, 80), (760, 110), (810, 160)), 'belly'); p.add(blob((830, 170), (800, 110), (800, 60), (850, 100), (880, 160)), 'belly')
    p.many(cut(blob((900, 270), (1000, 262), (1090, 276), (1060, 310), (960, 330), (870, 320)), vcuts([975]), 'x'), ['dragon2', 'dragon1']); p.many(cut(blob((770, 220), (800, 160), (880, 140), (970, 170), (1070, 200), (1110, 235), (1080, 268), (980, 262), (900, 280), (850, 330), (780, 300)), [curve((900, 100), (930, 210), (890, 340))], 'x'), ['dragon1', 'dragon2'], 4)
    [p.white(poly((x, 262), (x + 20, 262), (x + 10, 284))) for x in (960, 1000, 1040)]; p.white(ell(890, 198, 22, 18)); p.black(ell(896, 199, 9, 13)); p.black(ell(1080, 226, 7, 5))
    p.many([blob((1084, 282), (1170, 226), (1270, 196), (1258, 232), (1370, 222), (1330, 262), (1420, 290), (1340, 306), (1370, 352), (1280, 338), (1270, 372), (1180, 338)), blob((1096, 284), (1180, 254), (1250, 244), (1300, 268), (1290, 306), (1210, 316))], ['fire', 'belly'], 4); p.add(blob((1108, 286), (1170, 270), (1236, 280), (1180, 300)), 'sky1'); return p

def peacock():
    p = Pic('Peacock', sky1='#dff5ff', sky2='#a9e0f5', green1='#c9e66b', green2='#79c14c', green3='#2f8f4e', teal='#1f9f98', blue1='#6bb8f2', blue2='#2f7bd9', blue3='#1d3f9e', gold='#ffd23f', orange='#f79a34', brown='#9a6136', purple='#8458c0', pink='#f78fb8', cream='#fff4da')
    p.rays(800, 700, [1300, 900, 640], 40, [('sky2', 'sky1'), ('sky1', 'sky2')])
    p.add(ell(800, 700, 640).intersection(box(0, 0, W, 900)), 'sky1')
    for k in range(9): x = k * 200; p.many(cut(ell(x, 800, 130, 96), vcuts([x])), ['green2', 'green3'])
    lawn = box(-10, 820, W + 10, 1010); p.many(cut(lawn, [line((800 + k * 60, 600), (800 + k * 260, 1010)) for k in range(-6, 7)] + hcuts([900]), 'x'), ['green1', 'green2'])
    cx, cy = 800, 770
    for R, n, L, w, off in ((620, 19, 210, 96, 0), (470, 16, 200, 92, .5), (325, 12, 180, 86, 0)):
        for k in range(n):
            a = pi + (k + (.5 if off else 0)) / (n - (0 if off else 1)) * pi * 1.0 if not off else pi + (k + .5) / n * pi; X, Y = cx + R * cos(a), cy + R * sin(a) * .98; d = math.degrees(a)
            T = lambda g: place(g, X, Y, d); p.add(T(blob((-L * .75, 0), (-L * .3, -w * .4), (L * .28, -w * .5), (L * .5, 0), (L * .28, w * .5), (-L * .3, w * .4))), ('green3', 'teal')[k % 2] if R != 470 else ('green2', 'green3')[k % 2], 3.2)
            p.add(T(ell(L * .16, 0, L * .27, w * .36)), 'gold' if R != 470 else 'orange'); p.add(T(ell(L * .15, 0, L * .17, w * .235)), 'blue1' if k % 2 else 'teal'); p.add(T(ell(L * .12, 0, 19)), 'blue3' if R != 470 else 'purple')
    base = ell(cx, cy, 215, 205).intersection(box(0, 0, W, 800)); p.many(cut(base, [line((cx, cy), (cx + 900 * cos(a), cy + 900 * sin(a))) for a in np.linspace(pi, 2 * pi, 12)[1:-1]] + [ell(cx, cy, 130).exterior]), ['green2', 'gold', 'teal', 'orange'])
    for sg in (-1, 1): p.many(cut(blob((800 + sg * 60, 640), (800 + sg * 150, 700), (800 + sg * 165, 820), (800 + sg * 90, 900), (800 + sg * 40, 860)), hcuts([700, 760, 820]), 'y'), ['brown', 'orange', 'brown', 'cream'])
    for x in (745, 855): p.add(box(x - 11, 890, x + 11, 965), 'orange'); [p.add(place(ell(0, 22, 12, 28), x, 955, r), 'orange') for r in (-50, 0, 50)]
    body = blob((800, 330), (850, 370), (862, 470), (905, 600), (935, 740), (900, 860), (800, 910), (700, 860), (665, 740), (695, 600), (738, 470), (750, 370))
    p.add(body, 'blue2')
    for r in range(8):
        y = 850 - r * 58; w = 50
        for k in range(-4, 5): g = ell(800 + k * 2 * w * .62 + (r % 2) * w * .62, y, w * .62 + 1, 46).intersection(body); p.add(g, ('blue1', 'blue2', 'teal', 'blue3')[(k + r * 2) % 4])
    p.ink(body.exterior, 6); p.add(blob((800, 268), (862, 290), (878, 350), (845, 405), (800, 418), (755, 405), (722, 350), (738, 290)), 'blue2', 5)
    for sg in (-1, 1): p.add(ell(800 + sg * 34, 335, 27, 25), 'cream'); p.black(ell(800 + sg * 32, 337, 13, 15)); p.white(ell(800 + sg * 28, 331, 4.5))
    p.add(poly((776, 362), (824, 362), (800, 412)), 'gold')
    for k in range(-2, 3): a = -pi / 2 + k * .3; X, Y = 800 + 118 * cos(a), 290 + 118 * sin(a); p.ink(line((800, 275), (X, Y)), 5); p.add(ell(X, Y, 21), ('gold', 'purple')[k % 2])
    for x, y, c, r in ((90, 900, 'pink', 0), (250, 955, 'purple', .3), (400, 910, 'pink', .6), (1210, 910, 'purple', 0), (1360, 955, 'pink', .4), (1520, 900, 'purple', .2), (560, 965, 'orange', .1), (1040, 965, 'orange', .5)): p.flower(x, y, 58, c, 'gold', rot=r)
    return p

def trex():
    p = Pic('T. rex', sky1='#ffe7a3', sky2='#ffc36b', sky3='#ff9463', smoke1='#b9a7bd', smoke2='#8d7a97', rock1='#a5745a', rock2='#7b5145', lava='#ff5a2b', lava2='#ffce3a', green1='#b5dc5f', green2='#5fb350', green3='#2b7f4c', dino1='#6cc08b', dino2='#3b9a86', dino3='#e8f0b0', water='#5cc3e0')
    p.rays(330, 300, [1900, 900, 640, 430, 270, 150], 26, [('sky3', 'sky2'), ('sky2', 'sky3'), ('sky1', 'sky2'), ('sky2', 'sky1'), ('sky1', 'lava2')], box(0, 0, W, 760)); p.add(ell(330, 300, 150), 'lava2')
    for x, y, r, c in ((1180, 120, 90, 'smoke2'), (1290, 60, 100, 'smoke1'), (1420, 40, 100, 'smoke2'), (1120, 40, 80, 'smoke1'), (1230, 180, 60, 'smoke1'), (1090, 150, 58, 'smoke2'), (1540, 80, 90, 'smoke1')): p.many(cut(ell(x, y, r), [curve((x - 140, y + 20), (x, y - 14), (x + 140, y + 26))], 'y'), [c, 'smoke1' if c == 'smoke2' else 'smoke2'])
    vol = poly((760, 780), (930, 560), (1080, 330), (1130, 250), (1270, 250), (1340, 360), (1480, 570), (1660, 760), (1660, 800), (760, 800)); p.many(cells(vol, 34, 3), ['rock1', 'rock2', 'rock1', 'smoke2']); p.ink(vol.exterior, 5)
    for q, a, b in (([(1165, 250), (1140, 380), (1180, 500), (1130, 640), (1160, 790)], 62, 96), ([(1235, 250), (1270, 380), (1340, 480), (1360, 620), (1440, 790)], 56, 84)): l, r, ac = tube(q, [a, b]); [p.many(cut(h, [ac(t) for t in (.2, .4, .6, .8)]), c) for h, c in ((l, ('lava', 'lava2')), (r, ('lava2', 'lava')))]
    p.add(ell(1200, 252, 76, 24), 'lava2', 4); [p.add(blob((x, y), (x + 20, y + 26), (x, y + 44), (x - 20, y + 26)), 'lava') for x, y in ((1050, 200), (1360, 210), (1200, 300 - 110))]
    for i, (y, c) in enumerate(((730, ('green3', 'green2')), (790, ('green2', 'green1')))): p.many(cut(Polygon([(-20, 1100)] + [(x, y + 26 * sin(x / 130 + i * 2)) for x in range(-20, W + 40, 20)] + [(W + 20, 1100)]).buffer(0), vcuts(range(140 + i * 90, W, 230)), 'x'), c)
    l, r, ac = tube([(1660, 830), (1400, 850), (1250, 900), (1000, 940), (900, 1040)], [60, 90, 120, 170, 230]); [p.many(cut(h, [ac(t) for t in (.25, .5, .75)]), c) for h, c in ((l, ('water', 'smoke1')), (r, ('smoke1', 'water')))]
    p.palm(90, 800, 300, 50, 'green2', 'green3', 'rock1', 'rock2', 1.25); p.palm(1530, 830, 270, -50, 'green3', 'green1', 'rock2', 'rock1', 1.15)
    # dinosaur, facing left
    T = lambda g: A.translate(g, 60, 30)
    far = [(blob((770, 640), (880, 640), (890, 780), (850, 860), (780, 850), (750, 760)), 'dino2'), (fuse(box(790, 830, 850, 930), blob((740, 960), (760, 910), (850, 905), (870, 960))), 'dino2')]; [p.add(T(g), c) for g, c in far[::-1]]
    up, lo, ac = tube([(520, 250), (610, 330), (690, 430), (810, 510), (950, 540), (1090, 520), (1220, 440), (1330, 400), (1440, 430)], [150, 170, 215, 300, 310, 230, 140, 78, 16], 14)
    p.many([T(g) for g in cut(up, [ac(t, .02) for t in np.linspace(.07, .93, 15)])], ['dino2', 'dino1', 'dino1']); p.many([T(g) for g in cut(lo, [ac(t) for t in np.linspace(.1, .92, 11)])], ['dino3', 'dino1']); p.ink(T(fuse(up, lo).buffer(.5)).exterior, 6)
    p.many([T(g) for g in cut(blob((900, 540), (1020, 540), (1060, 660), (1010, 780), (930, 820), (860, 760), (850, 640)), [curve((800, 640), (950, 670), (1100, 620)), curve((800, 740), (950, 760), (1100, 720))], 'y')], ['dino1', 'dino2'], 4); p.add(T(fuse(poly((900, 780), (990, 780), (1000, 900), (930, 920)), blob((860, 960), (880, 890), (1000, 880), (1020, 960)))), 'dino1', 4)
    for x0, dx in ((872, 50), (756, 44)): [p.add(T(poly((x0 + k * dx, 936), (x0 + k * dx + 36, 936), (x0 + k * dx + 14, 976))), 'dino3') for k in range(3)]
    p.add(T(band([(660, 540), (600, 590), (560, 570)], 52, 40)), 'dino1', 4); [p.add(T(poly((548 - k * 4, 552 + k * 24), (548 - k * 4, 580 + k * 24), (508 - k * 4, 574 + k * 26))), 'dino3') for k in range(2)]
    p.add(T(blob((300, 300), (420, 300), (560, 280), (570, 380), (420, 400), (320, 380))), 'lava')
    p.many([T(g) for g in cut(blob((560, 300), (600, 360), (570, 440), (470, 470), (350, 452), (322, 412), (430, 402), (510, 372)), vcuts([460]), 'x')], ['dino1', 'dino3'], 4)
    p.many([T(g) for g in cut(blob((640, 250), (600, 150), (500, 110), (390, 130), (290, 190), (262, 260), (290, 312), (420, 318), (540, 322), (620, 330)), [curve((330, 60), (400, 210), (370, 380)), curve((500, 60), (490, 200), (530, 380))], 'x')], ['dino1', 'dino2', 'dino1'], 5)
    for k in range(6): p.white(T(poly((300 + k * 38, 312), (326 + k * 38, 312), (312 + k * 38, 346))))
    for k in range(4): p.white(T(poly((360 + k * 38, 412), (386 + k * 38, 408), (372 + k * 38, 380))))
    p.add(T(ell(470, 190, 30, 27)), 'lava2', 4); p.black(T(ell(464, 192, 9, 18))); p.black(T(ell(300, 230, 9, 6))); p.ink(T(curve((425, 165), (470, 145), (515, 165))), 7)
    for a in ((40, 1010, 300, 110, -70, 'green3', 'green2'), (60, 1020, 300, 110, -35, 'green2', 'green1'), (330, 1030, 240, 90, -110, 'green3', 'green1'), (340, 1030, 240, 90, -60, 'green2', 'green3'), (1250, 1030, 260, 100, -120, 'green2', 'green1'), (1270, 1030, 260, 100, -75, 'green3', 'green2'), (1560, 1020, 300, 110, -110, 'green2', 'green3'), (1290, 1030, 250, 96, -32, 'green1', 'green2')): p.leaf(*a, 2)
    for x, y, s in ((760, 130, 1), (900, 60, .8)): [p.add(place(g, x, y, -8, s), c) for g, c in ((blob((0, 0), (-60, -56), (-150, -40), (-80, 10)), 'rock1'), (blob((0, 0), (70, -60), (150, -30), (76, 14)), 'rock1'), (blob((-40, -4), (10, -18), (70, 6), (10, 24)), 'smoke2'), (blob((-34, -14), (-110, 8), (-40, 14)), 'lava2'))]
    return p

def balloons():
    p = Pic('Hot-air balloons', sky1='#e3f6ff', sky2='#a8def6', sky3='#6fc0ea', snow='#ffffff', mount1='#a9a5d6', mount2='#7a74b8', mount3='#4f4a8c', green1='#bfe068', green2='#6dbb52', green3='#2f8450', lake='#3f9fd4', red='#ee4b4b', orange='#ff9a35', yellow='#ffd93d', pink='#f985b5', purple='#8c5cc9')
    p.rays(800, 620, [1300, 760, 520], 34, [('sky3', 'sky2'), ('sky2', 'sky1')], box(0, 0, W, 760), .03); p.add(ell(800, 620, 520).intersection(box(0, 0, W, 760)), 'sky1')
    for i, (x, y, w, h) in enumerate(((180, 780, 330, 400), (1430, 780, 360, 430), (520, 790, 330, 330), (1090, 790, 340, 350), (800, 800, 300, 260))):
        L, R, T = (x - w, y), (x + w, y), (x, y - h); r = random.Random(i); m = [(x + r.randint(-24, 24), y - h * f) for f in (.72, .45, .2)] + [(x + 20, y)]
        lf, rt = Polygon([L, T, *m]), Polygon([R, T, *m]); snow = Polygon([(x - w * .36, y - h * .62), (x - w * .2, y - h * .7), (x - w * .08, y - h * .55), (x + w * .06, y - h * .68), (x + w * .2, y - h * .56), (x + w * .38, y - h * .64), (x + w * .3, y - h * 1.1), (x - w * .3, y - h * 1.1)])
        for g, c in ((lf, ('mount1', 'mount2', 'mount1')), (rt, ('mount3', 'mount2', 'mount3'))): p.add(g.intersection(snow), 'snow' if g is lf else 'sky1'); p.many(cut(g.difference(snow), [curve((x - w * 1.2, y - h * .1), (x - w * .4, y - h * .34), (x, y - h * .26), (x + w * .4, y - h * .36), (x + w * 1.2, y - h * .08)), line((x - w * .5, y - h), (x - w * .3, y + 20)), line((x + w * .5, y - h), (x + w * .32, y + 20))]), c)
    hill = lambda pts, cuts, c: p.many(cut(blob((-120, 1200), *pts, (1720, 1200)), cuts, 'x'), c)
    hill([(-60, 790), (300, 730), (700, 780), (1100, 740), (1500, 760), (1680, 740)], vcuts(range(120, W, 190)), ['green3', 'green2'])
    lake = ell(820, 905, 520, 120); p.many(cut(lake, [curve((200, 860), (600, 850), (1000, 868), (1500, 850)), curve((200, 910), (600, 924), (1000, 904), (1500, 920)), curve((200, 962), (700, 972), (1500, 960))] + vcuts([560, 800, 1040])), ['lake', 'sky3', 'sky2'])
    hill([(-100, 900), (200, 870), (420, 940), (800, 990), (1200, 950), (1440, 880), (1700, 860)], vcuts([170, 330, 640, 960, 1240, 1430]), ['green1', 'green2'])
    for x, y, h in ((60, 930, 230), (170, 965, 190), (290, 985, 160), (1540, 930, 240), (1430, 965, 190), (1310, 985, 150), (420, 800, 120), (1190, 800, 120), (520, 795, 112), (1090, 795, 112)): p.pine(x, y, h, 'green3', 'green2', 'mount3')
    def balloon(x, y, r, cols, n, pat):
        out = Polygon([(x + r * 1.0 * cos(t) * (1 if sin(t) < 0 else (1 - .74 * sin(t) ** 1.7)), y + r * sin(t) * (1.02 if sin(t) < 0 else 1.32)) for t in np.linspace(0, 2 * pi, 90, endpoint=False)]).buffer(0); by = y + r * 1.32
        def mer(f): return LineString([(x, y - r * 1.2)] + [(x + f * r * cos(t) * (1 if sin(t) < 0 else (1 - .74 * sin(t) ** 1.7)), y + r * sin(t) * (1.02 if sin(t) < 0 else 1.32)) for t in np.linspace(-pi / 2, pi / 2, 40)] + [(x + f * r * .1, y + r * 1.6)])
        fs = [sin(pi / 2 * v) for v in np.linspace(-1, 1, n + 1)[1:-1]]; gores = cut(out, [mer(f) for f in fs], 'x')
        for i, g in enumerate(gores):
            hs = {'stripe': [], 'band': [y - r * .1, y + r * .4], 'check': [y - r * .5, y - r * .05, y + r * .4, y + r * .8], 'zig': [y + (r * .18 if i % 2 else -r * .18), y + r * .55 + (r * .1 if i % 2 else -r * .1)]}[pat]
            p.many(cut(g, hcuts(hs), 'y'), cols[i % len(cols):] + cols[:i % len(cols)])
        p.ink(out.exterior, 5); w = r * .3; k = r / 150; [p.ink(line((x + sx * w * .75, by - 6), (x + sx * w * .72, by + 52 * k)), 4) for sx in (-1, 0, 1)]
        p.many(cut(poly((x - w, by + 48 * k), (x + w, by + 48 * k), (x + w * .8, by + 104 * k), (x - w * .8, by + 104 * k)), vcuts([x]) if r > 110 else [], 'x'), ['orange', 'mount3']); p.add(box(x - w * 1.12, by + 38 * k, x + w * 1.12, by + 38 * k + 24).buffer(2), 'yellow')
    balloon(1260, 150, 92, ['purple', 'pink', 'yellow'], 5, 'band'); balloon(470, 130, 88, ['orange', 'yellow', 'red'], 5, 'band'); balloon(790, 235, 190, ['red', 'yellow', 'orange', 'pink'], 8, 'check'); balloon(215, 290, 150, ['lake', 'snow', 'purple'], 7, 'zig'); balloon(1405, 390, 138, ['red', 'snow', 'lake'], 7, 'zig'); balloon(1070, 420, 100, ['green2', 'yellow', 'green1'], 5, 'band')
    p.cloud(560, 480, .95, 'snow', 'sky1'); p.cloud(1150, 60, .9, 'snow', 'sky2'); p.cloud(70, 90, 1, 'snow', 'sky2'); return p

def train():
    p = Pic('Steam train', sky1='#e8f7ff', sky2='#b4e2f7', sky3='#7cc4ea', cloud='#ffffff', hill1='#cfe57a', hill2='#86c65a', hill3='#4a9a50', stone1='#e0c9a6', stone2='#bd9b74', stone3='#8d6e52', red='#dc3b3b', red2='#96242f', black='#454a5c', gold='#ffcb3d', water='#4aa9d8', orange='#ff9845')
    p.rays(1240, 420, [1700, 900, 660, 440, 250], 28, [('sky3', 'sky2'), ('sky2', 'sky3'), ('sky1', 'sky2'), ('sky2', 'sky1')], box(0, 0, W, 720)); p.add(ell(1240, 420, 250), 'gold'); p.add(ell(1240, 420, 160), 'orange')
    hills = lambda y, a, f, ph, c, xs: p.many(cut(Polygon([(-20, 1100)] + [(x, y + a * sin(x / f + ph)) for x in range(-20, W + 40, 20)] + [(W + 20, 1100)]).buffer(0), [line((x + 60, 300), (x - 60, 1100)) for x in xs], 'x'), c)
    hills(520, 60, 210, 1, ('hill3', 'hill2'), range(100, W, 170)); hills(640, 46, 170, 3, ('hill2', 'hill1'), range(60, W, 210))
    for x, y, h in ((80, 700, 180), (190, 690, 150), (1540, 700, 190), (1420, 700, 150)): p.pine(x, y, h, 'hill3', 'hill2', 'stone3')
    p.add(box(-10, 880, W + 10, 1010), 'water')
    for i in range(3): p.many([ell(x + (i % 2) * 90, 910 + i * 42, 84, 20) for x in range(-20, W + 80, 210)], ['sky2', 'sky1'])
    # viaduct
    top, n, span = 560, 5, 320; wall = box(-10, top, W + 10, 960); arches = [fuse(box(k * span + 48, 770, (k + 1) * span - 48, 960), ell(k * span + span / 2, 770, span / 2 - 48, 112)) for k in range(n)]
    solid = wall.difference(fuse(*arches)); rows = cut(solid, hcuts(range(top + 88, 960, 52)), 'y'); st = ['stone1', 'stone2', 'stone1', 'stone3']
    for i, g in enumerate(rows): r = round((g.centroid.y - top) / 52); p.many(cut(g, vcuts([x + (r % 2) * 40 for x in range(-40, W + 80, 80)]), 'x'), st[(r + i) % 4:] + st[:(r + i) % 4])
    for k in range(n):
        c, y = (k + .5) * span, 770; ring = ell(c, y, span / 2 - 16, 146).difference(ell(c, y, span / 2 - 48, 112)).intersection(box(0, 0, W, y)); p.many(cut(ring, [line((c, y), (c + 900 * cos(a), y + 760 * sin(a))) for a in np.linspace(pi, 2 * pi, 10)[1:-1]], 'x'), ['stone3', 'stone1'])
        p.ink(arches[k].exterior, 5)
    p.many([box(x, top + 26, x + 100, top + 66) for x in range(-10, W, 100)], ['stone2', 'stone1']); p.many([box(x, top - 6, x + 64, top + 28) for x in range(-20, W, 64)], ['stone3', 'black'])
    for x, y, a, b, sd in ((330, 950, 80, 40, 1), (960, 960, 90, 40, 2), (1290, 950, 80, 42, 3)): p.many(cells(ell(x, y, a, b), 3, sd), ['stone2', 'stone3', 'stone1'])
    # carriages
    def wheel(x, r, c='red'): p.add(ell(x, top - r, r), 'black', 4); p.add(ell(x, top - r, r * .66), c); [p.ink(line((x - r * .66 * cos(a), top - r - r * .66 * sin(a)), (x + r * .66 * cos(a), top - r + r * .66 * sin(a))), 3) for a in (0, pi / 3, 2 * pi / 3)] if r > 60 else None; p.add(ell(x, top - r, max(13, r * .2)), 'gold')
    for x, c, d in ((-60, 'red', 'red2'), (262, 'water', 'black')):
        p.many(cut(blob((x - 6, 338), (x + 20, 306), (x + 285, 306), (x + 311, 338)), vcuts([x + 152]), 'x'), [d, 'stone3']); p.add(box(x, 336, x + 305, 510), c, 5); p.add(box(x, 446, x + 305, 482), 'gold'); p.add(box(x - 4, 500, x + 309, 528), 'black'); p.add(box(x + 300, 484, x + 330, 512), 'stone3')
        for k in range(4): X = x + 18 + k * 71; p.add(box(X, 354, X + 56, 432).buffer(3), 'cloud'); p.many(cut(box(X + 8, 364, X + 48, 422), hcuts([394]), 'y'), ['sky2', 'orange'])
        for q in (56, 120, 196, 256): wheel(x + q, 36)
    # tender and locomotive, facing right
    p.many(cells(blob((600, 370), (640, 330), (700, 316), (760, 334), (786, 372)), 4, 2), ['black', 'stone3']); p.add(poly((590, 366), (792, 366), (784, 512), (598, 512)), 'red2', 5); p.add(box(604, 404, 778, 440), 'gold'); p.add(box(584, 500, 830, 528), 'black'); [wheel(q, 38) for q in (640, 734)]
    p.add(box(826, 236, 980, 512), 'red', 5); p.many(cut(blob((800, 240), (820, 208), (990, 208), (1010, 240)), vcuts([905]), 'x'), ['black', 'stone3']); p.add(box(846, 268, 900, 356).buffer(3), 'sky1'); p.add(box(914, 268, 964, 356).buffer(3), 'sky2'); p.many(cut(box(846, 384, 962, 486), vcuts([904]), 'x'), ['red2', 'gold'])
    p.many(cut(box(980, 316, 1330, 470), vcuts([1050, 1140, 1230]) + hcuts([392])), ['black', 'hill3', 'hill2']); [p.add(box(x - 12, 312, x + 12, 474), 'gold') for x in (1050, 1140, 1230)]; p.add(ell(1330, 393, 40, 80), 'red2', 5); p.add(ell(1334, 393, 22, 46), 'gold')
    p.add(poly((1222, 316), (1230, 226), (1294, 226), (1302, 316)), 'black', 4); p.add(blob((1206, 230), (1212, 186), (1262, 176), (1312, 186), (1318, 230)), 'red', 4); p.add(fuse(ell(1100, 316, 38, 46).intersection(box(0, 0, W, 318))), 'gold', 4); p.add(fuse(box(1156, 280, 1190, 318), ell(1173, 280, 17)), 'red')
    p.add(box(820, 486, 1380, 520), 'red', 4); p.many(cut(poly((1376, 470), (1410, 470), (1480, 556), (1376, 556)), [line((1376, 512), (1500, 512)), line((1420, 440), (1424, 600))]), ['gold', 'red2']); p.add(ell(1376, 336, 26), 'gold', 4)
    for x in (870, 1010, 1150): wheel(x, 72)
    wheel(1280, 44); p.add(box(862, 474, 1160, 500).buffer(4), 'stone1', 4)
    for x, y, r, c in ((1240, 130, 50, 'cloud'), (1160, 96, 66, 'sky1'), (1050, 84, 80, 'cloud'), (1080, 150, 50, 'sky2'), (920, 70, 84, 'sky1'), (960, 140, 54, 'cloud'), (780, 90, 86, 'cloud'), (840, 160, 54, 'sky2'), (640, 80, 80, 'sky1'), (690, 160, 56, 'cloud'), (510, 110, 74, 'cloud'), (570, 170, 48, 'sky2'), (390, 90, 62, 'sky1')): p.add(ell(x, y, r, r * .86), c)
    return p

# ---- pictures with little sums instead of numbers: big areas, ten colors at most
def star(x, y, r, rot=0, k=.56): return blob(*[(x + cos(rot + i * pi / 5 - pi / 2) * r * (1 if i % 2 == 0 else k), y + sin(rot + i * pi / 5 - pi / 2) * r * (1 if i % 2 == 0 else k)) for i in range(10)])
def eye(p, x, y, r, dx=0, dy=0): p.black(ell(x + dx, y + dy, r)); p.white(ell(x + dx - r * .3, y + dy - r * .35, r * .34))

def owl():
    p = Pic('Owl', (7, False), green='#63b85a', cream='#ffe9bd', orange='#ff9d42', sun='#ffd23f', sky='#8fc1f2', brown='#a9693c', night='#4c5fbd')
    p.many(cut(PAGE, [curve((-20, 330), (300, 250), (700, 330), (1100, 230), (1620, 330)), curve((-20, 660), (400, 590), (800, 650), (1200, 560), (1620, 640)), line((800, -10), (800, 1010))]), ['night', 'sky', 'sky', 'night', 'night', 'sky'], 5)
    p.add(ell(1330, 210, 150), 'sun', 5); p.add(ell(1370, 180, 66, 58), 'cream', 4)
    for x, y, r, a in ((180, 170, 100, .2), (420, 420, 82, -.2), (1180, 480, 86, .1), (1450, 520, 80, -.15)): p.add(star(x, y, r, a), 'sun', 5)
    p.many(cut(band([(-60, 850), (400, 880), (900, 850), (1300, 880), (1680, 820)], 120, 84), vcuts([330, 1180]), 'x'), ['brown', 'orange', 'brown'], 5)
    for x, y, a in ((130, 790, -60), (270, 940, 40), (1290, 800, -50), (1420, 930, 35), (1480, 770, -75)): p.add(place(blob((0, 0), (60, -52), (150, -40), (205, 0), (150, 40), (60, 52)), x, y, a), 'green', 5)
    p.add(poly((610, 850), (990, 850), (930, 1030), (670, 1030)).buffer(20), 'orange', 5)
    for s in (0, 1):
        m = (lambda g: mirror(g)) if s else (lambda g: g)
        p.add(m(blob((560, 60), (640, 110), (740, 170), (640, 300), (556, 260), (540, 150))), 'orange', 5)
    p.add(blob((800, 140), (1000, 170), (1090, 330), (1100, 580), (1010, 800), (800, 880), (590, 800), (500, 580), (510, 330), (600, 170)), 'brown', 6)
    belly = blob((800, 440), (930, 480), (985, 620), (930, 780), (800, 836), (670, 780), (615, 620), (670, 480)); w = lambda y: curve(*[(560 + i * 60, y + (24 if i % 2 else -14)) for i in range(9)])
    p.many(cut(belly, [w(560), w(650), w(740)], 'y'), ['cream', 'sun', 'cream', 'sun'], 5)
    for s in (0, 1):
        m = (lambda g: mirror(g)) if s else (lambda g: g); wing = m(blob((520, 420), (600, 480), (636, 640), (600, 780), (510, 830), (436, 700), (446, 520)))
        p.many(cut(wing, [curve((380, 610), (520, 640), (700, 590) ) if not s else mirror(curve((380, 610), (520, 640), (700, 590)))], 'y'), ['orange', 'sun'], 5)
        p.add(ell(1600 / 2 + (138 if s else -138), 330, 128), 'cream', 6); eye(p, 800 + (120 if s else -120), 336, 58)
        p.add(m(blob((680, 836), (760, 836), (784, 900), (720, 926), (656, 900))), 'sun', 5)
    p.add(blob((800, 366), (852, 402), (836, 460), (800, 510), (764, 460), (748, 402)), 'orange', 5); return p

def icecream():
    p = Pic('Ice creams', (8, False), choc='#8a5638', yellow='#ffd447', pink='#ff9ec4', mint='#8fe0bd', sky='#a9dcf7', waffle='#efb066', red='#f2545b', cream='#fff0c4')
    for i in range(12): a = i * pi / 6 + .26; p.add(PAGE.intersection(poly((800, 560), (800 + 3000 * cos(a), 560 + 3000 * sin(a)), (800 + 3000 * cos(a + pi / 6), 560 + 3000 * sin(a + pi / 6)))), ('sky', 'cream')[i % 2], 5)
    cone = poly((600, 560), (1000, 560), (820, 985), (780, 985)).buffer(12); p.many(cut(cone, [line((560, 640), (900, 900)), line((1040, 640), (700, 900)), line((700, 520), (1100, 830)), line((900, 520), (500, 830))]), ['waffle', 'yellow'], 5)
    for x, y, r, c in ((676, 430, 150, 'pink'), (924, 430, 150, 'mint'), (800, 262, 158, 'cream')): p.add(ell(x, y, r), c, 6)
    p.add(blob((560, 540), (680, 510), (800, 530), (920, 510), (1040, 540), (1030, 606), (960, 616), (900, 590), (840, 640), (780, 600), (700, 640), (640, 596), (570, 610)), 'red', 6)
    p.add(blob((642, 270), (670, 150), (800, 96), (930, 150), (958, 270), (916, 316), (880, 262), (826, 350), (770, 270), (712, 330)), 'choc', 6)
    p.ink(curve((800, 40), (826, -10), (870, -30)), 9); p.add(ell(800, 78, 56), 'red', 6)
    # lolly
    p.add(box(236, 760, 304, 1010).buffer(6), 'waffle', 6); lolly = fuse(ell(270, 330, 160), box(110, 330, 430, 770)).buffer(14); z = lambda y: curve((60, y), (190, y + 36), (350, y - 36), (480, y))
    p.many(cut(lolly, [z(330), z(490), z(640)], 'y'), ['red', 'yellow', 'mint', 'pink'], 6)
    # doughnut
    p.add(ell(1330, 240, 210, 200), 'waffle', 6); ring = blob(*[(1330 + (186 + 12 * sin(k * 2.4)) * cos(k * pi / 8), 232 + (172 + 12 * sin(k * 2.4)) * sin(k * pi / 8)) for k in range(16)])
    p.many(cut(ring, [line((1130, 70), (1530, 394)), line((1130, 394), (1530, 70))]), ['pink', 'choc', 'choc', 'pink'], 6); p.add(ell(1330, 232, 62), 'sky', 6)
    # cupcake
    p.many(cut(poly((1140, 740), (1520, 740), (1470, 980), (1190, 980)).buffer(8), [line((1262, 700), (1276, 1000)), line((1398, 700), (1384, 1000))], 'x'), ['red', 'yellow', 'red'], 6)
    p.add(blob((1110, 750), (1120, 670), (1220, 640), (1330, 650), (1440, 640), (1540, 670), (1550, 750), (1330, 776)), 'mint', 6); p.add(blob((1186, 670), (1200, 590), (1330, 560), (1460, 590), (1474, 670), (1330, 690)), 'pink', 6); p.add(blob((1246, 590), (1270, 510), (1330, 470), (1390, 510), (1414, 590), (1330, 606)), 'mint', 6); return p

def longneck():
    p = Pic('Long-neck dinosaur', (10, False), lava='#ff7a3c', sand='#ffe5a6', lime='#c4e66b', green='#6cc065', sky='#a8def5', sky2='#dff4fc', sun='#ffd83d', trunk='#a86e42', rock='#a693b8', teal='#2f9f95')
    L, R = cut(PAGE, [line((1000, -20), (1150, 100), (1150, 1020))], 'x'); p.many(cut(L, [curve((-20, 180), (400, 120), (1200, 200)), curve((-20, 370), (500, 330), (1200, 400)), line((760, -10), (700, 1100))]), ['sky', 'sky2', 'sky2', 'sky', 'sky', 'sky2'], 5); p.many(cut(R, [curve((1100, 210), (1350, 236), (1620, 200))], 'y'), ['sky2', 'sky'], 5)
    p.add(ell(120, 120, 170), 'sun', 6)
    v = poly((880, 700), (1080, 250), (1250, 250), (1500, 700)); p.many(cut(v, [curve((800, 480), (1000, 520), (1200, 470), (1600, 520))], 'y'), ['rock', 'trunk'], 6)
    p.add(blob((1070, 250), (1165, 214), (1262, 250), (1330, 380), (1270, 420), (1206, 330), (1160, 440), (1110, 340), (1060, 370)), 'lava', 6)
    for x, y, r, c in ((1190, 140, 74, 'rock'), (1310, 84, 92, 'rock')): p.add(ell(x, y, r * 1.15, r * .8), c, 6)
    p.many(cut(blob((-120, 1200), (-60, 640), (300, 600), (800, 660), (1250, 630), (1700, 700), (1720, 1200)), [line((330, 500), (260, 1100)), line((1240, 500), (1330, 1100))], 'x'), ['lime', 'green', 'lime'], 5)
    p.many(cut(blob((-120, 1300), (-60, 880), (300, 850), (800, 890), (1300, 850), (1700, 880), (1720, 1300)), vcuts([420, 1150]), 'x'), ['sand', 'lime', 'sand'], 5)
    # palm tree
    t = band([(1430, 930), (1470, 700), (1440, 480)], 100, 64); p.many(cut(t, hcuts([640, 790]), 'y'), ['trunk', 'sand', 'trunk'], 6)
    for a in (-158, -22, 158, 22, -90): p.add(place(blob((0, 0), (70, -52), (170, -42), (236, 0), (170, 42), (70, 50)), 1440, 470, a, .92), 'green' if abs(a) != 90 else 'teal', 6)
    # dinosaur: far legs, tail, body and neck in one, near legs
    for x in (520, 860): p.add(blob((x, 660), (x + 110, 660), (x + 104, 850), (x + 112, 920), (x - 6, 920), (x + 6, 850)), 'green', 6)
    body = blob((262, 96), (330, 70), (412, 96), (440, 180), (420, 320), (470, 440), (620, 480), (820, 470), (960, 540), (1080, 640), (1220, 720), (1330, 720), (1290, 780), (1140, 790), (1010, 760), (900, 800), (640, 810), (470, 770), (350, 640), (300, 460), (296, 270), (200, 262), (150, 210), (180, 150))
    p.many(cut(body, [curve((240, 300), (360, 330), (480, 290)), curve((240, 520), (380, 500), (520, 400)), line((960, 480), (930, 860))]), ['teal'], 6)
    p.add(body.intersection(blob((430, 700), (560, 730), (720, 730), (810, 710), (810, 900), (430, 900))), 'lime', 6)
    for x, y, a, b in ((600, 590, 70, 54), (800, 570, 74, 56), (374, 420, 42, 48)): p.add(ell(x, y, a, b), 'sun', 5)
    for x in (400, 740): p.add(blob((x, 700), (x + 70, 670), (x + 140, 700), (x + 126, 860), (x + 140, 950), (x - 14, 950), (x + 6, 860)), 'teal', 6)
    eye(p, 316, 158, 22); p.ink(curve((172, 214), (230, 232), (290, 214)), 5)
    for x, y, r in ((150, 900, 80), (1130, 940, 86)): p.add(blob((x - r, y + 50), (x - r * .7, y - 30), (x, y - 56), (x + r * .8, y - 26), (x + r, y + 50)), 'rock', 6)
    return p

def submarine():
    p = Pic('Submarine', (10, True), foam='#d5f3ff', yellow='#ffd029', orange='#ff9340', sand='#f7dc9c', aqua='#82d3f2', green='#5dbb68', red='#ee5253', blue='#3f8fd6')
    p.many(cut(PAGE, [curve((-20, 150), (260, 100), (560, 160), (900, 100), (1250, 160), (1620, 110)), curve((-20, 420), (400, 360), (800, 430), (1200, 350), (1620, 420)), curve((-20, 690), (400, 640), (800, 700), (1200, 640), (1620, 690)), line((540, 100), (600, 1000)), line((1180, 90), (1250, 1000))]), ['foam', 'aqua', 'blue', 'aqua', 'blue', 'aqua', 'blue', 'aqua', 'blue', 'aqua'], 5)
    p.many(cut(blob((-120, 1300), (-60, 880), (300, 840), (800, 900), (1300, 840), (1700, 890), (1720, 1300)), vcuts([520, 1090]), 'x'), ['sand', 'orange', 'sand'], 5)
    for x, h, s in ((120, 360, 1), (1520, 420, -1)):
        g = band([(x, 960), (x + 44 * s, 960 - h * .33), (x - 30 * s, 960 - h * .66), (x + 24 * s, 960 - h)], 104, 50); p.many(cut(g, hcuts([960 - h * .5]), 'y'), ['green', 'yellow'] if h > 400 else ['green', 'green'], 6)
    p.add(fuse(*[LineString(smooth(q, False)).buffer(36) for q in ([(350, 960), (356, 880), (340, 800)], [(350, 940), (270, 910), (246, 830)], [(350, 940), (440, 910), (458, 810)])]).buffer(12).buffer(-12), 'red', 6)
    # submarine
    p.add(fuse(box(800, 130, 860, 330), box(800, 130, 950, 190)).buffer(8), 'orange', 6); p.add(ell(950, 160, 38, 46), 'foam', 6)
    p.add(poly((640, 400), (690, 270), (960, 270), (1010, 400)).buffer(12), 'red', 6)
    p.add(ell(286, 510, 46, 104), 'red', 6); p.add(ell(286, 640, 46, 104).difference(ell(286, 510, 46, 104)), 'orange', 6)
    hull = fuse(ell(560, 570, 230, 196), ell(1040, 570, 230, 196), box(560, 374, 1040, 766)); p.many(cut(hull, [curve((300, 660), (600, 676), (1000, 676), (1300, 660)), line((560, 300), (560, 850)), line((1040, 300), (1040, 850))]), ['yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange'], 6)
    for x in (560, 800, 1040): p.add(ell(x, 530, 108), 'red', 6); p.add(ell(x, 530, 66), 'foam', 5)
    p.add(poly((640, 740), (900, 740), (850, 830), (690, 830)).buffer(10), 'red', 6)
    for x, y, r in ((160, 300, 62), (1330, 250, 56), (110, 520, 50)): p.add(ell(x, y, r), 'foam', 5)
    for x, y, k, f in ((1405, 400, 1.2, -1), (1020, 910, 1.2, 1)):
        T = lambda g: place(g, x, y, 0, k, f); p.add(T(blob((-46, 0), (-146, -74), (-122, 0), (-146, 74))), 'yellow', 6); p.many([T(q) for q in cut(blob((-76, 0), (-30, -52), (40, -50), (88, 0), (40, 50), (-30, 52)), [curve((10, -80), (26, 0), (10, 80))], 'x')], ['red', 'yellow'], 6); eye(p, x + 58 * k * f, y - 14 * k, 11)
    p.add(star(740, 925, 84, .2, .6), 'red', 6); return p

def robot():
    p = Pic('Robot', (12, True), cream='#fff1cf', yellow='#ffd23c', pink='#ff9cc2', orange='#ff9645', sky='#a5dcf8', mint='#8be0c0', green='#58b368', red='#ec4f56', purple='#a184dc', blue='#3d7fd0')
    p.many(cut(box(0, 0, W, 760), [line((400, -10), (400, 800)), line((1200, -10), (1200, 800)), curve((-20, 390), (400, 330), (800, 390), (1200, 330), (1620, 390))]), ['cream', 'sky', 'sky', 'cream', 'cream', 'sky'], 5)
    p.many(cut(box(-10, 760, W + 10, 1010), [line((430, 700), (250, 1100)), line((1170, 700), (1350, 1100))], 'x'), ['green', 'mint', 'green'], 5)
    # window, plant, blocks, ball
    p.add(box(80, 90, 340, 320).buffer(14), 'purple', 6); p.many(cut(box(112, 122, 308, 288), vcuts([210]) , 'x'), ['blue', 'sky'], 5)
    for a in (-90, -148, -32): p.add(place(blob((0, 0), (60, -46), (140, -40), (190, 0), (140, 40), (60, 46)), 1410, 620, a, 1.1), 'green', 6)
    p.many(cut(poly((1310, 640), (1510, 640), (1480, 840), (1340, 840)).buffer(10), hcuts([720]), 'y'), ['red', 'orange'], 6)
    ball = ell(190, 850, 120); p.many(cut(ball, [curve((40, 830), (190, 780), (340, 830)), curve((40, 880), (190, 920), (340, 880))], 'y'), ['yellow', 'red', 'yellow'], 6)
    for x, y, r, c in ((1300, 150, 90, 'yellow'), (1480, 270, 76, 'pink')): p.add(star(x, y, r, .1), c, 6)
    # robot
    p.ink(line((800, 110), (800, 40)), 16); p.add(ell(800, 52, 48), 'red', 6)
    for s in (0, 1):
        m = (lambda g: mirror(g)) if s else (lambda g: g)
        p.add(m(box(526, 200, 600, 310).buffer(10)), 'orange', 6); p.add(m(box(650, 760, 750, 880).buffer(6)), 'purple', 6); p.add(m(blob((610, 950), (620, 880), (700, 850), (770, 880), (784, 950))), 'blue', 6)
        up = s == 1; arm = m(band([(590, 520), (500, 560), (450, 660)], 100, 84)) if not up else band([(1010, 520), (1100, 480), (1150, 380)], 100, 84); p.many(cut(arm, [m(line((420, 500), (560, 640)))if not up else line((1030, 380), (1170, 530))], 'y'), ['orange', 'mint'] if not up else ['mint', 'orange'], 6)
        hx, hy = (450, 712) if not up else (1156, 330); p.add(ell(hx, hy, 62), 'red', 6)
    p.add(box(740, 400, 860, 490), 'orange', 6); p.add(box(600, 120, 1000, 400).buffer(24), 'blue', 7); p.add(box(630, 146, 970, 300).buffer(12), 'cream', 6)
    for x in (710, 890): p.add(ell(x, 222, 68), 'mint', 6); eye(p, x + 34, 222, 20)
    p.many(cut(box(660, 334, 940, 398).buffer(6), vcuts([800]), 'x'), ['pink', 'yellow'], 6)
    p.add(box(600, 488, 1000, 776).buffer(24), 'purple', 7); p.many(cut(box(640, 500, 960, 620).buffer(8), vcuts([800]), 'x'), ['yellow', 'sky'], 6)
    for x, c in ((680, 'red'), (800, 'green'), (920, 'pink')): p.add(ell(x, 704, 54), c, 6)
    return p

ALL = [owl, icecream, longneck, submarine, robot, turtle, ship, toucan, tiger, racecar, dragon, peacock, trex, balloons, train]
def one(f): return f().data()
if __name__ == '__main__':
    pick = [f for f in ALL if not sys.argv[1:] or f.__name__ in sys.argv[1:]]
    with Pool(2) as pool: out = pool.map(one, pick, 1)
    dst = pathlib.Path(__file__).parent.parent / 'app/src/main/assets/pictures.js'
    if len(pick) < len(ALL):  # redo a few, keep the rest
        old = json.loads(dst.read_text().split('=', 1)[1].rstrip().rstrip(';')) if dst.exists() else []; new = {o['n']: o for o in out}; out = [new.pop(o['n'], o) for o in old] + list(new.values())
    dst.write_text('const PICTURES=' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n'); print(dst.stat().st_size // 1024, 'KB')
