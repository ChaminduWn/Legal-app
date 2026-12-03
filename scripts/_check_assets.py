"""
Check every document_assets row: does the physical file actually exist on disk?
Prints any broken entries where the file is missing from D:/legal-app-data/originals.
"""
import sqlite3
from pathlib import Path

DB      = Path("D:/legal-app-data/legal_index.sqlite3")
STORAGE = Path("D:/legal-app-data/originals")

con = sqlite3.connect(DB)
assets = con.execute(
    "SELECT source_file, page_number, storage_key, sha256 FROM document_assets ORDER BY source_file"
).fetchall()
con.close()

missing = []
ok = 0
for source_file, page, key, digest in assets:
    path = (STORAGE / key).resolve()
    if not path.exists():
        missing.append((source_file, page, key))
    else:
        ok += 1

print(f"Total assets: {len(assets)}")
print(f"OK (file exists): {ok}")
print(f"BROKEN (file missing): {len(missing)}")
for sf, pg, key in missing:
    print(f"  page={pg}  key={key}")
    print(f"    source_file={sf!r}")
