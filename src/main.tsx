import { initPersonalization } from './store/personalization';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

initPersonalization();

createRoot(document.getElementById('root')!).render(<App />);
