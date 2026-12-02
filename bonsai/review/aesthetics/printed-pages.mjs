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
