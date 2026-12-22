#!/usr/bin/env node
// Create a new Markdown file for a paper or a post.
//
//   npm run paper -- 1706.03762                 arXiv id: title, authors and abstract are filled in
//   npm run paper -- https://arxiv.org/abs/...   same, from a link
//   npm run paper -- "Some paper title"          anything else: an empty template
//   npm run post  -- "My post title"
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [kind, ...rest] = process.argv.slice(2);
const input = rest.join(' ').trim();

if (!['paper', 'post'].includes(kind) || !input) {
  console.error('Usage:\n  npm run paper -- <arXiv id | arXiv link | "title">\n  npm run post  -- "title"');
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

if (kind === 'post') {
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
tldr: ""
favorite: false
draft: true
---

## What it says

${p.abstract ? `> ${p.abstract}\n\n*(Abstract, from the paper. Replace with your own summary.)*` : 'Your summary.'}

## What I took from it

-

## Open questions

-
`,
  );
}
