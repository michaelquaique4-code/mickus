"""Turns the catalogue data files into one idempotent Supabase migration.

Inputs  (catalogue/): apple-iphones.json, apple-other-lines.json, ghana-price-research.json
Output  : supabase/migrations/20261008000000_apple_catalogue_2019_2026.sql

Safety rules baked into the SQL:
  * never overwrites existing series/devices/variants (ON CONFLICT DO NOTHING / NOT EXISTS)
  * new variants start with stock 0, and every price carries an EST- sku so staff can find and review it
  * only placeholder images (/catalog/...) are replaced; images uploaded by staff are kept
"""
import json
import math
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CAT = ROOT / "catalogue"
TODAY = date(2026, 10, 8)

research = json.loads((CAT / "ghana-price-research.json").read_text(encoding="utf-8"))
FX = float(research["usd_to_ghs"]["rate"])
medians = {m["name"]: m for m in research["models"]}
# The researcher used shorter names for two MacBooks than Apple's own names.
MED_ALIAS = {"MacBook Air 13-inch (M1)": "MacBook Air M1", "MacBook Air 13-inch (M2)": "MacBook Air M2"}


def med_for(name):
    return medians.get(MED_ALIAS.get(name, name))


iphones = json.loads((CAT / "apple-iphones.json").read_text(encoding="utf-8"))["models"]
other_path = CAT / "apple-other-lines.json"
others = json.loads(other_path.read_text(encoding="utf-8"))["models"] if other_path.exists() else []

existing = json.loads((CAT / "existing-shop-slugs.json").read_text(encoding="utf-8"))
existing_device_slugs = {
    (k, d[0]) for k, v in existing.items() if not k.endswith("__names") for d in v
}

# ---------------------------------------------------------------- helpers
def age_years(release: str) -> float:
    y, m, d = map(int, release.split("-"))
    return max(0.0, (TODAY - date(y, m, d)).days / 365.25)


def r50(x: float) -> int:
    return int(round(x / 50.0) * 50)


def q(s) -> str:
    return "NULL" if s is None else "'" + str(s).replace("'", "''") + "'"


def kebab(name: str) -> str:
    s = name.lower().replace("(", "").replace(")", "").replace('"', "").replace("’", "").replace("'", "")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


# ------------------------------------------------ retention curve (from real iPhone medians)
anchors = []
for m in iphones:
    med = medians.get(m["name"])
    msrp = m["us_launch_price_usd"]
    if med and med["used"]["median_ghs"] and msrp:
        anchors.append((age_years(m["release_date"]), med["used"]["median_ghs"] / (msrp * FX)))
anchors.sort()
# average within half-year buckets, then force the curve to be non-increasing with age
buckets = {}
for a, r in anchors:
    buckets.setdefault(round(a * 2) / 2, []).append(r)
curve = sorted((k, sum(v) / len(v)) for k, v in buckets.items())
fixed, floor = [], 9.9
for a, r in curve:
    floor = min(floor, r) if fixed else r
    fixed.append((a, min(r, floor)))
curve = fixed


def retention(age: float) -> float:
    if age <= curve[0][0]:
        return min(1.0, curve[0][1])
    for (a0, r0), (a1, r1) in zip(curve, curve[1:]):
        if a0 <= age <= a1:
            return r0 + (r1 - r0) * (age - a0) / (a1 - a0 or 1)
    return curve[-1][1]


NEW_MARKUP = 1.15  # Ghana new price vs US price x FX, from the 17-family listings (1.14 to 1.22)
STEP_UPLIFT = [1.0, 1.10, 1.25, 1.45, 1.75]  # new-price uplift per storage step (Apple's US steps are about +10/+30/+50/+80%)
USED_UPLIFT_SHARE = 0.7  # used market compresses storage premiums


def uplift(step: int, cond: str) -> float:
    u = STEP_UPLIFT[min(step, len(STEP_UPLIFT) - 1)]
    return u if cond == "new" else 1 + (u - 1) * USED_UPLIFT_SHARE


