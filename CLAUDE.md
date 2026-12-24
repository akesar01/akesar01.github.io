# blog

Personal Astro site; every page is a Markdown file under `src/content/`.

## Commands

- `npm ci` installs.
- `npm run check` is the one pass/fail check: it builds the site, then runs `node:test` over `dist/`
  (every internal link and asset exists, every page has a `<title>`). Run it before every commit.

## Conventions

- Internal links and assets go through `link()` from `src/site.ts`, never a bare `/path`: the site can be served under a base path.
- `npm run paper` and `npm run post` create `draft: true` files; saved links, and anything made with `add`, are public at once.

## Gotchas

- A push to `main` publishes the live site in about a minute (`.github/workflows/deploy.yml`). Never push unasked.
- `scripts/new.mjs` is also run by the "Add to site" workflow and `scripts/add.sh`; keep its `add <link> [note]` arguments working.
