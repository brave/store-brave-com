import type { Context } from '../generated/keystone/types';
import products from './products';
import variants from './variants';

export async function seedDB(context: Context) {
  await context.db.Product.createMany({
    data: products
  });

  await context.db.Variant.createMany({
    data: variants
  });
}
