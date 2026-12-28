"""Makes letters.js: the pen strokes of every letter, number, word and sentence of the writing game, in writing order.
Print is drawn here by hand. Cursive is the French school style, traced along the middle of the font Playwrite France Traditionnelle
(SIL Open Font License, https://github.com/google/fonts/tree/main/ofl/playwritefrtrad). To change the cursive, give another font and check CURSIVE below.
Run: pip install fonttools uharfbuzz scikit-image skia-pathops pillow numpy; python3 tools/letters.py 'PlaywriteFRTrad[wght].ttf' [picture to check them]
Units: 500 is the height of an x, 0 is the line, up is positive."""
import json, math, pathlib, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw
from skimage.graph import MCP_Geometric
from skimage.morphology import skeletonize

SHORT = {'fr': 'lune 🌙,moto 🏍️,nez 👃,roi 🤴,lion 🦁,vélo 🚲,ours 🐻,chat 🐱,loup 🐺,main ✋,pain 🥖,lait 🥛,bus 🚌,papa 👨,maman 👩,pomme 🍎,poire 🍐,lapin 🐰,vache 🐮,robot 🤖,bébé 👶,fleur 🌸',
         'en': 'sun ☀️,cat 🐱,cow 🐮,bee 🐝,ant 🐜,egg 🥚,car 🚗,dog 🐶,pig 🐷,bus 🚌,hat 🎩,bed 🛏️,key 🔑,owl 🦉,fox 🦊,moon 🌙,star ⭐,fish 🐟,milk 🥛,lion 🦁,duck 🦆,frog 🐸'}
LONG = {'fr': 'école 🏫,chien 🐶,reine 👸,zèbre 🦓,fusée 🚀,forêt 🌲,dragon 🐉,maison 🏠,soleil ☀️,étoile ⭐,tortue 🐢,souris 🐭,cheval 🐴,fraise 🍓,girafe 🦒,banane 🍌,tomate 🍅,gâteau 🎂,ballon 🎈,carotte 🥕,papillon 🦋',
        'en': 'apple 🍎,house 🏠,tiger 🐯,zebra 🦓,horse 🐴,whale 🐳,snail 🐌,train 🚂,robot 🤖,banana 🍌,carrot 🥕,turtle 🐢,rabbit 🐰,dragon 🐉,rocket 🚀,flower 🌸,castle 🏰,cherry 🍒,monkey 🐵,balloon 🎈,rainbow 🌈'}
SAY = {'fr': 'Bonne nuit. 😴,Le chat dort. 🐱,Il fait beau. ☀️,Le chien joue. 🐶,La fusée part. 🚀,La lune brille. 🌙,Le lion a faim. 🦁,Ma mère est là. 👩,Le zèbre court. 🦓,Le gâteau est bon. 🎂,Je mange du pain. 🥖,Mon vélo est bleu. 🚲',
       'en': 'Good night. 😴,I see a star. ⭐,My dog runs. 🐶,We love cake. 🎂,The cat is big. 🐱,The sun is hot. ☀️,The bus is red. 🚌,I like apples. 🍎,My bike is fast. 🚲,A fish can swim. 🐟,Look at the moon. 🌙,The frog can jump. 🐸'}
ACCENTED = 'éèêàâç'

# ---------- print: lines and arcs ----------
def arc(cx, cy, rx, ry, a, b):   # degrees, counterclockwise when b > a
    n = max(4, int(abs(b - a) / 9)); return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
