import {Products} from '../design-system/components';
import {ShopIndex,ShopProduct} from '../design-system/shop';
import {catalogSchema} from '../design-system/catalog-schema';
import {newSection,photos} from '../design-system/library';
import type {SectionPresetId} from '../design-system/library';

export default {title: 'Sections/Shop'};

function example(preset: SectionPresetId, configured: boolean) {
  const block = newSection(preset, preset);
  if (block.type !== 'Products') throw Error('Expected a shop section.');
  return {
    ...block.props,
    items: block.props.items.map((item,index) => ({
      ...item, href: configured ? 'https://checkout.example.com/prints/' + (index + 1) : '',
    })),
  };
}

export const FeaturedProduct = {render: () => <Products {...example('product', true)}/>};
export const ProductGrid = {render: () => <Products {...example('shop', true)}/>};
export const AwaitingCheckoutLink = {render: () => <Products {...example('product', false)}/>};

const stripeExample = catalogSchema.parse({
  provider:'stripe',currency:'EUR',live:false,
  products:[
    {id:'prod_Atlantic',slug:'atlantic-morning',title:'Atlantic morning',description:'An archival print of the Atlantic coast.',
     images:[photos.coast.image],variants:[
      {id:'price_AtlanticSmall',title:'A4',amount:'28.00',options:{size:'A4'}},
      {id:'price_AtlanticLarge',title:'A3',amount:'35.00',options:{size:'A3'}},
     ]},
    {id:'prod_Lisbon',slug:'the-way-home',title:'The way home',description:'A photograph of Lisbon.',
     images:[photos.city.image],variants:[{id:'price_Lisbon',title:'Standard',amount:'28.00'}]},
  ],
  collections:[{slug:'prints',title:'Prints',products:['prod_Atlantic','prod_Lisbon']}],
});
export const StripeCatalog = {render: () => <ShopIndex catalog={stripeExample} title="Print shop"/>};
export const StripeProduct = {render: () => <ShopProduct catalog={stripeExample} product={stripeExample.products[0]}/>};
