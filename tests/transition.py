"""Allow only the known split during promotion. Never accept it as final."""
import io
import json
import unittest
from unittest.mock import patch
import verify_live as live

class Promotion(unittest.TestCase):
    def test_parity(self):
        old = dict(live.lock['components'],network='1c5abdb8fb8b2fc68cecc9601dfd3e86588fdf7d9451164051b9c618ac11d90a')
        peer = dict(siteRevision='f6fef368e7997c786249baa0a07a515e68639c9b',components=old)
        portal = dict(siteRevision='9005035bf268232682c472dbd323130dfdae7553',components=old)
        with patch.object(live,'fetch',lambda url:json.dumps(peer if url.startswith(live.peer) else portal)):
            with self.assertRaises(ValueError):
                live.compatible()
            if live.lock['revision']=='23db5da46ec08b3b18f916d0cfd3d853e21f2484':
                with patch.object(live,'urlopen',return_value=io.StringIO(json.dumps(live.lock))):
                    live.compatible(before=True)
                peer['siteRevision']='unreviewed'
                with self.assertRaises(ValueError):
                    live.compatible(before=True)
