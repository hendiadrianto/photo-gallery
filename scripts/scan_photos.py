#!/usr/bin/env python3
"""
Buat/segarkan daftar foto di data/albums.json berdasarkan folder photos/<album-id>/.
Simpan metadata album (name, description, status, visible, date, cover) yang sudah ada.
Jalankan dari root project: python3 scripts/scan_photos.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PHOTO_ROOT = ROOT / "photos"
DATA_FILE = ROOT / "data" / "albums.json"
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}

albums = json.loads(DATA_FILE.read_text(encoding="utf-8"))
by_id = {a["id"]: a for a in albums}

for folder in sorted(p for p in PHOTO_ROOT.iterdir() if p.is_dir()):
    album_id = folder.name
    album = by_id.get(album_id)
    if album is None:
        album = {
            "id": album_id,
            "name": album_id.replace("-", " ").replace("_", " ").title(),
            "description": "",
            "status": "draft",
            "visible": False,
            "date": "",
            "path": f"photos/{album_id}",
            "cover": "",
            "photos": []
        }
        albums.append(album)
        by_id[album_id] = album

    old = {p["file"]: p for p in album.get("photos", [])}
    photos = []
    for file in sorted(folder.iterdir()):
        if file.is_file() and file.suffix.lower() in EXTS:
            entry = old.get(file.name, {"file": file.name, "title": "", "date": ""})
            photos.append(entry)
    album["path"] = f"photos/{album_id}"
    album["photos"] = photos
    if not album.get("cover") and photos:
        album["cover"] = photos[0]["file"]

DATA_FILE.write_text(json.dumps(albums, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Selesai. {len(albums)} album tercatat.")
for a in albums:
    print(f"- {a['id']}: {len(a.get('photos', []))} foto [{a.get('status', 'draft')}]")
