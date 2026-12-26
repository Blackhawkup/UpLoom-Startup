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
import { EmployeePortal } from './components/employee/EmployeePortal';
import { TimeslotBookingPage } from './components/timeslot/TimeslotBookingPage';

const normalizePath = (pathname: string): string => {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (
    trimmed === '/privacy-policy' ||
    trimmed === '/terms-of-service' ||
    trimmed === '/employee' ||
    trimmed === '/timeslot'
  ) {
    return trimmed;
  }
  return '/';
};

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );

  // Initialize and handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };

    handlePopState();
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(normalizePath(path));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentPath === '/employee') {
    return <EmployeePortal onBackToSite={() => navigateTo('/')} />;
  }

  if (currentPath === '/timeslot') {
    return <TimeslotBookingPage onBackToSite={() => navigateTo('/')} />;
  }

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