bowl = arc(230, 250, 230, 250, 35, 360)
ring = lambda x, y, rx, ry: arc(x, y, rx, ry, 90, 450)
hook = [(0, 1000), (0, 0)]
PRINT = {
    'a': [bowl + [(460, 500), (460, 0)]], 'b': [hook + [(0, 250)] + arc(230, 250, 230, 250, 180, -180)], 'c': [arc(250, 250, 240, 250, 45, 315)],
    'd': [bowl + [(460, 1000), (460, 0)]], 'e': [[(15, 250), (490, 250)] + arc(250, 250, 240, 250, 0, 315)], 'f': [arc(310, 800, 180, 200, 50, 180) + [(130, 0)], [(0, 500), (310, 500)]],
    'g': [bowl + [(460, 500), (460, -230)] + arc(240, -230, 220, 220, 0, -145)], 'h': [hook + [(0, 290)] + arc(200, 290, 200, 210, 180, 0) + [(400, 0)]],
    'i': [[(0, 500), (0, 0)], [(0, 740)]], 'j': [[(170, 500), (170, -260)] + arc(10, -260, 160, 190, 0, -120), [(170, 740)]], 'k': [hook, [(340, 500), (0, 200), (370, 0)]], 'l': [hook],
    'm': [[(0, 500), (0, 0), (0, 320)] + arc(165, 320, 165, 180, 180, 0) + [(330, 0), (330, 320)] + arc(495, 320, 165, 180, 180, 0) + [(660, 0)]],
    'n': [[(0, 500), (0, 0), (0, 290)] + arc(200, 290, 200, 210, 180, 0) + [(400, 0)]], 'o': [ring(240, 250, 240, 250)],
    'p': [[(0, 500), (0, -450), (0, 250)] + arc(230, 250, 230, 250, 180, -180)], 'q': [bowl + [(460, 500), (460, -450)]], 'r': [[(0, 500), (0, 0), (0, 270)] + arc(210, 270, 210, 230, 180, 50)],
    's': [arc(195, 372, 170, 128, 35, 270) + arc(195, 122, 190, 122, 90, -150)], 't': [[(140, 850), (140, 170)] + arc(300, 170, 160, 170, 180, 300), [(0, 500), (320, 500)]],
    'u': [[(0, 500), (0, 210)] + arc(200, 210, 200, 210, 180, 360) + [(400, 500), (400, 0)]], 'v': [[(0, 500), (210, 0), (420, 500)]], 'w': [[(0, 500), (170, 0), (340, 500), (510, 0), (680, 500)]],
    'x': [[(0, 500), (400, 0)], [(400, 500), (0, 0)]], 'y': [[(0, 500), (220, 0)], [(440, 500), (20, -450)]], 'z': [[(0, 500), (390, 500), (0, 0), (400, 0)]],
    'A': [[(380, 1000), (0, 0)], [(380, 1000), (760, 0)], [(137, 360), (623, 360)]], 'B': [hook, [(0, 1000), (250, 1000)] + arc(250, 760, 240, 240, 90, -90) + [(0, 520), (290, 520)] + arc(290, 260, 260, 260, 90, -90) + [(0, 0)]],
    'C': [arc(450, 500, 440, 500, 48, 312)], 'D': [hook, [(0, 1000), (220, 1000)] + arc(220, 500, 480, 500, 90, -90) + [(0, 0)]], 'E': [hook, [(0, 1000), (540, 1000)], [(0, 520), (450, 520)], [(0, 0), (560, 0)]],
    'F': [hook, [(0, 1000), (540, 1000)], [(0, 520), (450, 520)]], 'G': [arc(450, 500, 440, 500, 48, 330) + [(831, 450), (520, 450)]], 'H': [hook, [(620, 1000), (620, 0)], [(0, 520), (620, 520)]], 'I': [hook],
    'J': [[(380, 1000), (380, 260)] + arc(190, 260, 190, 260, 0, -155)], 'K': [hook, [(560, 1000), (0, 440), (600, 0)]], 'L': [hook + [(520, 0)]], 'M': [hook, [(0, 1000), (390, 250), (780, 1000), (780, 0)]],
    'N': [hook, [(0, 1000), (640, 0), (640, 1000)]], 'O': [ring(480, 500, 480, 500)], 'P': [hook, [(0, 1000), (270, 1000)] + arc(270, 740, 260, 260, 90, -90) + [(0, 480)]], 'Q': [ring(480, 500, 480, 500), [(590, 270), (940, -60)]],
    'R': [hook, [(0, 1000), (270, 1000)] + arc(270, 740, 260, 260, 90, -90) + [(0, 480), (240, 480), (590, 0)]], 'S': [arc(315, 745, 290, 255, 35, 270) + arc(315, 245, 315, 245, 90, -150)],
    'T': [[(340, 1000), (340, 0)], [(0, 1000), (680, 1000)]], 'U': [[(0, 1000), (0, 310)] + arc(320, 310, 320, 310, 180, 360) + [(640, 1000)]], 'V': [[(0, 1000), (360, 0), (720, 1000)]],
    'W': [[(0, 1000), (260, 0), (520, 1000), (780, 0), (1040, 1000)]], 'X': [[(0, 1000), (640, 0)], [(640, 1000), (0, 0)]], 'Y': [[(0, 1000), (330, 480)], [(660, 1000), (330, 480), (330, 0)]], 'Z': [[(0, 1000), (600, 1000), (0, 0), (620, 0)]],
    '0': [ring(310, 500, 310, 500)], '1': [[(0, 740), (240, 1000), (240, 0)]], '2': [arc(290, 720, 270, 280, 160, -35) + [(0, 0), (580, 0)]], '3': [arc(270, 760, 240, 240, 145, -90) + arc(270, 260, 290, 260, 90, -145)],
    '4': [[(360, 1000), (0, 310), (620, 310)], [(440, 620), (440, 0)]], '5': [[(90, 1000), (65, 530)] + arc(270, 310, 290, 310, 135, -145), [(90, 1000), (500, 1000)]],
    '6': [[(450, 1000), (330, 930), (210, 820), (110, 670), (40, 500), (5, 370)] + arc(290, 300, 290, 300, 180, 530)], '7': [[(0, 1000), (560, 1000), (180, 0)]],
    '8': [arc(290, 760, 235, 240, 60, 270) + arc(290, 260, 285, 260, 90, -270) + arc(290, 760, 235, 240, -90, 60)], '9': [arc(280, 700, 280, 300, 20, 360) + [(545, 480), (490, 290), (390, 130), (250, 0)]], '.': [[(0, 0)]]}
