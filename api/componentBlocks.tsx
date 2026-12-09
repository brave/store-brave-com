/** @jsx */
import { component, fields, NotEditable } from '@keystone-6/fields-document/component-blocks';

type FeaturedProductData = {
  name?: string;
  firstVariant?: { details?: { files?: { thumbnail_url?: string }[] } };
};
const featuredProductSelection = `id name firstVariant { details }`;

export const componentBlocks = {
  featured: component({
    label: 'Featured Product',
    preview: function Preview({
      fields: {
        product: { value }
      }
    }) {
      const product = value?.data;
      if (!product) return null;
      const { name, firstVariant } = product as FeaturedProductData;
      return (
        <NotEditable>
          <div
            style={{
              overflowY: 'scroll',
              display: 'grid',
              gridAutoFlow: 'column',
              scrollSnapType: 'y mandatory'
            }}
          >
            <img
              width={100}
              src={firstVariant?.details?.files?.at(-1)?.thumbnail_url}
              alt={`Thumbnail for ${name}`}
            />
            <h2>{name}</h2>
          </div>
        </NotEditable>
      );
    },
    schema: {
      product: fields.relationship({
        label: 'Products',
        listKey: 'Product',
        selection: featuredProductSelection
      })
    }
  })
};