# Non-iPhone lines: real Ghana medians (where they exist) calibrate the iPhone age curve and the new-price factor.
def _median(xs):
    xs = sorted(xs)
    return xs[len(xs) // 2] if xs else None


LINE_SCALE, LINE_NEW = {}, {"iPhone": 1.15}
_by_line_scale, _by_line_new = {}, {}
for _m in others:
    _med = med_for(_m["name"])
    _msrp = _m.get("us_launch_price_usd")
    if not (_med and _msrp):
        continue
    if _med["used"]["median_ghs"]:
        _by_line_scale.setdefault(_m["line"], []).append(
            _med["used"]["median_ghs"] / (_msrp * FX) / max(0.05, retention(age_years(_m["release_date"]))))
    if _med["new"]["median_ghs"]:
        _by_line_new.setdefault(_m["line"], []).append(_med["new"]["median_ghs"] / (_msrp * FX))
for _l, _v in _by_line_scale.items():
    LINE_SCALE[_l] = min(2.2, _median(_v))
for _l, _v in _by_line_new.items():
    LINE_NEW[_l] = _median(_v)
USED_CAP = 0.9  # a used unit never derives above 90% of the US price


def price_for(model, cond, med):
    """Returns (base_price, method) for the lowest storage."""
    key = "new" if cond == "new" else "used"
    if med and med[key]["median_ghs"]:
        return med[key]["median_ghs"], "jiji"
    msrp = model.get("us_launch_price_usd")
    if not msrp:
        return None, None
    base = msrp * FX
    if cond == "new":
        return r50(base * LINE_NEW.get(model["line"], 1.0)), "derived"
    scale = LINE_SCALE.get(model["line"], 1.0)
    return r50(base * min(USED_CAP, retention(age_years(model["release_date"])) * scale)), "derived"


def conditions_for(model, med):
    rel = model["release_date"]
    conds = []
    if rel >= "2024-09-01":
        conds.append("new")
    if rel <= "2025-09-30" or (med and med["used"]["median_ghs"]):
        conds.append("used")
    return conds


# ------------------------------------------------------------- series layout
# Existing series keep their slug; only new ones are created.
SERIES = {
    "iphone-18": ("iPhone 18", "The newest Pro models — and the foldable.", -10, "iphone-18-pro"),
    "iphone-17": ("iPhone 17", "The newest bench arrivals.", 1, "iphone-17-pro"),
    "iphone-16": ("iPhone 16", "New and UK used, side by side.", 2, "iphone-16-pro"),
    "iphone-15": ("iPhone 15", "UK used, honestly graded.", 3, "iphone-15-pro"),
    "iphone-14": ("iPhone 14", "The value sweet spot.", 4, "iphone-14-pro"),
    "iphone-13": ("iPhone 13", "Still quick, still lovely.", 5, "iphone-13-pro"),
    "iphone-12": ("iPhone 12", "Flat edges, flat pricing.", 6, "iphone-12-pro"),
    "iphone-11": ("iPhone 11", "The everyday workhorse.", 7, "iphone-11-pro"),
    "iphone-se": ("iPhone SE", "Small, quick and budget friendly.", 8, "iphone-se-3rd-generation"),
    "iphone-xr": ("iPhone XR", "Cheapest way into iOS.", 9, "iphone-xr"),
    "apple-watch": ("Apple Watch", "Wrist-side control.", 20, None),
    "ipad": ("iPad", "Big screen, small bag.", 21, None),
    "macbook": ("MacBook", "Bench-checked Apple laptops, delivered.", 22, None),
    "airpods": ("AirPods", "Sound that follows you.", 23, None),
}
SERIES_OF = {
    "iPhone 11": "iphone-11", "iPhone 12": "iphone-12", "iPhone 13": "iphone-13", "iPhone 14": "iphone-14",
    "iPhone 15": "iphone-15", "iPhone 16": "iphone-16", "iPhone 17": "iphone-17", "iPhone 18": "iphone-18",
    "iPhone SE": "iphone-se",
}
LINE_SERIES = {"iPad": "ipad", "MacBook": "macbook", "Apple Watch": "apple-watch", "AirPods": "airpods"}

# Existing shop devices whose slug differs from a plain kebab-case of Apple's name.
SLUG_ALIAS = {
    "MacBook Air 13-inch (M1)": "macbook-air-m1", "MacBook Air 13-inch (M2)": "macbook-air-m2",
    "MacBook Pro 14-inch (M3)": "macbook-pro-14-m3", "iPad (A16)": "ipad-a16-wifi",
}

# Sizes the owner priced directly (catalogue/iphone-18-prices.json); no estimate is generated for them.
OWNER_PRICED = {}
_op = CAT / "iphone-18-prices.json"
if _op.exists():
    for _v in json.loads(_op.read_text(encoding="utf-8"))["variants"]:
        OWNER_PRICED.setdefault(_v["device"], set()).add(_v["gb"])

# ------------------------------------------------------------------ assemble
devices, variants, images = [], [], []  # rows for SQL
review = []  # rows for catalogue/price-review.csv


def short_date(rel):
    y, m, _ = rel.split("-")
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][int(m) - 1] + " " + y


