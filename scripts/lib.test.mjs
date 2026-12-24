import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clean, extractTitle, linkSlug, slugify } from './lib.mjs';

test('og:title keeps an apostrophe inside a double-quoted attribute', () => {
  assert.equal(extractTitle(`<meta property="og:title" content="Don't Repeat Yourself">`), "Don't Repeat Yourself");
});

test('og:title keeps a double quote inside a single-quoted attribute', () => {
  assert.equal(extractTitle(`<meta property='og:title' content='The "box" an agent runs in'>`), 'The "box" an agent runs in');
});

test('og:title with content before property keeps an apostrophe', () => {
  assert.equal(extractTitle(`<meta content="Don't Repeat Yourself" property="og:title">`), "Don't Repeat Yourself");
});

test('og:title is not confused by another meta tag before it', () => {
  assert.equal(
    extractTitle(`<meta name="description" content="Desc">\n<meta content="Real title" property="og:title">`),
    'Real title',
  );
});

test('og:title wins over <title>, and <title> is used when og:title is missing or empty', () => {
  assert.equal(extractTitle(`<title>Site</title><meta property="og:title" content="A post">`), 'A post');
  assert.equal(extractTitle(`<title>\n  Only &amp; title&#39;s\n</title>`), "Only & title's");
  assert.equal(extractTitle(`<title>Site</title><meta property="og:title" content="">`), 'Site');
  assert.equal(extractTitle('<p>nothing</p>'), '');
});

test('slugify drops accents instead of splitting the word', () => {
  assert.equal(slugify('Café résumé'), 'cafe-resume');
});

test('slugify is unchanged for plain titles', () => {
  assert.equal(slugify('The box an agent runs in'), 'the-box-an-agent-runs-in');
  assert.equal(slugify('Attention Is All You Need'), 'attention-is-all-you-need');
  assert.equal(slugify('  Hello, World!  '), 'hello-world');
});

test('slugify of a title with no Latin letters or digits is empty', () => {
  assert.equal(slugify('注意力机制'), '');
});

test('linkSlug uses the title when it gives a slug', () => {
  assert.equal(linkSlug('The box an agent runs in', 'https://example.com/whatever'), 'the-box-an-agent-runs-in');
});

test('linkSlug falls back to the host and path when the title gives no slug', () => {
  assert.equal(linkSlug('注意力机制', 'https://example.com/posts/attention/'), 'example-com-posts-attention');
});

test('clean unescapes XML entities and collapses whitespace', () => {
  assert.equal(clean('  A &amp; B\n  &lt;C&gt; '), 'A & B <C>');
});
