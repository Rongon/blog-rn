"""Generate the app icons for 博客RN.

The mark is a React Native atom drawn with the site's paper + navy palette.
No Flutter logo is used anywhere: this is the RN build's own launcher icon.

Usage:  python scripts/make-icons.py
Requires Pillow (only needed when regenerating the PNGs in assets/images).
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "images"

PAPER = (246, 242, 233, 255)   # colors.paper (light)
INK = (31, 58, 95, 255)        # colors.accent (light)
NAVY = (30, 52, 86, 255)


def atom(size: int, rx: float, ry: float, stroke: float, color, dot: float) -> Image.Image:
    """Draw the three-orbit React atom; rx/ry/stroke/dot are in output pixels."""
    ss = 2
    s = size * ss
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    c = s / 2
    for angle in (0, 60, 120):
        layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.ellipse(
            (c - rx * ss, c - ry * ss, c + rx * ss, c + ry * ss),
            outline=color,
            width=max(1, int(round(stroke * ss))),
        )
        layer = layer.rotate(angle, resample=Image.BICUBIC, center=(c, c))
        img = Image.alpha_composite(img, layer)
    d = ImageDraw.Draw(img)
    r = dot * ss
    d.ellipse((c - r, c - r, c + r, c + r), fill=color)
    return img.resize((size, size), Image.LANCZOS)


def on_paper(size: int, layer: Image.Image, paper=PAPER) -> Image.Image:
    bg = Image.new("RGBA", (size, size), paper)
    return Image.alpha_composite(bg, layer)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    # iOS / legacy launcher icon: 1024 square, paper background, navy atom.
    main_mark = atom(1024, rx=305, ry=114, stroke=27, color=INK, dot=45)
    on_paper(1024, main_mark).convert("RGB").save(OUT / "icon.png", optimize=True)

    # Android adaptive icon foreground: transparent, atom kept inside the safe zone.
    fg = atom(1024, rx=248, ry=93, stroke=22, color=INK, dot=36)
    fg.save(OUT / "android-icon-foreground.png", optimize=True)

    # Android 13+ themed icon: solid silhouette, system tints it.
    mono = atom(1024, rx=248, ry=93, stroke=22, color=(0, 0, 0, 255), dot=36)
    mono.save(OUT / "android-icon-monochrome.png", optimize=True)

    # Splash mark: transparent so the plugin's paper background shows through.
    splash = atom(1024, rx=380, ry=142, stroke=32, color=INK, dot=52)
    splash.save(OUT / "splash-icon.png", optimize=True)

    # Browser favicon: navy tile with a paper atom for contrast at 32-64 px.
    fav = on_paper(96, atom(96, rx=31, ry=12, stroke=3.4, color=PAPER, dot=4.8), paper=NAVY)
    fav.convert("RGB").save(OUT / "favicon.png", optimize=True)

    print("icons written to", OUT)


if __name__ == "__main__":
    main()
