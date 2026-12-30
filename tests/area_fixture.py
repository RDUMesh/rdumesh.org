"""Exercise the built portal against a temporary seat change in isolated CI."""
from pathlib import Path
import json
import subprocess
import tempfile

source = Path('catalog/service-area.json')
before = source.read_bytes()
area = json.loads(before)
area['seats']['Chatham'] = 'FixtureTown'
try:
    source.write_text(json.dumps(area))
    with tempfile.TemporaryDirectory(dir='.') as out:
        subprocess.run(['npm','run','build','--','--outDir',out],check=True)
        for page in ('index.html','about-rdumesh/index.html'):
            assert 'FixtureTown' in (Path(out)/page).read_text()
finally:
    source.write_bytes(before)
