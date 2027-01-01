import React, { useEffect, useState } from 'react';
import { ArrowLeft, LogOut, Menu, UserCog, X } from 'lucide-react';
import { UpLoomLogo } from '../UpLoomLogo';

export interface PortalNavBadge {
  value: number | string;
  tone?: 'neutral' | 'amber' | 'teal' | 'indigo' | 'sky';
}

export interface PortalNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: PortalNavBadge;
  secondaryBadge?: PortalNavBadge;
}

export interface PortalNavGroup {
  label?: string;
  items: PortalNavItem[];
}

interface PortalShellProps {
  roleLabel: string;
  roleBadgeClassName: string;
  userName: string;
  userEmail: string;
  avatarClassName?: string;
  navGroups: PortalNavGroup[];
  activeId: string;
  onSelect: (id: string) => void;
  pageTitle: string;
  pageSubtitle?: string;
  headerAction?: React.ReactNode;
  onProfileClick?: () => void;
  onBackToSite: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

function getBadgeClasses(tone: PortalNavBadge['tone'], isActive: boolean): string {
  if (isActive) {
    if (tone === 'amber') return 'bg-amber-400 text-slate-950';
    if (tone === 'teal') return 'bg-uploom-400 text-slate-950';
    if (tone === 'indigo') return 'bg-indigo-300 text-slate-950';
    if (tone === 'sky') return 'bg-sky-300 text-slate-950';
    return 'bg-white/20 text-white';
  }
  if (tone === 'amber') return 'bg-amber-100 text-amber-800';
  if (tone === 'teal') return 'bg-uploom-100 text-uploom-900';
  if (tone === 'indigo') return 'bg-indigo-100 text-indigo-800';
  if (tone === 'sky') return 'bg-sky-100 text-sky-800';
  return 'bg-gray-100 text-gray-600';
}

export const PortalShell: React.FC<PortalShellProps> = ({
  roleLabel,
  roleBadgeClassName,
  userName,
  userEmail,
  avatarClassName = 'bg-uploom-50 border-uploom-200 text-uploom-800',
  navGroups,
  activeId,
  onSelect,
  pageTitle,
  pageSubtitle,
  headerAction,
  onProfileClick,
  onBackToSite,
  onLogout,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleSelect = (id: string) => {
    onSelect(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const initial = (userName || userEmail || 'U').trim().charAt(0).toUpperCase();

  const renderSidebarContent = (showCloseButton: boolean) => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-5 h-16 flex items-center justify-between gap-2 border-b border-gray-100 shrink-0">
        <button
          type="button"
          onClick={() => {
            const firstId = navGroups[0]?.items[0]?.id;
            if (firstId) handleSelect(firstId);
          }}
          className="flex flex-col items-start gap-1 focus:outline-none min-w-0"
          aria-label={`${roleLabel} Home`}
        >
          <UpLoomLogo size="sm" />
        </button>
        {showCloseButton && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-2 -mr-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Role Pill */}
      <div className="px-5 pt-4 pb-2 shrink-0">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold uppercase tracking-wider ${roleBadgeClassName}`}
        >
          {roleLabel}
        </span>
      </div>

      {/* Navigation Groups */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-2 space-y-5"
        aria-label={`${roleLabel} Navigation`}
      >
        {navGroups.map((group, gIdx) => (
          <div key={group.label || gIdx} className="space-y-1">
            {group.label && (
              <p className="px-3 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                {group.label}
              </p>
            )}
            {group.items.map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all text-left ${
                    isActive
                      ? 'bg-slate-950 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100/90'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`shrink-0 ${
                        isActive ? 'text-uploom-400' : 'text-gray-400'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>

                  {(item.badge || item.secondaryBadge) && (
                    <span className="flex items-center gap-1 shrink-0">
                      {item.badge && (
                        <span
                          className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold leading-none ${getBadgeClasses(
                            item.badge.tone,
                            isActive
                          )}`}
                        >
                          {item.badge.value}
                        </span>
                      )}
                      {item.secondaryBadge && (
                        <span
                          className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold leading-none ${getBadgeClasses(
                            item.secondaryBadge.tone,
                            isActive
                          )}`}
                        >
                          {item.secondaryBadge.value}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom User & Utility Links */}
      <div className="p-3 border-t border-gray-100 space-y-1.5 shrink-0 bg-[#FAFBFC]/70">
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <div
            className={`w-9 h-9 rounded-xl border font-bold text-sm flex items-center justify-center shrink-0 ${avatarClassName}`}
          >
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-gray-950 truncate">
              {userName || userEmail}
            </p>
            <p className="text-[11px] text-gray-500 truncate">{userEmail}</p>
          </div>
        </div>

        {onProfileClick && (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onProfileClick();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-700 hover:text-gray-950 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <UserCog className="w-4 h-4 text-gray-400 shrink-0" />
            <span>Profile & Password</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onBackToSite();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-gray-600 hover:text-gray-950 hover:bg-gray-100 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-gray-400 shrink-0" />
          <span>Back to Website</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onLogout();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-xl transition-colors"
        >
          <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFBFC] text-[#0B0F17] flex overflow-x-clip">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[260px] shrink-0 bg-white border-r border-gray-200/80 sticky top-0 h-screen z-30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full bg-white shadow-2xl border-r border-gray-200">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 h-14 px-3 sm:px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-1 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-950 truncate leading-tight">
                {pageTitle}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 truncate leading-tight">
                {roleLabel}
              </p>
            </div>
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </header>

        {/* Desktop Content Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-gray-200/70 px-8 py-4 items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-gray-950 truncate">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="text-xs text-gray-500 mt-0.5 truncate">{pageSubtitle}</p>
            )}
          </div>
          {headerAction && <div className="shrink-0 flex items-center gap-2">{headerAction}</div>}
        </header>

        {/* Mobile Page Subtitle */}
        {pageSubtitle && (
          <div className="lg:hidden px-4 sm:px-6 pt-4 pb-0">
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{pageSubtitle}</p>
          </div>
        )}

        {/* Active Section Body */}
        <main className="flex-1 min-w-0 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
