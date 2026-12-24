// Pure helpers for scripts/new.mjs: no network and no file access, so scripts/lib.test.mjs can test them.

// NFKD splits "é" into "e" and a combining mark; the mark is dropped so the word stays whole.
// Returns '' when the text has no Latin letters or digits: callers must handle that.
export const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '');

const unescapeXml = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
export const clean = (s) => unescapeXml(s).replace(/\s+/g, ' ').trim();

// The title of an HTML page: og:title when there is one, otherwise <title>. '' when there is neither.
export function extractTitle(html) {
  // The value runs to the next quote of the kind that opened it (\1), so the other kind can appear inside.
  const og =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=(["'])((?:(?!\1)[\s\S])*)\1/i)?.[2] ||
    html.match(/<meta[^>]+content=(["'])((?:(?!\1)[\s\S])*)\1[^>]+property=["']og:title["']/i)?.[2];
  const title = og || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return title ? clean(title.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))) : '';
}

// The file name for a saved link: from the title, or from the link's host and path when the
// title gives nothing (for example a title with no Latin letters).
export function linkSlug(title, url) {
  const { hostname, pathname } = new URL(url);
  return slugify(title) || slugify(`${hostname}${pathname}`);
}
