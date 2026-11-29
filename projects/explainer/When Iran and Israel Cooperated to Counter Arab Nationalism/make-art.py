"""Draws this video's backgrounds (art/) and props (props/) in the house explainer style.

Flat fills only: the renderer adds light, shading and grain. Run: uv run python make-art.py
`uv run python make-art.py ar` draws the same pictures in Arabic (right-to-left headers, Arabic labels)
into the Arabic project next to this one (<this folder>-ar/art and props).
Prints the screen positions (0-1) of map points the storyboard uses.
"""
import json, os, math, sys

LANG = sys.argv[1] if len(sys.argv) > 1 else "en"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = HERE + "-ar" if LANG == "ar" else HERE
ART = os.path.join(OUT, "art")
PROPS = os.path.join(OUT, "props")
os.makedirs(ART, exist_ok=True)
os.makedirs(PROPS, exist_ok=True)

# Arabic for every word drawn into the pictures (keys are the English, spaces normalised)
AR = {
    "TEHRAN / 1950s": "طهران / الخمسينيات", "ISRAEL'S SECRET": "سفارة إسرائيل", "EMBASSY IN IRAN": "السرية في إيران",
    "TEHRAN / 1950": "طهران / ١٩٥٠", "No sign on the door": "لا لافتة على الباب",
    "IRAN / 1979": "إيران / ١٩٧٩", "Revolution": "الثورة", "TEHRAN / 1979": "طهران / ١٩٧٩", "Ties cut": "قطع العلاقات",
    "The building that wasn't": "المبنى الذي لم يكن", "A new flag": "علم جديد",
    "MIDDLE EAST / 1948": "الشرق الأوسط / ١٩٤٨", "Born surrounded": "محاطة بالعداء",
    "EGYPT / 1950s": "مصر / الخمسينيات", "One Arab nation?": "أمة عربية واحدة؟",
    "ISRAEL / 1950s": "إسرائيل / الخمسينيات", "The inner circle": "الدائرة القريبة", "The outer circle": "الدائرة الأبعد",
    "BEN-GURION / 1950s": "بن غوريون / الخمسينيات", "The Periphery Doctrine": "عقيدة الأطراف",
    "IRAN AND ISRAEL / 1960s": "إيران وإسرائيل / الستينيات", "Trade both ways": "تبادل في الاتجاهين",
    "IRAN AND ISRAEL / 1965": "إيران وإسرائيل / ١٩٦٥", "Cows by air": "أبقار بالطائرة",
    "IRAQ / 1960s": "العراق / الستينيات", "Their boldest move": "الخطوة الأجرأ",
    "IRAQI KURDISTAN / 1960s": "كردستان العراق / الستينيات", "Kurdish rebels": "المقاتلون الأكراد",
    "IRAN / 1960s": "إيران / الستينيات", "The route in": "طريق العبور",
    "IRAN AND IRAQ / 1975": "إيران والعراق / ١٩٧٥", "The Kurds are dropped": "التخلي عن الأكراد",
    "Ben-Gurion's plan": "خطة بن غوريون", "IRAN / 1950s": "إيران / الخمسينيات", "The Shah is listening": "الشاه يُصغي",
    "ALGIERS / 1975": "الجزائر / ١٩٧٥", "A deal with Iraq": "اتفاق مع العراق",
    "ISRAEL, IRAN, TURKEY / 1958": "إسرائيل وإيران وتركيا / ١٩٥٨", "A secret pact": "حلف سري",
    "TURKEY": "تركيا", "SYRIA": "سوريا", "IRAQ": "العراق", "IRAN": "إيران", "EGYPT": "مصر", "SAUDI ARABIA": "السعودية",
    "JORDAN": "الأردن", "ISRAEL": "إسرائيل", "ETHIOPIA": "إثيوبيا", "SUDAN": "السودان", "KURDS": "الأكراد",
    "ISRAELI AID": "دعم إسرائيلي", "Mediterranean": "البحر المتوسط", "Red Sea": "البحر الأحمر", "N": "ش",
    "EMBASSY OF": "سفارة", "PALESTINE": "فلسطين", "TOP SECRET": "سري للغاية", "OFFICIALLY": "رسميًا", "NOT HERE": "غير موجودة",
}

def tr(t):
    if LANG != "ar":
        return t
    key = " ".join(t.split())
    if key not in AR:
        raise SystemExit(f"No Arabic for: {key!r} (add it to AR in make-art.py)")
    return AR[key]

W, H, HEAD = 1080, 1920, 612
C = dict(head="#fbf0d7", rule="#cab58e", accent="#e6ac4c", ink="#253638", teal="#356e70",
         sea="#9ac8c5", wave="#afd3cb", coast="#638b82", land="#e8d7b6", label="#82775d",
         red="#b85843", redsoft="#d99a82", green="#7fa582", greensoft="#b9cfa9", blue="#5b86a8",
         bluesoft="#a9c4d8", gold="#e6ac4c", cream="#fbf0d7", grey="#c9bfae", dark="#3d4f50")

