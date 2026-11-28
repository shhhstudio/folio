import {Products} from '../design-system/components';
import {newSection} from '../design-system/library';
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
