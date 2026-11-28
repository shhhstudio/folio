import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cp,mkdtemp,readFile,rm,writeFile,symlink,lstat} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import {packageRoot,loadConfig} from '../lib/config.mjs';
import {readCatalog,syncCatalog} from '../lib/catalog.mjs';
import {buildSite} from '../lib/build.mjs';
import {createPage,readContent,saveContent} from '../lib/store.mjs';
import {createCheckoutHandler} from '../lib/checkout.mjs';
import {checkoutManifest} from '../lib/checkout-build.mjs';
import {stripeAmount} from '../lib/stripe.mjs';
import {fixtureStripe,fixtureStripeKey} from './fixtures/stripe-shop.mjs';

async function fixture(fn,settings={}){
 const root=await mkdtemp(path.join(os.tmpdir(),'folio-stripe-'));
 try{
  await cp(path.join(packageRoot,'template'),root,{recursive:true});
  const configFile=path.join(root,'folio.config.json');
  const config=JSON.parse(await readFile(configFile,'utf8'));
  config.commerce={...settings};
  await writeFile(configFile,JSON.stringify(config));
  await fn(await loadConfig(root));
 }finally{
  await rm(root,{recursive:true,force:true});
 }
}

test('sync paginates Stripe, groups named variants and collections, and preserves published addresses',async()=>fixture(async config=>{
 const stripe=fixtureStripe();
 const first=await syncCatalog(config,fixtureStripeKey('test'),stripe.remote);
 assert.equal(first.live,false);
 assert.deepEqual(first.products.map(product=>product.id),['group_atlantic-morning','prod_Lisbon']);
 assert.deepEqual(first.products[0].variants.map(v=>[v.title,v.amount,v.sku,v.options]),[
  ['A4','28.00','ATL-A4',{size:'A4'}],['A3','35.00','ATL-A3',{size:'A3'}],
 ]);
 assert.deepEqual(first.collections.find(c=>c.slug==='coastal-prints').products,['group_atlantic-morning']);
 assert.equal(first.collections.find(c=>c.slug==='all-prints').products.length,2);
 assert.equal(stripe.requests.filter(r=>r.url.searchParams.has('starting_after')).length,2);
 stripe.products[0].metadata.folio_group_title='A new name';
 const second=await syncCatalog(config,fixtureStripeKey('test'),stripe.remote);
 assert.equal(second.products[0].title,'A new name');
 assert.equal(second.products[0].slug,first.products[0].slug);
 await assert.rejects(syncCatalog(config,fixtureStripeKey('test'),async()=>new Response(null,{status:503})),/Stripe request failed/);
 assert.deepEqual(await readCatalog(config),second);
 assert.equal(stripeAmount(500,'JPY'),'500');
 assert.equal(stripeAmount(500,'ISK'),'5.00');
 assert.equal(stripeAmount(12340,'KWD'),'12.340');
}));

