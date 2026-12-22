// The stand's early Zarathustra locators use UTF-16. Native offsets count Unicode code points.
export function sourceOffset(text,offset,legacyOffsets=false){
  if(!Number.isSafeInteger(offset)||offset<0||offset>(legacyOffsets?text.length:Array.from(text).length))throw new TypeError('Citation offset is outside its source unit.');
  if(!legacyOffsets)return offset;
  if(offset>0&&offset<text.length&&/[\uD800-\uDBFF]/u.test(text[offset-1])&&/[\uDC00-\uDFFF]/u.test(text[offset]))throw new TypeError('Citation offset splits a Unicode character.');
  return Array.from(text.slice(0,offset)).length;
}
