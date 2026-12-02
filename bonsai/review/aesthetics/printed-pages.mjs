// A range already names each printed page inside it. Keep the original labels;
// source-page evidence and links are stored separately and are never removed.
export function distinctPrintedPages(primary, extras){
  const labels=[primary];
  const range=/^pp?\.?\s*(\d+)\s*[–-]\s*(\d+)$/iu.exec(primary.trim());
  for(const page of extras){
    if(typeof page!=='string'||!page.trim()||labels.includes(page))continue;
    const single=/^p\.?\s*(\d+)$/iu.exec(page.trim());
    if(range&&single&&+range[1]<=+single[1]&&+single[1]<=+range[2])continue;
    labels.push(page);
  }
  return labels;
}

// Suppress only page labels already present as an explicit terminal edition
// range. The full edition and independent page evidence remain unchanged.
export function pagesNotInEdition(edition, labels){
  const match=/(?:^|[\s,;])p{1,2}\.?\s*(\d+)(?:\s*[–-]\s*(\d+))?\.?\s*$/iu.exec(edition);
  if(!match)return labels;
  const lo=Number(match[1]),hi=Number(match[2]??match[1]);
  if(!Number.isSafeInteger(lo)||!Number.isSafeInteger(hi)||lo>hi)return labels;
  return labels.filter(label=>{
    const page=/^p{1,2}\.?\s*(\d+)(?:\s*[–-]\s*(\d+))?\.?$/iu.exec(label.trim());
    if(!page)return true;
    const first=Number(page[1]),last=Number(page[2]??page[1]);
    return !Number.isSafeInteger(first)||!Number.isSafeInteger(last)||first>last||first<lo||last>hi;
  });
}
