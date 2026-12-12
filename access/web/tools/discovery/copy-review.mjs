// Emit review inputs to stdout. Never change a licence, release a copy, or
// write back to the authored list when a witness or its attribution changes.
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {readCorpus,json,editionPath,digest,checked} from './corpus.mjs';
import {copyScope,copyStatus,sourceLink,teiSource,libraryViewer} from './downloads.mjs';

const repo=fileURLToPath(new URL('../../../../',import.meta.url));
const corpus=readCorpus(repo);
const choices=json(join(repo,'access/public-corpus/reading-copies.v1.json')).editions;
// The optional audit checks the pinned XML and header, never a moving branch.
// A byte match is evidence of identity only. An editor decides whether to offer a file.
const args=process.argv.slice(2),audit=args[0]==='--verify-tei',budget=Number(args[1]);
checked(!args.length||(audit&&args.length===2&&Number.isSafeInteger(budget)&&budget>0),
  'usage: discovery:copies [--verify-tei MAX_TOTAL_BYTES]');
const verified=new Map();
let used=0;
async function inspect(file){
  if(verified.has(file))return verified.get(file);
  checked(file.startsWith('https://raw.githubusercontent.com/'),'unexpected TEI host');
  const response=await fetch(file,{redirect:'error',signal:AbortSignal.timeout(30000)});
  checked(response.status===200,'cannot check '+file+' ('+response.status+')');
  const parts=[];
  for await(const part of response.body){
    used+=part.length;
    checked(used<=budget,'TEI verification byte budget exceeded');
    parts.push(part);
  }
  const bytes=Buffer.concat(parts);
  const header=bytes.toString('utf8').match(/<teiHeader\b[\s\S]*?<\/teiHeader\s*>/i)?.[0];
  checked(header,'missing TEI header '+file);
  const description=header.match(/<sourceDesc\b[\s\S]*?<\/sourceDesc\s*>/i)?.[0]??'';
  const targets=[...description.matchAll(/\btarget\s*=\s*["']([^"']+)["']/g)];
  const viewers=[...new Set(targets.map(m=>libraryViewer(m[1].replaceAll('&amp;','&'))?.url).filter(Boolean))];
  const row={sha256:digest(bytes),headerSha256:digest(header),bytes:bytes.length,viewers};
  verified.set(file,row);
  return row;
}
const editions=[];
for(const e of corpus.editions.values()){
  const {document,version:v,selected:s,rights:r}=e,choice=choices[v.id];
  const scope=copyScope(e),mode=copyStatus(e,choice);
  const tei=teiSource(v.sourceUrl);
  const observed=audit&&tei?await inspect(tei.file):undefined;
  const consistent=!observed||(observed.sha256===e.upstreamDigest&&observed.headerSha256===choice?.teiHeaderSha256);
  const missing=observed&&choice?.teiViewers?.some(url=>!observed.viewers.includes(url));
  if(!consistent||missing)process.exitCode=1;
  const reason=!consistent?'check-upstream-digests':missing?'check-source-links':!choice?'new-edition':scope!==choice.scope?'changed-inputs':
    choice.mode==='review-tei'?'check-tei-licence':mode==='needs-review'?'check-redistribution':
    choice.delivery==='reviewed-countries'?'check-additional-territories':null;
  editions.push({
    workId:document.id,versionId:v.id,revision:v.revision,scope,mode,delivery:choice?.delivery,
    action:reason,teiBasis:choice?.teiBasis,teiNotice:choice?.teiNotice,teiCredit:choice?.teiCredit,
    scans:choice?.scans,teiViewers:choice?.teiViewers,teiCatalogue:choice?.teiCatalogue,
    path:editionPath(v),source:sourceLink(v.sourceUrl),tei:tei?{...tei,expected:e.upstreamDigest,header:choice?.teiHeaderSha256,observed}:undefined,
    credit:v.attribution,coverage:s.coverageStatus,extent:s.coverageLimit,quality:s.proofreadingStatus,
    packet:{path:s.packetRef,sha256:s.packetSha256},
    rights:{id:r.rights_id,path:s.rightsRef,sha256:s.rightsSha256,review:r.review_status,
      territories:r.jurisdictions_reviewed,restrictions:r.restrictions,licence:r.license_uri},
  });
}
console.log(JSON.stringify({schema:'tos.reading-copy-review.v1',snapshotRevision:corpus.revision,
  checkedXml:audit?{files:verified.size,bytes:used}:undefined,editions,absent:Object.keys(choices).filter(id=>!corpus.editions.has(id))},null,2));
