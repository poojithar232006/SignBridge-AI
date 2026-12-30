import { useEffect, useState } from 'react';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { AuthPage } from './components/AuthPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { ISLDictionaryPage } from './components/ISLDictionaryPage';
import { MyHistoryPage } from './components/MyHistoryPage';
import { Navbar } from './components/Navbar';
import { SignToSpeechPage } from './components/SignToSpeechPage';
import { SpeechToSignPage } from './components/SpeechToSignPage';
import { AuthProvider } from './context/AuthContext';
import type { AppView } from './types';

function getInitialView(): AppView {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace('#', '');
  if (
    hash === 'sign-to-speech' ||
    hash === 'speech-to-sign' ||
    hash === 'dictionary' ||
    hash === 'history' ||
    hash === 'auth' ||
    hash === 'admin'
  ) {
    return hash;
  }
  return 'home';
}

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(getInitialView);

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentView(getInitialView());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setCurrentView(view);
    const nextHash =
      view === 'home' ? (sectionId ? `#${sectionId}` : '') : `#${view}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash || window.location.pathname);
    }

    if (sectionId) {
      window.setTimeout(() => {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <Navbar currentView={currentView} onNavigate={handleNavigate} />

        {currentView === 'home' && (
          <HomePage onSelectMode={(mode) => handleNavigate(mode)} />
        )}
        {currentView === 'sign-to-speech' && (
          <SignToSpeechPage onNavigate={handleNavigate} />
        )}
        {currentView === 'speech-to-sign' && (
          <SpeechToSignPage onNavigate={handleNavigate} />
        )}
        {currentView === 'dictionary' && (
          <ISLDictionaryPage onNavigate={handleNavigate} />
        )}
        {currentView === 'history' && (
          <MyHistoryPage onNavigate={handleNavigate} />
        )}
        {currentView === 'auth' && <AuthPage onNavigate={handleNavigate} />}
        {currentView === 'admin' && (
          <AdminDashboardPage onNavigate={handleNavigate} />
        )}

        <Footer onNavigate={handleNavigate} />
      </div>
    </AuthProvider>
  );
}
