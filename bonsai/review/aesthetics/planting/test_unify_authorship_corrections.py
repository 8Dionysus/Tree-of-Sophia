import copy
import importlib.util
import json
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('aesthetics_unify', HERE / 'unify.py')
unify = importlib.util.module_from_spec(spec)
spec.loader.exec_module(unify)


class AuthorshipCorrectionTest(unittest.TestCase):
    def test_correction_preserves_predecessor_and_exact_work_scope(self):
        decision = json.loads((HERE / 'inputs' / 'works.json').read_text())['authorship_corrections'][0]
        layer = {'agents': [{'id': 'claudio-rozzoni', 'keys': ['A:P027']}],
                 'works': [{'id': decision['work'], 'keys': [decision['target']], 'agents': decision['was'][:]}],
                 'readings': [{'key': 'A:E116', 'work': decision['work'], 'agents': decision['was'][:]}],
                 'corrections': []}
        unify.apply_authorship_corrections(layer, [decision])
        self.assertEqual(layer['works'][0]['agents'], decision['now'])
        self.assertEqual(layer['works'][0]['source_author_order'], decision['source_author_order'])
        self.assertEqual(layer['readings'][0]['register_authors'], decision['was'])
        self.assertEqual(layer['corrections'][0]['conflicting_source'], decision['conflicting_source'])
        before = copy.deepcopy(layer)
        unify.apply_authorship_corrections(layer, [decision])
        self.assertEqual(layer, before)
        layer['readings'].append({'key': 'A:extra', 'work': decision['work'], 'agents': decision['was'][:]})
        with self.assertRaises(ValueError):
            unify.apply_authorship_corrections(layer, [decision])


    def test_plant_uses_source_order_without_changing_the_work_id(self):
        import shutil
        import subprocess
        import tempfile
        root=HERE.parents[2];work='david-hume.a-treatise-of-human-nature'
        with tempfile.TemporaryDirectory() as tmp:
            target=Path(tmp);review=target/'bonsai/review/aesthetics';review.mkdir(parents=True)
            (target/'bonsai/lib').symlink_to(root/'bonsai/lib',target_is_directory=True)
            shutil.copytree(HERE/'layer',review/'layer')
            for name in ('inputs','readings'):(review/name).symlink_to(HERE/name,target_is_directory=True)
            (review/'formula-span.mjs').symlink_to(HERE/'formula-span.mjs'); (review/'printed-pages.mjs').symlink_to(HERE/'printed-pages.mjs');shutil.copy2(HERE/'plant.mjs',review/'plant.mjs')
            shutil.copytree(root/'bonsai/aesthetics',target/'bonsai/aesthetics');(review/'planting').mkdir();(review/'planting/packets').symlink_to(HERE/'planting/packets',target_is_directory=True)
            (target/'ToS/source-witnesses').mkdir(parents=True);(target/'ToS/source-witnesses/works').symlink_to(root/'ToS/source-witnesses/works',target_is_directory=True)
            (target/'access/web/public').mkdir(parents=True);(target/'access/web/public/public-corpus').symlink_to(root/'access/web/public/public-corpus',target_is_directory=True)
            agents_path=review/'layer/agents.json';agents=json.loads(agents_path.read_text());next(a for a in agents if a['id']=='immanuel-kant')['source_correction']={'target':'A:W032','field':'Авторы'};agents_path.write_text(json.dumps(agents,ensure_ascii=False))
            path=review/'layer/works.json';works=json.loads(path.read_text());item=next(w for w in works if w['id']==work)
            item['agents']=['david-hume','immanuel-kant'];item['source_author_order']=['immanuel-kant','david-hume'];path.write_text(json.dumps(works))
            subprocess.run(['node',str(review/'plant.mjs')],check=True,capture_output=True,text=True)
            library=json.loads((target/'bonsai/aesthetics/library.json').read_text());self.assertEqual(library['works'][work]['agents'],['immanuel-kant','david-hume'])
            self.assertEqual(library['agents']['immanuel-kant']['source_correction']['target'],'A:W032')
            field=json.loads((target/'bonsai/aesthetics/field.json').read_text());selected=[c for c in field['conceptions'] if c['work']==work];self.assertTrue(selected);self.assertTrue(all(c['agents']==['immanuel-kant','david-hume'] for c in selected))
            item['source_author_order']=['immanuel-kant','immanuel-kant'];path.write_text(json.dumps(works));result=subprocess.run(['node',str(review/'plant.mjs')],capture_output=True,text=True);self.assertNotEqual(result.returncode,0);self.assertIn('source author order',result.stderr)


if __name__ == '__main__':
    unittest.main()