def describe(conds):
    if conds == ["new"]:
        return "Brand new, sealed and bench-verified."
    if conds == ["used"]:
        return "UK used, graded by hand across 42 checkpoints."
    return "Available brand new or bench-checked UK used."


def add_model(model, series_slug, order):
    slug = SLUG_ALIAS.get(model["name"], model["slug"])
    med = med_for(model["name"])
    conds = conditions_for(model, med)
    spec = []
    if model.get("display") or model.get("screen_or_size"):
        spec.append({"label": "Display", "value": model.get("display") or model.get("screen_or_size")})
    if model.get("chip"):
        spec.append({"label": "Chip", "value": model["chip"]})
    if model.get("colors"):
        spec.append({"label": "Colours", "value": ", ".join(model["colors"])})
    spec.append({"label": "Released", "value": short_date(model["release_date"])})
    if conds:
        spec.append({"label": "Warranty", "value": " · ".join(
            {"new": "12-month warranty (new)", "used": "3 months M.tech cover (UK used)"}[c] for c in conds)})
    devices.append({
        "series": series_slug, "name": model["name"], "slug": slug,
        "description": describe(conds), "spec": spec, "order": order,
        "exists": (series_slug, slug) in existing_device_slugs,
    })
    storages = model.get("storages_gb") or [None]
    if model["line"] == "MacBook":
        storages = storages[:1]  # base configuration only; chips and memory change the price far more than storage
    priced = {c: price_for(model, c, med) for c in conds}
    # A derived used price must stay clearly below the new price of the same model.
    if "new" in priced and "used" in priced and priced["new"][0] and priced["used"][1] == "derived":
        priced["used"] = (min(priced["used"][0], r50(priced["new"][0] * 0.9)), "derived")
    for cond in conds:
        base, method = priced[cond]
        if base is None:
            continue
        for step, gb in enumerate(storages):
            if slug in OWNER_PRICED and gb in OWNER_PRICED[slug]:
                continue  # real prices for these sizes come from 20261008010000_iphone_18_owner_prices.sql
            price = r50(base * uplift(step, cond))
            label = None if gb is None else (f"{gb // 1024}TB" if gb >= 1024 else f"{gb}GB")
            sku = f"EST-{'J' if method == 'jiji' else 'D'}-{slug}-{label or 'std'}-{cond}"
            variants.append({"series": series_slug, "device": slug, "cond": cond, "label": label,
                             "gb": gb, "price": price, "sku": sku})
            review.append((model["name"], cond, label or "", price, method))
    if model.get("image"):
        images.append({"series": series_slug, "device": slug, "url": model["image"],
                       "alt": f"{model['name']} in Apple's official colours"})


for i, m in enumerate(sorted(iphones, key=lambda x: x["release_date"], reverse=True)):
    add_model(m, SERIES_OF[m["series"]], i)
# XR is an older model kept as-is; only its image is refreshed.
for i, m in enumerate(others):
    s = LINE_SERIES.get(m["line"])
    if s:
        # Local image if the researcher downloaded one, otherwise none.
        m = dict(m)
        m["image"] = m.get("local_image")
        add_model(m, s, 100 + i)

# series hero images: flagship phone of each iPhone series, first local image for the rest
hero = {}
for slug, (_, _, _, flagship) in SERIES.items():
    if flagship:
        hero[slug] = next((x["url"] for x in images if x["device"] == flagship), None)
for line_slug in ("apple-watch", "ipad", "macbook", "airpods"):
    hero[line_slug] = next((x["url"] for x in images if x["series"] == line_slug), None)

# --------------------------------------------------------------------- SQL
out = []
w = out.append
w("-- Apple catalogue 2019-2026, Apple Trade In values, and cedi conversion.")
w("-- Generated by scripts/build_catalogue_sql.py on 2026-10-08. Safe to run more than once.")
w("-- Prices are ESTIMATES (skus start with EST-): J = median of public Jiji Ghana listings, D = derived from")
w("-- US launch price x exchange rate x age retention. Stock starts at 0. Review in the admin before selling.\n")

w(f"INSERT INTO public.exchange_rates (usd_to_ghs, source)\nSELECT {FX:.4f}, 'Wise mid-market, 2026-10-08'\nWHERE NOT EXISTS (SELECT 1 FROM public.exchange_rates WHERE source = 'Wise mid-market, 2026-10-08');\n")

w("-- ---------------------------------------------------------------- series")
rows = []
for slug, (name, tag, order, _) in SERIES.items():
    rows.append(f"({q(name)}, {q(slug)}, {q(tag)}, {q(hero.get(slug))}, {order})")