def esc(t): return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def svg(body, w=W, h=H, extra=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{extra}{body}</svg>'

def text(x, y, t, size=36, fill=C["ink"], weight=700, family="Arial", anchor="start", extra="", raw=False):
    if LANG == "ar":
        t = t if raw else tr(t)
        family, extra = "Tahoma, Arial, sans-serif", extra + ' direction="rtl" xml:lang="ar"'
    return f'<text x="{x:.0f}" y="{y:.0f}" font-family="{family}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" fill="{fill}" {extra}>{esc(t)}</text>'

def header(kicker, title):
    lines = title if isinstance(title, list) else [title]
    if LANG == "ar":  # mirrored: accent bar and text start from the right
        key = " ".join(" ".join(lines).split())
        lines = [AR[key]] if key in AR else [tr(l) for l in lines]  # a two-line English title may be one Arabic line
        out = f'<rect x="0" y="0" width="{W}" height="{HEAD}" fill="{C["head"]}"/>'
        out += f'<rect x="{W-136}" y="149" width="54" height="8" fill="{C["accent"]}"/>'
        out += text(W - 157, 164, tr(kicker), 34, C["teal"], raw=True)
        size = 64 if len(lines) == 1 else 56
        ys = [548] if len(lines) == 1 else [508, 572]
        for y, l in zip(ys, lines):
            out += text(W - 80, y, l, size, C["ink"], 700, raw=True)
        rule = 585 if len(lines) == 1 else 596
        out += f'<path d="M80 {rule}H1000" stroke="{C["rule"]}" stroke-width="3" stroke-linecap="round"/>'
        return out
    out = f'<rect x="0" y="0" width="{W}" height="{HEAD}" fill="{C["head"]}"/>'
    out += f'<rect x="82" y="149" width="54" height="8" fill="{C["accent"]}"/>'
    out += text(157, 164, kicker.replace("/", "  /  "), 34, C["teal"])
    # two lines sit low so the caption band (centred near y 311) keeps clear space above and below
    size = 67 if len(lines) == 1 else 58
    ys = [548] if len(lines) == 1 else [508, 572]
    for y, l in zip(ys, lines):
        out += text(80, y, l, size, C["ink"], 700, "Georgia")
    rule = 585 if len(lines) == 1 else 596
    out += f'<path d="M80 {rule}H1000" stroke="{C["rule"]}" stroke-width="3" stroke-linecap="round"/>'
    return out

def poly(pts, fill, stroke="none", sw=0, extra=""):
    d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z"
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>'

def line(pts, stroke, sw, extra=""):
    d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)
    return f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'

# ---------------------------------------------------------------- map data (lon, lat), simplified
TURKEY = [(20, 44), (41.6, 44), (41.6, 41.5), (43.6, 41.1), (44.8, 39.7), (44.4, 37.1), (42.4, 37.1), (38.8, 36.7),
          (36.6, 36.8), (35.9, 35.9), (20, 35.9)]
SYRIA = [(35.9, 35.9), (36.6, 36.8), (38.8, 36.7), (42.4, 37.1), (41.0, 34.4), (38.8, 33.4), (35.8, 32.7), (35.8, 33.3),
         (36.6, 34.3), (35.97, 34.65), (33, 34.65), (33, 35.9)]
LEBANON = [(33, 33.1), (35.1, 33.1), (35.8, 33.3), (36.6, 34.3), (35.97, 34.65), (33, 34.65)]
ISRAEL = [(33, 33.1), (35.1, 33.1), (35.6, 33.25), (35.55, 32.5), (35.05, 32.45), (35.05, 31.4), (35.4, 31.3),
          (35.0, 29.5), (34.9, 29.5), (34.25, 31.2), (33, 31.3)]
JORDAN = [(35.55, 32.5), (35.8, 32.7), (38.8, 33.4), (39.2, 32.2), (37.0, 31.5), (38.0, 30.5), (37.5, 30.0),
          (36.0, 29.2), (35.0, 29.5), (35.4, 31.3), (35.05, 31.4), (35.05, 32.45)]
IRAQ = [(42.4, 37.1), (44.4, 37.1), (45.4, 35.9), (46.1, 35.1), (45.5, 34.0), (46.5, 33.0), (47.8, 31.9), (47.7, 31.0),
        (48.6, 29.95), (47.7, 30.1), (46.5, 29.1), (44.7, 29.2), (42.0, 31.1), (39.2, 32.2), (38.8, 33.4), (41.0, 34.4)]
ARABIA = [(36.0, 29.2), (37.5, 30.0), (38.0, 30.5), (37.0, 31.5), (39.2, 32.2), (42.0, 31.1), (44.7, 29.2), (46.5, 29.1),
          (47.7, 30.1), (48.6, 29.95), (62, 26), (62, 13.5), (43.6, 12.6), (34, 28)]
IRAN = [(44.8, 39.7), (46.5, 38.9), (48.9, 38.4), (48.9, 37), (54, 36.5), (54, 37.3), (57, 38.2), (61.2, 36.6), (61.2, 35.6),
        (60.5, 33.6), (60.9, 31.4), (61.8, 31.0), (61.6, 29.8), (63.5, 28), (63.5, 24), (56, 24), (48.6, 29.95),
        (47.7, 31.0), (47.8, 31.9), (46.5, 33.0), (45.5, 34.0), (46.1, 35.1), (45.4, 35.9), (44.4, 37.1)]
EGYPT = [(20, 32), (34.25, 31.2), (34.9, 29.5), (34.0, 27.0), (36.9, 22.0), (20, 22.0)]
SUDAN = [(20, 22), (36.9, 22), (38.6, 18), (36.5, 14.3), (35, 10), (34, 8), (20, 8)]
ETHIOPIA = [(36.5, 14.3), (38.6, 18), (39.5, 15.5), (43.1, 12.7), (42.8, 11.0), (44, 9.0), (47.9, 8.0), (45, 4.9),
            (41.9, 3.9), (39, 3.5), (35.9, 4.6), (34, 8), (35, 10)]

MED = [(15, 41), (26.2, 41), (26.6, 40.0), (27, 38.5), (27.3, 37), (28.2, 36.7), (30.6, 36.8), (32.8, 36.1), (34.6, 36.8),
       (36.2, 36.6), (35.8, 35.8), (35.97, 34.65), (35.5, 33.9), (35.1, 33.1), (34.9, 32.8), (34.25, 31.4), (32.3, 31.2),
       (30, 31.5), (29, 30.9), (25, 31.7), (15, 32)]
BLACK = [(27.9, 42.0), (29.1, 41.2), (31.3, 41.1), (33.5, 42.0), (35.2, 42.0), (37.0, 41.1), (40, 41), (41.6, 41.5),
         (41.6, 46), (27.9, 46)]
CASPIAN = [(48.9, 38.4), (49.0, 37.5), (50.3, 37.1), (51.8, 36.6), (53.9, 36.9), (54, 37.5), (53.2, 39.3), (53.8, 40.6),
           (52.8, 41.5), (51, 44), (49.5, 44), (48.6, 41.8), (49.5, 40.2), (49.0, 39.0)]
