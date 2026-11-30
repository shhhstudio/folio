import {useEditorLanguage} from './language';
import type {resolvePalette, Tone} from '../design-system/design';
import {PropertySelect} from './property-select';

export function PaletteSelect({palette, appearance, value, onChange, customNames}: {
  palette: ReturnType<typeof resolvePalette>;
  appearance: 'light' | 'dark';
  value: Tone;
  customNames?: Partial<Record<Tone,{name?:string}>>;
  onChange: (tone: Tone) => void;
}) {
  const {t}=useEditorLanguage();
  return <PropertySelect label={t("Couleur")} value={value}
    options={palette.map(entry => ({value: entry.id, label: customNames?.[entry.id]?.name?.trim()||t(entry.name), swatch: entry[appearance].background}))}
    onChange={tone => onChange(tone as Tone)}/>;
}
