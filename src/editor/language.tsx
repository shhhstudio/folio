import {createContext, useContext, useState, type ReactNode} from 'react';
import {messages} from './messages';

export const editorLanguages = {fr: 'Français', en: 'English', pt: 'Português'} as const;
type Language = keyof typeof editorLanguages;
type MessageValues = Record<string,string|number>;
type Translate = (message:string, values?:MessageValues) => string;

const preferenceKey = 'folio.editor.language';

function translate(language: Language, message: string, values?: MessageValues) {
  const entry = Object.hasOwn(messages,message) ? messages[message] : undefined;
  const text = (language==='en' ? entry?.[0] : language==='pt' ? entry?.[1] : undefined) ?? message;
  return values ? text.replace(/\{(\w+)\}/g, (match,key:string) => String(values[key] ?? match)) : text;
}

const EditorLanguageContext = createContext<{language:Language; setLanguage:(language:Language)=>void; t:Translate}>({
  language:'fr', setLanguage:()=>{}, t:(message,values)=>translate('fr',message,values),
});

function preferredLanguage(): Language {
  try {
    const value = localStorage.getItem(preferenceKey);
    if (value && Object.hasOwn(editorLanguages,value)) return value as Language;
  } catch {}
  return 'fr';
}

export function EditorLanguageProvider({children}: {children:ReactNode}) {
  const [language,updateLanguage] = useState(preferredLanguage);
  function setLanguage(next: Language) {
    updateLanguage(next);
    try {localStorage.setItem(preferenceKey,next)} catch {}
  }
  return <EditorLanguageContext.Provider value={{language,setLanguage,t:(message,values)=>translate(language,message,values)}}>
    {children}
  </EditorLanguageContext.Provider>;
}

export function useEditorLanguage() {
  return useContext(EditorLanguageContext);
}
