"""Put a FULL zip's bundled folders back as folders.

v10.94. The FULL zip carries some source folders (polyitch.toml [budget]
full_bundle: the Malbolge programs, the UE5 project, the Steam folder) as one
inner `<folder>.bundle.zip` each, so the zip stays under itch's ~1000-file
cap while keeping every file. This expands them in place.

    python tools/unbundle.py <unpacked FULL folder>          # expand every bundle
    python tools/unbundle.py <unpacked FULL folder> --check  # list, write nothing

Nothing is deleted: the .bundle.zip stays beside the folder it restores, and a
file that already exists is left alone and reported.
"""
import os
import sys
import zipfile


def main(argv):
    if not argv or argv[0] in ('-h', '--help'):
        print(__doc__)
        return 0
    root = argv[0]
    check = '--check' in argv
    found = 0
    for dirpath, _, files in os.walk(root):
        for fn in files:
            if not fn.endswith('.bundle.zip'):
                continue
            found += 1
            path = os.path.join(dirpath, fn)
            with zipfile.ZipFile(path) as z:
                names = [n for n in z.namelist() if n != 'BUNDLE_MANIFEST.txt' and not n.endswith('/')]
                kept, wrote = 0, 0
                for n in names:
                    dest = os.path.join(root, *n.split('/'))
                    if os.path.exists(dest):
                        kept += 1
                        continue
                    if check:
                        wrote += 1
                        continue
                    os.makedirs(os.path.dirname(dest), exist_ok=True)
                    with open(dest, 'wb') as fh:
                        fh.write(z.read(n))
                    wrote += 1
            verb = 'would write' if check else 'wrote'
            print(f'{os.path.relpath(path, root)}: {len(names)} files — {verb} {wrote}, {kept} already present')
    if not found:
        print('no .bundle.zip here')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
