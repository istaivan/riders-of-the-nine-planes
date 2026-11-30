#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""THE MARKS FOR THE LINEAGE PLATE AND THE MATCH.

v4.90. `lineage.js` draws the family tree as a ladder of generations with
elbows between them, and it distinguishes four kinds of edge — descent,
marriage, adoption, and the dotted line to a retainer's house. On the plate
those are told apart by line style alone, which works while there are four and
stops working the moment a reader looks away and back.

  tree-<kind>.svg   A KEY FOR THE PLATE. Four marks, each drawn as the edge it
                    stands for so the legend and the diagram are the same
                    picture: a solid drop, a doubled bar, a dashed drop, and a
                    dotted line with a break in it for a severed claim.

  match-<state>.svg THE MARRIAGE, in the four states the run can be in. This
                    matters more than it looks: `matchLine` returns a different
                    sentence for betrothed, with issue, widowed-and-kept and
                    widowed-and-lost, and those four sentences decide whether
                    two parcels stay on your ledger. A player should be able to
                    see which one they are in without reading.

Vector for all of it, because every one of these is read at two sizes — small
on the bar, large on the plate — and `POLYASSET_PLAYBOOK` is unambiguous that
anything read through the zoom is drawn as a path and not as pixels.

    python live/tools/gen_lineage_art.py
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'gen'))

GOLD = '#e8c268'
BLUE = '#9fd8ff'
GREY = '#8fa0b0'
RED = '#ff6655'
DARK = '#0a0c12'


def ensure():
    if not os.path.isdir(OUT):
        os.makedirs(OUT)


def svg(name, body, w=48, h=48):
    """One icon. The viewBox is the contract; nothing here is sized in pixels."""
    doc = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" '
        'width="%d" height="%d">\n' % (w, h, w, h)
        + '  <rect width="%d" height="%d" fill="none"/>\n' % (w, h)
        + body
        + '</svg>\n'
    )
    path = os.path.join(OUT, name)
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(doc)
    return len(doc)


def box(x, y, w, h, stroke, fill='none', width=1.6):
    return ('  <rect x="%g" y="%g" width="%g" height="%g" rx="2" fill="%s" '
            'stroke="%s" stroke-width="%g"/>\n' % (x, y, w, h, fill, stroke, width))


def line(x1, y1, x2, y2, stroke, width=1.8, dash=None):
    d = ' stroke-dasharray="%s"' % dash if dash else ''
    return ('  <path d="M%g %gL%g %g" stroke="%s" stroke-width="%g" fill="none"%s/>\n'
            % (x1, y1, x2, y2, stroke, width, d))


# ---------------------------------------------------------------------------
# THE FOUR EDGES, drawn as themselves
# ---------------------------------------------------------------------------

def tree_descent():
    """Solid drop: child of. The plainest fact on the tree."""
    return (box(14, 6, 20, 10, GOLD)
            + line(24, 16, 24, 32, GOLD)
            + box(14, 32, 20, 10, GOLD))


def tree_marriage():
    """A doubled bar, level: affinity, and NOT descent. `bloodBetween` refuses
    to walk this edge, and the picture should refuse to point downward."""
    return (box(3, 19, 16, 10, BLUE)
            + line(19, 22, 29, 22, BLUE, 1.6)
            + line(19, 26, 29, 26, BLUE, 1.6)
            + box(29, 19, 16, 10, BLUE))


def tree_adoption():
    """Dashed drop: taken in, which the halls count as blood — so it descends
    like descent and is drawn broken, because everybody knows the difference
    and everybody pretends not to."""
    return (box(14, 6, 20, 10, GREY)
            + line(24, 16, 24, 32, GREY, 1.8, '5 4')
            + box(14, 32, 20, 10, GREY))


