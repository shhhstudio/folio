import {useEditorLanguage} from './language';
import {Accordion, Box, Button, ColorPicker, Flex, Input, Link, Slider, Tabs, parseColor} from '@chakra-ui/react';
import {useState} from 'react';
import {EditorPortal} from './editor-provider';
import {PropertyCheckbox} from './property-field';
import {designThemes, fontNames, themeNames, resolvePalette, type Tone, type DesignSettings, type DesignTheme} from '../design-system/design';
import {templateDescriptions, templatePage} from '../design-system/templates';
import {PropertyChoice} from './property-choice';
import {PropertySelect} from './property-select';
import {SectionPreview} from './section-preview';
import './design-panel.css';

type Props = {
  theme: DesignTheme;
  appearance: 'auto'|'light'|'dark';
  settings?: DesignSettings;
  dirty: boolean;
  saving: boolean;
  status: string;
  showDemo?: boolean;
  ready?: boolean;
  onTheme: (theme: DesignTheme) => void;
  onAppearance: (appearance: Props['appearance']) => void;
  onSettings: (settings: DesignSettings) => void;
  onSave: () => void;
};

function DesignRange({label,min,max,step=1,value,display,onChange}:{
  label:string;min:number;max:number;step?:number;value:number;display:string;onChange:(value:number)=>void;
}) {
  return <Slider.Root value={[value]} min={min} max={max} step={step} size="sm" colorPalette="teal"
    onValueChange={({value: [next]}) => onChange(next)} className="design-range">
    <Slider.Label>{label}</Slider.Label>
    <Flex align="center" gap="2" minW="0">
      <Box borderWidth="1px" borderColor="border" rounded="l2" px="2.5" h="9" flex="1" minW="0"
        display="flex" alignItems="center">
        <Slider.Control w="full">
          <Slider.Track><Slider.Range/></Slider.Track>
          <Slider.Thumb index={0}><Slider.HiddenInput/></Slider.Thumb>
        </Slider.Control>
      </Box>
      <Slider.ValueText h="9" minW="16" display="flex" alignItems="center" justifyContent="center"
        lineHeight="short" whiteSpace="nowrap" px="2" borderWidth="1px"
        borderColor="border" rounded="l2" fontVariantNumeric="tabular-nums">{display}</Slider.ValueText>
    </Flex>
  </Slider.Root>;
}

function DesignColor({label, value, onChange}: {label: string; value: string; onChange: (value: string) => void}) {
  const {t}=useEditorLanguage();
  const [pickerColor, setPickerColor] = useState(() => parseColor(value).toFormat('hsba'));
  const hex = value.toLowerCase();
  // A gray hex value cannot represent the hue currently selected in the picker.
  const color = pickerColor.toString('hex').toLowerCase() === hex ? pickerColor : parseColor(value).toFormat('hsba');

  return <ColorPicker.Root value={color} onValueChange={({value: next}) => {
    const nextHex = next.toString('hex').toLowerCase();
    if (nextHex === hex && next.getFormat() === 'rgba') return;
    setPickerColor(next.toFormat('hsba'));
    if (nextHex !== hex) onChange(nextHex);
  }} format="hsba" size="xs" w="8" justifySelf="center" aria-label={label}
    positioning={{strategy: 'fixed', placement: 'bottom-end'}}>
    <ColorPicker.Trigger aria-label={label} title={value.toUpperCase()} w="8" h="8" p="1" borderColor="border">
      <ColorPicker.ValueSwatch rounded="sm"/>
    </ColorPicker.Trigger>
    <EditorPortal>
      <ColorPicker.Positioner>
        <ColorPicker.Content borderWidth="1px" borderColor="border">
          <ColorPicker.Area>
            <ColorPicker.AreaBackground/>
            <ColorPicker.AreaThumb/>
          </ColorPicker.Area>
          <ColorPicker.ChannelSlider channel="hue">
            <ColorPicker.ChannelSliderTrack/>
            <ColorPicker.ChannelSliderThumb/>
          </ColorPicker.ChannelSlider>
          <ColorPicker.ChannelInput channel="hex" aria-label={t("Code hexadécimal")}/>
        </ColorPicker.Content>
      </ColorPicker.Positioner>
    </EditorPortal>
  </ColorPicker.Root>;
}

