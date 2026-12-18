import { createContext, useContext } from 'react';
import { API_BASE_URL } from '../services/apiClient.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const value = {
    appName: import.meta.env.VITE_APP_NAME || 'ParkSmart Nagpur',
    apiBaseUrl: API_BASE_URL,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
