import pathlib

src = pathlib.Path('_out/verify_asar_v1193.py').read_text(encoding='utf-8')
text = src.replace('main.js?v=11.93', 'main.js?v=11.94')

v1194_checks = """
# V1194 checks
assert 'V1194_FORTRESS_MINIMAP' in read(['live','src','fieldminimap.js'])
assert 'V1194_CIRCULAR_WALLS' in read(['live','src','siege.js'])
assert 'V1194_CURTAIN_GRANDEUR' in read(['live','src','siege.js'])
assert 'V1194_HOLD_FIRE' in read(['live','src','battlefield.js'])
assert 'V1194_GENDER_STATION' in read(['live','src','ascent.js'])
assert 'V1194_DELVE_LOOK' in read(['live','src','look.js'])
assert 'V1194_GAME_MASTER' in read(['live','src','game.js'])
assert 'V1194_CAMP_MEND' in read(['live','src','game.js'])
assert 'V1194_EXOTIC_PORTALS' in read(['live','src','game.js'])
assert 'V1194_LANDSRAAD_INQUEST' in read(['live','src','game.js'])
assert 'V1194_FEMALE_RULER' in read(['live','src','game.js'])
assert "VERSION = '11.94'" in read(['live','src','screens.js'])
print('V1194 ASAR byte-content verification passed')

for rel in ['live/src/game.js','live/src/siege.js','live/src/fieldminimap.js','live/src/battlefield.js','live/src/ascent.js','live/src/look.js','live/src/screens.js','live/src/linecount.js','live/index.html']:
    actual = read(rel.split('/'))
    expected = (pathlib.Path(ROOT)/rel).read_text(encoding='utf-8')
    assert actual == expected, 'packed source differs: ' + rel
print('V1194 ASAR SOURCE MATCH OK')
"""

pathlib.Path('_out/verify_asar_v1194.py').write_text(text + v1194_checks, encoding='utf-8')
print('Generated _out/verify_asar_v1194.py successfully')