SOUTH = [(32.55, 29.95), (32.9, 29.4), (33.7, 28.0), (34.25, 27.75), (34.45, 28.4), (34.9, 29.5), (35.0, 29.5),
         (34.75, 28.1), (35.6, 27.3), (37.5, 24.5), (39.1, 21.5), (41.2, 18.5), (42.6, 16.4), (43.4, 12.75), (45, 12.9),
         (48.5, 14), (52.2, 15.6), (55, 17.5), (57.8, 18.9), (58.6, 20.5), (59.8, 22.5), (58.5, 23.6), (56.4, 24.9),
         (56.3, 26.3), (55.5, 25.4), (54, 24.2), (51.6, 24.6), (51.3, 26.1), (50.8, 25.0), (50.2, 26.5), (49.1, 27.6),
         (48.4, 28.6), (47.9, 29.4), (48.6, 29.95), (49.6, 30.0), (50.3, 29.2), (51.4, 27.9), (53.5, 26.8), (55.5, 26.6),
         (56.5, 27.1), (57.3, 25.8), (61.6, 25.2), (70, 25), (70, -5), (46, -5), (48, 4.5), (49.5, 7), (51, 10.5),
         (51.3, 11.8), (49, 11.3), (45, 10.4), (43.3, 11.5), (43.1, 12.6), (41.7, 13.9), (40.0, 15.7), (39.2, 15.9),
         (38.6, 18), (37.3, 21), (36.9, 22), (35.6, 23.9), (34.0, 26.6), (33.5, 27.6), (32.6, 29.5), (32.4, 29.95)]

ARAB = {"Egypt": EGYPT, "Syria": SYRIA, "Lebanon": LEBANON, "Jordan": JORDAN, "Iraq": IRAQ, "Arabia": ARABIA}

class Map:
    """lon0..lon1 spans the width; lat_top sits at y_top."""
    def __init__(self, lon0, lon1, lat_top, y_top=HEAD + 40):
        self.lon0, self.k, self.lat_top, self.y_top = lon0, W / (lon1 - lon0), lat_top, y_top
    def p(self, lon, lat):
        return ((lon - self.lon0) * self.k, self.y_top + (self.lat_top - lat) * self.k)
    def pts(self, ll): return [self.p(*q) for q in ll]
    def frac(self, lon, lat):
        x, y = self.p(lon, lat)
        return round(x / W, 4), round(y / H, 4)

def waves(seed_pts=None):
    out = ""
    for row in range(0, 40):
        y = HEAD + 30 + row * 34
        off = (row * 67) % 140
        for col in range(-1, 9):
            x = col * 140 + off
            out += f'<path d="M{x} {y} q12 -9 24 0 t24 0" fill="none" stroke="{C["wave"]}" stroke-width="4" stroke-linecap="round"/>'
    return out

def map_art(m, kicker, title, fills=None, labels=True, extra="", ring=None, outer=None, dim_others=False,
            kurd=False, kurd_arrow=None, cut_route=False, label_set=None):
    """fills: {country_name: colour}. extra: SVG drawn over the map, under the header."""
    fills = fills or {}
    countries = {"Turkey": TURKEY, "Syria": SYRIA, "Lebanon": LEBANON, "Israel": ISRAEL, "Jordan": JORDAN, "Iraq": IRAQ,
                 "Arabia": ARABIA, "Iran": IRAN, "Egypt": EGYPT, "Sudan": SUDAN, "Ethiopia": ETHIOPIA}
    b = f'<rect x="0" y="0" width="{W}" height="{H}" fill="{C["sea"]}"/>'
    # base land (everything that is not a sea), then countries
    b += f'<rect x="0" y="{HEAD}" width="{W}" height="{H-HEAD}" fill="{C["land"] if not dim_others else "#e3d6bd"}"/>'
    for name, ll in countries.items():
        col = fills.get(name, C["land"] if not dim_others else "#e3d6bd")
        b += poly(m.pts(ll), col, "#b9a77f", 3)
    if kurd:
        # Kurdish-majority north of Iraq, hatched band
        kz = [(42.6, 37.1), (44.4, 37.1), (45.4, 35.9), (46.1, 35.1), (45.6, 34.6), (44.0, 35.2), (43.0, 36.0), (42.5, 36.5)]
        b += poly(m.pts(kz), "#e9c27a", C["ink"], 4, 'stroke-dasharray="10 9"')
    # seas on top give clean coastlines
    for s in (MED, BLACK, CASPIAN, SOUTH):
        b += poly(m.pts(s), C["sea"], C["coast"], 5)
    b += f'<g clip-path="url(#seaclip)">{waves()}</g>'
    sea_paths = "".join(poly(m.pts(s), "#000") for s in (MED, BLACK, CASPIAN, SOUTH))
    defs = f'<defs><clipPath id="seaclip">{sea_paths}</clipPath></defs>'
    # Suez Canal
    b += line([m.p(32.3, 31.2), m.p(32.4, 30.6), m.p(32.55, 29.95)], C["coast"], 4)
    if ring:
        b += ring
    if outer:
        b += outer
    if labels:
        LAB = label_set or {
            "TURKEY": (34.5, 39.2), "SYRIA": (38.6, 35.2), "IRAQ": (43.6, 32.6), "IRAN": (54.5, 32.5), "EGYPT": (29.5, 26.5),
            "SAUDI ARABIA": (45.5, 23.5), "JORDAN": (37.2, 31.0), "ISRAEL": (33.0, 30.0), "ETHIOPIA": (39.5, 10.0),
            "SUDAN": (31, 16)}
        for t, (lo, la) in LAB.items():
            x, y = m.p(lo, la)
            if t == "ISRAEL":
                ix, iy = m.p(34.8, 31.0)
                b += line([(ix - 6, iy + 4), (x + 50, y - 22)], C["ink"], 3)
            size = 30 if t in ("LEBANON", "JORDAN", "SYRIA") else 34
            if t == "ISRAEL":
                size = 34
            b += text(x, y, t, size, C["ink"] if t in ("ISRAEL", "IRAN", "TURKEY", "ETHIOPIA") else C["label"], 700, anchor="middle")
        sx, sy = m.p(33.6, 38.4)
        b += text(*m.p(30.2, 33.4), "Mediterranean", 30, C["teal"], 400, "Georgia", "middle")
        b += text(*m.p(38.6, 20.5), "Red Sea", 30, C["teal"], 400, "Georgia", "middle", 'transform="rotate(-58 %.0f %.0f)"' % m.p(38.6, 20.5))
    # compass
    b += f'<path d="M{W-110} {HEAD+110}V{HEAD+52}M{W-122} {HEAD+66}L{W-110} {HEAD+52}L{W-98} {HEAD+66}" fill="none" stroke="{C["teal"]}" stroke-width="4" stroke-linecap="round"/>'
    b += text(W - 110, HEAD + 40, "N", 29, C["teal"], 700, anchor="middle")
    b += extra
    b += header(kicker, title)
    return svg(b, extra=defs)

