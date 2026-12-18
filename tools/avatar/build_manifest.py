"""List every avatar part into packages/shared/src/avatar-parts.json.

Run after adding art: python tools/avatar/build_manifest.py
Parts named <base>-<colour> (hair, and outfits or headwear made in several
colours) are grouped, so the builder shows one style with colour swatches.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ART = os.path.join(ROOT, "art", "avatar", "little")
OUT = os.path.join(ROOT, "packages", "shared", "src", "avatar-parts.json")

HAIR = {"black": "#36323e", "dark-brown": "#543625", "brown": "#845532", "blonde": "#eec676", "ginger": "#d0662e",
        "pink": "#fc5cac", "teal": "#20c4ba", "violet": "#9856e8", "orange": "#ff982e", "periwinkle": "#6765d5"}
CLOTHES = {"red": "#e23c46", "pink": "#fa64b0", "yellow": "#fad23c", "green": "#48be5a", "teal": "#20bab0",
           "blue": "#3c82e6", "navy": "#2c3878", "violet": "#8c54dc", "periwinkle": "#6765d5", "grey": "#9696a2",
           "white": "#ececf2", "black": "#302e3a"}

def names(layer):
    d = os.path.join(ART, layer)
    return sorted(f[:-5] for f in os.listdir(d) if f.endswith(".webp")) if os.path.isdir(d) else []

def group(items, palette):
    out = {}
    for n in items:
        m = re.match(r"^(.*?)-(" + "|".join(sorted(palette, key=len, reverse=True)) + r")$", n)
        base, colour = (m.group(1), m.group(2)) if m else (n, None)
        out.setdefault(base, [])
        if colour:
            out[base].append(colour)
    order = list(palette)
    return [{"id": b, "colours": sorted(c, key=order.index)} for b, c in out.items()]

hair = group(names("front-hair"), HAIR)
manifest = {
    "tones": [int(n.split("tone")[1]) for n in names("base")],
    "eyes": names("eyes"), "brows": names("brows"), "mouths": names("mouth"),
    "hair": hair, "outfits": group(names("outfit"), CLOTHES),
    "headwear": group(names("headwear"), CLOTHES), "faceGear": names("face-gear"),
    "hairHide": names("hair-hide"), "scalpCut": names("scalp-cut"),
    "palettes": {"hair": HAIR, "clothes": CLOTHES},
}
with open(OUT, "w") as f:
    json.dump(manifest, f, indent=1)
    f.write("\n")
print(f"{OUT}: {len(hair)} hairstyles, {len(manifest['outfits'])} outfits, {len(manifest['headwear'])} headwear")
