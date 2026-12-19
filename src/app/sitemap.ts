import type { MetadataRoute } from 'next';
import { projects } from '@/data/projects';
import { siteUrl } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/', '/about', '/services', '/work', '/lab', '/contact', '/links',
    ...projects.map(({ slug }) => `/work/${slug}`),
  ];
  return paths.map((path) => ({ url: new URL(path, siteUrl).href }));
}
