import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/globals.css';
import EditorPage from './app/editor/page';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EditorPage />
  </StrictMode>
);
