import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {PageFrame,PageContent} from '../dist/index.mjs';
import {parsePage} from './store.mjs';
import {readDesign} from './design.mjs';
import {packageRoot} from './config.mjs';
export async function themeCSS(){
 const files=['src/design-system/tokens.css','src/design-system/styles.css','themes/neutral.css','themes/templates.css'];
 return (await Promise.all(files.map(f=>readFile(path.join(packageRoot,f),'utf8')))).join('\n').replace("@import './tokens.css';",'');
}
export async function renderPage(input,config,pathname='/',designs){
 const data=parsePage(config,input),meta=data.root.props;
 const designSettings=(designs ?? (await readDesign(config)).designs)[meta.designTheme];
 const node=React.createElement;
 const canonical=new URL(pathname,config.url).href;
 const tags=[node('meta',{charSet:'utf-8',key:'charset'}),node('meta',{name:'viewport',content:'width=device-width, initial-scale=1',key:'viewport'}),node('title',{key:'title'},meta.title),node('meta',{name:'description',content:meta.description,key:'description'}),node('link',{rel:'canonical',href:canonical,key:'canonical'}),node('meta',{property:'og:title',content:meta.title,key:'og-title'}),node('meta',{property:'og:description',content:meta.description,key:'og-description'}),node('meta',{property:'og:url',content:canonical,key:'og-url'}),node('meta',{property:'og:type',content:'website',key:'og-type'}),node('link',{rel:'icon',href:config.favicon,key:'favicon'}),node('style',{key:'style'},await themeCSS())];
 if(meta.draft)tags.push(node('meta',{name:'robots',content:'noindex',key:'robots'}));
 const products=data.content.flatMap(block=>block.type==='Products'?block.props.items:[]);
 const product=products.length===1&&products[0].media==='image'?products[0]:undefined;
 const shareImage=product?.image||config.socialImage;
 tags.push(node('meta',{property:'og:site_name',content:meta.siteName,key:'og-site-name'}));
 tags.push(node('meta',{name:'twitter:card',content:shareImage?'summary_large_image':'summary',key:'twitter-card'}));
 if(shareImage)tags.push(node('meta',{property:'og:image',content:new URL(shareImage,config.url).href,key:'og-image'}));
 if(product?.image&&product.alt)tags.push(node('meta',{property:'og:image:alt',content:product.alt,key:'og-image-alt'}));
 return '<!doctype html>'+renderToStaticMarkup(node('html',{lang:'en'},node('head',null,...tags),node('body',null,node(PageFrame,{...meta,designSettings},node(PageContent,{data})))));
}