test('published shop pages are canonical, use indexed variants and keep the checkout manifest outside dist',async()=>fixture(async config=>{
 const stripe=fixtureStripe({live:true});
 await syncCatalog(config,fixtureStripeKey('live'),stripe.remote);
 const custom=await createPage(config,'shop','Our print shop','fieldwork',[{preset:'catalog',props:{collection:'coastal-prints'}}]);
 const {data,revision}=await readContent(config,custom.slug);
 data.root.props.draft=false;
 await saveContent(config,custom.slug,data,revision);
 await buildSite(config);
 const read=relative=>readFile(path.join(config.outDir,relative),'utf8');
 const sitemap=await read('sitemap.xml');
 assert.equal((sitemap.match(/example\.com\/shop\/<\/loc>/g)||[]).length,1);
 assert.match(sitemap,/shop\/products\/atlantic-morning\//);
 assert.match(sitemap,/shop\/collections\/coastal-prints\//);
 assert.doesNotMatch(sitemap,/private-product|\?variant=/);
 const product=await read('shop/products/atlantic-morning/index.html');
 assert.match(product,/rel="canonical" href="https:\/\/example\.com\/shop\/products\/atlantic-morning\/"/);
 assert.match(product,/itemtype="https:\/\/schema\.org\/ProductGroup"/i);
 assert.match(product,/itemprop="variesBy" href="https:\/\/schema\.org\/size"/i);
 assert.match(product,/itemprop="price" content="35\.00"/i);
 assert.match(product,/itemprop="priceCurrency" content="EUR"/i);
 assert.match(product,/itemprop="sku" content="ATL-A3"/i);
 assert.match(product,/src="\/folio-assets\/cart\.js"/);
 const grid=await read('shop/index.html');
 assert.match(grid,/Our print shop/);
 assert.match(grid,/Atlantic morning/);
 assert.doesNotMatch(grid,/The way home/);
 assert.match(await read('shop/collections/all-prints/index.html'),/The way home/);
 assert.match(await read('robots.txt'),/https:\/\/example\.com\/sitemap.xml/);
 const functionSource=await readFile(path.join(config.root,'netlify/functions/folio-checkout.mjs'),'utf8');
 assert.match(functionSource,/Netlify\.env\.get\("STRIPE_SECRET_KEY"\)/);
 assert.doesNotMatch(functionSource,/folioFixture|price_Private/);
 await assert.rejects(lstat(path.join(config.outDir,'netlify/functions/folio-checkout.mjs')), {code:'ENOENT'});
 await assert.rejects(syncCatalog(config,fixtureStripeKey('test'),fixtureStripe().remote),/live catalog/);
}));

test('sandbox storefront is noindex and reports complete cart sessions only after Stripe confirms payment',async()=>fixture(async config=>{
 const fixture=fixtureStripe();
 const snapshot=await syncCatalog(config,fixtureStripeKey('test'),fixture.remote);
 await buildSite(config);
 const html=await readFile(path.join(config.outDir,'shop/products/atlantic-morning/index.html'),'utf8');
 assert.match(html,/name="robots" content="noindex"/);
 assert.doesNotMatch(await readFile(path.join(config.outDir,'sitemap.xml'),'utf8'),/shop\//);
 const handler=createCheckoutHandler(checkoutManifest(config,snapshot),{
  getKey:()=>fixtureStripeKey('test'),fetcher:fixture.remote,
 });
 const id=randomUUID(),base='https://example.com';
 const req=(payload,origin=base)=>new Request(base+'/.netlify/functions/folio-checkout',{
  method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(payload),
 });
 const lines=[{id:'price_AtlanticLarge',quantity:2},{id:'price_Lisbon',quantity:1}];
 const checkout={action:'checkout',requestId:id,lines};
 assert.equal((await handler(req(checkout,'https://another.example'))).status,403);
 assert.equal((await handler(req({...checkout,lines:[{...lines[0],amount:0}]}))).status,400);
 assert.equal((await handler(req({...checkout,lines:[{...lines[0],quantity:21}]}))).status,400);
 assert.equal((await handler(req({...checkout,lines:[{id:'price_Private',quantity:1}]}))).status,409);
 assert.equal(fixture.sessions.size,0);
 assert.match((await (await handler(req(checkout))).json()).url,/checkout\.stripe\.com/);
 const sent=fixture.requests.at(-1).options;
 assert.equal(sent.body.get('line_items[0][price]'),'price_AtlanticLarge');
 assert.equal(sent.body.get('line_items[0][quantity]'),'2');
 const stripeProductId=fixture.prices.find(price=>price.id===sent.body.get('line_items[0][price]')).product;
 assert.equal(fixture.products.find(product=>product.id===stripeProductId).name,'Atlantic morning – A3');
 assert.equal(sent.body.get('line_items[1][price]'),'price_Lisbon');
 assert.equal(sent.body.get('shipping_address_collection[allowed_countries][0]'),'PT');
 assert.equal(sent.body.get('shipping_options[0][shipping_rate]'),'shr_Portugal');
 assert.equal(sent.body.get('automatic_tax[enabled]'),'true');
 assert.equal(sent.body.get('allow_promotion_codes'),'true');
 assert.match(sent.headers['Idempotency-Key'],/^folio-[0-9a-f]{64}$/);
 assert.match(sent.body.get('success_url'),/\{CHECKOUT_SESSION_ID\}/);
 const [sessionId,session]=fixture.sessions.entries().next().value;
 const status={action:'status',requestId:id,sessionId};
 assert.equal((await (await handler(req(status))).json()).status,'open');
 assert.equal((await handler(req({...status,requestId:randomUUID()}))).status,404);
 session.status='complete';
 assert.equal((await (await handler(req(status))).json()).status,'pending');
 session.payment_status='paid';
 assert.equal((await (await handler(req(status))).json()).status,'paid');
 const expired=createCheckoutHandler(checkoutManifest(config,snapshot),{
  getKey:()=>fixtureStripeKey('test'),
  fetcher:async()=>Response.json({url:'https://checkout.stripe.com/fixture',expires_at:1}),
 });
 const result=await expired(req(checkout));
 assert.equal(result.status,409);
 assert.equal((await result.json()).retryWithNewId,true);
},{shippingCountries:['PT','ES'],shippingRates:['shr_Portugal'],automaticTax:true,allowPromotionCodes:true}));

test('generated checkout protects custom function files',async()=>fixture(async config=>{
 await syncCatalog(config,fixtureStripeKey('test'),fixtureStripe().remote);
 const outside=await mkdtemp(path.join(os.tmpdir(),'folio-checkout-functions-'));
 try{
  await symlink(outside,path.join(config.root,'netlify'));
  await assert.rejects(buildSite(config),/functions directory must be inside/);
 }finally{
  await rm(outside,{recursive:true,force:true});
 }
}));
