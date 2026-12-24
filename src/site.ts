// Everything about the site's identity lives here. Edit freely.
export const SITE = {
  title: "Ankit's Reading Notes",
  author: 'Ankit',
  description: 'Papers I read, what I took from them, and the occasional blog post.',
  intro:
    'I read a lot of papers. This is where I keep short notes on each one, and write a longer post when something is worth it.',
};

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix an internal path with the site's base path (needed on GitHub Pages project sites). */
export const link = (path: string) => `${base}${path.startsWith('/') ? path : `/${path}`}`;

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const monthLabel = (d: Date) =>
  d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** A number with its noun, pluralised: count(1, 'paper') → "1 paper", count(2, 'paper') → "2 papers". */
export const count = (n: number, noun: string) => `${n} ${n === 1 ? noun : `${noun}s`}`;

export const tagSlug = (t: string) => t.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
