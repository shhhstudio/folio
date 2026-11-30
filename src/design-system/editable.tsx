import {InlineMarkdown} from './markdown';
import {createContext,useContext,type ReactNode} from 'react';
import type {PhotoEntry} from './schema';
export type EditableProps={field:string;value:string;multiline?:boolean;images?:boolean;children?:ReactNode};
// Optional adapter. Public rendering and Storybook need no editing dependency.
export const EditingContext=createContext<((props:EditableProps)=>ReactNode)|null>(null);
export function Editable(props:EditableProps){const render=useContext(EditingContext);return render?<>{render(props)}</>:<>{props.children??<InlineMarkdown>{props.value}</InlineMarkdown>}</>}

export const PreviewImagesContext=createContext(false);
export const OfferRowsContext=createContext<((rowIndex:number,itemIndex?:number)=>ReactNode)|null>(null);
export const PhotoEditorLabelContext=createContext('Modifier la photo');
export type GalleryEntry={entry:PhotoEntry;field:string};
export const GalleryEditingContext=createContext<((entries:GalleryEntry[])=>ReactNode)|null>(null);

export const PhotoEditingContext=createContext<((field:string)=>void)|null>(null);
export function EditablePhoto({field,children,tabIndex=0}:{field:string;children:ReactNode;tabIndex?:number}){const edit=useContext(PhotoEditingContext);const label=useContext(PhotoEditorLabelContext);return edit?<div className="editable-photo" role="button" tabIndex={tabIndex} aria-label={label} onClick={e=>{e.stopPropagation();edit(field)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();edit(field)}}}>{children}</div>:<>{children}</>}

export function WhenEditingOrPresent({value,children}:{value:unknown;children:ReactNode}){const editing=useContext(EditingContext);return value||editing?<>{children}</>:null}
