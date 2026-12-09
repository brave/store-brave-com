import type { Context } from '../generated/keystone/types';
import products from './products';
import variants from './variants';

export async function seedDB(context: Context) {
  const { SEED_USER_NAME, SEED_USER_EMAIL, SEED_USER_PASSWORD } = process.env;
  if (SEED_USER_NAME && SEED_USER_EMAIL && SEED_USER_PASSWORD && !(await context.db.User.count())) {
    await context.db.User.createOne({
      data: { name: SEED_USER_NAME, email: SEED_USER_EMAIL, password: SEED_USER_PASSWORD }
    });
  }

  await context.db.Product.createMany({
    data: products
  });

  await context.db.Variant.createMany({
    data: variants
  });
}
