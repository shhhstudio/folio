import {Button, Popover} from '@chakra-ui/react';
import {useId, type ReactNode} from 'react';
import {EditorPortal} from './editor-provider';

export function EditorMenu({label, open, onOpenChange, children}: {
  label: string; open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode;
}) {
  const id = useId();
  return <Popover.Root open={open} onOpenChange={({open}) => onOpenChange(open)} lazyMount unmountOnExit
    autoFocus={false} positioning={{placement: 'bottom-start', gutter: 8, strategy: 'fixed'}}>
    <Popover.Trigger asChild>
      <Button size="sm" px="2.5" variant="ghost" id={id}>{label}</Button>
    </Popover.Trigger>
    <EditorPortal>
      <Popover.Positioner>
        <Popover.Content width={label === 'Pages' ? '18rem' : '20rem'} maxW="calc(100dvi - 24px)"
          maxH="min(72dvh, var(--available-height))" overflowY="auto" overflowX="hidden" aria-labelledby={id}>
          <Popover.Body p={label === 'Pages' ? '0' : '3'}>{children}</Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </EditorPortal>
  </Popover.Root>;
}
