#!/usr/bin/env python3
"""Unpack Enhanced-Audio-r7.zip into assets/enhanced-audio/ during CI/Pages build."""
from pathlib import Path
import json
import zipfile

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'assets' / 'enhanced-audio'
MANIFEST_PATH = OUT_DIR / 'manifest.json'

CANDIDATES = [
    OUT_DIR / 'Enhanced-Audio-r7.zip',
    ROOT / 'assets' / 'Enhanced-Audio-r7.zip',
    ROOT / 'Enhanced-Audio-r7.zip',
]

def main():
    archive = next((p for p in CANDIDATES if p.is_file()), None)
    if archive is None:
        if MANIFEST_PATH.is_file() and any(OUT_DIR.rglob('*.ogg')):
            count = sum(1 for _ in OUT_DIR.rglob('*.ogg'))
            print(f'[enhanced-audio] Using {count} pre-extracted OGG files.')
            return
        print('[enhanced-audio] No Enhanced-Audio-r7.zip found; skipping extraction.')
        return

    extracted = 0
    prefix = 'assets/minecraft/sounds/'
    with zipfile.ZipFile(archive, 'r') as zf:
        for info in zf.infolist():
            if info.is_dir() or not info.filename.endswith('.ogg'):
                continue
            if not info.filename.startswith(prefix):
                continue
            rel = info.filename[len(prefix):]
            if '..' in Path(rel).parts or rel.startswith('/'):
                continue
            target = OUT_DIR / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(zf.read(info))
            extracted += 1

    if MANIFEST_PATH.is_file():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding='utf-8'))
        missing = []
        for items in manifest.get('buckets', {}).values():
            for item in items:
                if not (OUT_DIR / item['file']).is_file():
                    missing.append(item['file'])
        if missing:
            raise SystemExit(f'[enhanced-audio] Missing {len(missing)} OGG files after extraction, e.g. {missing[0]}')

    print(f'[enhanced-audio] Extracted {extracted} OGG files from {archive.relative_to(ROOT)}')

if __name__ == '__main__':
    main()
