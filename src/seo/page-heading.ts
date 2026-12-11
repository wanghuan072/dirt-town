import type { Article } from '@/types/content';

export function pageHeading(page: Article) {
  return page.path.startsWith('/legal/') || page.title.startsWith('Dirt Town')
    ? page.title
    : 'Dirt Town ' + page.title;
}
