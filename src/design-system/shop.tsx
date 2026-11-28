import {createContext} from 'react';
import {variantDimensions} from './catalog-schema';
import type {Catalog, CatalogProduct, CatalogVariant} from './catalog-schema';

export const CatalogContext = createContext<Catalog|null>(null);
export const shopPath = '/shop/';
export const productPath = (slug:string) => shopPath+'products/'+slug+'/';
export const collectionPath = (slug:string) => shopPath+'collections/'+slug+'/';
const cartLimit = 20;

function formatPrice(amount:string,currency:string) {
  return new Intl.NumberFormat('en',{style:'currency',currency,maximumFractionDigits:3}).format(Number(amount));
}

export function CollectionLinks({collections}:{collections:Catalog['collections']}) {
  if (!collections.length) return null;
  return <nav aria-label="Collections" className="ds-shop-collections">
    <ul>{collections.map(collection=><li key={collection.slug}>
      <a href={collectionPath(collection.slug)}>{collection.title}<span aria-hidden="true"> ↗</span></a>
    </li>)}</ul>
  </nav>;
}

export function CatalogGrid({catalog, collection, heading:Heading='h2'}: {
  catalog:Catalog; collection?:Catalog['collections'][number]; heading?:'h2'|'h3';
}) {
  const ids = collection && new Set(collection.products);
  const products = ids ? catalog.products.filter(product=>ids.has(product.id)) : catalog.products;
  return <ul className="ds-shop-grid">
    {products.map(product=>{
      const lowest = product.variants.reduce((min,variant)=>Number(variant.amount)<Number(min.amount)?variant:min);
      const varies = product.variants.some(variant=>variant.amount!==lowest.amount);
      return <li key={product.id}>
        <article>
          <a className="ds-shop-tile" href={productPath(product.slug)}>
            {product.images[0]&&<img src={product.images[0]} alt="" loading="lazy" decoding="async" width="800" height="600"/>}
            <Heading className="ds-product-title">{product.title}</Heading>
          </a>
          <p className="ds-shop-grid-price">{varies?'From ':''}{formatPrice(lowest.amount,catalog.currency)}</p>
          {product.variants.length===1?
            <form data-add-to-cart hidden>
              <input type="hidden" name="variant" value={lowest.id}/>
              <button type="submit" className="ds-cta ds-cta-link">Add to cart<span aria-hidden="true">+</span></button>
            </form>:
            <a className="ds-shop-options-link" href={productPath(product.slug)}>Choose options</a>}
        </article>
      </li>;
    })}
  </ul>;
}

function ShopBreadcrumb({title}:{title:string}) {
  return <nav aria-label="Breadcrumb" className="ds-shop-breadcrumb">
    <ol itemScope itemType="https://schema.org/BreadcrumbList">
      <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
        <a itemProp="item" href={shopPath}><span itemProp="name">Shop</span></a>
        <meta itemProp="position" content="1"/>
      </li>
      <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" aria-current="page">
        <span itemProp="name">{title}</span>
        <meta itemProp="position" content="2"/>
      </li>
    </ol>
  </nav>;
}

export function ShopIndex({catalog,title,collection}:{
  catalog:Catalog;title:string;collection?:Catalog['collections'][number];
}) {
  return <section className="ds-section tone-paper ds-shop-index">
    <div className="ds-container">
      {collection&&<ShopBreadcrumb title={title}/>}
      <h1 className="ds-heading">{title}</h1>
      {!collection&&<CollectionLinks collections={catalog.collections}/>}
      <CatalogGrid catalog={catalog} collection={collection}/>
    </div>
  </section>;
}

