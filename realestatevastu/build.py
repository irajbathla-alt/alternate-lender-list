"""Reassemble the master database and rebuild the browser research data."""
from pathlib import Path
import csv
import hashlib
import json
import sys

root = Path(__file__).resolve().parent
research = root / 'research'
parts = sorted((research / 'master-register').glob('part-*.jsonl'))
assert len(parts) == 15, 'Missing master register parts'
master = b''.join(p.read_bytes() for p in parts)
assert hashlib.sha256(master).hexdigest() == 'e2a134e9bcc7b630bfd0a3199a5bdd79cf29798a2c1df008c21c243e8094c46e'
records = [json.loads(line) for line in master.splitlines()]
assert len(records) == len({(r['reference'],r['pdf_page']) for r in records}) == 2233
(research / 'page_register_v1.1.jsonl').write_bytes(master)
sys.path.insert(0, str(research))
from spatial_engine_v0_8 import cell
with (research / 'REF001_complete_page_register_v1.1.csv').open(encoding='utf-8-sig', newline='') as f:
    rows = list(csv.DictReader(f))
assert len(rows) == 827
payload = {'pages': rows, 'cells': [cell(r,c) for r in range(1,10) for c in range(1,10)]}
data = 'window.VASTU_DATA = ' + json.dumps(payload, ensure_ascii=False).replace('</','<\\/') + ';\n'
(root / 'site' / 'data.js').write_text(data, encoding='utf-8')
html = (root / 'site' / 'index.html').read_text(encoding='utf-8')
assert '<script src="data.js"></script>' in html
(root / 'index.html').write_text(html.replace('<script src="data.js"></script>', '<script>' + data + '</script>'), encoding='utf-8')
print('2,233 master records verified; website rebuilt.')
