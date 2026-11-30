import {EditorLanguageProvider} from './language';
import {ChakraProvider, Portal, createSystem, defaultConfig} from '@chakra-ui/react';
import {createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject} from 'react';

const {globalCss: _globalCss, ...config} = defaultConfig;
const system = createSystem(config, {
  cssVarsRoot: ':where(.folio-ui)',
  globalCss: {'.folio-ui': {colorPalette: 'gray'}},
  preflight: {
    scope: ':where(.edit-top, .section-options, .folio-overlays, .editor-specimen, .editor-empty, .section-handle, .insert-boundary)',
  },
});

const OverlayContext = createContext<RefObject<HTMLDivElement | null> | undefined>(undefined);
const colorScheme = '(prefers-color-scheme: dark)';

export function EditorProvider({children, appearance = 'auto'}: {
  children: ReactNode;
  appearance?: 'auto' | 'light' | 'dark';
}) {
  const overlays = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(() => matchMedia(colorScheme).matches);
  useEffect(() => {
    const query = matchMedia(colorScheme);
    const update = () => setDark(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const mode = appearance === 'auto' ? (dark ? 'dark' : 'light') : appearance;

  return <ChakraProvider value={system}>
    <div className={`folio-ui ${mode}`} style={{colorScheme: mode}}>
      <OverlayContext.Provider value={overlays}>
        <EditorLanguageProvider>{children}</EditorLanguageProvider>
        <div className="folio-overlays" ref={overlays}/>
      </OverlayContext.Provider>
    </div>
  </ChakraProvider>;
}

export function EditorPortal({children}: {children: ReactNode}) {
  const container = useContext(OverlayContext);
  return <Portal container={container}>{children}</Portal>;
}
