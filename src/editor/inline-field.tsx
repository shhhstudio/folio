import {useEditorLanguage} from './language';
import {updateMarkdownDOM} from './update-markdown-dom';
import {useLayoutEffect,useRef} from 'react';
import type {EditableProps} from '../design-system/editable';
import {highlightMarkdown} from './markdown-source';
export function InlineField({field,value,multiline,images,commit,dirty,select,onImage}:EditableProps&{onImage?:(index:number)=>void;select?:()=>void;commit:(field:string,value:string)=>void;dirty:()=>void}){
 const {t}=useEditorLanguage();
 const photoLabel=t('Modifier la photo de l’article');
 const label=field.split('.').at(-1)??field;
 const fieldName=({title:'Titre',subtitle:'Sous-titre',body:'Corps du texte',label:'Libellé',caption:'Légende',value:'Valeur',
  price:'Prix',period:'Période',quote:'Citation',author:'Nom',role:'Fonction',location:'Lieu',
  submitLabel:'Libellé du bouton',checkoutLabel:'Libellé du bouton'} as Record<string,string>)[label]??label;
 const ref=useRef<HTMLElement|null>(null),source=useRef(value),original=useRef(value),composing=useRef(false);
 const Tag=multiline?'div':'span';
 useLayoutEffect(()=>{if(ref.current&&document.activeElement!==ref.current){source.current=value;updateMarkdownDOM(ref.current,highlightMarkdown(value,images,photoLabel))}},[value,images,photoLabel]);
 function format(preserveSelection=true){const el=ref.current;if(!el)return;const viewport={x:window.scrollX,y:window.scrollY};const selection=window.getSelection();let caret:number|null=null;
  if(preserveSelection&&selection?.rangeCount&&el.contains(selection.anchorNode)){const range=selection.getRangeAt(0).cloneRange();range.selectNodeContents(el);range.setEnd(selection.anchorNode!,selection.anchorOffset);caret=range.toString().length}
  function restoreViewport(){window.scrollTo(viewport.x,viewport.y);const rect=selection?.rangeCount?selection.getRangeAt(0).getBoundingClientRect():null;if(rect&&rect.height>0){if(rect.bottom>innerHeight-16)window.scrollBy(0,rect.bottom-innerHeight+16);else if(rect.top<16)window.scrollBy(0,rect.top-16)}}
  const text=el.textContent||'';source.current=text;updateMarkdownDOM(el,highlightMarkdown(text,images,photoLabel)+(text.endsWith('\n')?'<br data-editor-tail="true">':''));
  if(caret!==null&&selection){const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node:Node|null,remaining=caret;while((node=walker.nextNode())){const length=node.textContent?.length||0;if(remaining<=length){selection.collapse(node,remaining);restoreViewport();return}remaining-=length}selection.selectAllChildren(el);selection.collapseToEnd();restoreViewport()}
 }
 function insert(text:string){const selection=window.getSelection();if(!selection?.rangeCount||!ref.current?.contains(selection.anchorNode))return;const range=selection.getRangeAt(0);range.deleteContents();const node=document.createTextNode(text);range.insertNode(node);selection.collapse(node,text.length);dirty();format()}
 return <Tag ref={el=>{ref.current=el}} className={'inline-text markdown-source'+(images?' article-source':'')} contentEditable suppressContentEditableWarning role="textbox" data-field={field} data-placeholder={t('Écrire ici…')} aria-label={t('Modifier {name}',{name:t(fieldName)})} aria-multiline={multiline||undefined} onClick={e=>{const target=(e.target as HTMLElement).closest('[data-md-image]');if(target){e.preventDefault();e.stopPropagation();format(false);if(source.current!==original.current){commit(field,source.current);original.current=source.current}onImage?.(Number(target.getAttribute('data-md-image')))}}} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&!(e.target as HTMLElement).closest('[data-md-image]')){e.preventDefault();insert('\n');return}const target=(e.target as HTMLElement).closest('[data-md-image]');if(target&&['Enter',' '].includes(e.key)){e.preventDefault();onImage?.(Number(target.getAttribute('data-md-image')))}}} onFocus={()=>{original.current=source.current;select?.()}} onBeforeInput={e=>{const type=(e.nativeEvent as InputEvent).inputType;if(type==='insertParagraph'||type==='insertLineBreak'){e.preventDefault();insert('\n')}}} onInput={()=>{dirty();if(!composing.current)format()}} onCompositionStart={()=>{composing.current=true}} onCompositionEnd={()=>{composing.current=false;format()}} onPaste={e=>{e.preventDefault();insert(e.clipboardData.getData('text/plain'))}} onBlur={()=>{format(false);if(source.current!==original.current)commit(field,source.current)}}/>;
}