def circle_ring(m, lon, lat, r_deg, colour, dash="18 14", sw=8, ry_scale=1.0):
    x, y = m.p(lon, lat)
    r = r_deg * m.k
    return f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{r:.0f}" ry="{r*ry_scale:.0f}" fill="none" stroke="{colour}" stroke-width="{sw}" stroke-dasharray="{dash}" stroke-linecap="round"/>'

def arrow(points, colour, sw=10, head=30, dash=None):
    (x1, y1), (x2, y2) = points[-2], points[-1]
    a = math.atan2(y2 - y1, x2 - x1)
    hx, hy = x2 - math.cos(a) * head * 0.6, y2 - math.sin(a) * head * 0.6
    d = "M%.0f %.0f" % points[0]
    if len(points) == 3:
        d += " Q%.0f %.0f %.0f %.0f" % (points[1][0], points[1][1], hx, hy)
    else:
        d += " L%.0f %.0f" % (hx, hy)
    da = f'stroke-dasharray="{dash}"' if dash else ""
    tip = [(x2, y2), (x2 - math.cos(a - 0.45) * head, y2 - math.sin(a - 0.45) * head),
           (x2 - math.cos(a + 0.45) * head, y2 - math.sin(a + 0.45) * head)]
    return (f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="{sw}" stroke-linecap="round" {da}/>'
            + poly(tip, colour, colour, 4))

# ---------------------------------------------------------------- flags
def flag_israel(x, y, w):
    h = w * 0.72
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h:.0f}" fill="#f7f4ec" stroke="{C["ink"]}" stroke-width="3"/>'
    s += f'<rect x="{x}" y="{y+h*0.1:.0f}" width="{w}" height="{h*0.14:.0f}" fill="#2f5d9a"/>'
    s += f'<rect x="{x}" y="{y+h*0.76:.0f}" width="{w}" height="{h*0.14:.0f}" fill="#2f5d9a"/>'
    cx, cy, r = x + w / 2, y + h / 2, h * 0.2
    t1 = [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))) for a in (-90, 30, 150)]
    t2 = [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))) for a in (90, 210, 330)]
    s += poly(t1, "none", "#2f5d9a", max(2, w * 0.03)) + poly(t2, "none", "#2f5d9a", max(2, w * 0.03))
    return s

def flag_iran(x, y, w):
    h = w * 0.62
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h/3:.0f}" fill="#4f9a5c"/>'
    s += f'<rect x="{x}" y="{y+h/3:.0f}" width="{w}" height="{h/3:.0f}" fill="#f7f4ec"/>'
    s += f'<rect x="{x}" y="{y+2*h/3:.0f}" width="{w}" height="{h/3:.0f}" fill="#c8483c"/>'
    s += f'<circle cx="{x+w/2:.0f}" cy="{y+h/2:.0f}" r="{h*0.12:.0f}" fill="{C["gold"]}" stroke="#b88750" stroke-width="2"/>'
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h:.0f}" fill="none" stroke="{C["ink"]}" stroke-width="3"/>'
    return s

def flag_turkey(x, y, w):
    h = w * 0.66
    cx, cy = x + w * 0.4, y + h / 2
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h:.0f}" fill="#c8483c" stroke="{C["ink"]}" stroke-width="3"/>'
    s += f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{h*0.25:.0f}" fill="#f7f4ec"/>'
    s += f'<circle cx="{cx+h*0.065:.0f}" cy="{cy:.0f}" r="{h*0.2:.0f}" fill="#c8483c"/>'
    sx, sy, r = cx + h * 0.36, cy, h * 0.1
    star = []
    for i in range(10):
        rr = r if i % 2 == 0 else r * 0.42
        a = math.radians(-90 + i * 36)
        star.append((sx + rr * math.cos(a), sy + rr * math.sin(a)))
    s += poly(star, "#f7f4ec")
    return s

def flag_palestine(x, y, w):
    h = w * 0.55
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h/3:.0f}" fill="#2b2b2b"/>'
    s += f'<rect x="{x}" y="{y+h/3:.0f}" width="{w}" height="{h/3:.0f}" fill="#f7f4ec"/>'
    s += f'<rect x="{x}" y="{y+2*h/3:.0f}" width="{w}" height="{h/3:.0f}" fill="#4f9a5c"/>'
    s += poly([(x, y), (x + w * 0.38, y + h / 2), (x, y + h)], "#c8483c")
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h:.0f}" fill="none" stroke="{C["ink"]}" stroke-width="3"/>'
    return s

def flag_iraq(x, y, w):
    h = w * 0.62
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h/3:.0f}" fill="#c8483c"/>'
    s += f'<rect x="{x}" y="{y+h/3:.0f}" width="{w}" height="{h/3:.0f}" fill="#f7f4ec"/>'
    s += f'<rect x="{x}" y="{y+2*h/3:.0f}" width="{w}" height="{h/3:.0f}" fill="#2b2b2b"/>'
    for i in range(3):
        cx = x + w * (0.3 + 0.2 * i)
        s += f'<circle cx="{cx:.0f}" cy="{y+h/2:.0f}" r="{h*0.07:.0f}" fill="#4f9a5c"/>'
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h:.0f}" fill="none" stroke="{C["ink"]}" stroke-width="3"/>'
    return s

