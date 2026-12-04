import {readFileSync, readdirSync} from 'node:fs';
import {readChapter} from '../../../bonsai/lib/witnesses.mjs';
import {readingPlan, sentenceText} from '../../web/src/public-research/chapter-voice.mjs';
import {audioKey} from '../../web/src/public-research/chapter-audio.mjs';

const dir = new URL('../../../bonsai/zarathustra/witnesses/', import.meta.url);
const entries = new Map();
for (const file of readdirSync(dir).filter(name => /^(I|II|III|IV)\.\d+\.json$/.test(name)).sort()) {
  const chapter = readChapter(JSON.parse(readFileSync(new URL(file, dir), 'utf8')));
  const languages = new Set(chapter.rows.flatMap(row => Object.keys(row.sentences ?? {})));
  for (const target of [null, ...languages]) {
    for (const sentence of readingPlan(chapter, {target})) {
      const text = sentenceText(chapter, sentence);
      if (!text) continue;
      const key = audioKey(text), prior = entries.get(key);
      if (prior && prior !== text) throw new Error(`Chapter audio key collision: ${key}`);
      entries.set(key, text);
    }
  }
}
if (!entries.size) throw new Error('No German reading material found.');
process.stdout.write(JSON.stringify(Object.fromEntries(entries)));
