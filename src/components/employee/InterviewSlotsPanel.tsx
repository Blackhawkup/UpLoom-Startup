import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  Check,
  Clock,
  ExternalLink,
  Link2,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  User,
  RotateCcw,
  Send,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { InterviewSlot } from '../../types/timeslot';
import {
  sanitizeMeetingLink,
  sbAdminBulkOpenInterviewSlots,
  sbAdminCancelInterviewBooking,
  sbAdminClearAvailableSlotsForDate,
  sbAdminFetchAllInterviewSlots,
  sbAdminOpenInterviewSlot,
  sbAdminRemoveAvailableSlot,
  sbUpdateSlotMeetingLink,
} from '../../services/timeslotStore';
import { formatDateTime, sanitizeMailtoHref, sanitizeTelHref } from '../../utils/crypto';
import {
  INTERVIEW_TIMEZONE_LABEL,
  SLOT_PRESETS,
  addDaysToDateKey,
  formatDateKey,
  formatSlotRange,
  formatTime12h,
  generateHalfHourTimes,
  getDatePillParts,
  getTodayISTDateKey,
  isSlotInPast,
} from '../../utils/timeslot';
import { ConfirmDialog, CopyButton, PortalModal } from './StatusBadge';

interface InterviewSlotsPanelProps {
  currentUserId?: string;
  currentRole?: 'admin' | 'manager';
  onShowToast: (msg: string) => void;
  onUpcomingBookedCountChange?: (count: number) => void;
  onUpcomingOpenCountChange?: (count: number) => void;
  onSlotsLoaded?: (slots: InterviewSlot[]) => void;
  onSendInfoForSlot?: (slot: InterviewSlot) => void;
}

function getCreatorShortName(name: string | null | undefined): string {
  const clean = (name || '').trim();
  if (!clean) return 'Unknown';
  if (clean.includes('@')) return clean.split('@')[0];
  return clean.split(/\s+/)[0];
}

type BookingFilter = 'upcoming' | 'all' | 'past';

