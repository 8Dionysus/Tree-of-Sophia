import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('aesthetics_unify', Path(__file__).parent.parent / 'unify.py')
unify = importlib.util.module_from_spec(spec)
spec.loader.exec_module(unify)

class WorkDateCorrectionTest(unittest.TestCase):
    def test_unique_sourced_correction_retains_predecessor_and_is_idempotent(self):
        decision = {'target':'B:A-W012','work':'work','was':'2012','now':'2006','verified_at':['https://example.org/article.pdf'],'source_sha256':'a'*64,'statement':'The article and book are separate publications.','by':'reader'}
        works = [{'id':'work','keys':['B:A-W012'],'dates':['2012'],'year':2012}]
        corrections = []
        unify.apply_work_date_corrections(works, corrections, [decision])
        unify.apply_work_date_corrections(works, corrections, [decision])
        self.assertEqual(works[0]['year'], 2006)
        self.assertEqual(works[0]['register_dates'], [{'key':'B:A-W012','date':'2012'}])
        with self.assertRaises(ValueError):
            unify.apply_work_date_corrections(works, corrections, [])
        with self.assertRaises(ValueError):
            unify.apply_work_date_corrections([{'id':'work','keys':['B:A-W012'],'dates':['2012','2013'],'year':2012}], [], [decision])
        works[0]['year'] = 2012
        with self.assertRaises(ValueError):
            unify.apply_work_date_corrections(works, corrections, [decision])

if __name__ == '__main__':
    unittest.main()
