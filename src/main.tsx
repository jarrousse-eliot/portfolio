import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles/global.css';
import './styles/navbar.css';
import './styles/footer.css';
import './styles/context.css';
import './styles/tagContext.css';
import './styles/progressbar.css';
import './styles/profile.css';
import './styles/home.css';
import './styles/formations.css';
import './styles/blog.css';

import './i18n.ts';

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
            <App/>
        </BrowserRouter>
    </React.StrictMode>
);
