import path from 'node:path';
import {lstat,readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {catalogSchema,catalogSlug,safeUrl,variantDimensions} from '../dist/index.mjs';
import {stripeAmount,stripeClient,stripeList,stripeMode} from './stripe.mjs';

export const checkoutPath = '/.netlify/functions/folio-checkout';
const filename = config => path.join(config.contentDir,'catalog.json');
const slugify = value => value.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase()
  .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,95).replace(/-$/,'');
export const catalogReady = (config,catalog) => Boolean(config.commerce && catalog?.products.length);
export const catalogDraft = (config,catalog) => config.commerce.draft || !catalog.live;

async function readSnapshot(config) {
  const file=filename(config);
  const info=await lstat(file).catch(error=>{
    if(error.code!=='ENOENT')throw error;
  });
  if(!info)return null;
  if(!info.isFile())throw Error('content/catalog.json must be a regular file in this site.');
  return catalogSchema.parse(JSON.parse(await readFile(file,'utf8')));
}

export async function readCatalog(config) {
  if (!config.commerce) return null;
  const catalog = await readSnapshot(config);
  if (catalog && catalog.currency!==config.commerce.currency) {
    throw Error('The catalog currency has changed. Sync the Stripe catalog before building or editing.');
  }
  return catalog;
}

export async function syncCatalog(config, key, fetcher = fetch) {
  if (!config.commerce) throw Error('Add a commerce object to folio.config.json to enable the Stripe catalog.');
  const live = stripeMode(key);
  const request = stripeClient(key,fetcher);
  const currency = config.commerce.currency;
  const [previous,products,prices] = await Promise.all([
    readSnapshot(config),
    stripeList(request,'products',{active:'true'}),
    stripeList(request,'prices',{active:'true',type:'one_time',currency:currency.toLowerCase()}),
  ]);
  const compatible = previous?.live===live ? previous : null;
  if (previous?.live && !live) throw Error('This site has a live catalog. Use a separate site checkout to import sandbox products.');

  const byProduct = new Map();
  for (const price of prices) {
    if (!price.active || price.type!=='one_time' || price.billing_scheme!=='per_unit' ||
      price.currency!==currency.toLowerCase() || price.livemode!==live || !Number.isSafeInteger(price.unit_amount) || price.unit_amount<0) continue;
    const list = byProduct.get(price.product) ?? [];
    list.push(price);
    byProduct.set(price.product,list);
  }
  // Reserve previously assigned addresses so a new product cannot take an existing URL.
  const knownSlugs=new Map(Object.entries(compatible?.addresses??{}));
  for(const product of compatible?.products??[])knownSlugs.set(product.id,product.slug);
  const slugs=new Set(knownSlugs.values());
  const collections = new Map();
  const entries = new Map();
  for (const product of products) {
    const active = byProduct.get(product.id);
    if (!active?.length || !product.active || product.livemode!==live || product.metadata?.folio_hidden==='true') continue;
    const metadata=product.metadata??{};
    const group=slugify(metadata.folio_group||'');
    const id=group?'group_'+group:product.id;
    const title=group?(metadata.folio_group_title?.trim()||group.replaceAll('-',' ')):product.name;
    const requested=metadata.folio_slug;
    const base=typeof requested==='string'&&catalogSlug.safeParse(requested).success
      ? requested.slice(0,95).replace(/-$/,'') : group||slugify(title)||'product';
    let slug=knownSlugs.get(id);
    if(!slug) {
      slug=base;
      let suffix=2;
      while(slugs.has(slug))slug=base+'-'+suffix++;
      slugs.add(slug);
      knownSlugs.set(id,slug);
    }
    active.sort((a,b)=>Number(b.id===product.default_price)-Number(a.id===product.default_price)||a.created-b.created);
    const variants=active.map((price,index)=>{
      const option=(name)=>price.metadata?.['folio_'+name]?.trim()||metadata['folio_'+name]?.trim();
      const dimensions=variantDimensions.map(name=>[name,option(name)?.slice(0,250)]).filter(([,value])=>value);
      const sku=option('sku')?.slice(0,250);
      return {
        id:price.id,options:Object.fromEntries(dimensions),
        title:(option('variant')||price.nickname?.trim()||dimensions.map(([,value])=>value).join(' / ')||
          (group?product.name:active.length===1?'Standard':'Option '+(index+1))).slice(0,250),
        amount:stripeAmount(price.unit_amount,currency),
        ...(sku?{sku}:{}),
      };
    });
    const images=(product.images||[]).filter(url=>url&&/^(https:\/\/|\/(?!\/))/i.test(url)&&safeUrl.safeParse(url).success);
    const previousEntry=entries.get(id);
    if(previousEntry){
      previousEntry.images=[...new Set([...previousEntry.images,...images])].slice(0,8);
      previousEntry.variants.push(...variants);
      if(!previousEntry.description)previousEntry.description=(product.description||'').slice(0,10000);
    }else {
      entries.set(id,{id,slug,title:title.slice(0,250),description:(product.description||'').slice(0,10000),images:images.slice(0,8),variants});
    }
    for(const label of new Set((metadata.folio_collections||'').split(',').map(value=>value.trim()).filter(Boolean))){
      const slug=slugify(label);
      if(!slug)continue;
      if(!collections.has(slug))collections.set(slug,{slug,title:label.slice(0,250),products:new Set()});
      collections.get(slug).products.add(id);
    }
  }
  const snapshot=catalogSchema.parse({
    provider:'stripe',currency,live,products:[...entries.values()],addresses:Object.fromEntries(knownSlugs),
    collections:[...collections.values()].map(collection=>({...collection,products:[...collection.products]})),
  });
  const temp=filename(config)+'.'+randomUUID()+'.tmp';
  try {
    await writeFile(temp,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});
    await rename(temp,filename(config));
  } finally {
    await unlink(temp).catch(error=>{if(error.code!=='ENOENT')throw error});
  }
  return snapshot;
}
