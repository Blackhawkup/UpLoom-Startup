import React, { useState, useEffect } from 'react';
import { UpLoomLogo } from './UpLoomLogo';
import { Menu, X, ArrowUpRight, Mail, Phone, Home, Compass, Layers, Briefcase, Code2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface NavigationProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentPath = '/',
  onNavigate,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Monitor scroll for styling
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on Escape or when resizing to desktop breakpoint
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  // Monitor active section
  useEffect(() => {
    if (currentPath !== '/') return;

    const sections = ['home', 'about', 'capabilities', 'experience', 'projects', 'contact'];
    const sectionElements = sections.map((id) => document.getElementById(id));

    const handleIntersection = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, {
      rootMargin: '-30% 0px -60% 0px',
      threshold: 0,
    });

    sectionElements.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [currentPath]);

  const navLinks = [
    { id: 'home', label: 'Home', href: '#home', example: 'Overview', icon: Home },
    { id: 'about', label: 'About', href: '#about', example: 'Our principles', icon: Compass },
    { id: 'capabilities', label: 'Capabilities', href: '#capabilities', example: 'Software, AI & voice', icon: Layers },
    { id: 'experience', label: 'Experience', href: '#experience', example: 'Production delivery', icon: Briefcase },
    { id: 'projects', label: 'Projects', href: '#projects', example: '8 systems built', icon: Code2 },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);

    if (currentPath !== '/') {
      if (onNavigate) {
        onNavigate('/');
        // After navigating to home, smooth scroll to target
        setTimeout(() => {
          const el = document.querySelector(href);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }, 150);
      } else {
        window.location.href = `/${href}`;
      }
      return;
    }

    const targetEl = document.querySelector(href);
    if (targetEl) {
      const headerOffset = 76;
      const elementPosition = targetEl.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
    }
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (currentPath !== '/') {
      if (onNavigate) onNavigate('/');
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
          mobileMenuOpen
            ? 'bg-white pt-3'
            : isScrolled
            ? 'bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] py-3'
            : 'bg-transparent py-4 sm:py-5'
        }`}
      >
        <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${mobileMenuOpen ? 'pb-3 border-b border-gray-100' : ''}`}>
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <a
            href="#home"
            onClick={handleLogoClick}
            className="flex items-center shrink-0 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-uploom-500 rounded-md"
            aria-label="UpLoom Home"
          >
            <UpLoomLogo size="md" />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2 shrink-0">
            {navLinks.map((link) => {
              const isActive = currentPath === '/' && activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  className={`px-3 xl:px-3.5 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 rounded-full transition-all duration-200 relative ${
                    isActive
                      ? 'text-gray-950 font-semibold bg-gray-100/80'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-50/80'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-uploom-500 rounded-full" />
                  )}
                </a>
              );
            })}

            {/* Distinctive Contact Button */}
            <div className="ml-2 xl:ml-3 pl-2 xl:pl-3 border-l border-gray-200 shrink-0">
              <a
                href="#contact"
                onClick={(e) => handleLinkClick(e, '#contact')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 text-slate-900 bg-uploom-500 hover:bg-uploom-400 active:scale-95 transition-all duration-200 rounded-full shadow-[0_2px_10px_-2px_rgba(0,209,178,0.4)] hover:shadow-[0_4px_16px_-2px_rgba(0,209,178,0.5)]"
              >
                <span>Contact Us</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-950" />
              </a>
            </div>
          </nav>

          {/* Mobile & Tablet Menu Button & Direct CTA */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            {!mobileMenuOpen && (
              <a
                href="#contact"
                onClick={(e) => handleLinkClick(e, '#contact')}
                className="inline-flex items-center px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 text-slate-900 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
              >
                <span className="sm:hidden">Contact</span>
                <span className="hidden sm:inline">Contact Us</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-800 hover:text-gray-950 hover:bg-gray-100/80 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-uploom-500/60 rounded-full transition-all shrink-0 cursor-pointer"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

        {/* Mobile & Tablet Drawer Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              key="nav-panel"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden relative bg-white border-b border-gray-200/80 shadow-[0_24px_48px_-16px_rgba(11,15,23,0.14)]"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6">
                <nav className="py-2 divide-y divide-gray-100" aria-label="Mobile Navigation">
                  {navLinks.map((link, idx) => {
                    const isActive = currentPath === '/' && activeSection === link.id;
                    const Icon = link.icon;
                    return (
                      <a
                        key={link.id}
                        href={link.href}
                        onClick={(e) => handleLinkClick(e, link.href)}
                        className="group flex items-center justify-between gap-4 py-3.5 sm:py-4 transition-colors focus:outline-none focus-visible:bg-gray-50"
                      >
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                          <span
                            className={`font-mono text-[11px] tabular-nums w-5 shrink-0 transition-colors ${
                              isActive
                                ? 'text-uploom-600 font-semibold'
                                : 'text-gray-400 group-hover:text-gray-600'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <span
                            className={`text-base sm:text-lg tracking-tight shrink-0 transition-colors ${
                              isActive
                                ? 'font-semibold text-gray-950'
                                : 'font-medium text-gray-700 group-hover:text-gray-950'
                            }`}
                          >
                            {link.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-xs font-mono text-gray-500 group-hover:text-gray-900 transition-colors">
                          <Icon className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                          <span className="whitespace-nowrap">{link.example}</span>
                        </div>
                      </a>
                    );
                  })}
                </nav>

                {/* Subtle footer action bar */}
                <div className="py-4 sm:py-5 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-gray-500">
                    <a
                      href="mailto:official@uploom.co.in"
                      className="inline-flex items-center gap-1.5 hover:text-gray-900 transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                      <span>official@uploom.co.in</span>
                    </a>
                    <a
                      href="tel:+919878727800"
                      className="inline-flex items-center gap-1.5 hover:text-gray-900 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                      <span>+91 9878727800</span>
                    </a>
                  </div>

                  <a
                    href="#contact"
                    onClick={(e) => handleLinkClick(e, '#contact')}
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 text-white bg-gray-950 hover:bg-gray-800 active:scale-[0.98] rounded-full transition-all shadow-sm"
                  >
                    <span>Start a Project</span>
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Dimmed backdrop behind open mobile/tablet menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 bg-slate-950/20 backdrop-blur-[2px] z-40"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
    </>
  );
};
