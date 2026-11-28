import {Box, Flex, Select, createListCollection} from '@chakra-ui/react';
import {fontNames, themeNames} from '../design-system/design';
import {EditorPortal} from './editor-provider';

const names: Record<string, string> = {
  ...fontNames, ...themeNames, theme: 'Par défaut', standard: 'Standard', statement: 'Déclaration',
  quote: 'Citation', cta: 'Invitation', masthead: 'Masthead', billboard: 'Grande photo', split: 'Texte / visuel',
  grid: 'Grille', feature: 'Article à la une', list: 'Liste', gallery: 'Galerie', steps: 'Étapes', accordion: 'Questions / réponses',
  none: 'None', discs: 'Color shapes', scribble: 'Line', image: 'Photography', compact: 'Compact', normal: 'Normal', airy: 'Aéré',
};
type Option = {value: string; label: string; swatch?: string};

export function PropertySelect({label, value, values, options, onChange, disabled}: {
  label: string;
  value: string;
  values?: readonly string[];
  options?: Option[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const collection = createListCollection<Option>({items: options ?? (values ?? []).map(value => ({value, label: names[value] ?? value}))});
  const selected = collection.find(value);

  function swatch(color?: string) {
    return color && <Box aria-hidden="true" w="3.5" h="3.5" flexShrink={0} bg={color} borderWidth="1px" borderColor="border" rounded="sm"/>;
  }

  return <Select.Root size="sm" gap="1.5" minW="0" collection={collection} value={[value]} disabled={disabled}
    onValueChange={({value: [next]}) => {if (next !== undefined) onChange(next);}}
    positioning={{strategy: 'fixed', sameWidth: true}}>
    <Select.Label>{label}</Select.Label>
    <Select.Control>
      <Select.Trigger gap="2" justifyContent="flex-start">
        {swatch(selected?.swatch)}
        <Select.ValueText flex="1" minW="0" maxW="none"/>
        <Select.Indicator/>
      </Select.Trigger>
    </Select.Control>
    <EditorPortal>
      <Select.Positioner>
        <Select.Content maxH="56" borderWidth="1px" borderColor="border">
          {collection.items.map(option => <Select.Item key={option.value} item={option}>
            <Flex align="center" gap="2" minW="0">
              {swatch(option.swatch)}<Select.ItemText truncate>{option.label}</Select.ItemText>
            </Flex>
            <Select.ItemIndicator/>
          </Select.Item>)}
        </Select.Content>
      </Select.Positioner>
    </EditorPortal>
  </Select.Root>;
}
