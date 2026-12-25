// The lexical criterion of the Knower's seed: which words of the text count as the thought's words.
//
// The seed is a reading list, not the core: it decides which places a reader is shown first, and which
// stay unseen until a reader finds them another way. A criterion too narrow loses the places where the
// thought is carried by a neighbouring word; one too wide buries the knower under every use of "to
// know". The classes keep apart what a card shows apart: the knower as a figure, knowledge as what the
// knower seeks or has, and knowing as an act.
//
// `knowerForm(word)` receives one word exactly as a witness writes it: old spelling kept ("Erkenntniss",
// "erkannt"), capitalisation kept, a hyphenated compound whole ("Rein-Erkennenden"). It returns a key of
// FORM_CLASSES, or null for a word the seed does not gather.
//
// The criterion is the stem erkenn-/erkann- and what follows it, never the capital letter: a capital marks
// a noun or the start of a sentence, and the forms below keep their class either way ("Erkennen" is the
// act whether it is "das Erkennen" or a verb opening a sentence).
//
//   figure     the participle used of a person, inflected (Erkennende, Erkennenden, der erkennende
//              Mensch), alone or compounded (Rein-Erkennenden), and the agent noun Erkenner
//   knowledge  Erkenntniss in every spelling and inflection, and its compounds (Selbsterkenntniss,
//              Erkenntniss-Trieb)
//   act        the verb erkennen in its own forms, opening its word (erkenne, erkannt, Erkennen, des
//              Erkennens) or a hyphenated compound (Erkennen-Wollen), and the bare participle used as an
//              adverb (erkennend)
//
// Not gathered: other verbs that only contain the stem (verkennen, anerkennen, aberkennen, zuerkennen,
// wiedererkennen); erkannt negated (unerkannt), which names what stays unknown and not the one who knows;
// and the stem's other words (erkenntlich "grateful", erkennbar, Erkennung).

export const FORM_CLASSES=Object.freeze({
  figure:{ru:'познающий как фигура',en:'the knower as a figure'},
  knowledge:{ru:'познание',en:'knowledge'},
  act:{ru:'познавать',en:'knowing as an act'},
});

const STEM=/^(.*?)(erkenn|erkann)(.*)$/i;
// What stands before the stem in its own part of the word when that makes it another verb: ver-kennen
// (whose "erkenn" is an accident of spelling), an-, ab-, zu-, wieder-erkennen.
const OTHER_VERB=/(?:v|an|ab|zu|wieder)$/;

/** The class of form a word belongs to, or null. */
export function knowerForm(word){
  const match=STEM.exec(word.replace(/ſ/g,'s'));
  if(!match)return null;
  const prefix=match[1].split('-').at(-1).toLowerCase(),stem=match[2].toLowerCase(),rest=match[3].toLowerCase().split('-')[0];
  if(OTHER_VERB.test(prefix))return null;
  if(stem==='erkenn'){
    if(rest.startsWith('tni'))return 'knowledge';
    if(/^ende[mnrs]?$/.test(rest)||/^er[ns]?$/.test(rest))return 'figure';
    if(!prefix&&/^(?:|e|en|end|ens|est|et|st|t)$/.test(rest))return 'act';
    return null;
  }
  return !prefix&&/^t(?:|e|em|en|er|es|est|et)$/.test(rest)?'act':null;
}
