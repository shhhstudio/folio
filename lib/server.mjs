import {createServer} from 'vite';
import sharp from 'sharp';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {Readable} from 'node:stream';
import {packageRoot} from './config.mjs';
import {readContent,saveContent,listPages,createPage,archivePage} from './store.mjs';
import {photoGalleryPath,photoGalleryStylesPath,renderPage,renderShopPage} from './render.mjs';
import {readCatalog,syncCatalog,checkoutPath,catalogReady,catalogDraft} from './catalog.mjs';
import {shopPages,cartItems} from './shop-pages.mjs';
import {checkoutManifest} from './checkout-build.mjs';
import {createCheckoutHandler} from './checkout.mjs';
import {robotsText,sitemapXml} from './seo.mjs';
import {readDesign,saveDesign} from './design.mjs';
import {comparisonPage,designThemeSchema,templatePage,isSampleMedia,photos} from '../dist/index.mjs';

async function body(req,limit){let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>limit)throw Error('Request too large');chunks.push(Buffer.from(chunk))}return Buffer.concat(chunks)}
async function library(config){
 const entries=config.demoMedia?Object.values(photos).map(({image})=>({label:path.basename(image),url:image})):[];
 async function visit(folder,prefix){for(const entry of await readdir(folder,{withFileTypes:true})){if(entry.isSymbolicLink())continue;const file=path.join(folder,entry.name),url=prefix+'/'+entry.name;if(entry.isDirectory())await visit(file,url);else if(/\.(png|webp|jpe?g|svg|avif)$/i.test(entry.name)&&!/-640\.webp$/.test(entry.name)&&entry.name!=='favicon.svg'&&(config.demoMedia||!isSampleMedia(url)))entries.push({label:entry.name,url})}}
 await visit(config.publicDir,'');return entries;
}
export async function serve(config,{stripeKey=()=>process.env.STRIPE_SECRET_KEY,stripeFetch=fetch,source=false,force=false}={}){
 let queue=Promise.resolve();
 const entry=source?'/src/editor/entry.tsx':'/folio-editor/editor.js';
 const stylesheet=source?'':'<link rel="stylesheet" href="/folio-editor/editor.css">';
 const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Folio — Editor</title>'+stylesheet+'</head><body style="margin:0"><div id="root" data-demo-media="'+Boolean(config.demoMedia)+'"></div><script type="module" src="'+entry+'"></script></body></html>';
 const plugin={name:'folio-local-editor',configureServer(server){server.middlewares.use(async(req,res,next)=>{
  const url=new URL(req.url||'/','http://127.0.0.1');
  try{
   if(url.pathname.startsWith('/api/')){
    const host=req.headers.host||'';
    if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host)){res.writeHead(403);res.end('Local access only');return}
    if(req.method!=='GET'&&(req.headers.origin!==`http://${host}`||req.headers['x-studio-request']!=='1')){res.writeHead(403);res.end('Invalid request origin');return}
    res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
    const slug=url.searchParams.get('page')||'home';
    const mutation=async fn=>{const result=queue.then(fn);queue=result.then(()=>{},()=>{});return result};
    if(url.pathname==='/api/catalog'&&req.method==='GET'){
     const state={enabled:!!config.commerce,catalog:null};
     try{state.catalog=await readCatalog(config)}catch(error){state.status=error.message}
     res.end(JSON.stringify(state));return;
    }
    if(url.pathname==='/api/catalog'&&req.method==='POST'){
     const catalog=await mutation(()=>syncCatalog(config,stripeKey(),stripeFetch));
     res.end(JSON.stringify({enabled:true,catalog}));return;
    }
    if(url.pathname==='/api/pages'&&req.method==='GET'){res.end(JSON.stringify(await listPages(config)));return}
    if(url.pathname==='/api/pages'&&req.method==='POST'){const input=JSON.parse((await body(req,4096)).toString());res.end(JSON.stringify(await mutation(()=>createPage(config,input.slug,input.title,input.template))));return}
    if(url.pathname==='/api/pages'&&req.method==='DELETE'){const input=JSON.parse((await body(req,4096)).toString());res.end(JSON.stringify(await mutation(()=>archivePage(config,input.slug))));return}
    if(url.pathname==='/api/content'&&req.method==='GET'){res.end(JSON.stringify(await readContent(config,slug)));return}
    if(url.pathname==='/api/content'&&req.method==='PUT'){const input=JSON.parse((await body(req,1024*1024)).toString()),expected=String(req.headers['if-match']||'');res.end(JSON.stringify(await mutation(()=>saveContent(config,slug,input,expected))));return}
    if(url.pathname==='/api/design'&&req.method==='GET'){res.end(JSON.stringify(await readDesign(config)));return}
    if(url.pathname==='/api/design'&&req.method==='PUT'){
      const input=JSON.parse((await body(req,8192)).toString()),expected=String(req.headers['if-match']||'');
      res.end(JSON.stringify(await mutation(()=>saveDesign(config,input,expected))));return;
    }
    if(url.pathname==='/api/media'&&req.method==='GET'){res.end(JSON.stringify(await library(config)));return}
    if(url.pathname==='/api/media'&&req.method==='POST'){
     const bytes=await body(req,12*1024*1024),name='upload-'+randomUUID()+'.webp',folder=path.join(config.publicDir,'media');await mkdir(folder,{recursive:true});
     const output=await sharp(bytes,{limitInputPixels:40_000_000}).rotate().resize({width:1600,withoutEnlargement:true}).webp({quality:82}).toBuffer();await writeFile(path.join(folder,name),output);res.end(JSON.stringify({url:'/media/'+name}));return;
    }
    res.writeHead(404);res.end(JSON.stringify({error:'Not found'}));return;
   }
   if(url.pathname===checkoutPath){
    const host=req.headers.host||'';
    if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host)){res.writeHead(403);res.end('Local access only');return;}
    const catalog=await readCatalog(config);
    if(!catalogReady(config,catalog)){res.writeHead(404);res.end();return;}
    const localUrl='http://'+host;
    const manifest=checkoutManifest({...config,url:localUrl},catalog);
    const request=new Request(localUrl+url.pathname,{
      method:req.method,headers:req.headers,
      ...(req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{}),
    });
    const checkout=createCheckoutHandler(manifest,{getKey:stripeKey,fetcher:stripeFetch});
    const response=await checkout(request);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(await response.text());return;
   }
   if(url.pathname==='/folio-assets/shop.json'||url.pathname==='/folio-assets/cart.js'){
    const catalog=await readCatalog(config);
    if(!catalogReady(config,catalog)){res.writeHead(404);res.end();return;}
    if(url.pathname.endsWith('.js')){
     res.setHeader('Content-Type','application/javascript');
     res.end(await readFile(path.join(packageRoot,'dist/client/cart.js')));
    }else{
     res.setHeader('Content-Type','application/json');
     res.setHeader('Cache-Control','no-cache');
     res.end(JSON.stringify(cartItems(catalog)));
    }
    return;
   }
   if(url.pathname===photoGalleryPath||url.pathname===photoGalleryStylesPath){
    res.setHeader('Content-Type',url.pathname.endsWith('.css')?'text/css':'application/javascript');
    res.end(await readFile(path.join(packageRoot,'dist/client',path.basename(url.pathname))));return;
   }
   const sample=/^\/folio-assets\/starter\/(coast|city|studio)\.webp$/.exec(url.pathname);
   if(sample){res.setHeader('Content-Type','image/webp');res.end(await readFile(path.join(packageRoot,'assets/starter',sample[1]+'.webp')));return}
   const preview=/^\/folio-preview\/([a-z0-9]+)\/(compare\/)?$/.exec(url.pathname);
   if(preview){
    const theme=designThemeSchema.safeParse(preview[1]);
    if(!theme.success){res.writeHead(404);res.end('Template not found');return}
    const page=preview[2]?comparisonPage(theme.data):templatePage(theme.data);
    if(url.searchParams.get('appearance')==='dark')page.root.props.theme='dark';
    res.setHeader('Content-Type','text/html');res.setHeader('Cache-Control','no-store');
    res.end(await renderPage(page,config,url.pathname));return;
   }
   if(url.pathname==='/folio-assets/grain.png'){res.setHeader('Content-Type','image/png');res.end(await readFile(path.join(packageRoot,'assets/grain.png')));return}
   if(['/folio-editor/editor.js','/folio-editor/editor.css'].includes(url.pathname)){res.setHeader('Content-Type',url.pathname.endsWith('.css')?'text/css':'application/javascript');res.end(await readFile(path.join(packageRoot,'dist/client',path.basename(url.pathname))));return}
   if(url.pathname==='/edit'||url.pathname==='/edit/'){
    res.setHeader('Content-Type','text/html');res.setHeader('Cache-Control','no-store');res.end(source?await server.transformIndexHtml(url.pathname,html):html);return;
   }
   if(url.pathname==='/sitemap.xml'){
    res.setHeader('Content-Type','application/xml; charset=utf-8');
    const [pages,catalog]=await Promise.all([listPages(config),readCatalog(config)]);
    res.end(sitemapXml(config,[
      ...pages.map(page=>({...page,draft:page.draft||(catalog&&catalogDraft(config,catalog)&&(page.slug==='shop'||page.catalog))})),
      ...shopPages(config,catalog,{customIndex:pages.some(page=>page.slug==='shop')}),
    ]));return;
   }
   if(url.pathname==='/robots.txt'){
    res.setHeader('Content-Type','text/plain; charset=utf-8');
    res.end(await robotsText(config));return;
   }
   if(url.pathname==='/shop'||url.pathname.startsWith('/shop/')){
    const [catalog,pages]=await Promise.all([readCatalog(config),listPages(config)]);
    const customIndex=pages.some(page=>page.slug==='shop');
    const normalized=url.pathname.endsWith('/')?url.pathname:url.pathname+'/';
    const page=shopPages(config,catalog,{customIndex}).find(page=>page.path===normalized);
    if(url.pathname!==normalized&&(page||(normalized==='/shop/'&&customIndex))){
     res.writeHead(308,{Location:normalized+url.search});res.end();return;
    }
    if(page){
     const {data}=await readContent(config);
     res.setHeader('Content-Type','text/html');
     res.setHeader('Cache-Control','no-store');
     res.end(await renderShopPage(page,config,data.root.props,catalog));return;
    }
   }
   if(url.pathname==='/'||/^\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(url.pathname)){
    const slug=url.pathname==='/'?'home':url.pathname.split('/')[1];
    if(!(await listPages(config)).some(page=>page.slug===slug)){res.writeHead(404);res.end('Page not found');return}
    const page=await renderPage((await readContent(config,slug)).data,config,url.pathname);
    res.setHeader('Content-Type','text/html');res.setHeader('Cache-Control','no-store');res.end(page);return;
   }
   next();
  }catch(error){res.statusCode=error.message==='CONFLICT'?409:400;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:error.message||'Request failed'}))}
 })}};
 const plugins=[plugin];
 if(source){
  const {default:react}=await import('@vitejs/plugin-react');
  plugins.push(react());
 }
 const server=await createServer({
  configFile:false,root:source?packageRoot:config.root,publicDir:config.publicDir,plugins,
  server:{host:'127.0.0.1',port:config.port,strictPort:true,
   ...(source?{fs:{allow:[packageRoot,config.publicDir]}}:{})},
  optimizeDeps:source?{force,entries:['src/editor/entry.tsx'],include:['react','react-dom/client']}:{noDiscovery:true,include:[]},
  appType:'mpa',
 });
 await server.listen();server.printUrls();return server;
}
