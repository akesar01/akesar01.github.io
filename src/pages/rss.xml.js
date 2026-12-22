import rss from '@astrojs/rss';
import { SITE, link } from '../site';
import { getPapers, getPosts, getLinks } from '../content';

export async function GET(context) {
  const papers = await getPapers();
  const posts = await getPosts();
  const links = await getLinks();
  const items = [
    ...papers.map((p) => ({
      title: `Paper: ${p.data.title}`,
      description: p.data.tldr,
      pubDate: p.data.readOn,
      link: link(`/papers/${p.id}/`),
    })),
    ...posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: link(`/posts/${p.id}/`),
    })),
    ...links.map((l) => ({
      title: `Link: ${l.data.title}`,
      description: l.data.note,
      pubDate: l.data.savedOn,
      link: l.data.url,
    })),
  ].sort((a, b) => b.pubDate - a.pubDate);

  return rss({ title: SITE.title, description: SITE.description, site: context.site, items });
}
