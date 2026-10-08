"""Shrinks public/catalogue/apple/* to WebP (max 960px wide, transparency kept) and repoints the data files."""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "public" / "catalogue" / "apple"
before = sum(p.stat().st_size for p in IMG.glob("*") if p.is_file())
converted = 0
for p in sorted(IMG.glob("*")):
    if p.suffix.lower() not in {".png", ".jpg", ".jpeg", ".gif"}:
        continue
    with Image.open(p) as im:
        im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") else im.convert("RGB")
        if im.width > 960:
            im = im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS)
        im.save(p.with_suffix(".webp"), "WEBP", quality=84, method=6)
    p.unlink()
    converted += 1
after = sum(p.stat().st_size for p in IMG.glob("*") if p.is_file())
print(f"converted {converted}; {before/1e6:.1f} MB -> {after/1e6:.1f} MB")

# point the catalogue data at the new files
path = ROOT / "catalogue" / "apple-other-lines.json"
data = json.loads(path.read_text(encoding="utf-8"))
fixed = 0
for m in data["models"]:
    li = m.get("local_image")
    if li:
        webp = "/catalogue/apple/" + Path(li).stem + ".webp"
        if (ROOT / "public" / webp.lstrip("/")).exists():
            m["local_image"] = webp
            fixed += 1
path.write_text(json.dumps(data, indent=2), encoding="utf-8")
print("repointed", fixed, "entries in apple-other-lines.json")
