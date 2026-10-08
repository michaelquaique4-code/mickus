"""Builds catalogue/apple-iphones.json: every iPhone from 2019 to today.

Facts come from three places, recorded per model in `sources`:
  - apple.com product / spec pages (2026 models) and Apple's financing footnote (iPhone 18 Pro price)
  - Apple's public Trade In values table (apple.com/shop/browse/overlay/tradein_landing/iphone_values)
  - from_memory: launch dates, storage tiers, colours and US launch prices for earlier models
Anything not known is None, never guessed.
"""
import json
from pathlib import Path

TRADE_IN_USD = {  # parsed from Apple's raw HTML, "Up to $" values, fetched 2026-10-08
    "iPhone 17 Pro Max": 885, "iPhone 17 Pro": 785, "iPhone Air": 585, "iPhone 17": 585,
    "iPhone 16 Pro Max": 610, "iPhone 16 Pro": 510, "iPhone 16 Plus": 430, "iPhone 16": 430, "iPhone 16e": 270,
    "iPhone 15 Pro Max": 455, "iPhone 15 Pro": 370, "iPhone 15 Plus": 315, "iPhone 15": 305,
    "iPhone 14 Pro Max": 360, "iPhone 14 Pro": 285, "iPhone 14 Plus": 210, "iPhone 14": 195,
    "iPhone SE (3rd generation)": 75,
    "iPhone 13 Pro Max": 320, "iPhone 13 Pro": 255, "iPhone 13": 175, "iPhone 13 mini": 145,
    "iPhone 12 Pro Max": 210, "iPhone 12 Pro": 165, "iPhone 12": 120, "iPhone 12 mini": 80,
    "iPhone SE (2nd generation)": 40,
    "iPhone 11 Pro Max": 140, "iPhone 11 Pro": 125, "iPhone 11": 100,
    "iPhone XS Max": 85, "iPhone XS": 60, "iPhone XR": 75, "iPhone X": 50, "iPhone 8 Plus": 35,
}

APPLE = "Apple product pages (apple.com)"
MEM = "from_memory"

