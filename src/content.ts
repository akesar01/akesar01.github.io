import { getCollection } from 'astro:content';

// Drafts show up while you run `npm run dev`, and are left out of the published site.
const visible = (e: { data: { draft: boolean } }) => import.meta.env.DEV || !e.data.draft;

export async function getPapers() {
  const all = await getCollection('papers', visible);
  return all.sort((a, b) => b.data.readOn.getTime() - a.data.readOn.getTime());
}

export async function getPosts() {
  const all = await getCollection('posts', visible);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getLinks() {
  const all = await getCollection('links', visible);
  return all.sort((a, b) => b.data.savedOn.getTime() - a.data.savedOn.getTime());
}
