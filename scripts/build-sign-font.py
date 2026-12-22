"""Builds src/app/fonts/alami-sign.woff2: the lettering on the ALAMI Villas teak sign.
Capitals A L M I are the big line (A has no crossbar); V i l l a s are the small line.
V and S are adapted from Cinzel (SIL Open Font License 1.1).
Usage: python3 scripts/build-sign-font.py <cinzel-latin-400-normal.woff>"""
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.areaPen import AreaPen
from fontTools.svgLib.path import parse_path

A = "M0,0 L0,3 C28,6 40,20 52,46 L166,308 Q171,318 176,308 L262,52 C274,20 286,6 310,3 L310,0 L234,0 L234,4 C239,10 238,18 235,28 L164,250 Q160,258 156,250 L70,34 C62,14 70,6 88,3 L88,0 Z"
L = "M0,0 L0,3 C26,5 39,12 39,36 L39,261 C39,285 31,292 10,294 L10,297 L106,297 L106,294 C82,292 72,285 72,261 L72,36 C72,16 82,12 104,12 L130,12 C160,12 176,22 186,50 L190,50 L179,0 Z"
M = "M0,0 L0,3 C14,5 20,12 22,28 L59,300 Q64,310 69,300 L185,46 L316,300 Q321,308 324,298 L344,40 C346,12 358,5 382,3 L382,0 L312,0 L312,6 L299,222 Q297,230 293,222 L181,1 Q178,-5 175,1 L73,222 Q69,230 67,222 L43,28 C41,10 48,5 66,3 L66,0 Z"
I = "M0,0 L0,3 C22,5 32,12 32,36 L32,261 C32,285 24,292 5,294 L5,297 L94,297 L94,294 C74,292 66,285 66,261 L66,36 C66,12 76,5 98,3 L98,0 Z"
BAR = "M88,98 L228,98 L224,110 L93,110 Z"
K = 700 / 297

def draw(paths, sx, lsb, adv):
    g = TTGlyphPen(None)
    for p in paths:
        a = AreaPen(); parse_path(p, a)
        q = Cu2QuPen(g, 1.0)
        t = TransformPen(ReverseContourPen(q) if a.value > 0 else q, (K * sx, 0, 0, K, lsb * K, 0))
        parse_path(p, t)
    return g.glyph(), round(adv * K)

cz = TTFont(sys.argv[1]); gs = cz.getGlyphSet(); cm = cz.getBestCmap(); ck = 700 / cz['OS/2'].sCapHeight
def cinzel(ch):
    g = TTGlyphPen(None); q = Cu2QuPen(g, 1.0)
    a = AreaPen(gs); gs[cm[ord(ch)]].draw(a)
    gs[cm[ord(ch)]].draw(TransformPen(ReverseContourPen(q) if a.value > 0 else q, (ck, 0, 0, ck, 0, 0)))
    return g.glyph(), round(gs[cm[ord(ch)]].width * ck)

G = {'.notdef': draw([I], 1, 25, 148), 'space': (TTGlyphPen(None).glyph(), 260),
     'A': draw([A], 1, 18, 348), 'L': draw([L], 1, 25, 237), 'M': draw([M], 1, 45, 463), 'I': draw([I], 1, 25, 148),
     'V': cinzel('V'), 's': cinzel('S'),
     'i': draw([I], .95, 25, 143), 'l': draw([L], .92, 25, 222), 'a': draw([A, BAR], .88, 14, 301)}
order = list(G)
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order)
cmap = {ord(c): c for c in 'ALMIVilas'}; cmap[32] = 'space'; cmap[0xA0] = 'space'
fb.setupCharacterMap(cmap); fb.setupGlyf({k: v[0] for k, v in G.items()})
gl = fb.font['glyf']
fb.setupHorizontalMetrics({k: (v[1], getattr(gl[k], 'xMin', 0) or 0) for k, v in G.items()})
fb.setupHorizontalHeader(ascent=950, descent=-250)
fb.setupNameTable({'familyName': 'Alami Sign', 'styleName': 'Regular', 'licenseDescription': 'V and S adapted from Cinzel, SIL Open Font License 1.1'})
fb.setupOS2(sTypoAscender=950, sTypoDescender=-250, usWinAscent=950, usWinDescent=250, sCapHeight=700, sxHeight=700)
fb.setupPost(); fb.font.flavor = 'woff2'; fb.save('src/app/fonts/alami-sign.woff2')
fb.font.flavor = None; fb.save('/tmp/alami-sign.ttf')
