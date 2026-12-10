import { list, gWithContext } from '@keystone-6/core';
import slugify from 'slugify';

import { allowAll } from '@keystone-6/core/access';
import {
  text,
  relationship,
  json,
  virtual,
  checkbox,
  timestamp
} from '@keystone-6/core/fields';
import { password } from '@keystone-6/auth';

import type { Lists, Context } from './generated/keystone/types';
import { findAndDownloadImages } from './utils';

const g = gWithContext<Context>();

export const lists = {
  // Here we define the user list.
  User: list({
    access: allowAll,
    // Here are the fields that `User` will have. We want an email and password so they can log in
    // a name so we can refer to them, and a way to connect users to posts.
    fields: {
      name: text({ validation: { isRequired: true } }),
      email: text({
        validation: { isRequired: true },
        isIndexed: 'unique'
      }),
      // The password field takes care of hiding details and hashing values
      password: password({ validation: { isRequired: true } })
    },
    // Here we can configure the Admin UI. We want to show a user's name and posts in the Admin UI
    ui: {
      listView: {
        initialColumns: ['name']
      }
    }
  }),

  Product: list({
    access: allowAll,
    fields: {
      name: text(),
      isFeatured: checkbox(),
      slug: text({
        isIndexed: 'unique',
        ui: {
          itemView: { fieldMode: 'read', fieldPosition: 'sidebar' },
          listView: { fieldMode: 'read' },
          createView: { fieldMode: 'hidden' }
        },
        hooks: {
          resolveInput({ operation, inputData }) {
            const { slug, name } = inputData;
            if (operation === 'create' && !slug && name) {
              return slugify(name, { lower: true, strict: true });
            }
          }
        }
      }),
      description: text({
        ui: {
          displayMode: 'textarea',
          listView: { fieldMode: 'hidden' }
        }
      }),
      filters: json({
        ui: {
          itemView: { fieldMode: 'hidden' },
          listView: { fieldMode: 'hidden' },
          createView: { fieldMode: 'hidden' }
        }
      }),
      thumbnail: text(),
      sizingCharts: json({
        ui: {
          itemView: { fieldMode: 'hidden' },
          listView: { fieldMode: 'hidden' },
          createView: { fieldMode: 'hidden' }
        }
      }),
      printfulProductId: text({
        isIndexed: 'unique',
        validation: {
          isRequired: true
        },
        ui: {
          itemView: { fieldMode: 'read', fieldPosition: 'sidebar' },
          listView: { fieldMode: 'read' }
        }
      }),
      category: relationship({
        ref: 'Category.products',
        ui: {
          displayMode: 'select'
        }
      }),
      priceRange: virtual({
        ui: {
          itemView: { fieldMode: 'hidden' },
          listView: { fieldMode: 'hidden' }
        },
        field: (lists) =>
          g.field({
            type: g.list(g.Float),
            async resolve(item, args, context) {
              const variants = await context.db.Variant.findMany({
                where: { product: { id: { equals: item.id } } }
              });

              const variantPrices = variants.map((v) => {
                const details = v.details as { price: string };
                return parseFloat(details.price);
              });

              const range = new Set([Math.min(...variantPrices), Math.max(...variantPrices)]);

              return Array.from(range);
            }
          })
      }),
      firstVariant: virtual({
        ui: {
          itemView: { fieldMode: 'hidden' },
          listView: { fieldMode: 'hidden' }
        },
        field: (lists) =>
          g.field({
            type: lists.Variant.types.output,
            async resolve(item, args, context) {
              const [variant] = await context.db.Variant.findMany({
                where: { product: { id: { equals: item.id } } },
                orderBy: { printfulVariantId: 'asc' },
                take: 1
              });
              return variant;
            }
          })
      }),
      variants: relationship({
        ref: 'Variant.product',
        many: true,
        ui: {
          displayMode: 'table',
          hideCreate: true,
          itemView: { fieldMode: 'read' },
          listView: { fieldMode: 'read' }
        }
      })
    },
    hooks: {
      resolveInput: async ({ resolvedData }) => {
        return await findAndDownloadImages(resolvedData);
      },
      beforeOperation: async ({ item, operation, context }) => {
        if (operation === 'delete') {
          const variants = await context.db.Variant.findMany({
            where: { product: { id: { equals: item.id } } }
          });
          await context.db.Variant.deleteMany({
            where: variants.map((v) => ({ id: v.id }))
          });
        }
      }
    }
  }),

  Variant: list({
    access: allowAll,
    fields: {
      permalink: virtual({
        field: g.field({
          type: g.String,
          async resolve(item, args, context) {
            if (!item.productId) return;
            const product = await context.db.Product.findOne({ where: { id: item.productId } });
            if (!product) return;
            return `/p/${product.slug}/${item.printfulVariantId}/`;
          }
        })
      }),
      printfulVariantId: text({
        isIndexed: 'unique',
        validation: {
          isRequired: true
        }
      }),
      details: json(),
      product: relationship({ ref: 'Product.variants' })
    },
    hooks: {
      resolveInput: async ({ resolvedData }) => {
        return await findAndDownloadImages(resolvedData);
      }
    },
    ui: {
      hideNavigation: true
    }
  }),

  Category: list({
    access: allowAll,
    fields: {
      name: text(),
      slug: text({
        isIndexed: 'unique',
        ui: {
          itemView: { fieldMode: 'read' },
          listView: { fieldMode: 'read' },
          createView: { fieldMode: 'hidden' }
        },
        hooks: {
          resolveInput({ inputData }) {
            const { slug, name } = inputData as any;
            if (!slug && name) {
              return slugify(name, { lower: true, strict: true });
            }
          }
        }
      }),
      products: relationship({ ref: 'Product.category', many: true })
    },
    ui: {
      hideNavigation: true
    }
  }),

  ProcessedOrder: list({
    access: allowAll,
    fields: {
      idempotency_key: text({
        isIndexed: 'unique',
        validation: { isRequired: true },
        ui: {
          itemView: { fieldMode: 'read' },
          listView: { fieldMode: 'read' },
          createView: { fieldMode: 'hidden' }
        }
      })
    },
    ui: {
      hideNavigation: true
    }
  }),

  ShippingDataKey: list({
    access: allowAll,
    fields: {
      key: text({
        validation: { isRequired: true },
        ui: {
          itemView: { fieldMode: 'read' },
          listView: { fieldMode: 'read' },
          createView: { fieldMode: 'hidden' }
        }
      }),
      createdAt: timestamp({
        defaultValue: { kind: 'now' },
        isIndexed: true,
        validation: { isRequired: true },
        ui: {
          itemView: { fieldMode: 'read' },
          listView: { fieldMode: 'read' },
          createView: { fieldMode: 'hidden' }
        }
      })
    },
    ui: {
      hideNavigation: true
    }
  })
} satisfies Lists;
