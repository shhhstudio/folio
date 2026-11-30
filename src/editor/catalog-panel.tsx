import {useEditorLanguage} from './language';
import {Button, Link, Stack, Text} from '@chakra-ui/react';
import type {Catalog} from '../design-system/catalog-schema';
import {collectionPath,shopPath} from '../design-system/shop';

export type CatalogState = {enabled:boolean;catalog:Catalog|null;status?:string};

export function CatalogPanel({state,busy,status,onSync}:{
  state:CatalogState;busy:boolean;status:string;onSync:()=>void;
}){
  const {t}=useEditorLanguage();
  const catalog=state.catalog;
  const products=catalog?.products.length??0;
  const variantCount=catalog?.products.reduce((count,product)=>count+product.variants.length,0)??0;
  return <div className="option-fields">
    <Text>{t("Le catalogue utilise les produits et les prix actifs de Stripe.")}</Text>
    <Button size="sm" justifySelf="start" loading={busy} onClick={onSync}>{t("Synchroniser Stripe")}</Button>
    {status||state.status?<Text role="status" color="fg.muted">{status||t(state.status??'')}</Text>:null}
    {catalog&&<Stack gap="2">
      <Text fontWeight="semibold">{catalog.live?t("Stripe · Production"):t("Stripe · Test")} · {catalog.currency}</Text>
      <Text color="fg.muted">{t('Produits : {products} · Options : {options} · Collections : {collections}',{products,options:variantCount,collections:catalog.collections.length})}</Text>
      {products>0&&<Link href={shopPath} target="_blank" rel="noreferrer">{t("Voir la boutique ↗")}</Link>}
      {catalog.collections.map(collection=><Link key={collection.slug} href={collectionPath(collection.slug)} target="_blank" rel="noreferrer">
        {collection.title} ({collection.products.length})
      </Link>)}
    </Stack>}
  </div>;
}
