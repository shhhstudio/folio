import {useEditorLanguage} from './language';
import {Button, Flex, IconButton, Text} from '@chakra-ui/react';
import {useState} from 'react';
import {designThemes, themeNames, type DesignTheme} from '../design-system/design';
import {shopPageTemplates, type ShopPageTemplate} from '../design-system/library';
import {pageAddress} from './page-address';
import {PropertyInput} from './property-field';
import {PropertySelect} from './property-select';
import './pages-menu.css';

export type PageTemplate = DesignTheme | ShopPageTemplate;
export type EditorPage = {slug: string; title: string};

export function PagesMenu({pages, current, loading = false, creating = false, error = '', onCreate, onNavigate, onDelete}: {
  pages: EditorPage[]; current: string; loading?: boolean; creating?: boolean; error?: string;
  onCreate: (title: string, slug: string, template?: PageTemplate) => void;
  onNavigate: (slug: string) => void;
  onDelete?: (slug: string) => void;
}) {
  const {t}=useEditorLanguage();
  const [mode, setMode] = useState<'list' | 'create'>('list');
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [template, setTemplate] = useState<PageTemplate | ''>('');
  const slug = pageAddress(address || title);

  return <div className="editor-pages">
    <Flex as="header" align="center" justify="space-between" px="3" py="2" borderBottomWidth="1px" borderColor="border.subtle">
      <Text fontWeight="semibold">{mode === 'list' ? t("Pages") : t("Nouvelle page")}</Text>
      {mode === 'list' ?
        <IconButton size="2xs" variant="ghost" title={t("Créer une page")} aria-label={t("Créer une page")} onClick={() => setMode('create')}>+</IconButton> :
        <IconButton size="2xs" variant="ghost" aria-label={t("Retour aux pages")} onClick={() => setMode('list')}>←</IconButton>}
    </Flex>
    {mode === 'list' ? <>
      {error && <Text mx="3" mt="2" color="fg.error" role="alert">{error}</Text>}
      {loading && <Text p="3" color="fg.muted" role="status">{t("Chargement des pages…")}</Text>}
      {!loading && !pages.length && !error && <Text p="3" color="fg.muted">{t("Aucune page.")}</Text>}
      <nav aria-label={t("Pages du site")}>
        {pages.map(page => <Flex className="editor-page-entry" key={page.slug} align="center" minW="0" gap="1" px="1.5">
          <Button size="sm" h="auto" py="2" variant={page.slug === current ? 'subtle' : 'ghost'}
            className="editor-page-row" aria-current={page.slug === current ? 'page' : undefined} onClick={() => onNavigate(page.slug)}>
            <svg width="15" height="17" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <path d="M4 2h8l4 4v14H4zM12 2v5h4M7 11h6M7 15h6"/>
            </svg>
            <span><strong>{page.title}</strong><small>{page.slug === 'home' ? '/' : '/' + page.slug + '/'}</small></span>
          </Button>
          {page.slug !== 'home' && onDelete && <IconButton size="2xs" variant="ghost" aria-label={t('Supprimer {name}',{name:page.title})}
            title={t("Supprimer (récupérable)")} onClick={() => onDelete(page.slug)}>×</IconButton>}
        </Flex>)}
      </nav>
    </> : <form onSubmit={event => {event.preventDefault(); onCreate(title, slug, template || undefined);}}>
      <PropertyInput label={t("Nom de la page")} autoFocus required value={title} placeholder={t("À propos")}
        onChange={event => setTitle(event.target.value)} disabled={creating}/>
      <PropertyInput label={t("Adresse")} value={address} placeholder={pageAddress(title) || 'a-propos'}
        onChange={event => setAddress(event.target.value)} disabled={creating}/>
      <PropertySelect label={t("Modèle")} value={template || 'simple'} disabled={creating}
        options={[{value: 'simple', label: t("Page simple")}, ...Object.entries(shopPageTemplates).map(([value,label]) => ({value,label:t(label)})),
          ...designThemes.map(value => ({value, label: themeNames[value]}))]}
        onChange={value => setTemplate(value === 'simple' ? '' : value as PageTemplate)}/>
      <Text color="fg.muted" textStyle="xs">{slug ? '/' + slug + '/' : t("L’adresse est créée à partir du nom.")}</Text>
      {error && <Text color="fg.error" textStyle="sm" role="alert">{error}</Text>}
      <Button type="submit" size="sm" loading={creating} disabled={!title.trim() || !slug}>{t("Créer la page")}</Button>
    </form>}
  </div>;
}