function Variant({variant,product,currency,selected,single,grouped}:{
  variant:CatalogVariant;product:CatalogProduct;currency:string;selected:boolean;single:boolean;grouped:boolean;
}) {
  const url=productPath(product.slug)+'?variant='+encodeURIComponent(variant.id);
  const offer=<div itemProp="offers" itemScope itemType="https://schema.org/Offer">
    <meta itemProp="price" content={variant.amount}/>
    <meta itemProp="priceCurrency" content={currency}/>
    <link itemProp="url" href={url}/>
    {!grouped&&variant.sku&&<meta itemProp="sku" content={variant.sku}/>}
    {single?
      <p className="ds-shop-price">
        <input type="hidden" name="variant" value={variant.id}/>
        {variant.title!=='Standard'&&<span>{variant.title} · </span>}{formatPrice(variant.amount,currency)}
      </p>:
      <label className="ds-shop-variant">
        <input type="radio" name="variant" value={variant.id} defaultChecked={selected} required/>
        <span itemProp="name">{variant.title}</span><span>{formatPrice(variant.amount,currency)}</span>
      </label>}
  </div>;
  if(!grouped)return offer;
  return <div itemProp="hasVariant" itemScope itemType="https://schema.org/Product">
    <meta itemProp="name" content={product.title+' – '+variant.title}/>
    <meta itemProp="sku" content={variant.sku||variant.id}/>
    {product.images[0]&&<link itemProp="image" href={product.images[0]}/>}
    <link itemProp="url" href={url}/>
    {Object.entries(variant.options).map(([name,value])=><meta key={name} itemProp={name} content={value}/>)}
    {offer}
  </div>;
}

export function ShopProduct({product,catalog}: {product:CatalogProduct; catalog:Catalog}) {
  const [cover,...gallery]=product.images;
  const single=product.variants.length===1;
  const variesBy=variantDimensions.filter(dimension=>
    product.variants.every(variant=>variant.options[dimension])&&
    new Set(product.variants.map(variant=>variant.options[dimension])).size>1);
  const grouped=variesBy.length>0;
  return <section className="ds-section tone-paper ds-shop-detail">
    <div className="ds-container">
      <ShopBreadcrumb title={product.title}/>
      <article className={'ds-shop-product'+(cover?'':' ds-shop-no-photo')} itemScope itemType={grouped?'https://schema.org/ProductGroup':'https://schema.org/Product'}>
        {grouped&&<><meta itemProp="productGroupID" content={product.id}/>
          {variesBy.map(dimension=><link key={dimension} itemProp="variesBy" href={'https://schema.org/'+dimension}/>)}</>}
        {cover&&<div className="ds-shop-photos">
          <img itemProp="image" src={cover} alt={product.title} width="1200" height="900"/>
          {gallery.length>0&&<ul>{gallery.map((photo,index)=><li key={index}>
            <img itemProp="image" src={photo} alt={product.title+' – '+(index+2)} width="800" height="600" loading="lazy"/>
          </li>)}</ul>}
        </div>}
        <div>
          <h1 className="ds-heading" itemProp="name">{product.title}</h1>
          {product.description&&<p className="ds-shop-description" itemProp="description">{product.description}</p>}
          <form data-add-to-cart>
            <fieldset className="ds-shop-variants">
              {!single&&<legend>Choose an option</legend>}
              {product.variants.map((variant,index)=><Variant key={variant.id} variant={variant} product={product}
                currency={catalog.currency} selected={index===0} single={single} grouped={grouped}/>)}
            </fieldset>
            <div className="ds-shop-add" data-shop-enable hidden>
              <label>Quantity <input name="quantity" type="number" min="1" max={cartLimit} defaultValue="1" required/></label>
              <button type="submit" className="ds-cta ds-cta-solid">Add to cart<span aria-hidden="true">+</span></button>
            </div>
          </form>
          <noscript><p>Enable JavaScript to add items to your cart.</p></noscript>
        </div>
      </article>
    </div>
  </section>;
}

export function CartDialog() {
  return <>
    <p className="ds-cart-notice" data-cart-notice role="status" hidden/>
    <dialog className="ds-cart" data-cart aria-labelledby="folio-cart-title">
      <form method="dialog" className="ds-cart-head">
        <h2 id="folio-cart-title">Your cart</h2>
        <button type="submit" aria-label="Close cart">×</button>
      </form>
      <p data-cart-empty>Your cart is empty.</p>
      <ul data-cart-items className="ds-cart-items"/>
      <p data-cart-error role="alert" hidden/>
      <div data-cart-actions hidden>
        <p>Stripe shows the final total and any delivery charges at checkout.</p>
        <button type="button" className="ds-cta ds-cta-solid" data-cart-checkout>Continue to checkout<span aria-hidden="true">↗</span></button>
      </div>
    </dialog>
  </>;
}
