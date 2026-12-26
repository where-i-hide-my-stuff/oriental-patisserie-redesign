// Fills an empty menu with samples made from the shop's photos. Prices are examples, not confirmed by the shop
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PrismaService } from './database/prisma.service';
import type { ItemCategory } from '@prisma/client';

type Sample = {
  name: string;
  nameAr: string;
  category: ItemCategory;
  dollars: number;
  description?: string;
  descriptionAr?: string;
  photo?: string;
};

const folder = join(__dirname, '../starter-menu');

async function fill() {
  const samples = JSON.parse(await readFile(join(folder, 'menu.json'), 'utf8')) as Sample[];
  const db = new PrismaService();
  try {
    if (await db.item.count()) {
      console.log('The menu already has items. Nothing was changed.');
      return;
    }
    // All or nothing, in the order above
    await db.$transaction(async (tx) => {
      for (const { photo, dollars, ...item } of samples) {
        const data = photo && (await readFile(join(folder, photo)));
        await tx.item.create({
          data: {
            ...item,
            priceCents: Math.round(dollars * 100),
            ...(data && { image: { create: { type: 'image/jpeg', data } } }),
          },
        });
      }
    });
    console.log(`Added ${samples.length} sample items.`);
  } finally {
    await db.$disconnect();
  }
}
fill().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