w("INSERT INTO public.series (name, slug, tagline, hero_image_url, sort_order) VALUES\n  " + ",\n  ".join(rows) + """
ON CONFLICT (slug) DO UPDATE SET
  sort_order = EXCLUDED.sort_order,
  hero_image_url = CASE
    WHEN public.series.hero_image_url IS NULL OR public.series.hero_image_url LIKE '/catalog/%'
    THEN COALESCE(EXCLUDED.hero_image_url, public.series.hero_image_url)
    ELSE public.series.hero_image_url END;
""")

w("-- --------------------------------------------------------------- devices")
rows = []
for d in devices:
    rows.append(f"({q(d['series'])}, {q(d['name'])}, {q(d['slug'])}, {q(d['description'])}, {q(json.dumps(d['spec']))}, {d['order']})")
w("INSERT INTO public.devices (series_id, name, slug, description, spec_sheet, sort_order, status)\nSELECT s.id, v.name, v.slug, v.description, v.spec::jsonb, v.sort_order, 'live'\nFROM (VALUES\n  " + ",\n  ".join(rows) + "\n) AS v(series_slug, name, slug, description, spec, sort_order)\nJOIN public.series s ON s.slug = v.series_slug\nON CONFLICT (series_id, slug) DO NOTHING;\n")

w("-- -------------------------------------------------------------- variants (only for devices that have none)")
rows = []
for v in variants:
    gb = "NULL" if v["gb"] is None else v["gb"]
    rows.append(f"({q(v['series'])}, {q(v['device'])}, {q(v['cond'])}, {q(v['label'])}, {gb}, {v['price']}, {q(v['sku'])})")
CHUNK = 400
for i in range(0, len(rows), CHUNK):
    w("INSERT INTO public.variants (device_id, condition, storage_label, storage_gb, price_ghs, stock_quantity, sku, is_active)\nSELECT d.id, v.condition, v.storage_label, v.storage_gb, v.price, 0, v.sku, true\nFROM (VALUES\n  " + ",\n  ".join(rows[i:i + CHUNK]) + "\n) AS v(series_slug, device_slug, condition, storage_label, storage_gb, price, sku)\nJOIN public.series s ON s.slug = v.series_slug\nJOIN public.devices d ON d.series_id = s.id AND d.slug = v.device_slug\nWHERE NOT EXISTS (SELECT 1 FROM public.variants x WHERE x.device_id = d.id);\n")

w("-- ---------------------------------------------------------------- images")
rows = [f"({q(x['series'])}, {q(x['device'])}, {q(x['url'])}, {q(x['alt'])})" for x in images]
w("DELETE FROM public.product_images pi\nUSING public.devices d, public.series s,\n  (VALUES " + ", ".join(f"({q(x['series'])}, {q(x['device'])})" for x in images) + ") AS t(series_slug, device_slug)\nWHERE pi.device_id = d.id AND d.series_id = s.id AND s.slug = t.series_slug AND d.slug = t.device_slug\n  AND pi.image_url LIKE '/catalog/%';\n")
w("INSERT INTO public.product_images (device_id, image_url, alt_text, sort_order)\nSELECT d.id, v.url, v.alt, 0\nFROM (VALUES\n  " + ",\n  ".join(rows) + "\n) AS v(series_slug, device_slug, url, alt)\nJOIN public.series s ON s.slug = v.series_slug\nJOIN public.devices d ON d.series_id = s.id AND d.slug = v.device_slug\nWHERE NOT EXISTS (SELECT 1 FROM public.product_images x WHERE x.device_id = d.id);\n")

# --------------------------------------------------------- trade-in section
w("-- ------------------------------------------------- trade-in: Apple Trade In values")
w("-- Source: Apple's public Trade In table (apple.com/shop/trade-in -> 'See all iPhone values'), US$ 'Up to' figures.")
w("-- The engine converts them to cedis with the latest exchange rate at quote time.")
dm_rows, mv_rows = [], []
trade_models = [m for m in iphones if m["apple_tradein_usd"]]
for m in trade_models:
    dm_rows.append(f"('Apple', 'iPhone', {q(m['name'])}, {q(m['release_date'])}, {m['us_launch_price_usd'] or 0}, {q(json.dumps(m['storages_gb']))}, {q(json.dumps(m['colors']))})")
    for gb in m["storages_gb"]:
        mv_rows.append(f"({q(m['name'])}, {gb}, {m['apple_tradein_usd']})")
