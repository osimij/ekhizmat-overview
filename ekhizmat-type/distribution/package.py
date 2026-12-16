"""Assemble a clean NavJovid handoff without altering existing Desktop folders."""

from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from fontTools.ttLib import TTFont
import shutil, sys, json

here = Path(__file__).resolve().parent
r = here.parent / "release"
stage = Path(sys.argv[1]).resolve()
kits = Path(sys.argv[2]).resolve()
desk = stage / "NavJovid"
desk.mkdir(exist_ok=False, parents=True)
source = next((r / "fonts/variable").glob("*.ttf"))
vf = TTFont(source)
font_version = vf["name"].getDebugName(5)
assert font_version.startswith("Version ")
number = font_version.split()[1]
version = "1.00" if number == "1.000" else number
name = "NavJovid-" + version
ui = TTFont(r / "fonts/web/NavJovid-UI.woff2")


def cp(p, q):
    q.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(p, q)


def items(folder):
    return sorted(
        p.relative_to(folder)
        for p in folder.rglob("*")
        if p.is_file()
        and not any(
            s.startswith(".") and s != ".gitignore" or s == "__pycache__"
            for s in p.relative_to(folder).parts
        )
    )


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def manifest(root, files):
    return "".join(digest(root / f) + "  " + str(f) + "\n" for f in files)


