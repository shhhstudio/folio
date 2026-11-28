import type {resolvePalette, Tone} from '../design-system/design';
import {PropertySelect} from './property-select';

export function PaletteSelect({palette, appearance, value, onChange}: {
  palette: ReturnType<typeof resolvePalette>;
  appearance: 'light' | 'dark';
  value: Tone;
  onChange: (tone: Tone) => void;
}) {
  return <PropertySelect label="Couleur" value={value}
    options={palette.map(entry => ({value: entry.id, label: entry.name, swatch: entry[appearance].background}))}
    onChange={tone => onChange(tone as Tone)}/>;
}
