import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {PreviewImagesContext} from '../design-system/editable';
import {PageContent} from '../design-system/components';
import {designVariables, type DesignSettings, type DesignTheme} from '../design-system/design';
import type {PageData} from '../design-system/schema';

export function SectionPreview({data,theme,appearance,settings}:{
  data: PageData; theme: DesignTheme; appearance: string; settings?: DesignSettings;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(220);
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div className="section-thumbnail" ref={viewport} inert aria-hidden="true"
    style={{'--thumbnail-scale':width/540} as CSSProperties}>
    <div className="paper thumbnail-canvas" data-design={theme} data-theme={appearance} data-custom-light={(settings?.palette?.paper?.light??settings?.light)?'':undefined} data-custom-dark={(settings?.palette?.paper?.dark??settings?.dark)?'':undefined} style={designVariables(settings,theme)}>
      <PreviewImagesContext.Provider value={true}><PageContent data={data}/></PreviewImagesContext.Provider>
    </div>
  </div>;
}
