import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  LayoutDashboard,
  MessageSquare,
  Send,
} from 'lucide-react';
import { EmployeeRecord, EmployeeStoreData } from '../../types/employee';
import { InterviewSlot } from '../../types/timeslot';
import { sbAdminFetchAllInterviewSlots, sbFetchInterviewNotes } from '../../services/timeslotStore';
import { InterviewSlotsPanel } from './InterviewSlotsPanel';
import { InterviewNotesPanel } from './InterviewNotesPanel';
import { PortalNavGroup, PortalShell } from './PortalShell';

interface ManagerDashboardProps {
  manager: EmployeeRecord;
  store: EmployeeStoreData;
  onStoreChange: (nextStore: EmployeeStoreData) => void;
  onLogout: () => void;
  onBackToSite: () => void;
}

type ManagerTab = 'overview' | 'slots' | 'messages';

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  manager,
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<ManagerTab>('overview');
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

  const navGroups: PortalNavGroup[] = [
    {
      label: 'Workspace',
      items: [
        {
          id: 'overview',
          label: 'Overview',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
        {
          id: 'slots',
          label: 'Meeting Slots',
          icon: <CalendarClock className="w-4 h-4" />,
          badge:
            upcomingBookedCount > 0
              ? { value: upcomingBookedCount, tone: 'teal' }
              : undefined,
        },
        {
          id: 'messages',
          label: 'Updates & Transcripts',
          icon: <MessageSquare className="w-4 h-4" />,
          badge:
            unreadSentCount > 0
              ? { value: unreadSentCount, tone: 'indigo' }
              : undefined,
        },
      ],
    },
  ];

  const pageMeta: Record<ManagerTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle: 'Quick snapshot of upcoming interviews and updates sent to admin.',
    },
    slots: {
      title: 'Meeting Slots',
      subtitle: 'Open or close 30-minute availability slots and manage booked interviews.',
    },
    messages: {
      title: 'Updates & Transcripts',
      subtitle: 'Share meeting summaries or transcripts directly with the admin.',
    },
  };

  return (
    <PortalShell
      roleLabel="Manager Console"
      roleBadgeClassName="bg-indigo-950 text-white"
      avatarClassName="bg-indigo-50 border-indigo-200 text-indigo-800"
      userName={manager.fullName || 'Manager'}
      userEmail={manager.email}
      navGroups={navGroups}
      activeId={activeTab}
      onSelect={(id) => setActiveTab(id as ManagerTab)}
      pageTitle={pageMeta[activeTab].title}
      pageSubtitle={pageMeta[activeTab].subtitle}
      onBackToSite={onBackToSite}
      onLogout={onLogout}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-uploom-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-uploom-200 rounded-2xl p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-700 font-semibold">
                Upcoming Booked
              </p>
              <p className="text-3xl font-bold font-mono text-gray-950 mt-1.5">
                {upcomingBookedCount}
              </p>
            </div>
            <div className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Open Slots
              </p>
              <p className="text-3xl font-bold font-mono text-uploom-700 mt-1.5">
                {upcomingOpenCount}
              </p>
            </div>
            <div className="bg-white border border-indigo-200/80 rounded-2xl p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-indigo-700 font-semibold">
                Pending Admin Review
              </p>
              <p className="text-3xl font-bold font-mono text-indigo-800 mt-1.5">
                {unreadSentCount}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('slots')}
              className="w-full text-left bg-gradient-to-r from-uploom-50/70 via-white to-white rounded-2xl p-5 border border-uploom-200/90 hover:border-uploom-400 shadow-subtle hover:shadow-card transition-all flex items-center justify-between gap-4 group"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-uploom-100 text-uploom-700 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-800 font-semibold">
                    /timeslot
                  </p>
                  <p className="text-base font-bold text-gray-950 mt-0.5">Manage Meeting Slots</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Open availability and view candidate bookings.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-uploom-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('messages')}
              className="w-full text-left bg-gradient-to-r from-indigo-50/70 via-white to-white rounded-2xl p-5 border border-indigo-200/90 hover:border-indigo-400 shadow-subtle hover:shadow-card transition-all flex items-center justify-between gap-4 group"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <Send className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-indigo-800 font-semibold">
                    Admin Updates
                  </p>
                  <p className="text-base font-bold text-gray-950 mt-0.5">
                    Send Update or Transcript
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Share notes about meetings with the admin.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-indigo-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      )}

      {activeTab === 'slots' && (
        <InterviewSlotsPanel
          currentUserId={manager.id}
          currentRole="manager"
          onShowToast={showToast}
          onUpcomingBookedCountChange={setUpcomingBookedCount}
          onUpcomingOpenCountChange={setUpcomingOpenCount}
          onSlotsLoaded={setSlots}
          onSendInfoForSlot={handleSendInfoForSlot}
        />
      )}

      {activeTab === 'messages' && (
        <InterviewNotesPanel
          mode="manager"
          slots={slots}
          preselectedSlotId={preselectedSlotId}
          onClearPreselectedSlot={() => setPreselectedSlotId(null)}
          onUnreadCountChange={setUnreadSentCount}
          onShowToast={showToast}
        />
      )}
    </PortalShell>
  );
};
