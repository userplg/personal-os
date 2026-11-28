import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initMonitoring } from '@/core/monitoring';
import { requestPersistentStorage } from '@/core/storage';
import { App } from '@/app/App';

void initMonitoring();
// Ask the browser not to evict our data under storage pressure (it may decline).
void requestPersistentStorage();

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