# ---------------------------------------------------------------- the Tehran building (embassy)
def street(kicker, title, state="plain"):
    """state: plain | flag | closed | palestine | revolution"""
    night = state == "revolution"
    sky = "#f2d49b" if not night else "#e3a27c"
    b = f'<rect width="{W}" height="{H}" fill="{sky}"/>'
    # Alborz mountains behind Tehran
    b += poly([(0, 1080), (140, 900), (260, 990), (420, 820), (560, 960), (700, 850), (860, 980), (1080, 860), (1080, 1180), (0, 1180)],
              "#c3b08b" if not night else "#b98a6e", "#a8946f", 3)
    b += poly([(380, 868), (420, 820), (462, 866), (440, 858), (420, 870), (400, 860)], "#f7f4ec")
    b += poly([(660, 892), (700, 850), (742, 890), (720, 884), (700, 894)], "#f7f4ec")
    # garden wall and ground
    b += f'<rect x="0" y="1540" width="{W}" height="380" fill="#cdb894"/>'
    b += f'<rect x="0" y="1540" width="{W}" height="16" fill="#b9a77f"/>'
    # villa
    bx, by, bw, bh = 170, 1010, 740, 520
    b += f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" fill="#efe2c4" stroke="{C["ink"]}" stroke-width="5"/>'
    b += poly([(bx - 30, by), (bx + bw / 2, by - 120), (bx + bw + 30, by)], "#b85843", C["ink"], 5)
    b += f'<rect x="{bx-20}" y="{by+250}" width="{bw+40}" height="18" fill="#d8c7a2" stroke="{C["ink"]}" stroke-width="4"/>'
    # windows
    for r, wy in enumerate((by + 60, by + 310)):
        for i, wx in enumerate((bx + 60, bx + 250, bx + 490, bx + 620)):
            if r == 1 and i in (1, 2):
                continue
            ww = 90 if i != 2 else 90
            if state == "closed" or (state == "revolution"):
                b += f'<rect x="{wx}" y="{wy}" width="{ww}" height="140" fill="#8a7a63" stroke="{C["ink"]}" stroke-width="4"/>'
                for k in range(1, 7):
                    b += line([(wx, wy + k * 20), (wx + ww, wy + k * 20)], "#6f614d", 3)
            else:
                b += f'<rect x="{wx}" y="{wy}" width="{ww}" height="140" fill="#9ac8c5" stroke="{C["ink"]}" stroke-width="4"/>'
                b += line([(wx + ww / 2, wy), (wx + ww / 2, wy + 140)], C["ink"], 3)
                b += line([(wx, wy + 70), (wx + ww, wy + 70)], C["ink"], 3)
    if state == "flag":
        # a small flag, only visible through a window
        b += flag_israel(bx + 268, by + 78, 54)
    # door with steps
    dx, dy = bx + bw / 2 - 70, by + 330
    b += f'<rect x="{dx}" y="{dy}" width="140" height="190" rx="70" fill="#6d5643" stroke="{C["ink"]}" stroke-width="5"/>'
    b += line([(dx + 70, dy + 10), (dx + 70, dy + 190)], C["ink"], 3)
    # plaque by the door
    px, py = dx + 160, dy + 40
    if state == "palestine":
        py = dy - 20  # above the garden wall, so the name reads
        b += f'<rect x="{px-20}" y="{py}" width="210" height="96" rx="6" fill="{C["gold"]}" stroke="{C["ink"]}" stroke-width="4"/>'
        b += text(px + 85, py + 40, "EMBASSY OF", 22, C["ink"], 700, anchor="middle")
        b += text(px + 85, py + 74, "PALESTINE", 26, C["ink"], 700, anchor="middle")
    else:
        b += f'<rect x="{px}" y="{py}" width="120" height="80" rx="6" fill="{C["gold"]}" stroke="{C["ink"]}" stroke-width="4"/>'
    # flag pole on the roof
    if state == "palestine":
        b += line([(bx + bw / 2, by - 120), (bx + bw / 2, by - 330)], C["ink"], 7)
        b += flag_palestine(bx + bw / 2, by - 330, 170)
    elif state in ("plain", "flag"):
        b += line([(bx + bw / 2, by - 120), (bx + bw / 2, by - 290)], C["ink"], 7)  # empty pole
    # garden wall + gate in front
    b += f'<rect x="0" y="1440" width="{W}" height="110" fill="#d9c49c" stroke="{C["ink"]}" stroke-width="4"/>'
    for k in range(0, 12):
        b += line([(k * 98, 1440), (k * 98, 1550)], "#c2ad86", 3)
    gx = W / 2 - 110
    b += f'<rect x="{gx}" y="1420" width="220" height="130" fill="#4a5a58" stroke="{C["ink"]}" stroke-width="4"/>'
    for k in range(1, 8):
        b += line([(gx + k * 27.5, 1420), (gx + k * 27.5, 1550)], "#7b8c88", 4)
    if state == "closed":
        b += line([(gx + 30, 1470), (gx + 190, 1500)], "#9a9a9a", 9)
        b += line([(gx + 30, 1500), (gx + 190, 1470)], "#9a9a9a", 9)
        b += f'<rect x="{gx+92}" y="1470" width="36" height="40" rx="5" fill="#8a8a8a" stroke="{C["ink"]}" stroke-width="3"/>'
    # trees
    for tx in (70, 1010):
        b += f'<rect x="{tx-10}" y="1280" width="20" height="200" fill="#7b5e44"/>'
        b += f'<ellipse cx="{tx}" cy="1250" rx="70" ry="110" fill="#7fa582" stroke="#5f8466" stroke-width="4"/>'
    if state == "revolution":
        # a crowd with raised fists fills the street
        import random
        rnd = random.Random(7)
        for row, (y0, sc, col) in enumerate(((1610, 1.0, "#5a4a44"), (1700, 1.15, "#463a36"), (1800, 1.3, "#33302e"))):
            for i in range(9):
                x = i * 130 + (row * 55) % 130 + rnd.randint(-15, 15)
                r = 34 * sc
                b += f'<circle cx="{x:.0f}" cy="{y0-r*2.2:.0f}" r="{r:.0f}" fill="{col}"/>'
                b += f'<rect x="{x-r*1.2:.0f}" y="{y0-r*1.2:.0f}" width="{r*2.4:.0f}" height="{r*4:.0f}" rx="{r*0.8:.0f}" fill="{col}"/>'
                if i % 2 == row % 2:
                    b += line([(x + r, y0 - r), (x + r * 1.5, y0 - r * 3.6)], col, 16 * sc)
                    b += f'<circle cx="{x+r*1.55:.0f}" cy="{y0-r*3.9:.0f}" r="{13*sc:.0f}" fill="{col}"/>'
    b += header(kicker, title)
    return svg(b)

