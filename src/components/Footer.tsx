import React from 'react';
import { UpLoomLogo } from './UpLoomLogo';
import { Mail, Phone, MapPin, ArrowUp } from 'lucide-react';

interface FooterProps {
  onNavigate?: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    if (href.startsWith('#')) {
      if (window.location.pathname !== '/') {
        if (onNavigate) {
          onNavigate('/');
          setTimeout(() => {
            const el = document.querySelector(href);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        }
      } else {
        const el = document.querySelector(href);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      if (onNavigate) {
        onNavigate(href);
      }
    }
  };

  return (
    <footer className="bg-slate-950 text-white pt-20 pb-12 border-t border-slate-900 relative overflow-hidden max-w-full">
      {/* Subtle turquoise glow behind */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-72 sm:w-96 h-48 bg-uploom-500/5 blur-3xl pointer-events-none max-w-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-slate-800/80">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-6">
            <a
              href="#home"
              onClick={scrollToTop}
              className="inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-uploom-500 rounded-md"
            >
              <UpLoomLogo size="lg" inverted />
            </a>

            <p className="font-mono text-xs text-uploom-400 font-medium">
              "Weaving smart solutions into real-world impact."
            </p>

            <p className="text-sm text-gray-400 leading-relaxed max-w-sm">
              UpLoom builds intelligent software solutions that solve real-world problems — from custom software,
              management systems, and modern websites to AI voice agents, automated receptionists, workflow automation,
              and dedicated engineering support for existing solutions.
            </p>

            {/* Small tasteful brand weaving ornament */}
            <div className="flex items-center gap-1.5 pt-2">
              <span className="w-8 h-0.5 bg-uploom-500 rounded-full" />
              <span className="w-3 h-0.5 bg-uploom-400/60 rounded-full" />
              <span className="w-1.5 h-0.5 bg-uploom-300/40 rounded-full" />
              <span className="text-[10px] font-mono text-gray-500 ml-2">
                ENGINEERED FOR PRODUCTION
              </span>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-gray-400">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-300">
              <li>
                <a
                  href="#home"
                  onClick={(e) => handleNavClick(e, '#home')}
                  className="hover:text-uploom-400 transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={(e) => handleNavClick(e, '#about')}
                  className="hover:text-uploom-400 transition-colors"
                >
                  About UpLoom
                </a>
              </li>
              <li>
                <a
                  href="#capabilities"
                  onClick={(e) => handleNavClick(e, '#capabilities')}
                  className="hover:text-uploom-400 transition-colors"
                >
                  Capabilities & Services
                </a>
              </li>
              <li>
                <a
                  href="#experience"
                  onClick={(e) => handleNavClick(e, '#experience')}
                  className="hover:text-uploom-400 transition-colors"
                >
                  Engineering Background
                </a>
              </li>
              <li>
                <a
                  href="#projects"
                  onClick={(e) => handleNavClick(e, '#projects')}
                  className="hover:text-uploom-400 transition-colors"
                >
                  Featured Projects
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => handleNavClick(e, '#contact')}
                  className="hover:text-uploom-400 transition-colors"
                >
                  Contact
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="lg:col-span-4 space-y-4">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-gray-400">
              Direct Contact
            </h4>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-uploom-400 shrink-0 mt-0.5" />
                <a
                  href="mailto:official@uploom.co.in"
                  className="hover:text-uploom-400 transition-colors font-medium"
                >
                  official@uploom.co.in
                </a>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-uploom-400 shrink-0 mt-0.5" />
                <a
                  href="tel:+919878727800"
                  className="hover:text-uploom-400 transition-colors font-medium"
                >
                  +91 9878727800
                </a>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                <span className="text-gray-400 text-xs leading-relaxed">
                  46 SF, The White House, Sector 57,
                  <br />
                  Gurugram, Haryana 122003, India.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Legal */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© 2026 UpLoom. All rights reserved.</p>

          <div className="flex items-center gap-6">
            <a
              href="/privacy-policy"
              onClick={(e) => handleNavClick(e, '/privacy-policy')}
              className="hover:text-gray-300 transition-colors"
            >
              Privacy Policy
            </a>
            <span className="text-gray-700">·</span>
            <a
              href="/terms-of-service"
              onClick={(e) => handleNavClick(e, '/terms-of-service')}
              className="hover:text-gray-300 transition-colors"
            >
              Terms of Service
            </a>
            <span className="text-gray-700">·</span>
            <a
              href="/employee"
              onClick={(e) => handleNavClick(e, '/employee')}
              className="hover:text-uploom-400 transition-colors"
            >
              Employee Portal
            </a>
            <span className="text-gray-700">·</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1 hover:text-uploom-400 transition-colors"
              aria-label="Back to top"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