def archive(root, files, path, title=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    prefix = (title or path.stem) + "/"
    with ZipFile(path, "w") as z:
        for f in files + [Path("SHA256SUMS")]:
            i = ZipInfo(prefix + str(f), date_time=(2026, 12, 16, 0, 0, 0))
            i.external_attr = 0o100644 << 16
            z.writestr(
                i,
                manifest(root, files).encode()
                if str(f) == "SHA256SUMS"
                else (root / f).read_bytes(),
                compress_type=ZIP_DEFLATED,
                compresslevel=9,
            )
    with ZipFile(path) as z:
        assert z.testzip() is None
        for line in z.read(prefix + "SHA256SUMS").decode().splitlines():
            h, key = line.split("  ", 1)
            assert sha256(z.read(prefix + key)).hexdigest() == h
    print(path.name, len(files), "files verified", flush=True)


allfiles = [f for f in items(r) if str(f) != "SHA256SUMS"]
(r / "SHA256SUMS").write_text(manifest(r, allfiles))
public = [
    f
    for f in allfiles
    if f.parts[0]
    not in ("sources", "tools", "BUILD.md", "requirements.txt", ".gitignore")
    and f.name not in ("DESCRIPTION.en_us.html", "Google-Fonts.md")
    and (f.parts[0] != "qa" or f.name == "REPORT.md")
]
archive(r, public, desk / (name + ".zip"))
share = desk / "Share"
archive(r, allfiles, share / (name + "-Source.zip"))
for p in allfiles:
    if p.parts[0] == "fonts":
        cp(r / p, desk / "Fonts" / p.relative_to("fonts"))
    if p.parts[0] in (
        "tools",
        "qa",
        "sources",
        "BUILD.md",
        "requirements.txt",
        "OFL.txt",
        "FONTLOG.txt",
        "AUTHORS.txt",
        "CONTRIBUTORS.txt",
    ) or p.name in (
        "Onest-OFL.txt",
        "Manrope-OFL.txt",
        "Google-Fonts.md",
        "DESCRIPTION.en_us.html",
    ):
        cp(r / p, desk / "Source" / p)
    if p.name in (
        "AUTHORS.txt",
        "CONTRIBUTORS.txt",
        "OFL.txt",
        "Onest-OFL.txt",
        "Manrope-OFL.txt",
    ):
        cp(r / p, desk / "Licenses and credits" / p.name)
for src, dst in {
    "documentation/" + name + ".pdf": "NavJovid " + version + ".pdf",
    "documentation/Try NavJovid.html": "Try NavJovid.html",
    "documentation/Character map.pdf": "Documentation/Character map.pdf",
    "documentation/NavJovid Weight.png": "Documentation/NavJovid Weight.png",
    "FONTLOG.txt": "Documentation/FONTLOG.txt",
    "qa/REPORT.md": "Documentation/" + name + "-QA.md",
    "documentation/Google-Fonts.md": "Documentation/" + name + "-Google-Fonts.md",
    "documentation/DESCRIPTION.en_us.html": "Documentation/DESCRIPTION.en_us.html",
}.items():
    cp(r / src, desk / dst)
cp(source, desk / "NavJovid.ttf")
for typ, count in [("Variable", 1), ("Fixed", 30)]:
    file = "NavJovid-" + typ + "-" + version + ".zip"
    with ZipFile(kits / file) as z:
        assert z.testzip() is None
        files = [p for p in z.namelist() if p.endswith(".ttf")]
        assert len(files) == count and any(p.endswith("/OFL.txt") for p in z.namelist())
        if count == 1:
            assert z.read(files[0]) == source.read_bytes()
    cp(kits / file, share / file)
(share / "Which file to use.txt").write_text(
    (here.parent / "compatibility/README.md").read_text().split("release.\n\n", 1)[1]
)
web = stage / "web"
shutil.copytree(desk / "Fonts/web", web / "web")
shutil.copytree(desk / "Licenses and credits", web / "licenses")
cp(desk / "Documentation/Character map.pdf", web / "Character map.pdf")
(web / "Read me.txt").write_text(f"""NavJovid {version}   /   NavTech
Copy web and licenses to your site. Choose only one stylesheet.

web/navjovid.css           Variable    784 characters
web/navjovid-ui.css        Variable    400 characters for eKhizmat
web/navjovid-static.css    Fixed       Six weights at normal width

<link rel="stylesheet" href="./web/navjovid.css">
<style>
  body {{ font-family: NavJovid, sans-serif; font-weight: 400; }}
  h1 {{ font-weight: 650; font-stretch: 85%; }}
  .price {{ font-variant-numeric: tabular-nums; }}
</style>

Keep the font files beside their CSS. Keep the copyright and SIL Open Font
License 1.1 notices with the fonts. Character map.pdf lists both inventories.
""")
archive(web, items(web), share / ("NavJovid-Web-" + version + ".zip"))
guide = (here / "start.html").read_text().replace("VERSION", version)
for tag, font in [("FULL_CODES", vf), ("UI_CODES", ui)]:
    guide = guide.replace(tag, json.dumps(sorted(font.getBestCmap())))
(desk / "00 Start here.html").write_text(guide)
doc = (r / "README.md").read_text()
for a, b in [
    ("documentation/" + name + ".pdf", "../NavJovid%20" + version + ".pdf"),
    ("documentation/Try", "../Try"),
    ("documentation/Character", "Character"),
    ("(OFL.txt)", "(../Licenses%20and%20credits/OFL.txt)"),
    ("(qa/REPORT.md)", "(" + name + "-QA.md)"),
    ("in documentation.", "in Licenses and credits."),
]:
    doc = doc.replace(a, b)
(desk / "Documentation/Usage.md").write_text(doc)
(
    desk / "Source/Read me.txt"
).write_text(f"""NavJovid {version}   /   Production drawings
Open sources/NavJovid.designspace with a compatible editor. Keep all nine
UFOs beside it. Make a working copy before editing. The files here are
the editable inputs. See BUILD.md to generate fonts in this directory.
The Source ZIP in Share includes matching builds and documentation.
For the original weight-only sketch editor, see Retired on the studio Mac.
""")
for f in items(desk / "Fonts"):
    if f.suffix in (".ttf", ".otf", ".woff", ".woff2"):
        font = TTFont(desk / "Fonts" / f)
        assert (
            font["name"].getDebugName(5) == font_version
            and font["name"].getBestFamilyName() == "NavJovid"
        ), f
assert len(list((desk / "Source/sources").glob("*.ufo"))) == 9
# The complete handoff contains the unpacked production materials and standalone kits.
files = items(desk)
(desk / "SHA256SUMS").write_text(manifest(desk, files))
archive(desk, files, stage / ("NavJovid-Complete-" + version + ".zip"), "NavJovid")
