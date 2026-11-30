import os, pathlib

root = pathlib.Path('.')
files_to_rename = [
    'rider-of-the-nine-planes-v11_94-itch.zip',
    'rider-of-the-nine-planes-v11_94_ARCHIVE_FULL.zip',
    'rider-of-the-nine-planes-v11_94_FULL.zip',
    '_out/bundles-v11_94',
    '_out/ship-v11_94',
]

for name in files_to_rename:
    p = root / name
    if p.exists():
        target = root / (name + '.partial-FAILED')
        p.rename(target)
        print(f'Renamed {p} -> {target}')

print('KEEP-FOREVER partial rename complete.')