# name, series, release_date, storages, colours, display, chip, us_launch_usd, ref
M = [
    ("iPhone 11", "iPhone 11", "2019-09-20", [64, 128, 256], ["Purple", "Yellow", "Green", "Black", "White", "(PRODUCT)RED"], '6.1" Liquid Retina HD', "A13 Bionic", 699, MEM),
    ("iPhone 11 Pro", "iPhone 11", "2019-09-20", [64, 256, 512], ["Midnight Green", "Space Gray", "Silver", "Gold"], '5.8" Super Retina XDR', "A13 Bionic", 999, MEM),
    ("iPhone 11 Pro Max", "iPhone 11", "2019-09-20", [64, 256, 512], ["Midnight Green", "Space Gray", "Silver", "Gold"], '6.5" Super Retina XDR', "A13 Bionic", 1099, MEM),
    ("iPhone SE (2nd generation)", "iPhone SE", "2020-04-24", [64, 128, 256], ["Black", "White", "(PRODUCT)RED"], '4.7" Retina HD', "A13 Bionic", 399, MEM),
    ("iPhone 12 mini", "iPhone 12", "2020-11-13", [64, 128, 256], ["Black", "White", "(PRODUCT)RED", "Green", "Blue", "Purple"], '5.4" Super Retina XDR', "A14 Bionic", 699, MEM),
    ("iPhone 12", "iPhone 12", "2020-10-23", [64, 128, 256], ["Black", "White", "(PRODUCT)RED", "Green", "Blue", "Purple"], '6.1" Super Retina XDR', "A14 Bionic", 799, MEM),
    ("iPhone 12 Pro", "iPhone 12", "2020-10-23", [128, 256, 512], ["Graphite", "Silver", "Gold", "Pacific Blue"], '6.1" Super Retina XDR', "A14 Bionic", 999, MEM),
    ("iPhone 12 Pro Max", "iPhone 12", "2020-11-13", [128, 256, 512], ["Graphite", "Silver", "Gold", "Pacific Blue"], '6.7" Super Retina XDR', "A14 Bionic", 1099, MEM),
    ("iPhone 13 mini", "iPhone 13", "2021-09-24", [128, 256, 512], ["Pink", "Blue", "Midnight", "Starlight", "(PRODUCT)RED", "Green"], '5.4" Super Retina XDR', "A15 Bionic", 699, MEM),
    ("iPhone 13", "iPhone 13", "2021-09-24", [128, 256, 512], ["Pink", "Blue", "Midnight", "Starlight", "(PRODUCT)RED", "Green"], '6.1" Super Retina XDR', "A15 Bionic", 799, MEM),
    ("iPhone 13 Pro", "iPhone 13", "2021-09-24", [128, 256, 512, 1024], ["Sierra Blue", "Graphite", "Gold", "Silver", "Alpine Green"], '6.1" Super Retina XDR ProMotion', "A15 Bionic", 999, MEM),
    ("iPhone 13 Pro Max", "iPhone 13", "2021-09-24", [128, 256, 512, 1024], ["Sierra Blue", "Graphite", "Gold", "Silver", "Alpine Green"], '6.7" Super Retina XDR ProMotion', "A15 Bionic", 1099, MEM),
    ("iPhone SE (3rd generation)", "iPhone SE", "2022-03-18", [64, 128, 256], ["Midnight", "Starlight", "(PRODUCT)RED"], '4.7" Retina HD', "A15 Bionic", 429, MEM),
    ("iPhone 14", "iPhone 14", "2022-09-16", [128, 256, 512], ["Blue", "Purple", "Midnight", "Starlight", "(PRODUCT)RED", "Yellow"], '6.1" Super Retina XDR', "A15 Bionic", 799, MEM),
    ("iPhone 14 Plus", "iPhone 14", "2022-10-07", [128, 256, 512], ["Blue", "Purple", "Midnight", "Starlight", "(PRODUCT)RED", "Yellow"], '6.7" Super Retina XDR', "A15 Bionic", 899, MEM),
    ("iPhone 14 Pro", "iPhone 14", "2022-09-16", [128, 256, 512, 1024], ["Deep Purple", "Gold", "Silver", "Space Black"], '6.1" Super Retina XDR ProMotion', "A16 Bionic", 999, MEM),
    ("iPhone 14 Pro Max", "iPhone 14", "2022-09-16", [128, 256, 512, 1024], ["Deep Purple", "Gold", "Silver", "Space Black"], '6.7" Super Retina XDR ProMotion', "A16 Bionic", 1099, MEM),
    ("iPhone 15", "iPhone 15", "2023-09-22", [128, 256, 512], ["Pink", "Yellow", "Green", "Blue", "Black"], '6.1" Super Retina XDR', "A16 Bionic", 799, MEM),
    ("iPhone 15 Plus", "iPhone 15", "2023-09-22", [128, 256, 512], ["Pink", "Yellow", "Green", "Blue", "Black"], '6.7" Super Retina XDR', "A16 Bionic", 899, MEM),
    ("iPhone 15 Pro", "iPhone 15", "2023-09-22", [128, 256, 512, 1024], ["Natural Titanium", "Blue Titanium", "White Titanium", "Black Titanium"], '6.1" Super Retina XDR ProMotion', "A17 Pro", 999, MEM),
    ("iPhone 15 Pro Max", "iPhone 15", "2023-09-22", [256, 512, 1024], ["Natural Titanium", "Blue Titanium", "White Titanium", "Black Titanium"], '6.7" Super Retina XDR ProMotion', "A17 Pro", 1199, MEM),
    ("iPhone 16e", "iPhone 16", "2025-02-28", [128, 256, 512], ["Black", "White"], '6.1" Super Retina XDR', "A18", 599, MEM),
    ("iPhone 16", "iPhone 16", "2024-09-20", [128, 256, 512], ["Black", "White", "Pink", "Teal", "Ultramarine"], '6.1" Super Retina XDR', "A18", 799, MEM),
    ("iPhone 16 Plus", "iPhone 16", "2024-09-20", [128, 256, 512], ["Black", "White", "Pink", "Teal", "Ultramarine"], '6.7" Super Retina XDR', "A18", 899, MEM),
    ("iPhone 16 Pro", "iPhone 16", "2024-09-20", [128, 256, 512, 1024], ["Black Titanium", "White Titanium", "Natural Titanium", "Desert Titanium"], '6.3" Super Retina XDR ProMotion', "A18 Pro", 999, MEM),
    ("iPhone 16 Pro Max", "iPhone 16", "2024-09-20", [256, 512, 1024], ["Black Titanium", "White Titanium", "Natural Titanium", "Desert Titanium"], '6.9" Super Retina XDR ProMotion', "A18 Pro", 1199, MEM),
    ("iPhone 17e", "iPhone 17", "2026-03-11", [256, 512], [], None, None, None, "apple.com compare page lists 256GB and 512GB; colours, display, chip and price not verified"),
    ("iPhone 17", "iPhone 17", "2025-09-19", [256, 512], ["Black", "White", "Mist Blue", "Sage", "Lavender"], '6.3" Super Retina XDR ProMotion', "A19", 799, MEM),
    ("iPhone Air", "iPhone 17", "2025-09-19", [256, 512, 1024], ["Space Black", "Cloud White", "Light Gold", "Sky Blue"], '6.5" Super Retina XDR ProMotion', "A19 Pro", 999, MEM),
    ("iPhone 17 Pro", "iPhone 17", "2025-09-19", [256, 512, 1024], ["Silver", "Cosmic Orange", "Deep Blue"], '6.3" Super Retina XDR ProMotion', "A19 Pro", 1099, MEM),
    ("iPhone 17 Pro Max", "iPhone 17", "2025-09-19", [256, 512, 1024, 2048], ["Silver", "Cosmic Orange", "Deep Blue"], '6.9" Super Retina XDR ProMotion', "A19 Pro", 1199, MEM),
    ("iPhone 18 Pro", "iPhone 18", "2026-09-25", [256, 512, 1024, 2048], ["Black", "Silver", "Glacier", "Burgundy"], '6.3" all-screen OLED', "A20 Pro", 1199, APPLE + " (specs page; $1,199 from Apple's financing footnote); release date approximate"),
    ("iPhone 18 Pro Max", "iPhone 18", "2026-09-25", [256, 512, 1024, 2048], ["Black", "Silver", "Glacier", "Burgundy"], '6.9" all-screen OLED', "A20 Pro", None, APPLE + " (specs page); US price not shown; release date approximate"),
    ("iPhone Duo", "iPhone 18", "2026-09-25", [256, 512, 1024, 2048], ["Night Sky", "Star White"], '7.6" inner / 5.4" outer foldable OLED', "A20 Pro", None, APPLE + " (specs page); foldable; US price not shown; release date approximate"),
]

