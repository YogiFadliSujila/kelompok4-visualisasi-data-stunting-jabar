"""Sederhanakan batas kabupaten/kota Jawa Barat untuk peta koroplet.

Sumber: BIG (Badan Informasi Geospasial), edisi 2026 Semester 1,
melalui repo dmxsan/indonesia-admin-boundaries (high-detail/02-provinces/with-districts).
Output: public/geo/jabar-kabkota.geojson (27 fitur, properti code/name/type).
"""

from __future__ import annotations

import json
import math
import urllib.request
from pathlib import Path

import geopandas as gpd

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "geo" / "jabar-raw.geojson"
OUT = ROOT / "public" / "geo" / "jabar-kabkota.geojson"
DASHBOARD = ROOT / "src" / "data" / "dashboard.json"
URL = (
    "https://raw.githubusercontent.com/dmxsan/indonesia-admin-boundaries/main/"
    "processed-data/high-detail/02-provinces/with-districts/Jawa_Barat.geojson"
)


def download() -> None:
    RAW.parent.mkdir(parents=True, exist_ok=True)
    if RAW.exists() and RAW.stat().st_size > 100_000:
        return
    request = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=120) as response:
        RAW.write_bytes(response.read())


def round_coords(value, digits: int = 5):
    if isinstance(value, float):
        return round(value, digits)
    if isinstance(value, list):
        return [round_coords(item, digits) for item in value]
    if isinstance(value, dict):
        return {key: round_coords(item, digits) for key, item in value.items()}
    return value


def main() -> None:
    download()
    regions = {region["code"]: region for region in json.loads(DASHBOARD.read_text(encoding="utf-8"))["regions"]}

    gdf = gpd.read_file(RAW)
    gdf["code"] = gdf["KDPKAB"].astype(str).str.replace(".", "", regex=False).str.zfill(4)
    gdf = gdf[gdf["code"].isin(regions)].copy()
    if len(gdf) != 27:
        raise SystemExit(f"Harus ada 27 fitur, ditemukan {len(gdf)}")

    gdf["geometry"] = gdf.geometry.make_valid()
    # ~150 m; cukup untuk peta provinsi, tetap tajam di layar 2x.
    gdf["geometry"] = gdf.geometry.simplify(0.0015, preserve_topology=True)
    if not gdf.geometry.is_valid.all():
        raise SystemExit("Masih ada geometri tidak valid setelah simplifikasi")

    gdf["name"] = gdf["code"].map(lambda code: regions[code]["name"])
    gdf["shortName"] = gdf["code"].map(lambda code: regions[code]["shortName"])
    gdf["type"] = gdf["code"].map(lambda code: regions[code]["type"])

    for column in ["KDPKAB", "KDPPUM", "KDPBPS", "KDBBPS", "WADMPR", "WADMKK"]:
        if column in gdf.columns:
            gdf = gdf.drop(columns=[column])

    geojson = json.loads(gdf.to_json(drop_id=True))
    geojson = round_coords(geojson)
    for feature in geojson["features"]:
        feature["properties"] = {
            key: feature["properties"][key] for key in ["code", "name", "shortName", "type"]
        }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(geojson, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    points = 0

    def count_points(value):
        nonlocal points
        if isinstance(value, list) and len(value) == 2 and all(isinstance(v, (int, float)) for v in value):
            points += 1
        elif isinstance(value, list):
            for item in value:
                count_points(item)

    for feature in geojson["features"]:
        count_points(feature["geometry"]["coordinates"])

    print(f"OK: {len(geojson['features'])} fitur, {points:,} titik, {OUT.stat().st_size / 1024:.0f} KB")
    print(f"bbox: {gdf.total_bounds.round(4).tolist()}")


if __name__ == "__main__":
    main()
