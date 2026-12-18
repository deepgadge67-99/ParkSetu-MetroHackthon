import { BrowserRouter } from 'react-router-dom';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import AppRouter from './routes/AppRouter.jsx';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <LanguageProvider>
          <AppProvider>
            <AuthProvider>
              <AppRouter />
            </AuthProvider>
          </AppProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
