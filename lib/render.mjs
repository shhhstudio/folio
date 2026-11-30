import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {CatalogContext,PageFrame,PageContent,ShopIndex,ShopProduct} from '../dist/index.mjs';
import {parsePage} from './store.mjs';
import {readDesign} from './design.mjs';
import {readCatalog,catalogReady,catalogDraft} from './catalog.mjs';
import {packageRoot} from './config.mjs';

const node=React.createElement;
export const photoGalleryPath='/folio-assets/photo-gallery.js';
export const photoGalleryStylesPath='/folio-assets/photo-gallery.css';
export async function themeCSS() {
 const files=['src/design-system/tokens.css','src/design-system/styles.css','src/design-system/shop.css','themes/neutral.css','themes/templates.css'];
 return (await Promise.all(files.map(f=>readFile(path.join(packageRoot,f),'utf8')))).join('\n').replace("@import './tokens.css';",'');
}

async function renderDocument({config,meta,pathname,designs,catalog,content,shareImage,shareAlt,photoGallery}) {
 const canonical=new URL(pathname,config.url).href;
 const designSettings=(designs ?? (await readDesign(config)).designs)[meta.designTheme];
 const storefront=catalogReady(config,catalog);
 const image=shareImage||config.socialImage;
 const tags=[
  node('meta',{charSet:'utf-8',key:'charset'}),
  node('meta',{name:'viewport',content:'width=device-width, initial-scale=1',key:'viewport'}),
  node('title',{key:'title'},meta.title),
  node('meta',{name:'description',content:meta.description,key:'description'}),
  node('link',{rel:'canonical',href:canonical,key:'canonical'}),
  node('meta',{property:'og:title',content:meta.title,key:'og-title'}),
  node('meta',{property:'og:description',content:meta.description,key:'og-description'}),
  node('meta',{property:'og:url',content:canonical,key:'og-url'}),
  node('meta',{property:'og:type',content:'website',key:'og-type'}),
  node('meta',{property:'og:site_name',content:meta.siteName,key:'og-site-name'}),
  node('meta',{name:'twitter:card',content:image?'summary_large_image':'summary',key:'twitter-card'}),
  node('link',{rel:'icon',href:config.favicon,key:'favicon'}),
  node('style',{key:'style'},await themeCSS()),
 ];
 if(photoGallery)tags.push(node('link',{key:'gallery-style',rel:'stylesheet',href:photoGalleryStylesPath}));
 if(meta.draft)tags.push(node('meta',{name:'robots',content:'noindex',key:'robots'}));
 if(image)tags.push(node('meta',{property:'og:image',content:new URL(image,config.url).href,key:'og-image'}));
 if(shareImage&&shareAlt)tags.push(node('meta',{property:'og:image:alt',content:shareAlt,key:'og-image-alt'}));
 return '<!doctype html>'+renderToStaticMarkup(node('html',{lang:'en'},node('head',null,...tags),
  node('body',null,
   node(CatalogContext.Provider,{value:catalog},node(PageFrame,{...meta,designSettings,storefront},content)),
   storefront&&node('script',{type:'module',src:'/folio-assets/cart.js'}),
   photoGallery&&node('script',{type:'module',src:photoGalleryPath}),
  )));
}

export async function renderPage(input,config,pathname='/',designs,catalog) {
 const data=parsePage(config,input);
 const activeCatalog=catalog===undefined?await readCatalog(config):catalog;
 const products=data.content.flatMap(block=>block.type==='Products'?block.props.items:[]);
 const product=products.length===1&&products[0].media==='image'?products[0]:undefined;
 const noindex = (pathname === '/shop/' || data.content.some(block=>block.type==='Catalog')) &&
  activeCatalog && catalogDraft(config,activeCatalog);
 return renderDocument({
  config,meta:{...data.root.props,draft:data.root.props.draft||noindex},pathname,designs,catalog:activeCatalog,
  content:node(PageContent,{data}),shareImage:product?.image,shareAlt:product?.alt,
  photoGallery:data.content.some(block=>block.type==='Photo'&&block.props.variant==='gallery'&&
    (block.props.image||block.props.photos.some(photo=>photo.image))),
 });
}

export async function renderShopPage(page,config,homeMeta,catalog,designs) {
 const meta={
  ...homeMeta, title:page.title+' · '+config.name, description:page.description.slice(0,300), draft:page.draft,
 };
 return renderDocument({
  config,meta,pathname:page.path,designs,catalog,
  shareImage:page.product?.images[0],shareAlt:page.product?.title,
  content:page.product ? node(ShopProduct,{product:page.product,catalog}) :
   node(ShopIndex,{catalog,title:page.title,collection:page.collection}),
 });
}
