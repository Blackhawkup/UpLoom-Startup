import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  LogOut,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { EmployeeRecord, EmployeeStoreData } from '../../types/employee';
import { InterviewSlot } from '../../types/timeslot';
import { sbAdminFetchAllInterviewSlots, sbFetchInterviewNotes } from '../../services/timeslotStore';
import { UpLoomLogo } from '../UpLoomLogo';
import { InterviewSlotsPanel } from './InterviewSlotsPanel';
import { InterviewNotesPanel } from './InterviewNotesPanel';

interface ManagerDashboardProps {
  manager: EmployeeRecord;
  store: EmployeeStoreData;
  onStoreChange: (nextStore: EmployeeStoreData) => void;
  onLogout: () => void;
  onBackToSite: () => void;
}

type ManagerTab = 'slots' | 'messages';

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  manager,
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<ManagerTab>('slots');
  const [toast, setToast] = useState<string | null>(null);
  const [slots, setSlots] = useState<InterviewSlot[]>([]);
  const [upcomingBookedCount, setUpcomingBookedCount] = useState(0);
  const [upcomingOpenCount, setUpcomingOpenCount] = useState(0);
  const [unreadSentCount, setUnreadSentCount] = useState(0);
  const [preselectedSlotId, setPreselectedSlotId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  useEffect(() => {
    let active = true;
    sbAdminFetchAllInterviewSlots().then((res) => {
      if (!active || !res.ok) return;
      setSlots(res.slots);
      const nowMs = Date.now();
      setUpcomingBookedCount(
        res.slots.filter((s) => s.status === 'booked' && new Date(s.endsAt).getTime() > nowMs)
          .length
      );
      setUpcomingOpenCount(
        res.slots.filter((s) => s.status === 'available' && new Date(s.startsAt).getTime() > nowMs)
          .length
      );
    });
    sbFetchInterviewNotes().then((res) => {
      if (!active || !res.ok) return;
      setUnreadSentCount(res.notes.filter((n) => !n.isRead).length);
    });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const handleSendInfoForSlot = (slot: InterviewSlot) => {
    setPreselectedSlotId(slot.id);
    setActiveTab('messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] text-[#0B0F17] flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('slots')}
              className="focus:outline-none shrink-0"
              aria-label="Manager Dashboard Home"
            >
              <UpLoomLogo size="sm" />
            </button>
            <span className="hidden sm:inline-block h-5 w-px bg-gray-200" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-950 text-white font-mono text-[10px] font-semibold uppercase tracking-wider shrink-0">
              <ShieldCheck className="w-3 h-3 text-indigo-300" />
              <span>Manager Console</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-gray-600 pr-2 border-r border-gray-200">
              <span className="w-7 h-7 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold flex items-center justify-center">
                {(manager.fullName || manager.email).charAt(0).toUpperCase()}
              </span>
              <span className="font-semibold text-gray-900 max-w-[140px] truncate">
                {manager.fullName || manager.email}
              </span>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-950 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Website</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <CheckCircle2 className="w-4 h-4 text-uploom-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Quick-Access Banners */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('slots')}
            className={`w-full text-left rounded-2xl p-5 border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer ${
              activeTab === 'slots'
                ? 'bg-gradient-to-r from-uploom-50 via-white to-uploom-50/40 border-uploom-400 shadow-card'
                : 'bg-white border-gray-200/90 hover:border-uploom-400 shadow-subtle hover:shadow-card'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-uploom-100 text-uploom-700 flex items-center justify-center shrink-0">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-uploom-800">
                  Meeting Slots · /timeslot
                </span>
                <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-bold tracking-tight text-gray-950 font-mono">
                    {upcomingBookedCount}
                  </span>
                  <span className="text-sm font-medium text-gray-700">
                    booked ·{' '}
                    <span className="font-mono font-semibold text-uploom-800">
                      {upcomingOpenCount}
                    </span>{' '}
                    open
                  </span>
                </div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-uploom-500 text-slate-950 text-xs font-semibold group-hover:bg-uploom-400 transition-colors self-start sm:self-center shrink-0">
              <span>Manage Slots</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`w-full text-left rounded-2xl p-5 border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer ${
              activeTab === 'messages'
                ? 'bg-gradient-to-r from-indigo-50 via-white to-indigo-50/40 border-indigo-400 shadow-card'
                : 'bg-white border-gray-200/90 hover:border-indigo-300 shadow-subtle hover:shadow-card'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-800">
                  Meeting Updates & Transcripts
                </span>
                <p className="text-sm sm:text-base font-bold text-gray-950 mt-0.5">
                  Send update about meeting or transcript
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {unreadSentCount > 0
                    ? `${unreadSentCount} sent update${unreadSentCount === 1 ? '' : 's'} pending review`
                    : 'Share what happened or paste a transcript'}
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-indigo-950 text-white text-xs font-semibold group-hover:bg-indigo-800 transition-colors self-start sm:self-center shrink-0">
              <span>Send Update</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('slots')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
              activeTab === 'slots'
                ? 'bg-slate-950 text-white'
                : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>Meeting Slots</span>
            {upcomingBookedCount > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                  activeTab === 'slots'
                    ? 'bg-uploom-400 text-slate-950'
                    : 'bg-uploom-100 text-uploom-800'
                }`}
              >
                {upcomingBookedCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
              activeTab === 'messages'
                ? 'bg-slate-950 text-white'
                : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Updates & Transcripts</span>
            {unreadSentCount > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                  activeTab === 'messages'
                    ? 'bg-indigo-300 text-slate-950'
                    : 'bg-indigo-100 text-indigo-800'
                }`}
              >
                {unreadSentCount}
              </span>
            )}
          </button>
        </div>

        {/* Content */}
        {activeTab === 'slots' ? (
          <InterviewSlotsPanel
            currentUserId={manager.id}
            currentRole="manager"
            onShowToast={showToast}
            onUpcomingBookedCountChange={setUpcomingBookedCount}
            onUpcomingOpenCountChange={setUpcomingOpenCount}
            onSlotsLoaded={setSlots}
            onSendInfoForSlot={handleSendInfoForSlot}
          />
        ) : (
          <InterviewNotesPanel
            mode="manager"
            slots={slots}
            preselectedSlotId={preselectedSlotId}
            onClearPreselectedSlot={() => setPreselectedSlotId(null)}
            onUnreadCountChange={setUnreadSentCount}
            onShowToast={showToast}
          />
        )}
      </main>
    </div>
  );
};