# ---------------------------------------------------------------- interiors
def room(kicker, title, wall, floor, kind):
    b = f'<rect width="{W}" height="{H}" fill="{wall}"/>'
    b += f'<rect x="0" y="1500" width="{W}" height="420" fill="{floor}"/>'
    b += f'<rect x="0" y="1488" width="{W}" height="16" fill="#8d6e52"/>'
    if kind == "office":  # Ben-Gurion: plain office, map of the region on the wall, bookshelf
        b += f'<rect x="90" y="760" width="420" height="300" fill="#f3e6c8" stroke="{C["ink"]}" stroke-width="5"/>'
        mm = Map(28, 62, 42, 0)
        g = ""
        for ll, col in ((EGYPT, C["redsoft"]), (SYRIA, C["redsoft"]), (IRAQ, C["redsoft"]), (JORDAN, C["redsoft"]),
                        (ARABIA, C["redsoft"]), (TURKEY, C["greensoft"]), (IRAN, C["greensoft"]), (ISRAEL, C["bluesoft"])):
            g += poly(mm.pts(ll), col, "#9b8a6a", 6)
        for s in (MED, BLACK, CASPIAN, SOUTH):
            g += poly(mm.pts(s), C["sea"], C["coast"], 6)
        b += f'<svg x="100" y="770" width="400" height="280" viewBox="0 120 1080 760" preserveAspectRatio="xMidYMid slice">{g}</svg>'
        b += f'<rect x="90" y="760" width="420" height="300" fill="none" stroke="{C["ink"]}" stroke-width="5"/>'
        # window
        b += f'<rect x="640" y="720" width="300" height="380" fill="#bfe0e6" stroke="{C["ink"]}" stroke-width="6"/>'
        b += line([(790, 720), (790, 1100)], C["ink"], 5) + line([(640, 910), (940, 910)], C["ink"], 5)
        b += poly([(640, 1060), (700, 1000), (760, 1050), (840, 980), (940, 1050), (940, 1100), (640, 1100)], "#e8d7b6")
        # bookshelf
        b += f'<rect x="680" y="1180" width="320" height="320" fill="#9c7656" stroke="{C["ink"]}" stroke-width="5"/>'
        for k, y in enumerate((1250, 1340, 1430)):
            b += line([(680, y), (1000, y)], C["ink"], 4)
            for j in range(9):
                col = ("#b85843", "#356e70", "#e6ac4c", "#7fa582")[(j + k) % 4]
                b += f'<rect x="{695+j*33}" y="{y-62}" width="26" height="60" fill="{col}" stroke="{C["ink"]}" stroke-width="2"/>'
    if kind == "palace":  # the Shah: arches, chandelier, carpet
        for ax in (60, 400, 740):
            b += f'<path d="M{ax} 1488V900Q{ax+140} 720 {ax+280} 900V1488" fill="#e8d2a8" stroke="#b88750" stroke-width="8"/>'
            b += f'<path d="M{ax+30} 1488V920Q{ax+140} 780 {ax+250} 920V1488" fill="#9ac8c5" stroke="#b88750" stroke-width="4"/>'
        b += f'<ellipse cx="540" cy="1720" rx="430" ry="120" fill="#b85843" stroke="#8a3f30" stroke-width="6"/>'
        b += f'<ellipse cx="540" cy="1720" rx="330" ry="80" fill="none" stroke="{C["gold"]}" stroke-width="8"/>'
        b += line([(540, HEAD), (540, 690)], "#b88750", 5)
        b += f'<path d="M440 690H640L600 750H480Z" fill="{C["gold"]}" stroke="#b88750" stroke-width="5"/>'
    if kind == "algiers":  # 1975: conference room, two flags, long table
        b += f'<rect x="0" y="700" width="{W}" height="60" fill="#d7c39c"/>'
        b += line([(250, 1488), (250, 830)], C["ink"], 7) + flag_iran(250, 830, 170)
        b += line([(830, 1488), (830, 830)], C["ink"], 7) + flag_iraq(660, 830, 170)
        b += f'<rect x="120" y="1560" width="840" height="60" rx="10" fill="#8d6e52" stroke="{C["ink"]}" stroke-width="5"/>'
        b += f'<rect x="160" y="1620" width="30" height="200" fill="#6d5643"/><rect x="890" y="1620" width="30" height="200" fill="#6d5643"/>'
    if kind == "dossier":  # Trident: a desk with a secret file
        b = f'<rect width="{W}" height="{H}" fill="#7b5e44"/>'
        for k in range(0, 14):
            b += line([(0, HEAD + k * 100 + 30), (W, HEAD + k * 100 + 50)], "#6d5240", 4)
        b += f'<rect x="130" y="760" width="820" height="1020" rx="14" fill="#e7c98f" stroke="{C["ink"]}" stroke-width="6" transform="rotate(-2 540 1270)"/>'
        b += f'<rect x="160" y="720" width="300" height="80" rx="12" fill="#e7c98f" stroke="{C["ink"]}" stroke-width="6" transform="rotate(-2 540 1270)"/>'
        b += f'<g transform="rotate(-8 540 1640)"><rect x="300" y="1590" width="480" height="104" rx="8" fill="none" stroke="{C["red"]}" stroke-width="9"/>'
        b += text(540, 1665, "TOP SECRET", 64, C["red"], 700, anchor="middle") + "</g>"
        b += flag_israel(190, 850, 190) + flag_iran(445, 860, 190) + flag_turkey(700, 856, 190)
    b += header(kicker, title)
    return svg(b)

# ---------------------------------------------------------------- props
def prop(name, body):
    with open(os.path.join(PROPS, name + ".svg"), "w", encoding="utf-8") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">{body}</svg>')

