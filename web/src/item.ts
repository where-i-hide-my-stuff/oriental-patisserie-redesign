export const categories = ['CAKE', 'CROISSANT', 'PETIT_FOUR', 'OTHER'] as const;
export type Category = (typeof categories)[number];

export type Item = {
  id: number;
  name: string;
  nameAr: string | null;
  description: string | null;
  descriptionAr: string | null;
  category: Category;
  // 0 means the price is given on request
  priceCents: number;
  version: number;
  // Changes with the picture; null when there is none
  imageVersion: number | null;
  // Address of the picture in the static version
  photo?: string;
};

export const picture = (item: Item) =>
  item.photo ?? (item.imageVersion ? `/api/v1/items/${item.id}/image?v=${item.imageVersion}` : null);
