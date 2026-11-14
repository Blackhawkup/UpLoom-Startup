import React, { useState, useEffect } from 'react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Capabilities } from './components/Capabilities';
import { Experience } from './components/Experience';
import { FeaturedProjects } from './components/FeaturedProjects';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { TermsOfService } from './components/TermsOfService';

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>('/');

  // Initialize and handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/privacy-policy' || path === '/terms-of-service') {
        setCurrentPath(path);
      } else {
        setCurrentPath('/');
      }
    };

    handlePopState();
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-[#0B0F17] flex flex-col font-sans selection:bg-uploom-500/20 selection:text-uploom-900 overflow-x-hidden w-full max-w-full">
      {/* Navigation Header */}
      <Navigation
        currentPath={currentPath}
        onNavigate={navigateTo}
      />

      {/* Main Content Area */}
      <main className="flex-grow w-full max-w-full overflow-x-hidden">
        {currentPath === '/privacy-policy' ? (
          <PrivacyPolicy onBack={() => navigateTo('/')} />
        ) : currentPath === '/terms-of-service' ? (
          <TermsOfService onBack={() => navigateTo('/')} />
        ) : (
          <>
            <Hero />
            <About />
            <Capabilities />
            <Experience />
            <FeaturedProjects />
            <Contact />
          </>
        )}
      </main>

      {/* Comprehensive Footer */}
      <Footer onNavigate={navigateTo} />
    </div>
  );
};

export default App;