MARKS = {'é': ('e', [(330, 810), (190, 640)]), 'è': ('e', [(170, 810), (310, 640)]), 'ê': ('e', [(120, 640), (250, 800), (380, 640)]), 'à': ('a', [(150, 810), (290, 640)]), 'â': ('a', [(120, 640), (250, 800), (380, 640)]), 'ç': ('c', [(250, 0), (225, -80)] + arc(245, -150, 85, 70, 90, -130))}
for c, (base, mark) in MARKS.items(): PRINT[c] = PRINT[base] + [mark]

# ---------- cursive: the points the pen passes, in order. [strokes before, the stroke that joins the next letter, strokes after]; 0 marks a sharp turn, 1 a straight way that crosses another line ----------
# IN: where the pen starts when no letter comes before. OUT: where it stops when no letter comes after.
loop = [(100, 105), (222, 365, 1), (330, 800), (355, 1200), (262, 1410), (166, 1200), (166, 700)]; tail = [(473, -700), (350, -910), (235, -700), (340, -290), (560, -35, 1)]; round_ = [(465, 468), (280, 505), (100, 240), (280, 0), (473, 200)]
IN = {**dict.fromkeys('befhklrs', (-57, 0)), **dict.fromkeys('mnvw', (-30, 360))}
OUT = dict(a=(600, 40), c=(470, 80), d=(600, 40), e=(460, 80), f=(366, 220), g=(610, 0), h=(660, 50), i=(290, 40), j=(300, 0), k=(575, 60), l=(325, 40), m=(970, 40), n=(655, 50), p=(630, 50), r=(560, 40), t=(350, 60), u=(640, 40), y=(625, 0), z=(495, 85))
stem = [(455, 1220), (455, 200), (290, 0), (85, 120)]
CURSIVE = {
    'a': round_ + [(473, 500, 0), (473, 120), (545, 0)], 'b': loop + [(166, 200), (320, 0), (510, 250), (430, 500, 0)], 'c': [(440, 450), (290, 505), (88, 250), (300, 0)], 'd': round_ + [(473, 1400, 0), (473, 200), (545, 0)],
    'e': [(262, 170), (345, 350), (230, 505), (90, 300), (300, 0)], 'f': loop + [(166, -700), (262, -910), (366, -700), (300, -200), (195, 170, 0)], 'g': round_ + [(473, 500, 0)] + tail,
    'h': loop + [(162, 0, 0), (200, 380), (400, 500), (512, 300), (512, 120), (580, 0)], 'i': ([], [(142, 500, 0), (142, 100), (200, 0)], [[(142, 735)]]), 'j': ([], [(161, 500, 0), (161, -700), (50, -910), (-50, -700), (30, -290), (250, -35, 1)], [[(161, 735)]]),
    'k': loop + [(162, 0, 0), (162, 220), (390, 500), (470, 420), (225, 240, 0), (340, 90), (470, 0)], 'l': loop + [(166, 200), (230, 0)],
    'm': [(60, 498), (165, 380), (165, 0, 0), (165, 330), (340, 500), (500, 330), (500, 0, 0), (500, 330), (680, 500), (838, 300), (838, 100), (900, 0)], 'n': [(60, 498), (165, 380), (165, 0, 0), (165, 330), (340, 500), (520, 300), (520, 100), (600, 0)],
    'o': [(420, 470), (300, 505), (90, 250), (300, 0), (492, 250), (420, 470)], 'p': [(142, 500, 0), (142, -890, 0), (142, 350), (340, 500), (480, 380), (455, 100), (540, 0)], 'q': round_ + [(473, 500, 0), (473, -890)],
    'r': [(130, 400), (145, 530, 0), (150, 455, 0), (340, 490), (420, 400), (412, 100), (470, 0)], 's': [(200, 400), (235, 530, 0), (430, 200), (300, 0), (165, 40, 0)], 't': ([], [(166, 715, 0), (166, 100), (240, 0)], [[(50, 485), (340, 485)]]),
    'u': [(142, 500, 0), (142, 150), (280, 0), (480, 150), (488, 500, 0), (488, 100), (560, 0)], 'v': [(60, 498), (165, 380), (165, 150), (310, 0), (505, 250), (430, 500, 0)], 'w': [(60, 498), (165, 380), (165, 150), (290, 0), (470, 150), (478, 500, 0), (478, 150), (610, 0), (800, 250), (725, 500, 0)],
    'x': ([], [(70, 360), (190, 505), (345, 300), (345, 200), (190, 0), (70, 90)], [[(625, 390), (510, 505), (350, 300), (350, 200), (510, 0), (640, 90)]]),
    'y': [(142, 500, 0), (142, 150), (280, 0), (488, 150), (492, 500, 0), (492, -700), (365, -910), (250, -700), (360, -290), (580, -35, 1)], 'z': [(95, 420), (250, 505), (375, 380), (180, 155, 0), (330, 60), (378, -100), (378, -700), (250, -910), (110, -700), (270, -160), (460, 55, 1)],
    'A': ([], [(85, 25), (200, 0), (600, 470), (820, 1400, 0), (1040, 470), (1315, 0), (1505, 375)], [[(600, 477), (1040, 477)]]), 'B': ([stem], [(140, 1175), (640, 1410), (1110, 1100), (690, 755, 0), (1180, 400), (800, 0), (570, 60)], []),
    'C': [(1095, 1150), (700, 1410), (170, 700), (650, 0), (1065, 210)], 'D': [(475, 1220), (475, 200), (300, 0), (190, 90), (300, 190), (820, 10), (1340, 650), (620, 1410), (150, 1080)],
    'E': [(895, 1255), (560, 1410), (235, 1050), (725, 737, 0), (180, 350), (540, 0), (940, 215)], 'F': ([[(445, 1380), (445, 200), (290, 0), (85, 120)], [(95, 1215), (400, 1380), (1045, 1380)]], [(445, 700), (945, 700)], []),
    'G': [(140, 200), (310, 320), (975, 1150), (740, 1410), (245, 700), (310, 280), (630, 30), (1080, 500), (1095, 650, 0), (1095, -650), (900, -910), (750, -700), (960, -300), (1230, -35, 1), (1400, 120)],
    'H': [(110, 1255), (330, 1410), (460, 1200), (460, 200), (340, 0), (210, 200), (430, 520), (1080, 840), (1325, 1200), (1200, 1410), (1080, 1200), (1080, 200), (1240, 0), (1430, 120)],
    'I': [(130, 1235), (250, 1380), (450, 1345), (565, 1400, 0), (565, 200), (360, 0), (140, 130)], 'J': [(95, 1235), (200, 1380), (400, 1345), (515, 1400, 0), (515, -650), (320, -910), (170, -700), (380, -300), (650, -35, 1), (820, 120)],
    'K': ([[(95, 1235), (200, 1380), (400, 1345), (527, 1390, 0), (527, 0)]], [(1380, 1375), (1250, 1405), (950, 1000), (527, 717, 0), (1000, 450), (1270, 0), (1490, 80)], []),
    'L': [(130, 1125), (620, 950), (930, 1200), (720, 1410), (415, 900), (415, 200), (250, 0), (130, 90), (250, 190), (780, 10), (1120, 275)], 'M': [(230, 425), (140, 200), (290, 0), (500, 350), (750, 1390, 0), (1065, 20, 0), (1485, 1395, 0), (1560, 700), (1770, 0), (2000, 375)],
    'N': [(165, 410), (130, 230), (300, 0), (537, 500), (537, 1390, 0), (1215, 15, 0), (1215, 1000), (1440, 1410), (1650, 1310)], 'O': [(415, 1310), (175, 700), (680, 0), (1205, 700), (780, 1410), (435, 1110)],
    'P': ([stem], [(140, 1175), (660, 1410), (1130, 1050), (585, 590)], []), 'Q': ([[(700, 1410), (170, 700), (700, 0), (1205, 700), (700, 1410)]], [(620, 370), (900, 100), (1150, -115), (1380, 60)], []),
    'R': ([stem], [(140, 1175), (660, 1410), (1100, 1100), (600, 680, 0), (1000, 150), (1180, 0), (1340, 100)], []), 'S': [(80, 925), (620, 765), (1130, 1200), (920, 1410), (655, 1000), (655, 250), (410, 0), (195, 95)],
    'T': ([], [(125, 1120), (380, 1410), (850, 1290), (1210, 1380, 0), (700, 960), (430, 450), (800, 0), (1235, 275)], [[(240, 617), (790, 617)]]), 'U': [(40, 1255), (250, 1410), (385, 1200), (385, 300), (680, 0), (1040, 250), (1050, 1405, 0), (1050, 200), (1190, 0), (1370, 120)],
    'V': [(40, 1255), (240, 1410), (360, 1200), (420, 400), (690, 0), (1070, 900), (985, 1365, 0), (1305, 1240)], 'W': [(40, 1255), (230, 1410), (360, 1200), (420, 400), (660, 0), (990, 800), (995, 985, 0), (1010, 700), (1330, 0), (1630, 800), (1535, 1350, 0), (1845, 1240)],
    'X': [(190, 1255), (420, 1405), (740, 900), (740, 500), (400, 0), (175, 300), (700, 705), (800, 720), (1325, 1100), (1090, 1405), (760, 900), (760, 500), (1060, 0), (1325, 165)],
    'Y': [(40, 1255), (250, 1410), (385, 1200), (385, 400), (650, 105), (1000, 330), (1000, 1400, 0), (1000, -650), (810, -910), (655, -700), (860, -300), (1130, -35, 1), (1310, 115)], 'Z': ([], [(175, 1265), (420, 1400), (850, 1330), (1110, 1400, 0), (125, 0, 0), (400, 50), (820, 0), (1170, 250)], [[(300, 717), (960, 717)]]),
    '0': [(560, 1410), (150, 700), (560, 0), (970, 700), (560, 1410)], '1': [(65, 1150), (355, 1390, 0), (355, 10)], '2': [(145, 1250), (480, 1410), (800, 1050), (550, 500), (110, 15, 0), (830, 20)],
    '3': [(145, 1270), (500, 1410), (835, 1100), (390, 745, 0), (890, 380), (500, 0), (110, 200)], '4': ([[(565, 1410), (120, 455, 0), (1000, 450)]], [(810, 995), (810, 10)], []), '5': ([[(250, 1380), (222, 715, 0), (540, 835), (920, 420), (540, 0), (150, 200)]], [(250, 1380), (865, 1380)], []),
    '6': [(845, 1410), (250, 1000), (190, 560), (600, 0), (985, 420), (610, 810), (210, 500)], '7': [(65, 1380), (800, 1380, 0), (250, 10)], '8': [(530, 1410), (190, 1100), (590, 750), (930, 350), (540, 0), (130, 350), (480, 735), (875, 1100), (530, 1410)],
    '9': [(935, 950), (530, 1410), (150, 1000), (520, 600), (915, 800), (940, 900, 0), (800, 350), (290, 5)], '.': [(0, 0)]}

