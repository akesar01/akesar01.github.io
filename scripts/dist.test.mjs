// Checks the built site in dist/: every internal href/src points at a file that was built,
// and every page has a <title>. Run through `npm run check`, which builds first.
//
// Set BASE_PATH to the same value the build used (the default is "/").
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const base = (process.env.BASE_PATH || '/').replace(/\/$/, ''); // "" or "/blog"

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
const isFile = (p) => existsSync(p) && statSync(p).isFile();
const unescapeHtml = (s) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** Every href and src value inside a tag. Code samples are escaped, so they never match. */
function links(html) {
  const found = [];
  const noScripts = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  for (const [tag] of noScripts.matchAll(/<[a-zA-Z][^>]*>/g)) {
    for (const m of tag.matchAll(/\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
      found.push(unescapeHtml(m[1] ?? m[2] ?? m[3]));
    }
  }
  return found;
}

/** Why an internal link from `page` is broken, or null if it is fine or points off the site. */
function problem(page, href) {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) return null; // https:, mailto:, data:, //host, #anchor
  const pageUrl = `${base}/${relative(dist, page).split('\\').join('/')}`;
  const { pathname } = new URL(href, `http://site${pageUrl}`);
  if (base && pathname !== base && !pathname.startsWith(`${base}/`)) {
    return `is outside the base path ${base} (use link() from src/site.ts)`;
  }
  const target = join(dist, decodeURIComponent(pathname.slice(base.length)));
  const candidates = pathname.endsWith('/')
    ? [join(target, 'index.html')]
    : [target, `${target}.html`, join(target, 'index.html')];
  return candidates.some(isFile) ? null : 'points at a file that was not built';
}

const built = existsSync(dist) ? walk(dist) : [];
const pages = built.filter((f) => f.endsWith('.html'));

test('the site is built', () => {
  assert.ok(pages.length > 0, 'dist/ has no HTML pages: run `npm run build` first, or use `npm run check`');
});

test('every internal link and asset in dist/ exists', () => {
  const broken = [];
  for (const page of pages) {
    for (const href of links(readFileSync(page, 'utf8'))) {
      const why = problem(page, href);
      if (why) broken.push(`dist/${relative(dist, page)}: "${href}" ${why}`);
    }
  }
  assert.deepEqual(broken, [], `${broken.length} broken internal link(s):\n${broken.join('\n')}`);
});

test('every page has a non-empty <title>', () => {
  const untitled = pages.filter((page) => {
    const title = readFileSync(page, 'utf8').match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
    return !title?.trim();
  });
  assert.deepEqual(untitled.map((p) => `dist/${relative(dist, p)}`), [], 'pages without a <title>');
});
