import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('aesthetics_unify', Path(__file__).parent.parent / 'unify.py')
unify = importlib.util.module_from_spec(spec)
spec.loader.exec_module(unify)

class RecordCorrectionTest(unittest.TestCase):
    def test_source_predecessors_are_preserved_and_projection_is_checked(self):
        base = {'verified_at':['https://example.org/record'],'source_sha256':'a'*64,'statement':'The exact journal record lists one page and the named author.','by':'reader'}
        decisions = [{**base,'type':'agent-name-ru','target':'B:A1','was':'Джон','now':'Джонатан'},
                     {**base,'type':'work-note','target':'B:W1','was':'pp. 1–3','now':'p. 1'},
                     {**base,'type':'source-read','target':'B:S1','was':'pp. 1–3','now':'p. 1'},
                     {**base,'type':'reading-locus','target':'B:I1','was':'pp. 1–3','now':'p. 1'}]
        layer = {'agents':[{'keys':['B:A1'],'name':{'ru':'Джон'}}], 'works':[{'keys':['B:W1'],'notes':['pp. 1–3']}], 'sources':[{'key':'B:S1','read':'pp. 1–3'}], 'readings':[{'key':'B:I1','locus':'pp. 1–3'}], 'corrections':[]}
        unify.apply_record_corrections(layer,decisions)
        unify.apply_record_corrections(layer,decisions)
        self.assertEqual(layer['agents'][0]['name']['ru'],'Джонатан')
        self.assertEqual(layer['readings'][0]['locus'],'p. 1')
        self.assertEqual(layer['sources'][0]['register_predecessors'][0]['value'],'pp. 1–3')
        with self.assertRaises(ValueError):
            unify.apply_record_corrections(layer,decisions[:-1])
        layer['works'][0]['notes']=['incorrect']
        with self.assertRaises(ValueError):
            unify.apply_record_corrections(layer,decisions)

    def test_reading_claim_and_limits_keep_originals_and_detect_drift(self):
        base = {'verified_at':['https://example.org/paper'],'source_sha256':'b'*64,'statement':'The source describes reported scores and a different comparator.','by':'reader'}
        decisions = [{**base,'type':'reading-thesis-ru','target':'B:I1','was':'unqualified claim','now':'reported scores'},
                     {**base,'type':'reading-distinction-ru','target':'B:I1','was':'old limit','now':'additional limit'}]
        layer = {'agents':[],'works':[],'sources':[],'readings':[{'key':'B:I1','thesis':{'ru':'unqualified claim'},'distinction':{'ru':'old limit'}}],'corrections':[]}
        unify.apply_record_corrections(layer,decisions);unify.apply_record_corrections(layer,decisions)
        self.assertEqual(layer['readings'][0]['thesis']['ru'],'reported scores')
        self.assertEqual([p['value'] for p in layer['readings'][0]['register_predecessors']],['unqualified claim','old limit'])
        layer['readings'][0]['distinction']['ru']='changed'
        with self.assertRaises(ValueError):unify.apply_record_corrections(layer,decisions)

    def test_argument_correction_preserves_predecessor(self):
        decision={'type':'reading-argument-ru','target':'C:I1','was':'old argument','now':'two different dangers','verified_at':['https://example.org/page'],'source_sha256':'c'*64,'statement':'The printed page distinguishes the two cases.','by':'reader'}
        layer={'agents':[],'works':[],'sources':[],'readings':[{'key':'C:I1','argument':{'ru':'old argument'}}],'corrections':[]}
        unify.apply_record_corrections(layer,[decision]);unify.apply_record_corrections(layer,[decision])
        self.assertEqual(layer['readings'][0]['argument']['ru'],'two different dangers')
        self.assertEqual(layer['readings'][0]['register_predecessors'][0]['value'],'old argument')
        layer['readings'][0]['argument']['ru']='changed'
        with self.assertRaises(ValueError):unify.apply_record_corrections(layer,[decision])

if __name__ == '__main__':
    unittest.main()