K, LEFT, TOP, LOW, S = .2, 300, 1800, -1100, 4   # pixels per unit, margins, finer drawing before thinning
class Font:
    def __init__(self, path):
        t = TTFont(path)
        if 'fvar' in t: t = instantiateVariableFont(t, {'wght': t['fvar'].axes[0].minValue})   # the thinnest one has the clearest middle
        removeOverlaps(t, ignoreErrors=True); self.names = t.getGlyphOrder()
        with tempfile.NamedTemporaryFile(suffix='.ttf') as f: t.save(f.name); self.font = hb.Font(hb.Face(pathlib.Path(f.name).read_bytes()))
    def shape(self, text):
        b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); b.cluster_level = hb.BufferClusterLevel.CHARACTERS; hb.shape(self.font, b); x, out = 0, []
        for i, p in zip(b.glyph_infos, b.glyph_positions): out.append((self.names[i.codepoint], x + p.x_offset, p.y_offset)); x += p.x_advance
        return out, x
    def contours(self, name):
        st, f = [], hb.DrawFuncs(); f.set_move_to_func(lambda x, y, d: st.append([(x, y)])); f.set_line_to_func(lambda x, y, d: st[-1].append((x, y)))
        def quad(cx, cy, x, y, d):
            u, v = st[-1][-1]
            for t in (i / 8 for i in range(1, 9)): st[-1].append(((1 - t) ** 2 * u + 2 * t * (1 - t) * cx + t * t * x, (1 - t) ** 2 * v + 2 * t * (1 - t) * cy + t * t * y))
        f.set_quadratic_to_func(quad); self.font.draw_glyph(self.names.index(name), f); return st

