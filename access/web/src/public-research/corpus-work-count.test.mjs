import {it,expect} from 'vitest';
import manifest from '../../public/public-corpus/manifest.json' with {type:'json'};
import aestheticsIdentities from '../../../../bonsai/aesthetics/identities.json' with {type:'json'};
import {publicCorpusWorkCount} from './corpus-work-count.mjs';

it('counts only the works in the published Aesthetics profile',()=>{
  const catalogue=new Set(Object.values(aestheticsIdentities.works).map(work=>work.tree));
  const selected=manifest.profiles.aesthetics.documentIds;
  expect(selected.length).toBeGreaterThan(0);
  expect(selected.every(id=>catalogue.has(id))).toBe(true);
  expect(publicCorpusWorkCount('aesthetics',manifest)).toBe(selected.length);
  expect(publicCorpusWorkCount('aesthetics',{profiles:{antiquity:manifest.profiles.antiquity}})).toBeNull();
});

it('leaves full-profile reader counts unchanged',()=>{
  expect(publicCorpusWorkCount('antiquity',manifest)).toBe(51);
});

it('counts no works for the Population, which reads through Antiquity but holds people',()=>{
  expect(publicCorpusWorkCount('population',manifest)).toBeNull();
});
