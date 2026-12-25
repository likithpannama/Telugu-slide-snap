import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { ExternalPresenterView } from './components/ExternalPresenterView.tsx';

const params = new URLSearchParams(window.location.search);
const isPresenterMode =
  params.get('mode') === 'present' || window.location.hash === '#/present';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isPresenterMode ? <ExternalPresenterView /> : <App />}
  </StrictMode>
);
