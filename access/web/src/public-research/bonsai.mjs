// The stands read their bonsai through this one door.
//
// A bonsai (`bonsai/<stand>/` at the repository root) is a stand's own
// mini-Tree: its manifest and modules. The stand presents them and never
// writes them; what it shows on a lens comes from here, with the sources and
// footing each module keeps.

import aestheticsManifest from '../../../../bonsai/aesthetics/bonsai.json' with {type:'json'};
import antiquityManifest from '../../../../bonsai/antiquity/bonsai.json' with {type:'json'};
import populationManifest from '../../../../bonsai/population/bonsai.json' with {type:'json'};
import zarathustraManifest from '../../../../bonsai/zarathustra/bonsai.json' with {type:'json'};
import {readMedia} from '../../../../bonsai/lib/media.mjs';

// A stand loads its own bonsai when it opens, and nothing of another's: the
// manifests are small and always here, the modules come with their stand.
// Vite transforms dynamic JSON imports into JavaScript modules in development.
// A failed import can stay in the document's module map. Use a distinct request
// for its one retry: a fragment alone can reuse the same bad HTTP response.
function dataEvent(stage, source, error){
  if(typeof document!=='undefined'&&document.body?.dataset.publicEntry==='enabled')
    document.dispatchEvent(new CustomEvent('tos-entry-data',{detail:{stage,source,error}}));
}
function readData(load){
  return load().catch(async error=>{
    if(!(error instanceof TypeError))throw error;
    const source=/dynamically imported module:\s*(https?:\/\/\S+)$/i.exec(error.message)?.[1];
    const url=source?new URL(source):null;
    if(url){
      const bundled=/^\/__research\/assets\/[\w-]+\.js$/.test(url.pathname)&&!url.search;
      const local=import.meta.env.DEV&&url.pathname.startsWith('/__research/');
      if(url.origin!==location.origin||url.username||url.password||(!bundled&&!local))throw error;
      url.searchParams.set('tos-retry','1');
    }
    dataEvent('data-retry',source,error);
    try{
      // Browsers that omit the URL can still rerun the original loader.
      const result=await (url?import(/* @vite-ignore */ url.href):load());
      dataEvent('data-recovered',url?.href);
      return result;
    }catch(failure){
      dataEvent('data-failed',url?.href,failure);
      throw failure;
    }
  }).then(module=>module.default);
}
const optionalData=load=>load?readData(load):Promise.resolve(null);

// The Antiquity collection also serves the shared library of another stand, which needs nothing else of Antiquity's.
let collectionLoad=null;
/** The Antiquity collection alone, loaded once. */
export function loadAntiquityCollection(){
  collectionLoad??=readData(()=>import('../../../../bonsai/antiquity/collection.json')).catch(error=>{collectionLoad=null;throw error;});
  return collectionLoad;
}
// How the translations render the terms (bonsai/<stand>/renderings.json) lives in R2 with the word layer; absent, the stand shows no renderings.
const RENDERINGS=import.meta.glob('../../../../bonsai/*/renderings.json');
const renderingsOf=profile=>optionalData(RENDERINGS[`../../../../bonsai/${profile}/renderings.json`]);
const LOADERS=Object.freeze({
  aesthetics:()=>Promise.all([
    readData(()=>import('../../../../bonsai/aesthetics/field.json')),
    readData(()=>import('../../../../bonsai/aesthetics/library.json')),
    readData(()=>import('../../../../bonsai/aesthetics/chronology.json')),
    readData(()=>import('../../../../bonsai/aesthetics/identities.json')),
    readData(()=>import('virtual:tos-aesthetics-place-labels')),
  ]).then(([field,library,chronology,identities,placeLabels])=>({field,library,chronology,identities,placeLabels})),
  antiquity:()=>Promise.all([
    loadAntiquityCollection(),
    readData(()=>import('../../../../bonsai/antiquity/first-branches.json')),
    readData(()=>import('../../../../bonsai/antiquity/chronology.json')),
    readData(()=>import('../../../../bonsai/antiquity/places.json')),
    readData(()=>import('../../../../bonsai/antiquity/identities.json')),
    readData(()=>import('../../../../bonsai/shared/coastlines.json')),
  ]).then(([collection,firstBranches,chronology,places,identities,basemap])=>({collection,firstBranches,chronology,places,identities,basemap})),
  zarathustra:()=>Promise.all([
    readData(()=>import('../../../../bonsai/zarathustra/chronology.json')),
    readData(()=>import('../../../../bonsai/zarathustra/places.json')),
    readData(()=>import('../../../../bonsai/zarathustra/identities.json')),
    readData(()=>import('../../../../bonsai/shared/coastlines.json')),
    readData(()=>import('./bonsai/zarathustra/core.mjs')),
    // These readings already live in the shared reader. Keep the data chunk independent of the app.
    readData(()=>import('../../../../bonsai/zarathustra/core/semantic-uses.json',{with:{type:'json'}})),
    // Proposed readings have no part in the historical core's revision.
    readData(()=>import('../../../../bonsai/zarathustra/route-crossings.json')),
    renderingsOf('zarathustra'),
  ]).then(([chronology,places,identities,basemap,core,semanticUses,crossings,renderings])=>({chronology,places,identities,basemap,core:{...core,semanticUses},crossings,renderings})),
  // The Population stand reads its members and their lives; the graft map stays with the export.
  population:()=>Promise.all([
    readData(()=>import('../../../../bonsai/population/population.json')),
    readData(()=>import('../../../../bonsai/population/chronology.json')),
  ]).then(([population,chronology])=>({population,chronology})),
});
const BONSAI={
  aesthetics:Object.freeze({manifest:aestheticsManifest}),
  antiquity:Object.freeze({manifest:antiquityManifest}),
  population:Object.freeze({manifest:populationManifest}),
  zarathustra:Object.freeze({manifest:zarathustraManifest}),
};
const loading=new Map();
// A stand's philological core (bonsai/<stand>/terms.json) comes with it where the stand keeps one.
const TERMS=import.meta.glob('../../../../bonsai/*/terms.json');
const termsOf=profile=>optionalData(TERMS[`../../../../bonsai/${profile}/terms.json`]);

