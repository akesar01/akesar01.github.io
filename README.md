# Reading notes

A personal site for paper notes and blog posts. Every page is a Markdown file.
Built with [Astro](https://astro.build), hosted free on GitHub Pages.

## The quick way

```sh
blog https://arxiv.org/abs/1706.03762                    # works from any folder
blog https://example.com/some-post "why it is worth reading"
```

`blog` creates the file, commits and pushes; the item is public about a minute later. An arXiv
link becomes a paper note (with the abstract), anything else becomes a saved link.

Without a computer: on github.com or in the GitHub phone app, open Actions → "Add to site" →
Run workflow, and paste the link.

## Daily use

```sh
npm run dev                      # preview at http://localhost:4321 (drafts are visible here)

npm run paper -- 1706.03762      # new paper note from an arXiv id or link; title, authors, abstract filled in
npm run paper -- "Paper title"   # new paper note for anything not on arXiv
npm run post  -- "Post title"    # new blog post
npm run link  -- https://...     # save a link to someone else's post; add "a note" after it if you like
```

New papers and posts start with `draft: true`; saved links are public straight away. Drafts show in `npm run dev` and are left out of the
published site. Set `draft: false` to publish, then commit and push.

## Where things are

| What | Where |
| --- | --- |
| Paper notes | `src/content/papers/*.md` |
| Blog posts | `src/content/posts/*.md` |
| Saved links | `src/content/links/*.md` |
| Site title, your name, intro text | `src/site.ts` |
| Colours and fonts | `src/styles/global.css` (top of the file) |

## Paper file format

```md
---
title: "Attention Is All You Need"
authors: ["Ashish Vaswani", "Noam Shazeer"]
url: "https://arxiv.org/abs/1706.03762"
readOn: 2026-12-22
tags: ["transformers", "nlp"]
tldr: "One sentence on what the paper shows."
favorite: true        # shows a ★
draft: false
---

Your notes, in Markdown.
```

Only `title` and `readOn` are required.

## Publishing

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it
to GitHub Pages. In the repo settings, Pages → Source must be set to "GitHub Actions".