def smooth(p, corners):   # evens out the pixel steps, but not the sharp turns
    out = []
    for a, b in zip(corners, corners[1:]):
        q = p[a:b + 1]; n = min(8, (len(q) - 1) // 3)
        if n > 0:
            k = np.hanning(2 * n + 3)[1:-1]; k /= k.sum(); pad = np.vstack([2 * q[0] - q[n:0:-1], q, 2 * q[-1] - q[-2:-n - 2:-1]]); q = np.stack([np.convolve(pad[:, i], k, 'valid') for i in (0, 1)], 1)
        out += list(q[1:] if out else q)
    return out
def thin(p, tol=1.2):   # leaves out the points that a straight line already passes
    if len(p) < 3: return p
    a, b = np.array(p[0], float), np.array(p[-1], float); q = np.array(p, float); d = b - a; L = math.hypot(*d); e = np.abs(d[0] * (q[:, 1] - a[1]) - d[1] * (q[:, 0] - a[0])) / L if L > 1 else np.hypot(*(q - a).T); i = int(e.argmax())
    return thin(p[:i + 1], tol)[:-1] + thin(p[i:], tol) if e[i] > tol else [p[0], p[-1]]

def cursive(font, text):
    glyphs, width = font.shape(text); W, H = int((width + 2 * LEFT) * K) + 1, int((TOP - LOW) * K); ink = np.zeros((H, W), bool)
    for name, x, y in glyphs:
        m = np.zeros((H * S, W * S), np.int16)
        for c in font.contours(name):
            im = Image.new('L', (W * S, H * S)); ImageDraw.Draw(im).polygon([((u + x + LEFT) * K * S, (TOP - v - y) * K * S) for u, v in c], fill=1)
            m += np.asarray(im, np.int16) * (1 if sum(c[i][0] * c[i - 1][1] - c[i - 1][0] * c[i][1] for i in range(len(c))) > 0 else -1)
        ink |= np.asarray(Image.fromarray(m != 0).resize((W, H), Image.NEAREST))
    mid = skeletonize(ink); cost = np.where(mid, 1., np.where(ink, 6., -1)); ys, xs = np.nonzero(mid)
    def pen(way):
        px = []
        for w in way: i = np.hypot(xs - (w[0] + LEFT) * K, ys - (TOP - w[1]) * K); k = i.argmin(); assert i[k] < 100 * K, (text, w, i[k] / K); px.append((ys[k], xs[k]))
        if len(way) == 2: return [(x / K - LEFT, TOP - y / K) for y, x in px]   # bars and accents are straight
        path, corners = [px[0]], [0]
        for w, a, b in zip(way[1:], px, px[1:]):
            if w[2:] == (1,): n = max(abs(a[0] - b[0]), abs(a[1] - b[1]), 1); path += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]; continue
            m = MCP_Geometric(cost); far, _ = m.find_costs([a], [b]); assert np.isfinite(far[b]), (text, w); path += m.traceback(b)[1:]
            if len(w) > 2 or w is way[-1]: corners.append(len(path) - 1)
        p = np.array([((x + .5) / K - LEFT, TOP - (y + .5) / K) for y, x in path]); return thin(smooth(p, corners) if len(p) > 1 else [p[0]])
    move = lambda way, dx: [(w[0] + dx, *w[1:]) for w in way]
    done, way, after = [], [], []; joined = False; before = ''
    for i, (name, x, y) in enumerate(glyphs):
        if name.startswith('cnct'): joined = True; continue
        if name.endswith('comb'):
            c = [q for k in font.contours(name) for q in k]; l, r, lo, hi = min(q[0] for q in c) + x + 18, max(q[0] for q in c) + x - 18, min(q[1] for q in c) + y + 18, max(q[1] for q in c) + y - 18
            after.append({'acute': [(r, hi), (l, lo)], 'grave': [(l, hi), (r, lo)], 'circumflex': [(l, lo), ((l + r) / 2, hi, 0), (r, lo)], 'cedilla': [((l + r) / 2, hi), (r, (lo + hi) / 2), (l, lo)]}[name[:-4]]); continue
        c = {'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'period': '.'}.get(name, name.split('.')[0]); g = CURSIVE[c]; pre, main, post = g if isinstance(g, tuple) else ([], g, [])
        dx = x + (45 if name.endswith('_n_') else 0)
        if c in 'bfhkl' and joined and before in 'obvwT': main = main[2:]   # here the pen comes in too high for the straight way
        if c == 'e' and name.endswith('_o_'): main = main[1:]   # after o, b, v and w the pen comes in from above
        if c == '.': b = font.contours(name)[0]; main = [((min(q[0] for q in b) + max(q[0] for q in b)) / 2, 0)]
        if not joined:
            if way: done.append(way)
            way = []; main = ([IN[c]] if c in IN else []) + main
        done += [move(s, dx) for s in pre]; way += move(main, dx); after += [move(s, dx) for s in post]
        rest = [n for n, *_ in glyphs[i + 1:] if not n.endswith('comb')]; joined = False; before = c
        if c in OUT and not (rest and rest[0].startswith('cnct')): way += move([OUT[c]], dx)
    marks = [s for s in after]; dot = [s for s in [way] if len(s) == 1]   # a full stop comes last, after dots and accents
    strokes = [pen(s) for s in done + ([] if dot else [way]) + marks + dot]
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)   # every line of the font has to be covered by a stroke
    for s in strokes: q = [((u + LEFT) * K, (TOP - v) * K) for u, v in s]; d.line(q, fill=1, width=13); [d.ellipse([u - 9, v - 9, u + 9, v + 9], fill=1) for u, v in (q[0], q[-1])]
    left = (mid & (np.asarray(im) == 0)).sum()
    assert left <= 12, (text, 'not written:', left)   # up to 60 units, a hair at a crossing
    return strokes