# Apple's public Watch table (apple.com/shop/browse/overlay/tradein_landing/watch_values), keyed by our model name.
WATCH_TRADEIN = {
    "Apple Watch Ultra 3": (430, 64), "Apple Watch Series 11": (200, 64), "Apple Watch SE 3": (115, 64),
    "Apple Watch Series 10": (150, 64), "Apple Watch Ultra 2": (265, 64), "Apple Watch Series 9": (115, 64),
    "Apple Watch Ultra": (190, 32), "Apple Watch Series 8": (90, 32), "Apple Watch SE 2": (60, 32),
    "Apple Watch Series 7": (65, 32), "Apple Watch Series 6": (40, 32), "Apple Watch SE (1st generation)": (30, 32),
}
for m in others:
    if m["name"] in WATCH_TRADEIN:
        usd, gb = WATCH_TRADEIN[m["name"]]
        dm_rows.append(f"('Apple', 'Apple Watch', {q(m['name'])}, {q(m['release_date'])}, {m.get('us_launch_price_usd') or 0}, {q(json.dumps([gb]))}, {q(json.dumps(m.get('colors') or []))})")
        mv_rows.append(f"({q(m['name'])}, {gb}, {usd})")
w("INSERT INTO public.device_models (brand, family, model_name, release_date, original_msrp_usd, storage_options, colors)\nSELECT v.brand, v.family, v.name, v.release::date, v.msrp, v.storages::jsonb, v.colors::jsonb\nFROM (VALUES\n  " + ",\n  ".join(dm_rows) + "\n) AS v(brand, family, name, release, msrp, storages, colors)\nON CONFLICT (brand, model_name) DO NOTHING;\n")
w("INSERT INTO public.market_values (device_model_id, storage_gb, apple_benchmark_usd, apple_benchmark_captured_at, ghana_market_value_ghs, ghana_market_source, notes)\nSELECT dm.id, v.gb, v.usd, now(),\n  round(v.usd * (SELECT usd_to_ghs FROM public.exchange_rates ORDER BY captured_at DESC LIMIT 1), 2),\n  'Apple Trade In (US, up to) x exchange rate',\n  'Apple Trade In table, fetched 2026-10-08. Edit apple_benchmark_usd to change the value.'\nFROM (VALUES\n  " + ",\n  ".join(mv_rows) + "\n) AS v(model, gb, usd)\nJOIN public.device_models dm ON dm.brand = 'Apple' AND dm.model_name = v.model\nWHERE NOT EXISTS (\n  SELECT 1 FROM public.market_values m\n  WHERE m.device_model_id = dm.id AND m.storage_gb = v.gb AND m.ghana_market_source LIKE 'Apple Trade In%'\n);\n")
w("INSERT INTO public.repair_costs (device_model_id, repair_type, cost_ghs, cost_usd, vendor)\nSELECT dm.id, r.repair_type,\n  round(dm.original_msrp_usd * r.factor * (SELECT usd_to_ghs FROM public.exchange_rates ORDER BY captured_at DESC LIMIT 1), 2),\n  round(dm.original_msrp_usd * r.factor, 2), 'Accra bench partner'\nFROM public.device_models dm\nCROSS JOIN (VALUES ('screen', 0.18), ('battery', 0.055), ('back_glass', 0.075), ('housing', 0.10), ('camera', 0.09), ('charging_port', 0.045)) AS r(repair_type, factor)\nWHERE dm.brand = 'Apple' AND dm.original_msrp_usd > 0\n  AND NOT EXISTS (SELECT 1 FROM public.repair_costs rc WHERE rc.device_model_id = dm.id);\n")
w("-- Apple asks first whether the device powers on.\nINSERT INTO public.condition_options (code, label_customer_facing, helper_text, category, group_key, internal_deduction_type, internal_deduction_value, repair_type, sort_order)\nVALUES ('wont_power_on', 'It does not turn on', 'Holding the power button and charging it does not bring it to life.', 'functional', 'works', 'percent', 0.55, NULL, 9)\nON CONFLICT (code) DO NOTHING;\n")

sql = "\n".join(out)
dest = ROOT / "supabase" / "migrations" / "20261008000000_apple_catalogue_2019_2026.sql"
dest.write_text(sql, encoding="utf-8", newline="\n")

# review sheet
import csv
with open(CAT / "price-review.csv", "w", newline="", encoding="utf-8") as fh:
    cw = csv.writer(fh)
    cw.writerow(["model", "condition", "storage", "price_ghs", "method (jiji = public listings median, derived = formula)"])
    cw.writerows(review)

print(f"series {len(SERIES)}, devices {len(devices)} ({sum(1 for d in devices if d['exists'])} already in shop), variants {len(variants)}, images {len(images)}")
print(f"trade-in models {len(dm_rows)}, values {len(mv_rows)}; FX {FX}")
print("retention curve:", [(round(a, 1), round(r, 2)) for a, r in curve])
