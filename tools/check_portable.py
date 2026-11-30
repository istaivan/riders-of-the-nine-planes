"""check_portable.py — is this electron-builder portable exe WHOLE? (v8.72)

    python tools/check_portable.py <portable exe> [more exes…]

WHY THIS EXISTS. The first v8.72 desktop build died inside electron-builder's
portable step (a child process exited with an error; the message was lost to
`| tail -2`), and the exe it left was 469.8 MB. The ship command was
`npm run dist 2>&1 | tail -2 && verify && copy && depot` — a pipeline's exit
status is the LAST command's, so `tail` said 0, the failure was hidden, and
the depot script copied the cut-off file under the release name. Windows
Defender was checked afterwards (Get-MpThreatDetection, the Operational log):
no detection, no block — it was NOT the antivirus. The rebuild, log written
whole to a file, came out at 556.1 MB and clean. The first death's cause is
unknown; this guard does not need it.

HOW IT KNOWS. A house portable exe is an NSIS stub carrying the app as one 7z
archive. A 7z archive starts with a signed header (signature, then a CRC'd
20 bytes giving where its END header lies and how long it is). So the exe is
whole when that archive is found, its start header's CRC holds, its end lies
INSIDE the file, and the end header's own CRC holds. Measured on v8.71 and
v8.72 (whole: end inside the file) and the cut-off v8.72 (end 85 MB past it).
A size check against `*.nsis.7z` does NOT work: electron-builder deletes that
payload after a SUCCESSFUL build — it is only there when the build failed.
"""
import os
import sys
import struct
import zlib

SIG = b"7z\xbc\xaf\x27\x1c"


def _archives(path):
    """Every 7z start header in the file whose own CRC holds: [(start, end, next_off, next_size, next_crc)]."""
    out = []
    seen = set()
    with open(path, 'rb') as f:
        off, prev = 0, b''
        while True:
            buf = f.read(1 << 24)
            if not buf:
                break
            data = prev + buf
            base = off - len(prev)
            i = data.find(SIG)
            while i >= 0:
                pos = base + i
                if pos not in seen:
                    seen.add(pos)
                    with open(path, 'rb') as g:
                        g.seek(pos)
                        hdr = g.read(32)
                    if len(hdr) == 32 and (zlib.crc32(hdr[12:32]) & 0xffffffff) == struct.unpack('<I', hdr[8:12])[0]:
                        no, ns, nc = struct.unpack('<QQI', hdr[12:32])
                        out.append((pos, pos + 32 + no + ns, no, ns, nc))
                i = data.find(SIG, i + 1)
            prev = buf[-8:]
            off += len(buf)
    return out


def check(path):
    if not os.path.isfile(path):
        return False, 'no such file'
    size = os.path.getsize(path)
    arcs = _archives(path)
    if not arcs:
        return False, 'no 7z app archive found inside — not a house portable build, or cut off before it'
    # the app archive is the largest one
    start, end, no, ns, nc = max(arcs, key=lambda a: a[1] - a[0])
    if end > size:
        return False, f'{size / 1048576:.1f} MB exe, but its app archive ends at {end / 1048576:.1f} MB — cut off {(end - size) / 1048576:.1f} MB short'
    with open(path, 'rb') as f:
        f.seek(start + 32 + no)
        nh = f.read(ns)
    if (zlib.crc32(nh) & 0xffffffff) != nc:
        return False, 'the app archive\'s end header fails its CRC — the file is damaged'
    return True, f'{size / 1048576:.1f} MB exe; its {(end - start) / 1048576:.1f} MB app archive is whole (end header inside the file, CRC good)'


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('usage: python tools/check_portable.py <portable exe> [more…]')
    bad = 0
    for p in sys.argv[1:]:
        ok, why = check(p)
        bad += 0 if ok else 1
        print(('ok   ' if ok else 'FAIL ') + os.path.basename(p) + ' — ' + why)
    sys.exit(1 if bad else 0)
