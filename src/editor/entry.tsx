import {createRoot} from 'react-dom/client';
import {Editor} from './inline';
import {EditorProvider} from './editor-provider';

createRoot(document.getElementById('root')!).render(<EditorProvider><Editor/></EditorProvider>);
