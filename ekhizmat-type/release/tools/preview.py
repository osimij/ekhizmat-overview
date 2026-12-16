"""Make the portable preview. Embed the production font and its notices."""
from pathlib import Path
from base64 import b64encode

root = Path(__file__).resolve().parents[1]
font = root / "fonts/web/NavJovid[wdth,wght].woff2"
html = Path(__file__).with_suffix(".html").read_text()
html = html.replace("FONT_HERE", b64encode(font.read_bytes()).decode())
html = html.replace("LICENSE_HERE", (root / "OFL.txt").read_text().replace("--", "—"))
(root / "documentation/Try NavJovid.html").write_text(html)
