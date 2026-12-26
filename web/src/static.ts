import type { Item } from './item';

// The static version (npm run build:static) has no server: the menu comes from api/starter-menu, and there is no staff page or contact form
export async function staticMenu(): Promise<Item[]> {
  const { default: menu } = await import('../../api/starter-menu/menu.json');
  const photos = import.meta.glob<string>('../../api/starter-menu/*.jpg', {
    eager: true,
    query: '?url',
    import: 'default',
  });
  return menu.map((item, i) => ({
    id: i + 1,
    name: item.name,
    nameAr: item.nameAr,
    description: item.description ?? null,
    descriptionAr: item.descriptionAr ?? null,
    category: item.category as Item['category'],
    priceCents: Math.round(item.dollars * 100),
    version: 0,
    imageVersion: null,
    photo: item.photo && photos[`../../api/starter-menu/${item.photo}`],
  }));
}