export const InterviewSlotsPanel: React.FC<InterviewSlotsPanelProps> = ({
  currentUserId,
  currentRole = 'admin',
  onShowToast,
  onUpcomingBookedCountChange,
  onUpcomingOpenCountChange,
  onSlotsLoaded,
  onSendInfoForSlot,
}) => {
  const canModifySlot = useCallback(
    (slot: InterviewSlot): boolean => {
      if (currentRole === 'admin') return true;
      if (!currentUserId) return false;
      return slot.createdBy === currentUserId;
    },
    [currentRole, currentUserId]
  );
  const todayKey = useMemo(() => getTodayISTDateKey(), []);
  const [slots, setSlots] = useState<InterviewSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [showFullDay, setShowFullDay] = useState(false);
  const [busyTimes, setBusyTimes] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);

  const [bookingFilter, setBookingFilter] = useState<BookingFilter>('upcoming');
  const [bookingSearch, setBookingSearch] = useState('');

  // Modal & Confirm dialog states
  const [detailSlot, setDetailSlot] = useState<InterviewSlot | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{
    slot: InterviewSlot;
    mode: 'reopen' | 'delete';
  } | null>(null);
  const [clearDateConfirm, setClearDateConfirm] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [meetingLinkInput, setMeetingLinkInput] = useState('');
  const [meetingLinkError, setMeetingLinkError] = useState<string | null>(null);
  const [savingLink, setSavingLink] = useState(false);

  useEffect(() => {
    setMeetingLinkInput(detailSlot?.meetingLink || '');
    setMeetingLinkError(null);
  }, [detailSlot?.id, detailSlot?.meetingLink]);

  const shareUrl = `${window.location.origin}/timeslot`;

  const loadSlots = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setLoadError(null);
      const res = await sbAdminFetchAllInterviewSlots();
      if (!res.ok) {
        setLoadError(res.error);
      } else {
        setSlots(res.slots);
        if (onUpcomingBookedCountChange) {
          const nowMs = Date.now();
          const upcomingBooked = res.slots.filter(
            (s) => s.status === 'booked' && new Date(s.endsAt).getTime() > nowMs
          ).length;
          onUpcomingBookedCountChange(upcomingBooked);
        }
      }
      setLoading(false);
      setRefreshing(false);
    },
    [onUpcomingBookedCountChange]
  );

  useEffect(() => {
    void loadSlots(false);
  }, [loadSlots]);

  useEffect(() => {
    const nowMs = Date.now();
    if (onUpcomingBookedCountChange) {
      const upcomingBooked = slots.filter(
        (s) => s.status === 'booked' && new Date(s.endsAt).getTime() > nowMs
      ).length;
      onUpcomingBookedCountChange(upcomingBooked);
    }
    if (onUpcomingOpenCountChange) {
      const upcomingOpen = slots.filter(
        (s) => s.status === 'available' && new Date(s.startsAt).getTime() > nowMs
      ).length;
      onUpcomingOpenCountChange(upcomingOpen);
    }
    if (onSlotsLoaded) {
      onSlotsLoaded(slots);
    }
  }, [slots, onUpcomingBookedCountChange, onUpcomingOpenCountChange, onSlotsLoaded]);

  const upcomingDateKeys = useMemo(
    () => Array.from({ length: 14 }, (_, i) => addDaysToDateKey(todayKey, i)),
    [todayKey]
  );

  const slotsByDateAndTime = useMemo(() => {
    const map = new Map<string, InterviewSlot>();
    for (const s of slots) {
      map.set(`${s.slotDate}|${s.startTime}`, s);
    }
    return map;
  }, [slots]);

  const dateStatsMap = useMemo(() => {
    const map = new Map<string, { available: number; booked: number }>();
    for (const s of slots) {
      const cur = map.get(s.slotDate) || { available: 0, booked: 0 };
      if (s.status === 'booked') cur.booked += 1;
      else cur.available += 1;
      map.set(s.slotDate, cur);
    }
    return map;
  }, [slots]);

  const visibleTimeOptions = useMemo(
    () => (showFullDay ? generateHalfHourTimes(0, 24) : generateHalfHourTimes(9, 21)),
    [showFullDay]
  );

  const nowMs = Date.now();

  const metrics = useMemo(() => {
    const bookedAll = slots.filter((s) => s.status === 'booked');
    const bookedUpcoming = bookedAll.filter((s) => new Date(s.endsAt).getTime() > nowMs);
    const availableUpcoming = slots.filter(
      (s) => s.status === 'available' && new Date(s.startsAt).getTime() > nowMs
    );
    return {
      bookedUpcomingCount: bookedUpcoming.length,
      availableUpcomingCount: availableUpcoming.length,
      totalBookedCount: bookedAll.length,
      nextInterview: bookedUpcoming[0] || null,
    };
  }, [slots, nowMs]);

  const filteredBookings = useMemo(() => {
    const booked = slots.filter((s) => s.status === 'booked');
    const byTime = booked.filter((s) => {
      const isUpcoming = new Date(s.endsAt).getTime() > nowMs;
      if (bookingFilter === 'upcoming') return isUpcoming;
      if (bookingFilter === 'past') return !isUpcoming;
      return true;
    });

    const sorted =
      bookingFilter === 'past'
        ? [...byTime].sort((a, b) => b.startsAt.localeCompare(a.startsAt))
        : byTime;

    const q = bookingSearch.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (s) =>
        (s.candidateName || '').toLowerCase().includes(q) ||
        (s.topic || '').toLowerCase().includes(q) ||
        (s.candidateEmail || '').toLowerCase().includes(q) ||
        (s.candidatePhone || '').toLowerCase().includes(q) ||
        formatDateKey(s.slotDate).toLowerCase().includes(q)
    );
  }, [slots, bookingFilter, bookingSearch, nowMs]);

  const selectedDateOpenCount = useMemo(
    () =>
      slots.filter((s) => s.slotDate === selectedDate && s.status === 'available').length,
    [slots, selectedDate]
  );

  const selectedDateClearableOpenCount = useMemo(
    () =>
      slots.filter(
        (s) => s.slotDate === selectedDate && s.status === 'available' && canModifySlot(s)
      ).length,
    [slots, selectedDate, canModifySlot]
  );

  const selectedDateBookedCount = useMemo(
    () => slots.filter((s) => s.slotDate === selectedDate && s.status === 'booked').length,
    [slots, selectedDate]
  );

  const handleSlotClick = async (timeHHMM: string) => {
    const key = `${selectedDate}|${timeHHMM}`;
    const existing = slotsByDateAndTime.get(key);

    if (existing?.status === 'booked') {
      setDetailSlot(existing);
      return;
    }

    if (existing && existing.status === 'available' && !canModifySlot(existing)) {
      onShowToast(
        `This slot was opened by ${existing.createdByName || 'an admin'} and cannot be removed.`
      );
      return;
    }

    if (busyTimes.has(key) || bulkBusy) return;

    if (!existing && isSlotInPast(selectedDate, timeHHMM)) {
      return;
    }

    setBusyTimes((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });

    try {
      if (existing && existing.status === 'available') {
        const res = await sbAdminRemoveAvailableSlot(existing.id);
        if (!res.ok) {
          onShowToast(res.error);
          await loadSlots(true);
          return;
        }
        setSlots((prev) => prev.filter((s) => s.id !== existing.id));
        onShowToast(`Closed ${formatTime12h(timeHHMM)} on ${formatDateKey(selectedDate)}.`);
      } else {
        const res = await sbAdminOpenInterviewSlot(selectedDate, timeHHMM);
        if (!res.ok) {
          onShowToast(res.error);
          await loadSlots(true);
          return;
        }
        setSlots((prev) =>
          [...prev, res.slot].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
        );
        onShowToast(`Opened ${formatSlotRange(timeHHMM)} for booking.`);
      }
    } finally {
      setBusyTimes((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleApplyPreset = async (label: string, times: readonly string[]) => {
    if (bulkBusy) return;
    setBulkBusy(true);
    try {
      const res = await sbAdminBulkOpenInterviewSlots(selectedDate, [...times]);
      if (!res.ok) {
        onShowToast(res.error);
        return;
      }
      setSlots(res.slots);
      onShowToast(
        res.addedCount > 0
          ? `Added ${res.addedCount} slot${res.addedCount === 1 ? '' : 's'} for ${label}.`
          : `All future slots in ${label} are already open or booked.`
      );
    } finally {
      setBulkBusy(false);
    }
  };

  const handleConfirmClearDate = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const onlyOwnId = currentRole === 'manager' ? currentUserId : undefined;
      const res = await sbAdminClearAvailableSlotsForDate(selectedDate, onlyOwnId);
      if (!res.ok) {
        onShowToast(res.error);
      } else {
        setSlots((prev) =>
          prev.filter(
            (s) =>
              !(
                s.slotDate === selectedDate &&
                s.status === 'available' &&
                (!onlyOwnId || s.createdBy === onlyOwnId)
              )
          )
        );
        onShowToast(
          `Cleared ${res.removedCount} open slot${res.removedCount === 1 ? '' : 's'} on ${formatDateKey(selectedDate)}.`
        );
      }
      setClearDateConfirm(false);
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveMeetingLink = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!detailSlot || savingLink) return;
    setMeetingLinkError(null);
    setSavingLink(true);
    try {
      const res = await sbUpdateSlotMeetingLink(detailSlot.id, meetingLinkInput);
      if (!res.ok) {
        setMeetingLinkError(res.error);
        return;
      }
      setSlots((prev) => prev.map((s) => (s.id === res.slot.id ? res.slot : s)));
      setDetailSlot(res.slot);
      onShowToast(
        res.slot.meetingLink ? 'Meeting link saved.' : 'Meeting link cleared.'
      );
    } finally {
      setSavingLink(false);
    }
  };

  const handleConfirmCancelBooking = async () => {
    if (!cancelTarget || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbAdminCancelInterviewBooking(cancelTarget.slot.id, cancelTarget.mode);
      if (!res.ok) {
        onShowToast(res.error);
      } else {
        setSlots(res.slots);
        setDetailSlot(null);
        onShowToast(
          cancelTarget.mode === 'reopen'
            ? 'Booking cancelled and time slot reopened.'
            : 'Booking cancelled and time slot removed.'
        );
      }
      setCancelTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const renderBookingCard = (slot: InterviewSlot) => {
    const isPast = new Date(slot.endsAt).getTime() <= nowMs;
    return (
      <div
        key={slot.id}
        className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-subtle transition-colors ${
          isPast ? 'border-gray-200/80 opacity-85' : 'border-uploom-200/90 hover:border-uploom-400'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950 text-white font-mono text-[11px] font-semibold">
                <Calendar className="w-3 h-3 text-uploom-400" />
                <span>{formatDateKey(slot.slotDate)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-uploom-50 border border-uploom-200 text-uploom-900 font-mono text-[11px] font-semibold">
                <Clock className="w-3 h-3 text-uploom-600" />
                <span>{formatSlotRange(slot.startTime)} IST</span>
              </span>
              {isPast && (
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                  Completed / Past
                </span>
              )}
              {slot.createdByName && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold border ${
                    slot.createdByRole === 'admin'
                      ? 'bg-slate-50 text-slate-700 border-slate-200'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}
                  title={`Slot opened by ${slot.createdByName} (${slot.createdByRole || 'staff'})`}
                >
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span>
                    Opened by {slot.createdByName}
                    {slot.createdByRole ? ` · ${slot.createdByRole === 'admin' ? 'Admin' : 'Manager'}` : ''}
                  </span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h4 className="text-base font-bold text-gray-950 flex items-center gap-1.5">
                <User className="w-4 h-4 text-gray-400 shrink-0" />
                <span>{slot.candidateName}</span>
              </h4>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-uploom-800 bg-uploom-50/70 px-2.5 py-0.5 rounded-lg">
                <MessageSquare className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                <span>{slot.topic}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-gray-700">
              {slot.candidateEmail && (
                <a
                  href={sanitizeMailtoHref(slot.candidateEmail)}
                  className="inline-flex items-center gap-1.5 hover:text-uploom-700 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                  <span>{slot.candidateEmail}</span>
                </a>
              )}
              {slot.candidatePhone && (
                <a
                  href={sanitizeTelHref(slot.candidatePhone)}
                  className="inline-flex items-center gap-1.5 hover:text-uploom-700 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                  <span>{slot.candidatePhone}</span>
                </a>
              )}
              {slot.bookedAt && (
                <span className="text-xs font-mono text-gray-400">
                  Booked {formatDateTime(slot.bookedAt)}
                </span>
              )}
            </div>

            {/* Optional Meeting Link Row */}
            {(() => {
              const safeHref = sanitizeMeetingLink(slot.meetingLink);
              if (safeHref) {
                return (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-xl shadow-sm transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Join Meeting</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <CopyButton text={safeHref} label="Copy Link" />
                    <button
                      type="button"
                      onClick={() => setDetailSlot(slot)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-gray-600 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>Edit Link</span>
                    </button>
                  </div>
                );
              }
              return (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setDetailSlot(slot)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-600 bg-[#FAFBFC] hover:bg-uploom-50 hover:text-uploom-800 hover:border-uploom-300 border border-dashed border-gray-300 rounded-lg transition-colors"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Add Meeting Link (optional)</span>
                  </button>
                </div>
              );
            })()}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onSendInfoForSlot && (
              <button
                type="button"
                onClick={() => onSendInfoForSlot(slot)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Update</span>
              </button>
            )}
            {canModifySlot(slot) && (
              <>
                {!isPast && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget({ slot, mode: 'reopen' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reopen Slot</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCancelTarget({ slot, mode: 'delete' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-white border border-gray-200/90 rounded-2xl p-12 text-center shadow-subtle">
        <div className="w-7 h-7 border-2 border-uploom-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="font-mono text-xs uppercase tracking-wider text-gray-500">
          Loading meeting schedule...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Shareable Link Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-950">
            Meeting Time Slots (30-min)
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Review booked meetings and toggle the dates and 30-minute times available on{' '}
            <span className="font-mono font-semibold text-gray-700">/timeslot</span>. All times in{' '}
            {INTERVIEW_TIMEZONE_LABEL}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1.5 bg-white border border-gray-200 rounded-xl">
            <span className="font-mono text-xs text-gray-600 truncate max-w-[190px] sm:max-w-[260px]">
              {shareUrl}
            </span>
            <CopyButton text={shareUrl} label="Copy" />
          </div>
          <a
            href="/timeslot"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open</span>
          </a>
          <button
            type="button"
            onClick={() => void loadSlots(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-60 rounded-xl transition-colors"
            aria-label="Refresh meeting slots"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadSlots(false)}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-rose-200 rounded-lg hover:bg-rose-100 shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
          <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
            Upcoming Booked
          </p>
          <p className="text-2xl font-bold text-gray-950 font-mono mt-1.5">
            {metrics.bookedUpcomingCount}
          </p>
        </div>
        <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
          <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-700 font-semibold">
            Open Slots (Upcoming)
          </p>
          <p className="text-2xl font-bold text-uploom-700 font-mono mt-1.5">
            {metrics.availableUpcomingCount}
          </p>
        </div>
        <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
          <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
            Total Booked
          </p>
          <p className="text-2xl font-bold text-gray-950 font-mono mt-1.5">
            {metrics.totalBookedCount}
          </p>
        </div>
        <div className="bg-slate-950 text-white rounded-2xl p-4 shadow-subtle">
          <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-300 font-semibold">
            Next Meeting
          </p>
          {metrics.nextInterview ? (
            <div className="mt-1.5 min-w-0">
              <p className="text-sm font-bold truncate">{metrics.nextInterview.candidateName}</p>
              <p className="text-[11px] font-mono text-gray-300 mt-0.5 truncate">
                {formatDateKey(metrics.nextInterview.slotDate)} ·{' '}
                {formatTime12h(metrics.nextInterview.startTime)}
              </p>
            </div>
          ) : (
            <p className="text-sm font-medium text-gray-400 mt-2">None scheduled</p>
          )}
        </div>
      </div>

      {/* Section 1: Booked Meetings */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-gray-950">Booked Meetings</h3>
            <div className="flex items-center gap-1 ml-0 sm:ml-2">
              {(['upcoming', 'all', 'past'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setBookingFilter(filter)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full capitalize transition-colors ${
                    bookingFilter === filter
                      ? 'bg-slate-950 text-white'
                      : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              placeholder="Search name, topic, email..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-8 text-center">
            <CalendarClock className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-800">
              {bookingFilter === 'upcoming'
                ? 'No upcoming meetings booked yet'
                : 'No bookings match this filter'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Open 30-minute slots below and share <span className="font-mono">/timeslot</span> to let people book a slot.
            </p>
          </div>
        ) : (
          <div className="space-y-3">{filteredBookings.map(renderBookingCard)}</div>
        )}
      </section>

      {/* Section 2: Manage Availability (Date & 30-min Slot Grid) */}
      <section className="bg-white border border-gray-200/90 rounded-2xl p-5 sm:p-6 shadow-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-gray-950">
              Manage Availability
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Choose a date, then click any 30-minute time slot to mark it available or unavailable.
              Click a booked slot to view booking details.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="admin-slot-date-picker"
              className="text-xs font-mono uppercase tracking-wider text-gray-500 font-semibold"
            >
              Jump to date:
            </label>
            <input
              id="admin-slot-date-picker"
              type="date"
              min={todayKey}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="px-3 py-1.5 text-sm font-mono bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>
        </div>

        {/* Upcoming 14-day quick strip */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {upcomingDateKeys.map((dateKey) => {
            const parts = getDatePillParts(dateKey);
            const stat = dateStatsMap.get(dateKey);
            const isSelected = selectedDate === dateKey;
            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedDate(dateKey)}
                className={`min-w-[78px] px-2.5 py-2.5 rounded-xl border text-center transition-all shrink-0 ${
                  isSelected
                    ? 'bg-slate-950 border-slate-950 text-white shadow-sm'
                    : 'bg-[#FAFBFC] border-gray-200 text-gray-800 hover:border-uploom-400 hover:bg-uploom-50/40'
                }`}
              >
                <p
                  className={`font-mono text-[10px] uppercase font-semibold ${
                    isSelected ? 'text-uploom-300' : 'text-gray-400'
                  }`}
                >
                  {parts.isToday ? 'Today' : parts.isTomorrow ? 'Tmrw' : parts.weekday}
                </p>
                <p className="text-lg font-bold leading-tight mt-0.5">{parts.day}</p>
                <p
                  className={`text-[10px] font-medium ${
                    isSelected ? 'text-gray-300' : 'text-gray-500'
                  }`}
                >
                  {parts.month}
                </p>
                {(stat?.available || stat?.booked) ? (
                  <div className="flex items-center justify-center gap-1 mt-1.5">
                    {stat.available > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full font-mono text-[9px] font-bold ${
                          isSelected
                            ? 'bg-uploom-500 text-slate-950'
                            : 'bg-uploom-100 text-uploom-800'
                        }`}
                        title={`${stat.available} available`}
                      >
                        {stat.available}
                      </span>
                    )}
                    {stat.booked > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full font-mono text-[9px] font-bold ${
                          isSelected
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-white'
                        }`}
                        title={`${stat.booked} booked`}
                      >
                        {stat.booked}B
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="h-[17px] mt-1.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Date Summary + Presets */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-gray-950">{formatDateKey(selectedDate)}</span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-uploom-50 text-uploom-800 border border-uploom-200 font-semibold">
              {selectedDateOpenCount} open
            </span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-slate-950 text-white font-semibold">
              {selectedDateBookedCount} booked
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SLOT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={bulkBusy}
                onClick={() => void handleApplyPreset(preset.label, preset.times)}
                className="px-2.5 py-1.5 text-[11px] font-semibold text-uploom-900 bg-uploom-50 hover:bg-uploom-100 border border-uploom-200 disabled:opacity-50 rounded-lg transition-colors"
              >
                + {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowFullDay((prev) => !prev)}
              className="px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
            >
              {showFullDay ? 'Show 9 AM – 9 PM' : 'Show Full 24h'}
            </button>
            {selectedDateClearableOpenCount > 0 && (
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setClearDateConfirm(true)}
                className="px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 disabled:opacity-50 rounded-lg transition-colors"
              >
                {currentRole === 'manager'
                  ? `Clear My Open (${selectedDateClearableOpenCount})`
                  : 'Clear Open'}
              </button>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#FAFBFC] border border-gray-300" />
            <span>Unavailable (click to open)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-uploom-100 border border-uploom-500" />
            <span>Available for booking (click to close)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-950" />
            <span>Booked (click for details)</span>
          </span>
        </div>

        {/* 30-Minute Slot Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {visibleTimeOptions.map((timeHHMM) => {
            const key = `${selectedDate}|${timeHHMM}`;
            const slot = slotsByDateAndTime.get(key);
            const isPast = isSlotInPast(selectedDate, timeHHMM, nowMs);
            const isBusy = busyTimes.has(key);

            if (slot?.status === 'booked') {
              return (
                <button
                  key={timeHHMM}
                  type="button"
                  onClick={() => setDetailSlot(slot)}
                  title={
                    slot.createdByName
                      ? `Booked by ${slot.candidateName} · Opened by ${slot.createdByName} (${slot.createdByRole === 'admin' ? 'Admin' : 'Manager'})`
                      : `Booked by ${slot.candidateName}`
                  }
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-950 text-white text-left hover:bg-slate-800 transition-colors"
                >
                  <p className="font-mono text-xs font-bold">{formatTime12h(timeHHMM)}</p>
                  <p className="text-[11px] text-uploom-300 font-semibold truncate mt-0.5">
                    {slot.candidateName}
                  </p>
                  {slot.createdByName && (
                    <p className="text-[9px] font-mono text-slate-400 truncate mt-0.5">
                      by {getCreatorShortName(slot.createdByName)}
                      {slot.createdByRole === 'admin' ? ' (A)' : slot.createdByRole === 'manager' ? ' (M)' : ''}
                    </p>
                  )}
                </button>
              );
            }

            if (slot?.status === 'available') {
              const editable = canModifySlot(slot);
              return (
                <button
                  key={timeHHMM}
                  type="button"
                  disabled={!editable || isBusy || bulkBusy}
                  onClick={() => void handleSlotClick(timeHHMM)}
                  title={
                    slot.createdByName
                      ? editable
                        ? `Opened by ${slot.createdByName} (${slot.createdByRole === 'admin' ? 'Admin' : 'Manager'}) · click to close`
                        : `Opened by ${slot.createdByName} (${slot.createdByRole === 'admin' ? 'Admin' : 'Manager'}) · view only`
                      : 'Available for booking'
                  }
                  className={`p-2.5 rounded-xl border-2 text-left transition-all ${
                    editable
                      ? 'bg-uploom-50 border-uploom-400 text-uploom-950 hover:bg-uploom-100 disabled:opacity-60'
                      : 'bg-uploom-50/50 border-uploom-200 text-uploom-900 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-bold">{formatTime12h(timeHHMM)}</span>
                    {editable ? (
                      <Check className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                    ) : (
                      <Lock className="w-3 h-3 text-uploom-500/80 shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-uploom-800 mt-0.5">
                    {isPast ? 'Expired' : 'Available'}
                  </p>
                  {slot.createdByName && (
                    <p className="text-[9px] font-mono text-uploom-700/80 truncate mt-0.5">
                      by {getCreatorShortName(slot.createdByName)}
                      {slot.createdByRole === 'admin' ? ' (A)' : slot.createdByRole === 'manager' ? ' (M)' : ''}
                    </p>
                  )}
                </button>
              );
            }

            return (
              <button
                key={timeHHMM}
                type="button"
                disabled={isPast || isBusy || bulkBusy}
                onClick={() => void handleSlotClick(timeHHMM)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  isPast
                    ? 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
                    : 'bg-[#FAFBFC] border-gray-200 text-gray-700 hover:border-uploom-400 hover:bg-uploom-50/40'
                }`}
              >
                <p className="font-mono text-xs font-semibold">{formatTime12h(timeHHMM)}</p>
                <p
                  className={`text-[10px] font-mono uppercase tracking-wider mt-0.5 ${
                    isPast ? 'text-gray-300' : 'text-gray-400'
                  }`}
                >
                  {isBusy ? 'Saving...' : isPast ? 'Past' : 'Closed'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Booked Slot Detail Modal */}
      <PortalModal
        open={Boolean(detailSlot)}
        onClose={() => setDetailSlot(null)}
        title="Meeting Booking Details"
        subtitle={
          detailSlot
            ? `${formatDateKey(detailSlot.slotDate)} · ${formatSlotRange(detailSlot.startTime)} IST`
            : undefined
        }
      >
        {detailSlot && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#FAFBFC] border border-gray-200 space-y-3 text-sm">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                  Name
                </p>
                <p className="font-bold text-gray-950 mt-0.5">{detailSlot.candidateName}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                  Topic
                </p>
                <p className="font-medium text-gray-900 mt-0.5">{detailSlot.topic}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gray-100">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                    Email
                  </p>
                  {detailSlot.candidateEmail && (
                    <a
                      href={sanitizeMailtoHref(detailSlot.candidateEmail)}
                      className="text-uploom-700 hover:underline font-medium break-all"
                    >
                      {detailSlot.candidateEmail}
                    </a>
                  )}
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                    Phone Number
                  </p>
                  {detailSlot.candidatePhone && (
                    <a
                      href={sanitizeTelHref(detailSlot.candidatePhone)}
                      className="text-uploom-700 hover:underline font-medium"
                    >
                      {detailSlot.candidatePhone}
                    </a>
                  )}
                </div>
              </div>
              {detailSlot.createdByName && (
                <div className="pt-1 border-t border-gray-100 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono uppercase tracking-wider text-gray-400 font-semibold">
                    Slot Opened By
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-800">
                    <span>{detailSlot.createdByName}</span>
                    {detailSlot.createdByRole && (
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase border ${
                          detailSlot.createdByRole === 'admin'
                            ? 'bg-slate-50 text-slate-700 border-slate-200'
                            : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                        }`}
                      >
                        {detailSlot.createdByRole === 'admin' ? 'Admin' : 'Manager'}
                      </span>
                    )}
                  </span>
                </div>
              )}
              {detailSlot.bookedAt && (
                <p className="text-[11px] font-mono text-gray-400 pt-1 border-t border-gray-100">
                  Booked on {formatDateTime(detailSlot.bookedAt)}
                </p>
              )}
            </div>

            {/* Optional Meeting Link Editor (Accessible to both Admin & Manager) */}
            <form
              onSubmit={(e) => void handleSaveMeetingLink(e)}
              className="p-4 rounded-xl bg-uploom-50/50 border border-uploom-200/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="slot-meeting-link"
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-uploom-900"
                >
                  <Video className="w-3.5 h-3.5 text-uploom-700" />
                  <span>Meeting Link (Optional)</span>
                </label>
                {sanitizeMeetingLink(detailSlot.meetingLink) && (
                  <a
                    href={sanitizeMeetingLink(detailSlot.meetingLink) as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-uploom-800 hover:underline"
                  >
                    <span>Join</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="slot-meeting-link"
                  type="url"
                  value={meetingLinkInput}
                  onChange={(e) => {
                    setMeetingLinkInput(e.target.value);
                    if (meetingLinkError) setMeetingLinkError(null);
                  }}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                />
                <button
                  type="submit"
                  disabled={savingLink}
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-xl transition-colors shrink-0"
                >
                  {savingLink ? 'Saving...' : 'Save Link'}
                </button>
              </div>
              {meetingLinkError ? (
                <p className="text-xs text-rose-700 font-medium">{meetingLinkError}</p>
              ) : (
                <p className="text-[11px] text-gray-500">
                  Paste a Google Meet, Zoom, or Teams link so anyone with portal access can join. Leave empty to remove.
                </p>
              )}
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <CopyButton
                label="Copy Details"
                text={`Meeting: ${detailSlot.candidateName}\nTopic: ${detailSlot.topic}\nDate: ${formatDateKey(detailSlot.slotDate)}\nTime: ${formatSlotRange(detailSlot.startTime)} IST\nEmail: ${detailSlot.candidateEmail}\nPhone: ${detailSlot.candidatePhone}${sanitizeMeetingLink(detailSlot.meetingLink) ? `\nMeeting Link: ${sanitizeMeetingLink(detailSlot.meetingLink)}` : ''}`}
              />
              <div className="flex flex-wrap items-center gap-2">
                {onSendInfoForSlot && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailSlot;
                      setDetailSlot(null);
                      onSendInfoForSlot(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Update</span>
                  </button>
                )}
                {canModifySlot(detailSlot) && (
                  <>
                    {new Date(detailSlot.endsAt).getTime() > nowMs && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget({ slot: detailSlot, mode: 'reopen' })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Cancel & Reopen</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCancelTarget({ slot: detailSlot, mode: 'delete' })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Cancel & Remove</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </PortalModal>

      {/* Cancel Booking Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={
          cancelTarget?.mode === 'reopen'
            ? 'Cancel Booking & Reopen Slot'
            : 'Remove Meeting Booking'
        }
        tone={cancelTarget?.mode === 'reopen' ? 'warning' : 'danger'}
        busy={actionBusy}
        description={
          cancelTarget
            ? cancelTarget.mode === 'reopen'
              ? `Cancel ${cancelTarget.slot.candidateName}'s booking on ${formatDateKey(cancelTarget.slot.slotDate)} at ${formatSlotRange(cancelTarget.slot.startTime)} and make this 30-minute slot available again on /timeslot?`
              : `Permanently delete ${cancelTarget.slot.candidateName}'s booking on ${formatDateKey(cancelTarget.slot.slotDate)} at ${formatSlotRange(cancelTarget.slot.startTime)}? This slot will also be removed from availability.`
            : ''
        }
        confirmLabel={cancelTarget?.mode === 'reopen' ? 'Cancel & Reopen' : 'Delete Slot'}
        onConfirm={() => void handleConfirmCancelBooking()}
        onCancel={() => setCancelTarget(null)}
      />

      {/* Clear Open Slots Confirm Dialog */}
      <ConfirmDialog
        open={clearDateConfirm}
        title={currentRole === 'manager' ? 'Clear My Open Slots' : 'Clear Open Slots'}
        tone="warning"
        busy={actionBusy}
        description={`Remove all ${selectedDateClearableOpenCount} of ${
          currentRole === 'manager' ? 'your ' : ''
        }unbooked open slot${selectedDateClearableOpenCount === 1 ? '' : 's'} on ${formatDateKey(selectedDate)}? Booked meetings${
          currentRole === 'manager' ? ' and slots opened by others' : ''
        } will NOT be affected.`}
        confirmLabel={currentRole === 'manager' ? 'Clear My Open' : 'Clear Open Slots'}
        onConfirm={() => void handleConfirmClearDate()}
        onCancel={() => setClearDateConfirm(false)}
      />
    </div>
  );
};
