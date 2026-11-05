import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ItemsProvider } from './context/ItemsContext';
import { NotificationsProvider } from './context/NotificationsContext';
import './styles/global.css';
import './styles/components.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ItemsProvider>
          <NotificationsProvider>
            <App />
          </NotificationsProvider>
        </ItemsProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

