// The graph consumes these records together. Load them as one lazy module
// for Zarathustra, separate from the optional occurrences and past revisions.
import manifest from '../../../../../../bonsai/zarathustra/core/core.json' with {type:'json'};
import concepts from '../../../../../../bonsai/zarathustra/core/concepts.json' with {type:'json'};
import figures from '../../../../../../bonsai/zarathustra/core/figures.json' with {type:'json'};
import links from '../../../../../../bonsai/zarathustra/core/links.json' with {type:'json'};
import chains from '../../../../../../bonsai/zarathustra/core/chains.json' with {type:'json'};
import crossings from '../../../../../../bonsai/zarathustra/route-crossings.json' with {type:'json'};
import proposed from '../../../../../../bonsai/zarathustra/core/proposed.json' with {type:'json'};
import voices from '../../../../../../bonsai/zarathustra/core/voices.json' with {type:'json'};
import placeRelations from '../../../../../../bonsai/zarathustra/core/place-relations.json' with {type:'json'};

export default {manifest,concepts,figures,links,chains,proposed,voices,placeRelations,crossings:crossings.items};
