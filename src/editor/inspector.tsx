import {useEditorLanguage} from './language';
import {Box, Breadcrumb, Button, CloseButton, Flex} from '@chakra-ui/react';
import type {ReactNode} from 'react';

export function Inspector({
  title, context, label, closeLabel, onClose, onBack, dock, focusClose = false, className = '', children,
}: {
  title: string; context?: string; label?: string; closeLabel?: string;
  onClose?: () => void; onBack?: () => void;
  dock?: ReactNode; focusClose?: boolean; className?: string; children: ReactNode;
}) {
  const {t}=useEditorLanguage();
  return <Box as="aside" className={`section-options ${className}`} role="dialog" aria-label={label ?? title}
    bg="bg.panel" color="fg" borderWidth="1px" borderStyle="solid" borderColor="border" rounded="l2" shadow="sm">
    <Flex as="header" align="center" justify="space-between" gap="3" flexShrink={0} minH="14"
      px="var(--editor-panel-gutter)">
      <Breadcrumb.Root size="sm" minW="0" aria-label={t("Panneau de propriétés")}>
        <Breadcrumb.List flexWrap="nowrap" minW="0">
          {context && <>
            <Breadcrumb.Item flexShrink={0}>
              {onBack ? <Button type="button" size="2xs" variant="ghost" color="fg.muted" onClick={onBack}
                aria-label={t('Retour à {name}',{name:context})}>{context}</Button> : context}
            </Breadcrumb.Item>
            <Breadcrumb.Separator flexShrink={0}/>
          </>}
          <Breadcrumb.Item minW="0">
            <Breadcrumb.CurrentLink as="span" truncate fontWeight="semibold" title={title}>{title}</Breadcrumb.CurrentLink>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>
      {(dock || onClose) && <Flex align="center" gap="0.5" flexShrink={0} me="-1">
        {dock}
        {onClose && <CloseButton size="2xs" aria-label={closeLabel??t('Fermer')} title={closeLabel??t('Fermer')} autoFocus={focusClose} onClick={onClose}/>}
      </Flex>}
    </Flex>
    {children}
  </Box>;
}
