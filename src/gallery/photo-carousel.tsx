import {useEffect,useId,useLayoutEffect,useRef,useState,type MouseEvent,type ReactNode} from 'react';
import ReactSlick from 'react-slick';
import {InlineMarkdown} from '../design-system/markdown';
import type {PhotoEntry} from '../design-system/schema';
import 'slick-carousel/slick/slick.css';

// Vite and the standalone build expose Slick's CommonJS export differently.
const Slider=typeof ReactSlick==='function'?ReactSlick:(ReactSlick as {default:typeof ReactSlick}).default;

function Arrow({back=false}:{back?:boolean}) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={back?'M19 12H5m7 7-7-7 7-7':'M5 12h14m-7-7 7 7-7 7'}/>
  </svg>;
}

function ExpandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>
    </svg>
  );
}

const defaultLabels={
  choose:'Choose a photo',previous:'Previous photo',next:'Next photo',
  viewer:'Photo viewer',close:'Close photo viewer',
  goTo:(index:number,total:number)=>`Go to photo ${index} of ${total}`,
  status:(index:number,total:number)=>`Photo ${index} of ${total}`,
  enlarge:(alt:string,index:number)=>alt?'View larger: '+alt:'View photo '+index,
};
type GalleryLabels=typeof defaultLabels;
type Editing={
  photo:(index:number,selected:boolean)=>ReactNode;
  caption:(index:number)=>ReactNode;
  selected?:number;
  onNavigate?:(index:number)=>void;
};
type OpenPhoto=(event:MouseEvent<HTMLElement>,index:number)=>void;

function PhotoSlider({photos,initial=0,open,close,editing,labels}:{
  photos:PhotoEntry[];
  initial?:number;
  open?:OpenPhoto;
  close?:()=>void;
  editing?:Editing;
  labels:GalleryLabels;
}) {
  const trackId=useId();
  const captionId=useId();
  const carousel=useRef<ReactSlick>(null);
  const swiped=useRef(false);
  const [position,setPosition]=useState(initial);
  const active=Math.min(position,photos.length-1);
  const selected=editing?.selected;
  useEffect(()=>{
    if(selected!==undefined&&selected>=0&&selected<photos.length&&selected!==active)carousel.current?.slickGoTo(selected,true);
  },[selected,photos.length]);
  const multiple=photos.length>1;
  const viewer=Boolean(close);
  const caption=photos[active]?.caption;
  const goTo=(index:number)=>{
    if(index>=0&&index<photos.length&&index!==active)carousel.current?.slickGoTo(index);
  };
  const status=<span className="ds-photo-status" data-photo-count role="status">{labels.status(active+1,photos.length)}</span>;
  const dots=viewer&&multiple&&<div className="ds-photo-dots" data-photo-controls role="group" aria-label={labels.choose}>
    {photos.map((_,index)=><button key={index} type="button" className="ds-photo-dot"
      aria-current={index===active||undefined} aria-controls={trackId}
      aria-label={labels.goTo(index+1,photos.length)} onClick={()=>goTo(index)}/>)}
    {status}
  </div>;
  const arrows=!viewer&&multiple&&<div className="ds-photo-navigation" data-photo-controls role="group" aria-label={labels.choose}>
    <button type="button" className="ds-photo-arrow" aria-disabled={active===0}
      aria-label={labels.previous} aria-controls={trackId} onClick={()=>goTo(active-1)}><Arrow back/></button>
    <button type="button" className="ds-photo-arrow" aria-disabled={active===photos.length-1}
      aria-label={labels.next} aria-controls={trackId} onClick={()=>goTo(active+1)}><Arrow/></button>
    {status}
  </div>;

  return <div className={`ds-photo-slick ${viewer?'is-viewer':'is-inline'}${multiple?' has-controls':''}`} onKeyDown={event=>{
    if(event.defaultPrevented||(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')||
      (event.target as HTMLElement).closest('[contenteditable]'))return;
    event.preventDefault();
    goTo(active+(event.key==='ArrowLeft'?-1:1));
  }}>
    {close&&<button type="button" className="ds-photo-close" aria-label={labels.close} autoFocus onClick={close}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="m5 5 14 14M19 5 5 19"/>
      </svg>
    </button>}
    <div id={trackId} data-photo-track onPointerDownCapture={()=>{swiped.current=false}} onClickCapture={event=>{
      if(!swiped.current||event.detail===0)return;
      swiped.current=false;event.preventDefault();event.stopPropagation();
    }}>
      <Slider ref={carousel} initialSlide={initial} beforeChange={(_,index)=>{setPosition(index);editing?.onNavigate?.(index)}} infinite={false} arrows={false}
        accessibility={false} swipeToSlide onSwipe={()=>{swiped.current=true}} speed={matchMedia('(prefers-reduced-motion: reduce)').matches?0:260}>
        {photos.map((entry,index)=><div className="ds-photo-slide" data-photo-slide key={index}>
          {editing?<div className="ds-photo-editor-slide">
            {editing.photo(index,active===index)}
            {entry.image&&<button type="button" className="ds-photo-expand" aria-haspopup="dialog" tabIndex={active===index?0:-1}
              aria-label={labels.enlarge(entry.alt,index+1)} onClick={event=>open?.(event,index)}><ExpandIcon/></button>}
          </div>:open?<a href={entry.image} data-photo-open aria-haspopup="dialog" tabIndex={active===index?0:-1}
            aria-describedby={active===index&&caption?captionId:undefined}
            aria-label={labels.enlarge(entry.alt,index+1)} onClick={event=>open(event,index)}>
            <img src={entry.image} alt={entry.alt} width="1200" height="800" loading="lazy" decoding="async" draggable={false}/>
            <span className="ds-photo-expand" aria-hidden="true"><ExpandIcon/></span>
          </a>:<img src={entry.image} alt={entry.alt} width="1200" height="800" draggable={false} loading={index===initial?'eager':'lazy'}/>}
        </div>)}
      </Slider>
    </div>
    {!viewer&&multiple&&<span className="ds-photo-progress" aria-hidden="true">
      <span style={{transform:`scaleX(${(active+1)/photos.length})`}}/>
    </span>}
    {viewer?dots:(editing||caption||arrows)&&<div className="ds-photo-meta">
      {(editing||caption)&&<p id={captionId} className="ds-label ds-photo-caption">
        {editing?editing.caption(active):<InlineMarkdown>{caption}</InlineMarkdown>}
      </p>}
      {arrows}
    </div>}
  </div>;
}

export function PhotoCarousel({photos,editing,labels=defaultLabels}:{photos:PhotoEntry[];editing?:Editing;labels?:GalleryLabels}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLElement>(null);
  const [opened,setOpened]=useState<number|null>(null);
  useLayoutEffect(()=>{
    if(opened!==null&&dialog.current&&!dialog.current.open)dialog.current.showModal();
  },[opened]);

  return <>
    <PhotoSlider photos={photos} editing={editing} labels={labels} open={(event,index)=>{
      if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||
        typeof dialog.current?.showModal!=='function')return;
      event.preventDefault();
      opener.current=event.currentTarget;
      setOpened(photos.slice(0,index).filter(photo=>photo.image).length);
    }}/>
    <dialog ref={dialog} className="ds-photo-viewer ds-photo-viewer--immersive" data-photo-dialog aria-label={labels.viewer}
      onClose={()=>{setOpened(null);opener.current?.focus({preventScroll:true});}}>
      {opened!==null&&<PhotoSlider photos={photos.filter(photo=>photo.image)} initial={opened} labels={labels} close={()=>dialog.current?.close()}/>}
    </dialog>
  </>;
}
