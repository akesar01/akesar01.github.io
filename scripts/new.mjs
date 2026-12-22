#!/usr/bin/env node
// Create a new Markdown file for a paper or a post.
//
//   npm run paper -- 1706.03762                 arXiv id: title, authors and abstract are filled in
//   npm run paper -- https://arxiv.org/abs/...   same, from a link
//   npm run paper -- "Some paper title"          anything else: an empty template
//   npm run post  -- "My post title"
//   npm run link  -- https://example.com/a-post   save a link; the page title is fetched for you
//   npm run link  -- https://example.com/a-post "why it is worth reading"
//
// scripts/add.sh (the `blog` command) and the "Add to site" GitHub workflow call this with `add <link> [note]`.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let [kind, ...rest] = process.argv.slice(2);

// `add` is the one-step version: it works out whether the link is an arXiv paper or
// something else, and creates a file that is published straight away.
const publish = kind === 'add';
let quickNote = '';
if (publish) {
  kind = /arxiv\.org|^\d{4}\.\d{4,5}(v\d+)?$/i.test(rest[0] ?? '') ? 'paper' : 'link';
  if (kind === 'paper') {
    quickNote = rest.slice(1).join(' ');
    rest = rest.slice(0, 1);
  }
}
const input = rest.join(' ').trim();

if (!['paper', 'post', 'link'].includes(kind) || !input) {
  console.error(
    'Usage:\n  npm run paper -- <arXiv id | arXiv link | "title">\n  npm run post  -- "title"\n  npm run link  -- <url> ["a note"]',
  );
  process.exit(1);
}

const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '');
const yaml = (s) => JSON.stringify(s); // a JSON string is a valid YAML string
const unescapeXml = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const clean = (s) => unescapeXml(s).replace(/\s+/g, ' ').trim();

function write(dir, slug, content) {
  const file = join(root, 'src/content', dir, `${slug}.md`);
  if (existsSync(file)) {
    console.error(`Already exists: ${file}`);
    process.exit(1);
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  console.log(`Created ${file}`);
}

async function fromArxiv(id) {
  const res = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`arXiv answered ${res.status}`);
  const entry = (await res.text()).match(/<entry>([\s\S]*?)<\/entry>/)?.[1];
  const title = entry?.match(/<title>([\s\S]*?)<\/title>/)?.[1];
  if (!title) throw new Error(`arXiv has no paper with id ${id}`);
  return {
    title: clean(title),
    authors: [...entry.matchAll(/<name>([\s\S]*?)<\/name>/g)].map((m) => clean(m[1])),
    abstract: clean(entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1] ?? ''),
    url: `https://arxiv.org/abs/${id}`,
    category: entry.match(/primary_category[^>]*term="([^"]+)"/)?.[1],
  };
}

async function pageTitle(url) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (link-saver)' }, signal: AbortSignal.timeout(10000) });
    const html = (await res.text()).slice(0, 200000);
    const og =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i)?.[1];
    const title = og ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
    return title ? clean(title.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))) : '';
  } catch {
    return '';
  }
}

if (kind === 'link') {
  const [url, ...noteWords] = rest;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    console.error(`Not a link: ${url}`);
    process.exit(1);
  }
  const title = (await pageTitle(url)) || `${parsed.hostname}${parsed.pathname}`.replace(/\/$/, '');
  write(
    'links',
    slugify(title),
    `---
title: ${yaml(title)}
url: ${yaml(url)}
savedOn: ${today}
note: ${yaml(noteWords.join(' '))}
tags: []
draft: false
---
`,
  );
} else if (kind === 'post') {
  write(
    'posts',
    slugify(input),
    `---
title: ${yaml(input)}
date: ${today}
description: ""
tags: []
draft: true
---

Write here.
`,
  );
} else {
  // New-style ids (2401.12345) and old-style ones (hep-th/9901001), bare or inside a link.
  const arxivId = input.match(/(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})(v\d+)?/)?.[1];
  const looksLikeArxiv = arxivId && (/arxiv/i.test(input) || input === arxivId || /^\S+$/.test(input));
  let p = { title: input, authors: [], abstract: '', url: '', category: undefined };
  if (looksLikeArxiv) {
    try {
      p = await fromArxiv(arxivId);
    } catch (err) {
      console.error(`Could not fetch from arXiv: ${err.message}`);
      process.exit(1);
    }
  }

  const authors = p.authors.length ? `\n${p.authors.map((a) => `  - ${yaml(a)}`).join('\n')}` : ' []';
  write(
    'papers',
    slugify(p.title),
    `---
title: ${yaml(p.title)}
authors:${authors}
url: ${p.url ? yaml(p.url) : '# paste the link here, or delete this line'}
readOn: ${today}
tags: [${p.category ? yaml(p.category) : ''}]
tldr: ${yaml(quickNote)}
favorite: false
draft: ${!publish}
---
${
  publish
    ? `\n## Abstract\n\n> ${p.abstract}\n`
    : `
## What it says

${p.abstract ? `> ${p.abstract}\n\n*(Abstract, from the paper. Replace with your own summary.)*` : 'Your summary.'}

## What I took from it

-

## Open questions

-
`
}`,
  );
}
