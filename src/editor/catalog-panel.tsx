import {Button, Link, Stack, Text} from '@chakra-ui/react';
import type {Catalog} from '../design-system/catalog-schema';
import {collectionPath,shopPath} from '../design-system/shop';

export type CatalogState = {enabled:boolean;catalog:Catalog|null;status?:string};

export function CatalogPanel({state,busy,status,onSync}:{
  state:CatalogState;busy:boolean;status:string;onSync:()=>void;
}){
  const catalog=state.catalog;
  const products=catalog?.products.length??0;
  const variantCount=catalog?.products.reduce((count,product)=>count+product.variants.length,0)??0;
  return <div className="option-fields">
    <Text>Le catalogue utilise les produits et les prix actifs de Stripe.</Text>
    <Button size="sm" justifySelf="start" loading={busy} onClick={onSync}>Synchroniser Stripe</Button>
    {status||state.status?<Text role="status" color="fg.muted">{status||state.status}</Text>:null}
    {catalog&&<Stack gap="2">
      <Text fontWeight="semibold">{catalog.live?'Stripe · Production':'Stripe · Test'} · {catalog.currency}</Text>
      <Text color="fg.muted">{products} produits · {variantCount} options · {catalog.collections.length} collections</Text>
      {products>0&&<Link href={shopPath} target="_blank" rel="noreferrer">Voir la boutique ↗</Link>}
      {catalog.collections.map(collection=><Link key={collection.slug} href={collectionPath(collection.slug)} target="_blank" rel="noreferrer">
        {collection.title} ({collection.products.length})
      </Link>)}
    </Stack>}
  </div>;
}
