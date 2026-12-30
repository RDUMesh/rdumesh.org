"""Verify a pinned, offline snapshot or prepare a reviewed update."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

SOURCE = 'https://github.com/RDUMesh/network-data'
DEST = Path('catalog')
FLASHER = Path('site/boards.json').exists()


def encode(value):
    return (json.dumps(value, indent=2, sort_keys=True, ensure_ascii=False)+'\n').encode()


def digest(value):
    return hashlib.sha256(encode(value)).hexdigest()


def project(bundle, flasher):
    if bundle['schemaMajor'] != 1 or bundle['source'] != SOURCE or not re.fullmatch('[0-9a-f]{40}',bundle['revision']):
        raise ValueError('Unknown catalog version or origin')
    data = bundle['data'].copy()
    if {k:digest(v) for k,v in data.items()} != bundle['components']:
        raise ValueError('Corrupt release')
    starters = [c['name'] for c in data['channels'] if c['starter']]
    data['starters'] = starters
    if flasher:
        del data['channels']
    lock = dict(schemaMajor=1, source=SOURCE, revision=bundle['revision'],
                components={k:digest(v) for k,v in data.items()})
    return {'lock':lock, **data}


def download(version):
    url = SOURCE + '/releases/' + version + '/catalog-v1.json'
    return json.loads(subprocess.check_output(['curl','-fsSL','--retry','3','--max-time','60',url]))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--update',action='store_true')
    parser.add_argument('--verify-source',action='store_true')
    args = parser.parse_args()
    if args.update:
        snapshot = project(download('latest/download'), FLASHER)
        DEST.mkdir(exist_ok=True)
        old = DEST/'lock.json'
        if old.exists() and json.loads(old.read_text())['components'] == snapshot['lock']['components']:
            print('No applicable changes')
            return
        for key,value in snapshot.items():
            (DEST/f'{key}.json').write_bytes(encode(value))
    files = {p.stem:json.loads(p.read_text()) for p in DEST.glob('*.json')}
    lock = files.pop('lock')
    rev = lock['revision']
    if lock['schemaMajor'] != 1 or lock['source'] != SOURCE or not re.fullmatch('[0-9a-f]{40}',rev):
        raise ValueError('Invalid lock')
    if lock['components'] != {k:digest(v) for k,v in files.items()}:
        raise ValueError('Edited snapshot')
    if args.verify_source:
        expected = project(download('download/v1-'+rev),FLASHER)
        if expected != dict(lock=lock, **files):
            raise ValueError('Snapshot differs from release')
    print(rev)


if __name__ == '__main__':
    main()
