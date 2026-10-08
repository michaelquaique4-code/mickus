# Catalogue data

Source files for the Apple catalogue migration. Regenerate in this order:

```sh
python scripts/build_iphone_data.py      # iPhones 2019 -> today, with Apple Trade In values
python scripts/optimize_images.py        # only after adding new images to public/catalogue/apple
python scripts/build_catalogue_sql.py    # writes supabase/migrations/20261008000000_apple_catalogue_2019_2026.sql
```

| File                        | What it is                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------- |
| `apple-iphones.json`        | Every iPhone from 2019: storage, colours, US launch price, Apple Trade In value (US$).                  |
| `apple-other-lines.json`    | iPad, MacBook Air/Pro, Apple Watch, AirPods (researched from Apple's support and product pages).        |
| `ghana-price-research.json` | Real asking prices found on public Ghanaian sites (Jiji) on 2026-10-08, plus the USD to GHS rate used.  |
| `existing-shop-slugs.json`  | The series and device slugs already in the shop, so the seed never creates duplicates.                  |
| `price-review.csv`          | Every price the migration creates, and whether it came from listings (`jiji`) or a formula (`derived`). |

Prices are estimates. Their SKUs start with `EST-J-` (median of public listings) or `EST-D-` (derived from
US launch price x exchange rate x age retention). Stock starts at 0.
