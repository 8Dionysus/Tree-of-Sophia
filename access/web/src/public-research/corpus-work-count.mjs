/** A stand counts the works of its own published profile, even when it can open a borrowed reader. */
export function publicCorpusWorkCount(profile, manifest) {
  const ids = manifest?.profiles?.[profile]?.documentIds;
  return Array.isArray(ids) ? ids.length : null;
}
