"""Check the deployed manifest and bytes after promotion. Retry during VPS polling."""
from check_discovery import verify as verify_discovery
import hashlib
import json
import os
import time
from urllib.request import urlopen
from pathlib import Path

origin = 'https://flasher.rdumesh.org/' if Path('site/boards.json').exists() else 'https://rdumesh.org/'
peer = 'https://rdumesh.org/' if 'flasher.' in origin else 'https://flasher.rdumesh.org/'
lock = json.loads(Path('catalog/lock.json').read_text())


def fetch(url):
    with urlopen(url,timeout=15) as response:
        if response.url != url or response.headers.get_content_type() != 'application/json':
            raise ValueError(url)
        return response.read()


def verify():
    manifest=json.loads(fetch(origin+'data/v1/manifest.json'))
    if manifest['siteRevision']!=os.environ['GITHUB_SHA']:
        raise ValueError('Waiting for deployed commit')
    if any(manifest[key]!=value for key,value in lock.items()):
        raise ValueError('Catalog lock mismatch')
    for name,item in manifest['files'].items():
        url=origin+'data/v1/'+name+'.json'
        if item['url']!=url or hashlib.sha256(fetch(url)).hexdigest()!=item['sha256']:
            raise ValueError('Asset mismatch '+name)
    verify_discovery(origin,manifest,origin)
    print(origin,manifest['siteRevision'],manifest['revision'],len(manifest['files']))


def compatible(before=False):
    other=json.loads(fetch(peer+'data/v1/manifest.json'))
    for key in ['network','starters']:
        if other['components'][key]!=lock['components'][key]:
            # First side of the coordinated 23db5da rollout only. Both sites
            # must still be at the reviewed predecessor, and flasher main
            # must already carry the new pin. Production parity stays strict.
            if (before and key=='network' and
                    lock['revision']=='23db5da46ec08b3b18f916d0cfd3d853e21f2484' and
                    other['siteRevision']=='f6fef368e7997c786249baa0a07a515e68639c9b' and
                    other['components'][key]=='1c5abdb8fb8b2fc68cecc9601dfd3e86588fdf7d9451164051b9c618ac11d90a'):
                live=json.loads(fetch(origin+'data/v1/manifest.json'))
                with urlopen('https://raw.githubusercontent.com/RDUMesh/flasher/main/catalog/lock.json',timeout=15) as response:
                    next_pin=json.load(response)
                if (live['siteRevision']=='9005035bf268232682c472dbd323130dfdae7553' and
                        live['components'][key]==other['components'][key] and
                        next_pin['revision']==lock['revision'] and
                        next_pin['components'][key]==lock['components'][key]):
                    continue
            raise ValueError('Conflicting active settings. Review both pins before promotion: '+key)


if __name__=='__main__':
    import sys
    if '--before' in sys.argv:
        compatible(before=True)
    else:
        for attempt in range(25):
            try:
                verify()
                compatible()
                break
            except (OSError, ValueError, KeyError, AssertionError) as error:
                if attempt==24:
                    raise
                print(error,flush=True)
                time.sleep(30)