def pack(strokes): return [[round(v) for v in np.diff(np.round(np.array(s)), axis=0, prepend=0).ravel()] for s in strokes]
if __name__ == '__main__':
    font = Font(sys.argv[1]); words = {w for t in (SHORT, LONG, SAY) for l in t.values() for s in l.split(',') for w in s.split()[:-1]}
    todo = [*(c for c in CURSIVE if c != '.'), *ACCENTED, *sorted(words)]
    with ThreadPoolExecutor() as pool: cur = dict(zip(todo, pool.map(lambda t: cursive(font, t), todo)))
    items = lambda t: {l: [s.rsplit(' ', 1) for s in t[l].split(',')] for l in t}; dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    out = pathlib.Path(__file__).parent.parent / 'app/src/main/assets/letters.js'
    out.write_text('// Made by tools/letters.py. The cursive follows the font Playwrite France Traditionnelle, SIL Open Font License 1.1.\nconst LETTERS=' + dump({'print': {c: pack(s) for c, s in PRINT.items()}, 'cursive': {c: pack(s) for c, s in cur.items()}, 'short': items(SHORT), 'long': items(LONG), 'say': items(SAY)}).replace('],"', '],\n"') + ';\n', 'utf-8')
    if sys.argv[2:]:   # each stroke in its own color, from dark at the start to light at the end
        every = [*PRINT.items(), *cur.items()]; x = y = 0; im = Image.new('RGB', (2400, 11000), 'white'); d = ImageDraw.Draw(im); k = .13
        for t, ss in every:
            w = int((max(p[0] for s in ss for p in s) + 260) * k)
            if x + w > 2380: x = 0; y += 330
            q = lambda p: (x + 20 + p[0] * k, y + 200 - p[1] * k)
            for i, s in enumerate(ss):
                a = q(s[0]); d.ellipse([a[0] - 4, a[1] - 4, a[0] + 4, a[1] + 4], fill=['red', 'blue', 'green', 'purple'][i % 4])
                for j, (u, v) in enumerate(zip(s, s[1:])): f = int(200 * j / len(s)); d.line([q(u), q(v)], fill=[(255, f, f), (f, f, 255), (0, 120 + f // 2, f), (150, f, 150)][i % 4], width=2)
            x += w
        im.crop((0, 0, 2400, y + 340)).save(sys.argv[2])
    print(out.stat().st_size, 'bytes,', len(cur), 'cursive')
