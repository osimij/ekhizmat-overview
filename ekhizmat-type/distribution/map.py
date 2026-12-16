"""Print an A4 usage sheet and Unicode inventory from the two production cmaps."""

import unicodedata as ud
from pathlib import Path
from fontTools.ttLib import TTFont
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as Face

root = Path(__file__).resolve().parents[1] / "release"
full = TTFont(next((root / "fonts/variable").glob("*.ttf")))
ui = TTFont(root / "fonts/web/NavJovid-UI.woff2")
codes = sorted(full.getBestCmap())
small = set(ui.getBestCmap())
version = "1.00"
assert len(codes) == 784 and len(small) == 400 and small < set(codes)
for style in ["Regular", "Medium", "SemiBold", "Bold"]:
    pdfmetrics.registerFont(Face(style, str(root / f"fonts/ttf/NavJovid-{style}.ttf")))
w, h = A4
c = Canvas(
    str(root / "documentation/Character map.pdf"),
    pagesize=A4,
    invariant=True,
    initialFontName="Regular",
)
c.setTitle("NavJovid " + version + "   /   Character map")
c.setAuthor("NavTech")
ink = "#17191D"
blue = "#1B32C7"
gray = "#4D5364"
paper = "#FFFFFF"


def txt(x, y, s, pt=11, style="Regular", col=ink, align="left"):
    length = pdfmetrics.stringWidth(s, style, pt)
    if align == "center":
        x -= length / 2
    if align == "right":
        x -= length
    assert 16 < x and x + length < w - 16, (s, x, length)
    c.setFont(style, pt)
    c.setFillColor(HexColor(col))
    c.drawString(x, h - y, s)


def rule(y, col="#CED0D8"):
    c.setStrokeColor(HexColor(col))
    c.setLineWidth(0.5)
    c.line(32, h - y, w - 32, h - y)


def start(p, title):
    c.bookmarkPage("p" + str(p))
    c.addOutlineEntry(title, "p" + str(p))
    txt(32, 34, "NavTech   /   NavJovid " + version, 10, "SemiBold", blue)
    txt(
        w - 32,
        34,
        "Character map     /     0" + str(p) + "     of     08",
        10,
        "Medium",
        blue,
        "right",
    )
    rule(47, blue)


start(1, "Type and usage")
txt(28, 143, "NavJovid", 104, "SemiBold", blue)
txt(33, 194, "Ғғ  Ӣӣ  Ққ  Ӯӯ  Ҳҳ  Ҷҷ", 30, "Medium", blue)
txt(w - 32, 192, "Тоҷикӣ   /   Русский   /   English", 12, "Medium", blue, "right")
rule(219)
txt(32, 250, "One file, two controls", 20, "SemiBold")
txt(
    32,
    274,
    "Install NavJovid.ttf once. In Figma, select a text layer and choose NavJovid.",
    12,
)
txt(
    32,
    291,
    "Open Type settings and choose Variable to adjust weight and width independently.",
    12,
)
for x, a, b, d in [
    (32, "Weight", "300–800", "Regular   /   400"),
    (221, "Width", "75–125%", "Normal   /   100%"),
    (410, "Coverage", "784", "400 in the UI font"),
]:
    txt(x, 332, a, 11, "Medium", gray)
    txt(x, 371, b, 32, "SemiBold", blue)
    txt(x, 393, d, 11)
for y, title, lines in [
    (
        427,
        "Text and interfaces",
        [
            "Start with Regular for paragraphs, Medium for labels and SemiBold for headings.",
            "Turn on tabular figures for columns of dates, times or prices.",
        ],
    ),
    (
        521,
        "On the web",
        [
            "Use navjovid.css for all 784 characters. Choose navjovid-ui.css for the smaller",
            "portal set. Keep the stylesheet alongside its fonts and load only one edition.",
        ],
    ),
    (
        615,
        "Reading the map",
        [
            "Each position shows a character and its Unicode number. A blue dot marks a",
            "character in the UI file. Accents appear on a dotted circle. Spaces and breaks",
            "use short labels. The full font includes all seven charts.",
        ],
    ),
    (
        727,
        "Credits and use",
        [
            "NavTech designed NavJovid for eKhizmat using Onest and Manrope. The SIL Open",
            "Font License 1.1 permits commercial use. Include the license and credits when",
            "sharing font files. See OFL.txt for the full terms.",
        ],
    ),
]:
    rule(y)
    txt(32, y + 27, title, 16, "SemiBold")
    for i, line in enumerate(lines):
        txt(32, y + 49 + i * 16, line, 11.7)
c.showPage()
labels = {
    13: "CR",
    32: "SPACE",
    160: "NBSP",
    8201: "THIN",
    8232: "LINE",
    8233: "PARA",
    8239: "NNBSP",
}
for j in range(7):
    page = codes[j * 112 : (j + 1) * 112]
    title = f"U+{page[0]:04X}   –   U+{page[-1]:04X}"
    start(j + 2, title)
    txt(32, 84, title, 23, "SemiBold")
    txt(
        w - 32,
        82,
        "Full collection     /     " + str(j * 112 + 1) + "–" + str(j * 112 + 112),
        11,
        "Medium",
        gray,
        "right",
    )
    for i, num in enumerate(page):
        row, col = divmod(i, 8)
        x = 32 + (col + 0.5) * (w - 64) / 8
        y = 104 + row * 48.7
        if not col:
            rule(y)
        ch = chr(num)
        if num in labels:
            txt(x, y + 24, labels[num], 10, "Medium", gray, "center")
        else:
            if ud.category(ch) == "Mn":
                # ReportLab does not position marks. Center the combining accent over a dotted circle.
                txt(x, y + 28, "◌", 21, "Regular", gray, "center")
                g = full["glyf"][full.getBestCmap()[num]]
                txt(x - (g.xMin + g.xMax) * 0.0105, y + 28, ch, 21)
            else:
                txt(x, y + 28, ch, 21, "Regular", ink, "center")
        txt(x, y + 41, f"{num:04X}", 8.2, "Medium", gray, "center")
        if num in small:
            c.setFillColor(HexColor(blue))
            c.circle(x + 17, h - y - 38, 1.65, fill=1, stroke=0)
    rule(786)
    c.setFillColor(HexColor(blue))
    c.circle(34, h - 805, 2.2, fill=1, stroke=0)
    txt(44, 808, "Also in NavJovid UI", 10, "Medium", blue)
    txt(w - 32, 808, "16 December 2026", 10, "Regular", gray, "right")
    c.showPage()
c.save()
