"""Resize the chosen originals in photos/ into web-ready WebP files in assets/photos/.

Strips all metadata (camera, GPS) and fixes rotation. Needs Pillow:
    python3 -m pip install pillow
    python3 scripts/prep_photos.py
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / "photos", ROOT / "assets" / "photos"
LONG_EDGE = 1400

# original filename -> output name (keep in sync with js/data.js)
PICKS = {
    "IMG_20250902_173227_791.webp": "frisbee-33.webp",
    "IMG_20260624_004736.jpg": "grad.webp",
    "IMG_20260712_174644_045.jpg": "trophy.webp",
    "DSCF7624.JPG": "sunset.webp",
    "DSCF7651.JPG": "night-skyline.webp",
    "DSCF7676.JPG": "neon-seafood.webp",
    "DSCF7704.JPG": "market-sign.webp",
    "DSCF7781.JPG": "arms-up.webp",
    "DSCF7800.JPG": "bridge.webp",
    "DSCF7824.JPG": "raccoon.webp",
    "PXL_20260813_181111083.MP.jpg": "suspension-bridge.webp",
    "DSCF7840.JPG": "creek.webp",
    "IMG_3882.JPG": "beach.webp",
    "DSCF7706.jpg": "fish-market.webp",
    "IMG_0036.jpg": "dock-sunset.webp",
    "DSCF7235.JPG": "waterloo-ultimate.webp",
    "DSCF7549.JPG": "seattle-cranes.webp",
    "DSCF7554.JPG": "waterfront-wheel.webp",
    "DSCF7590.JPG": "harbour-cap.webp",
    "DSCF7756.JPG": "space-needle.webp",
    "DSCF7763.JPG": "bridge-beach.webp",
    "DSCF7822.JPG": "forest-trail.webp",
    "DSCF7831.JPG": "river-trees.webp",
    "DSCF7832.JPG": "rock-stack.webp",
    "DSCN2876.JPG": "aloe-vera.webp",
    "IMG-20260812-WA0002.jpg": "toro-medal.webp",
    "IMG-20260816-WA0018.jpg": "yellow-elephant.webp",
    "IMG_20250624_223744_753.jpg": "shirt-wall.webp",
    "IMG_20250904_210121_006.jpg": "layout.webp",
    "IMG_20250912_153306_632.jpg": "field-sunset.webp",
    "IMG_20260504_191305_797.jpg": "station-lineup.webp",
    "IMG_20260504_191521_527.jpg": "mirror-group.webp",
    "IMG_20260605_015031_544.jpg": "dress-selfie.webp",
    "IMG_20260606_205201_790.jpg": "unionville.webp",
    "IMG_20260704_230930_990.jpg": "dinner.webp",
    "IMG_20260803_184152_850.jpg": "shop-mirror.webp",
    "IMG_20260817_005701_927.jpg": "bus-nap.webp",
    "PXL_20260813_191320864.MP.jpg": "creek-selfie.webp",
    "IMG_20261115_181305.jpg": "toronto-rooftop.webp",
}

OUT.mkdir(parents=True, exist_ok=True)
for src_name, out_name in PICKS.items():
    im = ImageOps.exif_transpose(Image.open(SRC / src_name)).convert("RGB")
    im.thumbnail((LONG_EDGE, LONG_EDGE), Image.LANCZOS)
    im.save(OUT / out_name, "WEBP", quality=78, method=6)  # no exif= -> metadata dropped
    print(f"{out_name}: {im.size[0]}x{im.size[1]}, {(OUT / out_name).stat().st_size // 1024} KB")