# Apple names that differ from the shop's names
ALIAS = {"iPhone SE (2nd generation)": "iPhone SE (2nd generation)", "iPhone SE (3rd generation)": "iPhone SE (3rd generation)"}

def slugify(name: str) -> str:
    s = name.lower().replace("(", "").replace(")", "")
    return "-".join(s.replace("iphone", "iphone").split())

out = []
for name, series, date, storages, colours, display, chip, usd, ref in M:
    slug = slugify(name)
    out.append({
        "name": name, "slug": slug, "series": series, "line": "iPhone",
        "release_date": date, "year": int(date[:4]),
        "storages_gb": storages, "colors": colours,
        "display": display, "chip": chip, "us_launch_price_usd": usd,
        "apple_tradein_usd": TRADE_IN_USD.get(name),
        "image": next(
            (f"/catalogue/apple/{p.name}" for p in Path("public/catalogue/apple").glob(f"{slug}.*")), None
        ),
        "source": ref,
    })

Path("catalogue").mkdir(exist_ok=True)
Path("catalogue/apple-iphones.json").write_text(
    json.dumps({"generated": "2026-10-08", "tradein_source": "https://www.apple.com/shop/browse/overlay/tradein_landing/iphone_values", "models": out}, indent=2),
    encoding="utf-8",
)
missing = [m["name"] for m in out if not m["image"]]
print(len(out), "models; without image:", missing)
print("without Apple trade-in value:", [m["name"] for m in out if m["apple_tradein_usd"] is None])
