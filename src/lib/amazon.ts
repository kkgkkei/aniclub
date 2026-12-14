export function withAmazonTag(url: string, tag: string) {
  const clean = tag.trim();
  if (!clean || !/^[A-Za-z0-9_-]{1,40}$/.test(clean)) return url;
  try {
    const parsed = new URL(url);
    if (!/(^|\.)amazon\./i.test(parsed.hostname)) return url;
    parsed.searchParams.set("tag", clean);
    return parsed.toString();
  } catch {
    return url;
  }
}
