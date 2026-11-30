import {useEditorLanguage} from './language';
import {SimpleGrid} from '@chakra-ui/react';
import {checkoutUrl, currencies, productPrice, type Product} from '../design-system/schema';
import type {EditorPage} from './pages-menu';
import {PropertyInput} from './property-field';
import {PropertySelect} from './property-select';

export function ProductProperties({product, pages, onChange}: {
  product: Product;
  pages: EditorPage[];
  onChange: (field: keyof Product, value: string) => void;
}) {
  const {t}=useEditorLanguage();
  const pageOptions = pages.map(page => ({value:page.slug, label:page.title}));
  if (product.detailPage && !pages.some(page => page.slug === product.detailPage)) {
    pageOptions.push({value:product.detailPage, label:'/' + product.detailPage + '/'});
  }

  return <>
    <PropertyInput label={t("Lien de paiement")} inputMode="url" spellCheck={false} value={product.href} placeholder="https://…"
      hint={t("Colle le lien de paiement Stripe, Mollie ou PayPal.")}
      error={checkoutUrl.safeParse(product.href).success ? undefined : t("Saisis un lien HTTPS complet.")}
      onChange={event => onChange('href',event.target.value)}/>
    <SimpleGrid columns={2} gap="3">
      <PropertyInput label={t("Prix affiché")} inputMode="decimal" value={product.price} placeholder="35"
        error={productPrice.safeParse(product.price).success ? undefined : t("Indique un montant, par exemple 35,50.")}
        onChange={event => onChange('price',event.target.value.replace(',','.'))}/>
      <PropertySelect label={t("Devise")} value={product.currency} values={currencies} onChange={value => onChange('currency',value)}/>
    </SimpleGrid>
    <PropertySelect label={t("Page du produit")} value={product.detailPage || '-'}
      options={[{value:'-', label:t("Aucune")},...pageOptions]}
      onChange={value => onChange('detailPage',value === '-' ? '' : value)}/>
    <PropertySelect label={t("Illustration")} value={product.media} values={['none','scribble','discs','image']}
      onChange={value => onChange('media',value)}/>
  </>;
}
