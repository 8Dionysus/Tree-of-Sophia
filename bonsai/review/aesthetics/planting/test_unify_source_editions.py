import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('aesthetics_unify', Path(__file__).parent.parent / 'unify.py')
unify = importlib.util.module_from_spec(spec)
spec.loader.exec_module(unify)

class SourceEditionCorrectionTest(unittest.TestCase):
    def test_preserves_manuscript_pages_and_rejects_incomplete_projection(self):
        decision = {'target':'B:S1','was':'old','now':'corrected','readings':['B:I1'], 'verified_at':['https://example.org/article'], 'source_sha256':'a'*64,'statement':'A manuscript is separate from its journal edition.','by':'reader'}
        sources = [{'key':'B:S1','title':'old'}]
        readings = [{'key':'B:I1','sources':['B:S1'],'place_check':{'edition':'old','pdf_page':'5'}}]
        corrections = []
        unify.apply_source_edition_corrections(sources,readings,corrections,[decision])
        unify.apply_source_edition_corrections(sources,readings,corrections,[decision])
        self.assertEqual(readings[0]['place_check']['pdf_page'],'5')
        self.assertEqual(readings[0]['place_check']['register_edition'],'old')
        with self.assertRaises(ValueError):
            unify.apply_source_edition_corrections(sources,readings,corrections,[])
        readings.append({'key':'B:I2','sources':['B:S1'],'place_check':{'edition':'old','pdf_page':'16'}})
        with self.assertRaises(ValueError):
            unify.apply_source_edition_corrections(sources,readings,corrections,[decision])

if __name__ == '__main__':
    unittest.main()
