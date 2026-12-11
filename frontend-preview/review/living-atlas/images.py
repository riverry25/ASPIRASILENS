"""Convert browser captures and draw full-page block silhouettes from DOM coordinates."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

source, review = map(Path, sys.argv[1:])
shots = review / "shots"
for filename in source.glob("*.jpg"):
    with Image.open(filename) as im:
        im.save(shots / (filename.stem + ".webp"), quality=83, method=4)
        if filename.stem.endswith("-1440") and not filename.stem.startswith("bagian-"):
            ImageOps.grayscale(im).save(shots / (filename.stem[:-5] + "-gray.webp"), quality=85)
            if not filename.stem.startswith("baseline"):
                im.thumbnail((720, 450))
                im.save(review.parents[1] / "public" / "living-atlas" / ("cover-" + filename.stem[0] + ".webp"), quality=86)

for name, page in json.loads((source / "geometry.json").read_text()).items():
    scale = 430 / page["width"]
    sheet = Image.new("L", (430, max(1, round(page["height"] * scale))), 255)
    pen = ImageDraw.Draw(sheet)
    for e in page["elements"]:
        x, y, w, h = [round(e[k] * scale) for k in ("x", "y", "w", "h")]
        tag = e["tag"].upper()
        rect = (x, y, x+w, y+h)
        if tag in ("SECTION", "FOOTER", "HEADER", "DIV", "ASIDE", "ARTICLE"):
            pen.rectangle(rect, outline=205)
        elif tag in ("IMG", "CANVAS", "FIGURE"):
            pen.rectangle(rect, fill=130)
        else:
            pen.rectangle(rect, fill=65 if tag in ("H1", "H2", "BLOCKQUOTE") else 175)
    sheet.save(shots / (name + "-wire.png"), optimize=True)

