import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootElement = document.getElementById('root');
if (rootElement) {
  // Hide static elements that are outside of #root to prevent duplication in React preview
  // This only affects the AI Studio preview environment
  const staticElements = document.querySelectorAll('body > header, body > main, body > footer');
  staticElements.forEach(el => {
    (el as HTMLElement).style.display = 'none';
  });

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
