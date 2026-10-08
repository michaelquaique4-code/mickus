"""Builds public/og-image.jpg (1200x630), the picture shown when the site is shared on WhatsApp, Facebook, X, etc."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H = 1200, 630
INK, PAPER, YELLOW = (28, 29, 34), (253, 250, 238), (252, 204, 0)

def font(names, size):
    for n in names:
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            continue
    return ImageFont.load_default()

heavy = ["ariblk.ttf", "seguibl.ttf", "arialbd.ttf"]
body = ["segoeuib.ttf", "arialbd.ttf", "arial.ttf"]

img = Image.new("RGB", (W, H), INK)
d = ImageDraw.Draw(img)

# soft yellow glow, like the hero
glow = Image.new("RGB", (W, H), INK)
gd = ImageDraw.Draw(glow)
gd.ellipse((640, -120, 1300, 540), fill=(74, 66, 14))
from PIL import ImageFilter
img = Image.blend(img, glow.filter(ImageFilter.GaussianBlur(120)), 0.9)
d = ImageDraw.Draw(img)

# product shot (Apple's official iPhone 18 Pro colour line-up)
shot = Image.open(ROOT / "public/catalogue/apple/iphone-18-pro.webp").convert("RGBA")
shot.thumbnail((500, 440), Image.LANCZOS)
img.paste(shot, (W - shot.width - 24, (H - shot.height) // 2 + 10), shot)

d.text((64, 70), "M.TECH ELECTRONICS", font=font(body, 26), fill=YELLOW)
f = font(heavy, 76)
d.text((60, 150), "GOOD TECH,", font=f, fill=PAPER)
d.text((60, 238), "NO GAMBLE.", font=f, fill=YELLOW)
sub = font(body, 30)
d.text((64, 400), "Brand new and UK used phones,", font=sub, fill=(205, 205, 200))
d.text((64, 442), "laptops and more. Bench-checked,", font=sub, fill=(205, 205, 200))
d.text((64, 484), "delivered nationwide.", font=sub, fill=(205, 205, 200))
d.rounded_rectangle((64, 548, 430, 596), radius=24, fill=YELLOW)
d.text((92, 559), "42-POINT BENCH CHECK", font=font(body, 24), fill=INK)

out = ROOT / "public" / "og-image.jpg"
img.save(out, "JPEG", quality=88, optimize=True)
print(out, out.stat().st_size // 1024, "KB")
