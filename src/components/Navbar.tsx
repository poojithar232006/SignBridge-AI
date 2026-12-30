import { useState } from 'react';
import { LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  const handleLinkClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  const navLinkClass = (isActive: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      isActive
        ? 'text-blue-700 border-blue-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-md px-1"
        >
          SignBridge AI
        </button>

        {/* Zone 2: Simple single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className={navLinkClass(currentView === 'home')}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('sign-to-speech')}
            className={navLinkClass(currentView === 'sign-to-speech')}
          >
            Sign to Speech
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('speech-to-sign')}
            className={navLinkClass(currentView === 'speech-to-sign')}
          >
            Speech to Sign
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('dictionary')}
            className={navLinkClass(currentView === 'dictionary')}
          >
            ISL Dictionary
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('history')}
            className={navLinkClass(currentView === 'history')}
          >
            My History
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className={navLinkClass(currentView === 'admin')}
            >
              Admin
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated && user ? (
            <div className="hidden sm:flex items-center gap-3">
              <span className="text-sm font-medium text-slate-700 whitespace-nowrap">
                {user.username}
              </span>
              <button
                type="button"
                onClick={() => {
                  void logout();
                  handleLinkClick('home');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleLinkClick('auth')}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 min-h-[40px]"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors ${
              currentView === 'home'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('sign-to-speech')}
            className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors ${
              currentView === 'sign-to-speech'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Sign to Speech
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('speech-to-sign')}
            className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors ${
              currentView === 'speech-to-sign'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Speech to Sign
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('dictionary')}
            className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors ${
              currentView === 'dictionary'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            ISL Dictionary
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('history')}
            className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors ${
              currentView === 'history'
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            My History
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className={`w-full text-left px-3 py-3 rounded-lg text-base font-medium transition-colors ${
                currentView === 'admin'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Admin
            </button>
          )}
          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated && user ? (
              <button
                type="button"
                onClick={() => {
                  void logout();
                  handleLinkClick('home');
                }}
                className="w-full text-left px-3 py-3 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-50"
              >
                Sign Out ({user.username})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleLinkClick('auth')}
                className="w-full text-left px-3 py-3 rounded-lg text-base font-medium text-blue-700 hover:bg-blue-50"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
