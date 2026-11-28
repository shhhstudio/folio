import {collectionPath,productPath,shopPath} from '../dist/index.mjs';
import {catalogDraft,catalogReady} from './catalog.mjs';

export function shopPages(config,catalog,{customIndex=false}={}) {
  if(!catalogReady(config,catalog))return [];
  const draft=catalogDraft(config,catalog);
  const pages=[
    ...catalog.collections.map(collection=>({
      path:collectionPath(collection.slug),title:collection.title,collection,draft,
      description:collection.title+' collection at '+config.name+'.',
    })),
    ...catalog.products.map(product=>({
      path:productPath(product.slug),title:product.title,product,draft,description:product.description,
    })),
  ];
  if(!customIndex)pages.unshift({path:shopPath,title:'Shop',description:'Browse the shop at '+config.name+'.',draft});
  return pages;
}

export function cartItems(catalog) {
  return catalog.products.flatMap(product=>product.variants.map(variant=>({
    id:variant.id,title:product.title,option:product.variants.length>1||variant.title!=='Standard'?variant.title:'',
  })));
}