export function DesignPanel({theme,appearance,settings,dirty,saving,status,showDemo=true,ready=true,onTheme,onAppearance,onSettings,onSave}:Props) {
  const {t}=useEditorLanguage();
  const values = settings ?? {};
  const palette = resolvePalette(theme,values);
  const updateTone = (id:Tone, patch:NonNullable<DesignSettings['palette']>[Tone])=>
    onSettings({...values,palette:{...values.palette,[id]:{...values.palette?.[id],...patch}}});
  const set = <Key extends keyof DesignSettings>(key:Key,value:DesignSettings[Key])=>onSettings({...values,[key]:value});
  return <>
    <div className="option-fields design-fields">
      <Tabs.Root defaultValue="styles" size="sm" lazyMount unmountOnExit>
        <Tabs.List>
          <Tabs.Trigger value="styles">{t("Styles")}</Tabs.Trigger>
          <Tabs.Trigger value="templates">{t("Modèles")}</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="templates" className="template-field">
        <div className="template-grid">
          {designThemes.map(id=>{
            const data=templatePage(id);
            return <div className="library-item" key={id}>
              <SectionPreview data={{...data,content:data.content.slice(0,1)}} theme={id} appearance={appearance} settings={id===theme?values:undefined}/>
              <Button size="sm" variant="ghost" type="button" className="library-select" aria-pressed={id===theme} onClick={()=>onTheme(id)} title={templateDescriptions[id]}>
                <span>{themeNames[id]}</span>{id===theme&&<span aria-hidden="true">✓</span>}
              </Button>
            </div>;
          })}
        </div>
        {showDemo&&<Link color="fg.muted" fontSize="xs" href={'/folio-preview/'+theme+'/' + (appearance==='dark'?'?appearance=dark':'')}
          target="_blank" rel="noreferrer">{t('Voir la démo {theme} ↗',{theme:themeNames[theme]})}</Link>}
      </Tabs.Content>
        <Tabs.Content value="styles" className="design-styles">
      <PropertyChoice label={t("Apparence de cette page")} value={appearance} values={['light','dark','auto']}
        onChange={value=>onAppearance(value as Props['appearance'])}/>
      <fieldset className="design-palette">
        <legend>{t('Palette de {theme}',{theme:themeNames[theme]})}</legend>
        <div className="palette-columns" aria-hidden="true"><span>{t("Nom")}</span><span>{t("Clair")}</span><span>{t("Sombre")}</span></div>
        {palette.map((entry,index)=><div className="palette-row" key={entry.id}>
          <Input size="xs" className="palette-name" type="text" maxLength={36} aria-label={t('Nom de la couleur {number}',{number:index+1})}
            value={values.palette?.[entry.id]?.name??t(entry.name)} onChange={event=>updateTone(entry.id,{name:event.target.value})}/>
          {(['light','dark'] as const).map(mode=><DesignColor key={mode}
            label={`${values.palette?.[entry.id]?.name??t(entry.name)} · ${t(mode==='light'?'Clair':'Sombre')}`} value={entry[mode].background}
            onChange={value=>updateTone(entry.id,{[mode]:value})}/>)}
        </div>)}
      </fieldset>
      <Accordion.Root multiple size="sm" variant="plain">
        <Accordion.Item value="typography" borderTopWidth="1px" borderColor="border.subtle">
          <Accordion.ItemTrigger>{t("Typographie")}<Accordion.ItemIndicator/></Accordion.ItemTrigger>
          <Accordion.ItemContent><Accordion.ItemBody>
      <fieldset className="design-type" aria-label={t("Typographie")}>
        <PropertySelect label={t("Titres")} value={values.displayFont??'theme'} values={['theme',...Object.keys(fontNames)]}
          onChange={value=>set('displayFont',value==='theme'?undefined:value as DesignSettings['displayFont'])}/>
        <PropertySelect label={t("Texte")} value={values.bodyFont??'theme'} values={['theme',...Object.keys(fontNames)]}
          onChange={value=>set('bodyFont',value==='theme'?undefined:value as DesignSettings['bodyFont'])}/>
        <DesignRange label={t("Taille des titres")} min={80} max={120} step={5} value={values.scale??100}
          display={(values.scale??100)+' %'} onChange={value=>set('scale',value)}/>
      </fieldset>
          </Accordion.ItemBody></Accordion.ItemContent>
        </Accordion.Item>
        <Accordion.Item value="layout" borderTopWidth="1px" borderColor="border.subtle">
          <Accordion.ItemTrigger>{t("Mise en page")}<Accordion.ItemIndicator/></Accordion.ItemTrigger>
          <Accordion.ItemContent><Accordion.ItemBody>
      <fieldset className="design-layout" aria-label={t("Mise en page")}>
        <DesignRange label={t("Espacement vertical")} min={65} max={135} step={5} value={values.spacing??100}
          display={(values.spacing??100)+' %'} onChange={value=>set('spacing',value)}/>
        <DesignRange label={t("Largeur maximale")} min={56} max={96}
          value={values.width??({neutral:72,paper90:72,gazette:72,aperture:86,fieldwork:82}[theme])}
          display={values.width===undefined?t("Modèle"):values.width+' rem'} onChange={value=>set('width',value)}/>
        <DesignRange label={t("Arrondi")} min={0} max={32} value={values.radius??(theme==='fieldwork'?12:0)}
          display={values.radius===undefined?t("Modèle"):values.radius+' px'} onChange={value=>set('radius',value)}/>
        <PropertyCheckbox label={t("Grain de papier")} checked={values.grain??(theme==='paper90')} onChange={value=>set('grain',value)}/>
      </fieldset>
          </Accordion.ItemBody></Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>
        </Tabs.Content>
      </Tabs.Root>
    </div>
    <footer className="design-panel-footer">
      <small role="status">{status || t("Partagé par les pages qui utilisent ce modèle.")}</small>
      <div>
        <Button size="sm" variant="ghost" type="button" onClick={()=>onSettings({})} disabled={!Object.keys(values).length}>{t("Réinitialiser")}</Button>
        <Button size="sm" type="button" disabled={!ready||!dirty} loading={saving} onClick={onSave}>{t("Enregistrer le design")}</Button>
      </div>
    </footer>
  </>;
}