def write(name, s):
    with open(os.path.join(ART, name + ".svg"), "w", encoding="utf-8") as f:
        f.write(s)

def main():
    pos = {}
    # ---------- props
    prop("dagger", f'<g transform="translate(100 100)">'
         + poly([(0, -96), (13, -40), (9, 30), (-9, 30), (-13, -40)], "#dfe5e3", C["ink"], 4)
         + line([(0, -84), (0, 24)], "#aab4b2", 3)
         + f'<rect x="-34" y="28" width="68" height="14" rx="6" fill="{C["gold"]}" stroke="{C["ink"]}" stroke-width="4"/>'
         + f'<rect x="-8" y="42" width="16" height="40" rx="4" fill="#6d5643" stroke="{C["ink"]}" stroke-width="4"/>'
         + f'<circle cx="0" cy="88" r="9" fill="{C["gold"]}" stroke="{C["ink"]}" stroke-width="4"/></g>')
    prop("cow", f'<g transform="translate(100 108)">'
         + f'<rect x="-62" y="-28" width="110" height="62" rx="26" fill="#f7f4ec" stroke="{C["ink"]}" stroke-width="5"/>'
         + f'<path d="M-30 -26Q-10 -10 -24 16Q-40 20 -44 -6Z" fill="{C["ink"]}"/><path d="M14 -2Q30 -12 34 8Q26 28 10 18Z" fill="{C["ink"]}"/>'
         + "".join(f'<rect x="{x}" y="28" width="14" height="34" rx="4" fill="#f7f4ec" stroke="{C["ink"]}" stroke-width="4"/>' for x in (-52, -28, 12, 32))
         + f'<ellipse cx="62" cy="-30" rx="30" ry="26" fill="#f7f4ec" stroke="{C["ink"]}" stroke-width="5"/>'
         + f'<ellipse cx="74" cy="-18" rx="20" ry="14" fill="#e9b3a3" stroke="{C["ink"]}" stroke-width="4"/>'
         + f'<circle cx="68" cy="-20" r="3" fill="{C["ink"]}"/><circle cx="80" cy="-20" r="3" fill="{C["ink"]}"/>'
         + f'<circle cx="56" cy="-38" r="5" fill="{C["ink"]}"/>'
         + f'<path d="M44 -52L36 -66M74 -52L82 -66" stroke="{C["gold"]}" stroke-width="8" stroke-linecap="round"/>'
         + f'<path d="M-62 -10Q-82 0 -76 24" fill="none" stroke="{C["ink"]}" stroke-width="5" stroke-linecap="round"/></g>')
    prop("stamp_not_exist", f'<g transform="translate(100 100) rotate(-12)">'
         + f'<rect x="-92" y="-44" width="184" height="88" rx="8" fill="#fbf0d7" stroke="{C["red"]}" stroke-width="8"/>'
         + f'<rect x="-82" y="-34" width="164" height="68" rx="4" fill="none" stroke="{C["red"]}" stroke-width="3"/>'
         + text(0, -4, "OFFICIALLY", 24, C["red"], 700, anchor="middle")
         + text(0, 26, "NOT HERE", 30, C["red"], 700, anchor="middle") + "</g>")
    prop("barrel", f'<g transform="translate(100 100)">'
         + f'<rect x="-46" y="-66" width="92" height="132" rx="14" fill="#356e70" stroke="{C["ink"]}" stroke-width="5"/>'
         + line([(-46, -26), (46, -26)], C["ink"], 4) + line([(-46, 26), (46, 26)], C["ink"], 4)
         + f'<path d="M0 -14Q16 6 0 16Q-16 6 0 -14Z" fill="{C["gold"]}" stroke="{C["ink"]}" stroke-width="3"/></g>')
    prop("handshake", f'<g transform="translate(100 104)">'
         + f'<path d="M-96 -6H-40L-6 -20Q12 -24 22 -12L40 6Q46 16 36 22L14 30Q0 34 -12 26L-40 14H-96Z" fill="#dbb091" stroke="{C["ink"]}" stroke-width="5" stroke-linejoin="round"/>'
         + f'<path d="M96 -10H44L18 -24Q4 -30 -10 -18L-28 0Q-34 8 -24 14L-4 22Q8 26 18 18L44 8H96Z" fill="#c8956e" stroke="{C["ink"]}" stroke-width="5" stroke-linejoin="round"/>'
         + f'<rect x="-100" y="-16" width="26" height="40" fill="#3e514d" stroke="{C["ink"]}" stroke-width="4"/>'
         + f'<rect x="74" y="-20" width="26" height="40" fill="#4b4f55" stroke="{C["ink"]}" stroke-width="4"/></g>')

    # ---------- the street in Tehran
    write("embassy-hook", street("TEHRAN  /  1950s", ["ISRAEL'S SECRET", "EMBASSY IN IRAN"], "plain"))
    write("embassy-mission", street("TEHRAN  /  1950", "No sign on the door", "flag"))
    write("embassy-1979", street("IRAN  /  1979", "Revolution", "revolution"))
    write("embassy-ties", street("TEHRAN  /  1979", "Ties cut", "flag"))
    write("embassy-closed", street("TEHRAN  /  1979", "The building that wasn't", "closed"))
    write("embassy-palestine", street("TEHRAN  /  1979", "A new flag", "palestine"))

    # ---------- the region
    m = Map(25, 62, 42.8)
    red = {k: C["redsoft"] for k in ARAB}
    write("map-1948", map_art(m, "MIDDLE EAST  /  1948", "Born surrounded", {**red, "Israel": C["bluesoft"]}))
    arab_union = {k: "#cf7b62" for k in ARAB}
    write("map-nasser", map_art(m, "EGYPT  /  1950s", "One Arab nation?", {**arab_union, "Israel": C["bluesoft"]},
                                extra=poly(m.pts([(29.5, 26.5)]) * 1, "none")))
    inner = circle_ring(m, 39.5, 29.5, 11.2, C["red"], ry_scale=1.0)
    write("map-inner", map_art(m, "ISRAEL  /  1950s", "The inner circle", {**red, "Israel": C["bluesoft"]}, ring=inner))
    outer_c = circle_ring(m, 41.5, 26.5, 18.0, C["green"], "6 18", 10)
    periph = {**red, "Israel": C["bluesoft"], "Turkey": C["greensoft"], "Iran": C["greensoft"], "Ethiopia": C["greensoft"]}
    write("map-outer", map_art(m, "ISRAEL  /  1950s", "The outer circle", periph, ring=inner, outer=outer_c))
    write("map-doctrine", map_art(m, "BEN-GURION  /  1950s", ["The Periphery", "Doctrine"], periph, ring=inner, outer=outer_c))
    pos["turkey"] = m.frac(34.5, 39.9)
    pos["ethiopia"] = m.frac(39.5, 11.0)
    pos["iran"] = m.frac(54.5, 33.5)
    pos["israel"] = m.frac(34.9, 31.0)

    # trade map: Iran and Israel highlighted, a dashed arc between them
    trade = {"Iran": C["greensoft"], "Israel": C["bluesoft"]}
    a0, a1 = m.p(52.5, 32.2), m.p(35.2, 31.0)
    mid = ((a0[0] + a1[0]) / 2, min(a0[1], a1[1]) - 170)
    arc = f'<path d="M{a0[0]:.0f} {a0[1]:.0f} Q{mid[0]:.0f} {mid[1]:.0f} {a1[0]:.0f} {a1[1]:.0f}" fill="none" stroke="{C["ink"]}" stroke-width="6" stroke-dasharray="4 16" stroke-linecap="round"/>'
    arc += f'<circle cx="{a0[0]:.0f}" cy="{a0[1]:.0f}" r="14" fill="{C["gold"]}" stroke="{C["ink"]}" stroke-width="4"/>'
    arc += f'<circle cx="{a1[0]:.0f}" cy="{a1[1]:.0f}" r="14" fill="{C["gold"]}" stroke="{C["ink"]}" stroke-width="4"/>'
    tlab = {"IRAN": (54.5, 30.5), "ISRAEL": (33.0, 29.6), "TURKEY": (34.5, 39.2), "IRAQ": (43.6, 32.6), "EGYPT": (29.5, 26.5),
            "SAUDI ARABIA": (45.5, 23.5)}
    write("map-trade", map_art(m, "IRAN AND ISRAEL  /  1960s", "Trade both ways", trade, extra=arc, label_set=tlab))
    write("map-cows", map_art(m, "IRAN AND ISRAEL  /  1965", "Cows by air", trade, extra=arc, label_set=tlab))
    # the arc's points for props: start, top, end
    def qpt(t):
        x = (1 - t) ** 2 * a0[0] + 2 * (1 - t) * t * mid[0] + t * t * a1[0]
        y = (1 - t) ** 2 * a0[1] + 2 * (1 - t) * t * mid[1] + t * t * a1[1]
        return round(x / W, 4), round(y / H, 4)
    pos["arc"] = [qpt(t / 4) for t in range(5)]

    # ---------- Iraq and the Kurds, closer
    z = Map(36.5, 56.5, 40.2)
    klab = {"IRAQ": (43.2, 32.2), "IRAN": (51.5, 33.5), "TURKEY": (39.5, 38.6), "SYRIA": (38.6, 35.0), "SAUDI ARABIA": (43.5, 28.5)}
    iraq_red = {"Iraq": C["redsoft"], "Iran": C["greensoft"]}
    write("kurds-iraq", map_art(z, "IRAQ  /  1960s", "Their boldest move", iraq_red, label_set=klab))
    kl = z.p(44.0, 36.2)
    klabel = text(kl[0], kl[1] + 8, "KURDS", 34, C["ink"], 700, anchor="middle")
    write("kurds-rebels", map_art(z, "IRAQI KURDISTAN  /  1960s", "Kurdish rebels", iraq_red, kurd=True, extra=klabel, label_set=klab))
    s0, s1 = z.p(49.5, 35.0), z.p(45.0, 36.0)
    s2, s3 = z.p(49.0, 37.3), z.p(45.6, 36.9)
    arr = arrow([s0, ((s0[0] + s1[0]) / 2, s0[1] - 40), s1], C["red"], 12, 40)
    arr += arrow([s2, ((s2[0] + s3[0]) / 2, s2[1] - 30), s3], C["red"], 12, 40)
    lab = z.p(49.2, 36.2)
    arr += text(lab[0] + 40, lab[1] + 64, "ISRAELI AID", 30, C["red"], 700, anchor="middle")
    write("kurds-route", map_art(z, "IRAN  /  1960s", "The route in", iraq_red, kurd=True, extra=klabel + arr, label_set=klab))
    faded = arrow([s0, ((s0[0] + s1[0]) / 2, s0[1] - 40), s1], "#c9bfae", 12, 40, "6 18")
    faded += arrow([s2, ((s2[0] + s3[0]) / 2, s2[1] - 30), s3], "#c9bfae", 12, 40, "6 18")
    xx, yy = z.p(47.2, 35.6)
    faded += line([(xx - 50, yy - 50), (xx + 50, yy + 50)], C["red"], 14) + line([(xx + 50, yy - 50), (xx - 50, yy + 50)], C["red"], 14)
    write("kurds-dropped", map_art(z, "IRAN AND IRAQ  /  1975", "The Kurds are dropped", iraq_red, kurd=True, extra=klabel + faded, label_set=klab))
    pos["kurds"] = z.frac(44.0, 36.0)

    # ---------- interiors
    write("bengurion-office", room("ISRAEL  /  1950s", "Ben-Gurion's plan", "#e9dcc0", "#b99a74", "office"))
    write("shah-palace", room("IRAN  /  1950s", "The Shah is listening", "#f1e2c2", "#c9a97a", "palace"))
    write("algiers-1975", room("ALGIERS  /  1975", "A deal with Iraq", "#e8dcc4", "#a98f6f", "algiers"))
    write("trident-file", room("ISRAEL, IRAN, TURKEY  /  1958", "A secret pact", "#7b5e44", "#7b5e44", "dossier"))

    print(json.dumps(pos, indent=1))

if __name__ == "__main__":
    main()
