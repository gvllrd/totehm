# The open directory in miniature, for tests/node/houses.mjs: the schema of Overture Maps, invented houses, three blocks that each cover
# a piece of a flat earth. The city is a square from 0 to 10 with a hole from 4 to 6, and an island from 20 to 21.
# Run again when the schema changes: pip install pyarrow && python3 tests/fixtures/houses.py
import pathlib
import pyarrow as pa
import pyarrow.parquet as pq

text, texts = pa.string(), pa.list_(pa.field('element', pa.string()))
names = pa.struct([('primary', text), ('common', pa.map_(text, text)), ('rules', pa.list_(pa.field('element', pa.struct([('variant', text), ('language', text), ('value', text)]))))])
schema = pa.schema([
    ('id', text), ('geometry', pa.binary()), ('bbox', pa.struct([(side, pa.float32()) for side in ('xmin', 'xmax', 'ymin', 'ymax')])), ('version', pa.int32()),
    ('sources', pa.list_(pa.field('element', pa.struct([('property', text), ('dataset', text), ('license', text), ('confidence', pa.float64())])))),
    ('names', names), ('categories', pa.struct([('primary', text), ('alternate', texts)])), ('confidence', pa.float64()),
    ('websites', texts), ('socials', texts), ('emails', texts), ('phones', texts), ('brand', pa.struct([('wikidata', text), ('names', names)])),
    ('addresses', pa.list_(pa.field('element', pa.struct([('freeform', text), ('locality', text), ('country', text)])))),
    ('operating_status', text), ('basic_category', text), ('taxonomy', pa.struct([('primary', text), ('hierarchy', texts), ('alternates', texts)]))])

def house(name, x, y, kind='art_gallery', sure=.8, emails=None, websites=None, stands='open'):
    return {'id': f'{abs(hash((name, x, y))) % 10**12:012d}', 'geometry': b'\x01' * 21, 'bbox': {'xmin': x, 'xmax': x, 'ymin': y, 'ymax': y}, 'version': 1,
        'sources': [{'property': '', 'dataset': 'invented', 'license': 'CC0-1.0', 'confidence': sure}], 'names': {'primary': name, 'common': [('en', name)] if name else None, 'rules': None},
        'categories': {'primary': kind, 'alternate': None}, 'confidence': sure, 'websites': websites, 'socials': None, 'emails': emails, 'phones': ['+000'], 'brand': None,
        'addresses': [{'freeform': '1 Example Street', 'locality': 'Square', 'country': 'XX'}], 'operating_status': stands, 'basic_category': kind,
        'taxonomy': {'primary': kind, 'hierarchy': ['arts', kind], 'alternates': None}}

bread = lambda n, x, y: [house(f'Bakery {n}{i}', x + i / 20, y, 'bakery', emails=[f'{n}{i}@bread.example.test']) for i in range(20)]
city = bread('a', 1, 1) + [
    house(' Gallery North ', 2, 8, sure=.7, emails=['Hello@North.example.test', 'second@north.example.test'], websites=['https://north.example.test/']),
    house('Gallery South', 8, 2, sure=.95, emails=['see our site', 'south@example.test']), house('Gallery Quiet', 3, 3, sure=.9, websites=['https://quiet.example.test/']),
    house('Gallery of the Hole', 5, 5, emails=['hole@example.test']), house('Gallery Outside', 11, 5, emails=['outside@example.test']),
    house('Gallery Shut', 2, 2, emails=['shut@example.test'], stands='permanently_closed'), house('Gallery Doubt', 2, 2, sure=.3, emails=['doubt@example.test']), house(None, 2, 2, emails=['nameless@example.test']),
    house('Ink North', 1, 9, 'tattoo', emails=['ink@example.test']), house('Ink and Ring', 9, 1, 'tattoo_and_piercing', sure=.6)] + bread('b', 7, 7)
island = bread('c', 20, 20) + [house('Gallery Island', 20.5, 20.5, sure=.75, emails=['island@example.test'])] + bread('d', 20, 20.9)
far = bread('e', 100, 50) + [house('Gallery Far', 101, 50, emails=['far@example.test'])]

with pq.ParquetWriter(pathlib.Path(__file__).with_suffix('.parquet'), schema, compression='zstd') as shelf:
    for block in (city, island, far):
        shelf.write_table(pa.Table.from_pylist(block, schema=schema), row_group_size=len(block))
