import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {PreviewImagesContext} from '../design-system/editable';
import {PageContent} from '../design-system/components';
import {designVariables, type DesignSettings, type DesignTheme} from '../design-system/design';
import type {PageData} from '../design-system/schema';

export function SectionPreview({data,theme,appearance,settings,zoomedOut=false}:{
  data: PageData; theme: DesignTheme; appearance: string; settings?: DesignSettings; zoomedOut?: boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [size,setSize] = useState({width:220,height:270});
  useEffect(() => {
    const element=viewport.current, content=canvas.current;
    if(!element||!content)return;
    const measure=()=>{
      const width=element.clientWidth,height=zoomedOut?content.offsetHeight:270;
      setSize(previous=>previous.width===width&&previous.height===height?previous:{width,height});
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if(zoomedOut)observer.observe(content);
    measure();
    return () => observer.disconnect();
  }, [zoomedOut]);
  const scale=size.width/540*(zoomedOut?.5:1);
  return <div className={'section-thumbnail'+(zoomedOut?' zoomed-out':'')} ref={viewport} inert aria-hidden="true"
    style={{'--thumbnail-scale':scale,'--thumbnail-height':size.height*scale+'px'} as CSSProperties}>
    <div className="paper thumbnail-canvas" ref={canvas} data-design={theme} data-theme={appearance} data-custom-light={(settings?.palette?.paper?.light??settings?.light)?'':undefined} data-custom-dark={(settings?.palette?.paper?.dark??settings?.dark)?'':undefined} style={designVariables(settings,theme)}>
      <PreviewImagesContext.Provider value={true}><PageContent data={data}/></PreviewImagesContext.Provider>
    </div>
  </div>;
}
