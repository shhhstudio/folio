import {readFile,writeFile,mkdir,rm,cp,readdir,lstat} from 'node:fs/promises';
import path from 'node:path';
import {listPages,readContent} from './store.mjs';
import {readDesign} from './design.mjs';
import {photoGalleryPath,photoGalleryStylesPath,renderPage,renderShopPage} from './render.mjs';
import {readCatalog,catalogReady,catalogDraft} from './catalog.mjs';
import {shopPages,cartItems} from './shop-pages.mjs';
import {writeCheckoutFunction} from './checkout-build.mjs';
import {robotsText,sitemapXml} from './seo.mjs';
import {photos} from '../dist/index.mjs';
import {packageRoot} from './config.mjs';
export async function validateAssets(folder){
 for(const entry of await readdir(folder,{withFileTypes:true})){
  const file=path.join(folder,entry.name);if((await lstat(file)).isSymbolicLink())throw Error('Public assets cannot be symlinks: '+file);
  if(entry.isDirectory())await validateAssets(file);
  else if(/\.(webp|png|jpe?g|gif|avif|svg|mp4|mov)$/i.test(file)){
   const bytes=await readFile(file);if(bytes.subarray(0,100).toString().startsWith('version https://git-lfs.github.com/spec/v1'))throw Error('Unresolved Git LFS pointer: '+file+'. Run git lfs pull before building.');
  }
 }
}
export async function buildSite(config,{log=console.log}={}){
 await validateAssets(config.publicDir);
 const [pages,{designs},robots,catalog]=await Promise.all([listPages(config),readDesign(config),robotsText(config),readCatalog(config)]);
 const builderPages=await Promise.all(pages.map(async page=>{
  const {data}=await readContent(config,page.slug);
  const shopDraft=catalog&&(page.path==='/shop/'||data.content.some(block=>block.type==='Catalog'))&&catalogDraft(config,catalog);
  return {...page,draft:data.root.props.draft||shopDraft,html:await renderPage(data,config,page.path,designs,catalog)};
 }));
 const {data:home}=await readContent(config);
 const generatedPages=await Promise.all(shopPages(config,catalog,{customIndex:pages.some(page=>page.slug==='shop')})
  .map(async page=>({...page,html:await renderShopPage(page,config,home.root.props,catalog,designs)})));
 const rendered=[...builderPages,...generatedPages];
 const storefront=catalogReady(config,catalog);
 const hasPhotoGallery=rendered.some(page=>page.html.includes('src="'+photoGalleryPath+'"'));
 const outputInfo=await lstat(config.outDir).catch(e=>{if(e.code!=='ENOENT')throw e;return null});
 if(outputInfo?.isSymbolicLink())throw Error('Output must not be a symlink');
 await writeCheckoutFunction(config,catalog);
 await rm(config.outDir,{recursive:true,force:true});await mkdir(config.outDir,{recursive:true});
 const example=path.join(config.publicDir,'media/example.svg');
 await cp(config.publicDir,config.outDir,{recursive:true,
  filter:file=>file!==example||config.demoMedia||rendered.some(page=>page.html.includes('/media/example.svg'))});
 await Promise.all([
  writeFile(path.join(config.outDir,'sitemap.xml'),sitemapXml(config,rendered)),
  writeFile(path.join(config.outDir,'robots.txt'),robots),
 ]);
 await mkdir(path.join(config.outDir,'folio-assets'),{recursive:true});await cp(path.join(packageRoot,'assets/grain.png'),path.join(config.outDir,'folio-assets/grain.png'));
 if(storefront)await Promise.all([
  cp(path.join(packageRoot,'dist/client/cart.js'),path.join(config.outDir,'folio-assets/cart.js')),
  writeFile(path.join(config.outDir,'folio-assets/shop.json'),JSON.stringify(cartItems(catalog))),
 ]);
 if(hasPhotoGallery)await Promise.all([photoGalleryPath,photoGalleryStylesPath].map(file=>
  cp(path.join(packageRoot,'dist/client',path.basename(file)),path.join(config.outDir,file))));
 const starterImages=Object.values(photos).filter(photo=>rendered.some(page=>page.html.includes(photo.image)));
 if(starterImages.length){
  await mkdir(path.join(config.outDir,'folio-assets/starter'),{recursive:true});
  await Promise.all(starterImages.map(({image})=>cp(path.join(packageRoot,'assets/starter',path.basename(image)),path.join(config.outDir,image.slice(1)))));
 }
 for(const page of rendered){
  const folder=path.join(config.outDir,page.path);
  await mkdir(folder,{recursive:true});
  await writeFile(path.join(folder,'index.html'),page.html);
 }
 await writeFile(path.join(config.outDir,'404.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found</title></head><body><h1>Page not found.</h1><a href="/">Back to the homepage</a></body></html>');
 const scripts=[...(storefront?['shop cart']:[]),...(hasPhotoGallery?['photo gallery']:[])];
 log(`${config.name}: ${pages.length} page(s) built in ${config.outDir}. Static HTML/CSS${scripts.length?' with '+scripts.join(' and ')+' scripts':' without client JavaScript'}.`);
 return config.outDir;
}