/** Load a stand's bonsai modules once; later calls share the same load. */
export function loadBonsai(profile){
  if(!LOADERS[profile])return Promise.resolve(null);
  if(!loading.has(profile))loading.set(profile,Promise.all([LOADERS[profile](),termsOf(profile)]).then(([modules,terms])=>(BONSAI[profile]=Object.freeze({...BONSAI[profile],...modules,terms}))).catch(error=>{loading.delete(profile);throw error;}));
  return loading.get(profile);
}

// The images on a stand's cards (bonsai/<stand>/media.json) come when a card first asks for them: the space never waits for media.
// The Tree's names of their works in the reader's language (media-names.json) come with them.
const MEDIA=import.meta.glob('../../../../bonsai/*/media.json',{import:'default'});
const MEDIA_NAMES=import.meta.glob('../../../../bonsai/*/media-names.json',{import:'default'});
const mediaLoads=new Map();
/** A stand's media module, read with `readMedia` and its names, loaded once; null where the stand keeps none. */
export function loadMedia(profile){
  const load=MEDIA[`../../../../bonsai/${profile}/media.json`],names=MEDIA_NAMES[`../../../../bonsai/${profile}/media-names.json`];
  if(!load)return Promise.resolve(null);
  if(!mediaLoads.has(profile))mediaLoads.set(profile,Promise.all([load(),names?.()??null]).then(([module,named])=>readMedia(module,named)).catch(error=>{mediaLoads.delete(profile);throw error;}));
  return mediaLoads.get(profile);
}

/** The bonsai a stand grows from, or null: its manifest always, its modules once `loadBonsai` has brought them. */
export const bonsaiFor=profile=>BONSAI[profile]??null;

/**
 * What depth means on the lenses that group: the steps it orders stars by, deep to near, with their names,
 * and the pose the space rests in so that its depth shows; null where the bonsai declares none.
 */
export function depthOf(profile){
  const declared=BONSAI[profile]?.manifest?.depth;
  return Array.isArray(declared?.steps)&&declared.steps.length?declared:null;
}

/** How a lens's positions read: a measure (with what it measures) or a grouping (with what it groups by). */
export function lensPositions(profile,lensId){
  const declared=BONSAI[profile]?.manifest?.lenses?.[lensId];
  return declared??{positions:'group'};
}

// Population is a register of names. Its space uses Antiquity's public reading profile.
export const corpusProfile=profile=>profile==='population'?'antiquity':profile;
