"""Offline release-selection tests. No network or device permissions."""
import copy
import json
from pathlib import Path
import unittest
from sync_catalog import digest, project, SOURCE


class PinTest(unittest.TestCase):
    def setUp(self):
        self.data = {key:json.loads(Path(f'catalog/{key}.json').read_text())
                     for key in ('network','service-area','resources')}
        self.data['channels'] = [{'name':'Public','starter':True},{'name':'#help','starter':False}]

    def bundle(self):
        return dict(schemaMajor=1, revision='a'*40, source=SOURCE, data=copy.deepcopy(self.data),
                    components={key:digest(value) for key,value in self.data.items()})

    def test_selection(self):
        initial=self.bundle()
        self.data['channels'][1]['note']='Updated channel notes'
        changed=self.bundle()
        self.assertEqual(project(initial,True),project(changed,True))
        self.assertNotEqual(project(initial,False),project(changed,False))
        self.data['channels'][1]['starter']=True
        self.assertNotEqual(project(initial,True),project(self.bundle(),True))

    def test_tampering(self):
        changed=self.bundle()
        changed['data']['network']['radio']['bandwidthHz']=123
        for invalid in [changed,dict(self.bundle(),schemaMajor=2),dict(self.bundle(),revision='main')]:
            with self.assertRaises(ValueError):
                project(invalid,False)
