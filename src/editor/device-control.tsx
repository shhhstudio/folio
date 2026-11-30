import {useEditorLanguage} from './language';
import {SegmentGroup} from '@chakra-ui/react';

export type PreviewDevice = 'desktop' | 'tablet' | 'mobile';
const labels = {desktop: 'Ordinateur', tablet: 'Tablette', mobile: 'Mobile'};

export function DeviceControl({value, onChange}: {value: PreviewDevice; onChange: (value: PreviewDevice) => void}) {
  const {t}=useEditorLanguage();
  return <SegmentGroup.Root className="device-control" size="xs" value={value}
    aria-label={t("Taille de l’aperçu")} onValueChange={({value}) => value && onChange(value as PreviewDevice)}>
    <SegmentGroup.Indicator/>
    {(['desktop', 'tablet', 'mobile'] as const).map(device =>
      <SegmentGroup.Item key={device} value={device} px="2" title={t(labels[device])}>
        <SegmentGroup.ItemText><svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4" fill="none" aria-hidden="true">{device==='desktop'?<><rect x="3" y="4" width="18" height="13" rx="1"/><path d="M9 21h6m-3-4v4"/></>:<><rect x={device==='tablet'?5:7} y="2" width={device==='tablet'?14:10} height="20" rx="2"/><path d="M11 19h2"/></>}</svg></SegmentGroup.ItemText>
        <SegmentGroup.ItemHiddenInput aria-label={t(labels[device])}/>
      </SegmentGroup.Item>)}
  </SegmentGroup.Root>;
}