def tree_kinship():
    """The retainer's line to his house: finely dotted, because it is a fact
    nobody says out loud, and it is the whole reason the plate exists."""
    return (box(14, 5, 20, 10, GOLD)
            + line(24, 15, 24, 33, GOLD, 1.4, '1.5 3')
            + '  <circle cx="24" cy="38" r="5" fill="none" stroke="%s" '
              'stroke-width="1.6"/>\n' % GOLD)


def tree_severed():
    """And what a blood claim does to it. The break is the picture."""
    return (box(14, 5, 20, 10, RED)
            + line(24, 15, 24, 21, RED, 1.4, '1.5 3')
            + line(19, 24, 29, 28, RED, 2.0)
            + line(24, 31, 24, 33, RED, 1.4, '1.5 3')
            + '  <circle cx="24" cy="38" r="5" fill="none" stroke="%s" '
              'stroke-width="1.6"/>\n' % RED)


# ---------------------------------------------------------------------------
# THE MATCH, in the four states that decide who keeps the land
# ---------------------------------------------------------------------------

def ring(cx, cy, r, stroke, width=2.0, dash=None):
    d = ' stroke-dasharray="%s"' % dash if dash else ''
    return ('  <circle cx="%g" cy="%g" r="%g" fill="none" stroke="%s" '
            'stroke-width="%g"%s/>\n' % (cx, cy, r, stroke, width, d))


def match_betrothed():
    """Two rings, interlocked, and no third thing. The land is not yours yet
    and the picture should not pretend it is."""
    return ring(19, 24, 11, GOLD) + ring(29, 24, 11, BLUE)


def match_issue():
    """Two rings and a small one between them. This is the state that keeps
    the dowry through a widowhood, so it is the one a player must be able to
    recognise at a glance."""
    return (ring(17, 24, 11, GOLD) + ring(31, 24, 11, BLUE)
            + ring(24, 30, 4.5, '#8fd694', 1.8))


def match_widowed_kept():
    """One ring broken, one whole, the heir still between them. The alliance
    holds because the blood does."""
    return (ring(17, 24, 11, GREY, 2.0, '4 3') + ring(31, 24, 11, BLUE)
            + ring(24, 30, 4.5, '#8fd694', 1.8))


def match_widowed_lost():
    """One ring broken, nothing between them, and an arrow pointing home.
    There was no issue, and everybody had always known what that meant."""
    return (ring(17, 24, 11, GREY, 2.0, '4 3') + ring(31, 24, 11, GREY, 2.0, '4 3')
            + line(24, 40, 40, 40, RED, 1.8)
            + '  <path d="M40 40l-5-3v6z" fill="%s"/>\n' % RED)


MARKS = [
    ('tree-descent.svg', tree_descent),
    ('tree-marriage.svg', tree_marriage),
    ('tree-adoption.svg', tree_adoption),
    ('tree-kinship.svg', tree_kinship),
    ('tree-severed.svg', tree_severed),
    ('match-betrothed.svg', match_betrothed),
    ('match-issue.svg', match_issue),
    ('match-widowed-kept.svg', match_widowed_kept),
    ('match-widowed-lost.svg', match_widowed_lost),
]


def main():
    ensure()
    total = 0
    print('%d marks for the lineage plate and the match' % len(MARKS))
    for name, fn in MARKS:
        n = svg(name, fn())
        total += n
        print('  %-24s %5d bytes' % (name, n))
    print('  %-24s %5d bytes total' % ('', total))

    # A generator that writes files nothing can parse is worse than no
    # generator. Read every one of them back before claiming success.
    print('')
    print('reading them back:')
    import xml.etree.ElementTree as ET
    ok = True
    for name, _fn in MARKS:
        try:
            root = ET.parse(os.path.join(OUT, name)).getroot()
            n = len(list(root.iter()))
            print('  %-24s ok  %d elements' % (name, n))
            if n < 3:
                print('     FAIL — an icon with nothing in it')
                ok = False
        except Exception as exc:                       # noqa: BLE001
            print('  %-24s FAIL %s' % (name, exc))
            ok = False
    return 0 if ok else 1


if __name__ == '__main__':
    raise SystemExit(main())
