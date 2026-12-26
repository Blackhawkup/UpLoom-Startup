import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  User,
} from 'lucide-react';
import { AvailableInterviewSlot, BookingConfirmation } from '../../types/timeslot';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { sbBookInterviewSlot, sbGetAvailableInterviewSlots } from '../../services/timeslotStore';
import { isValidEmail, isValidPhone } from '../../utils/crypto';
import {
  INTERVIEW_TIMEZONE_LABEL,
  SLOT_DURATION_MINUTES,
  formatDateKey,
  formatSlotRange,
  getDatePillParts,
  getDayPeriodLabel,
} from '../../utils/timeslot';
import { UpLoomLogo } from '../UpLoomLogo';

interface TimeslotBookingPageProps {
  onBackToSite: () => void;
}

export const TimeslotBookingPage: React.FC<TimeslotBookingPageProps> = ({ onBackToSite }) => {
  const [slots, setSlots] = useState<AvailableInterviewSlot[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');

  // Required candidate fields
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  const fetchSlots = useCallback(async (isRefresh = false) => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setLoadError('Scheduling service is not configured right now.');
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);

    const res = await sbGetAvailableInterviewSlots();
    if (!res.ok) {
      setLoadError(res.error);
      setSlots([]);
    } else {
      setSlots(res.slots);
      setSelectedSlotId((prev) =>
        prev && res.slots.some((s) => s.id === prev) ? prev : ''
      );
      setSelectedDate((prev) => {
        if (prev && res.slots.some((s) => s.slotDate === prev)) return prev;
        return res.slots[0]?.slotDate || null;
      });
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    void fetchSlots(false);
  }, [fetchSlots]);

  const dateGroups = useMemo(() => {
    const map = new Map<string, AvailableInterviewSlot[]>();
    for (const slot of slots) {
      const list = map.get(slot.slotDate) || [];
      list.push(slot);
      map.set(slot.slotDate, list);
    }
    return Array.from(map.entries()).map(([dateKey, items]) => ({
      dateKey,
      slots: items,
    }));
  }, [slots]);

  const slotsForSelectedDate = useMemo(() => {
    if (!selectedDate) return [];
    return dateGroups.find((g) => g.dateKey === selectedDate)?.slots || [];
  }, [dateGroups, selectedDate]);

  const groupedByPeriod = useMemo(() => {
    const buckets: Array<{ label: 'Morning' | 'Afternoon' | 'Evening'; items: AvailableInterviewSlot[] }> = [
      { label: 'Morning', items: [] },
      { label: 'Afternoon', items: [] },
      { label: 'Evening', items: [] },
    ];
    for (const slot of slotsForSelectedDate) {
      const period = getDayPeriodLabel(slot.startTime);
      buckets.find((b) => b.label === period)?.items.push(slot);
    }
    return buckets.filter((b) => b.items.length > 0);
  }, [slotsForSelectedDate]);

  const selectedSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId) || null,
    [slots, selectedSlotId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmedName = name.trim();
    const trimmedTopic = topic.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (trimmedTopic.length < 2) {
      setSubmitError('Please enter the meeting topic.');
      return;
    }
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (!trimmedPhone || !isValidPhone(trimmedPhone)) {
      setSubmitError(
        'Enter a valid 10-digit mobile number (e.g. 9876543210 or +91 98765 43210).'
      );
      return;
    }
    if (!selectedSlotId) {
      setSubmitError('Please select an available date and 30-minute time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await sbBookInterviewSlot({
        slotId: selectedSlotId,
        name: trimmedName,
        topic: trimmedTopic,
        email: trimmedEmail,
        phone: trimmedPhone,
      });

      if (!res.ok) {
        setSubmitError(res.error);
        if (res.error.toLowerCase().includes('no longer available')) {
          setSelectedSlotId('');
          await fetchSlots(true);
        }
        return;
      }

      setConfirmation(res.confirmation);
      setSlots((prev) => prev.filter((s) => s.id !== selectedSlotId));
      setSelectedSlotId('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setConfirmation(null);
    setName('');
    setTopic('');
    setEmail('');
    setPhone('');
    setSelectedSlotId('');
    setSubmitError(null);
    void fetchSlots(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFFFF] via-[#FAFBFC] to-[#FFFFFF] relative flex flex-col justify-between overflow-hidden">
      {/* Subtle Background Grid & Glow */}
      <div className="absolute inset-0 bg-grid-tech opacity-30 pointer-events-none" />
      <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[620px] h-[300px] bg-uploom-500/10 blur-3xl rounded-full pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back to Website</span>
          <span className="sm:hidden">Back</span>
        </button>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-uploom-50 border border-uploom-200/80 font-mono text-[10px] font-semibold uppercase tracking-wider text-uploom-800">
          <Clock className="w-3 h-3 text-uploom-600" />
          <span>{SLOT_DURATION_MINUTES}-Min Meeting</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-grow max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex justify-center mb-4">
            <UpLoomLogo size="md" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-950">
            Select Your Meeting Time Slot
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2 max-w-xl mx-auto">
            Choose an available 30-minute window and fill in your details below. Every field is required.
          </p>
        </div>

        {confirmation ? (
          <div className="max-w-xl mx-auto bg-white border border-uploom-200 rounded-2xl shadow-card p-6 sm:p-8 text-center space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-uploom-50 border border-uploom-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-uploom-600" />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-950">Meeting Slot Confirmed!</h2>
              <p className="text-sm text-gray-600 mt-1.5">
                Thanks, <span className="font-semibold text-gray-900">{confirmation.name}</span>.
                We have reserved your 30-minute meeting slot and will reach out with meeting details.
              </p>
            </div>

            <div className="text-left bg-[#FAFBFC] border border-gray-200 rounded-2xl p-5 space-y-3 text-sm">
              <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-gray-100">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 text-white font-mono text-xs font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-uploom-400" />
                  <span>{formatDateKey(confirmation.slotDate)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-uploom-50 border border-uploom-200 text-uploom-900 font-mono text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5 text-uploom-600" />
                  <span>{formatSlotRange(confirmation.startTime)} IST</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                    Name
                  </p>
                  <p className="font-semibold text-gray-950 mt-0.5">{confirmation.name}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                    Topic
                  </p>
                  <p className="font-semibold text-gray-950 mt-0.5">{confirmation.topic}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                    Email
                  </p>
                  <p className="text-gray-800 break-all mt-0.5">{confirmation.email}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
                    Phone Number
                  </p>
                  <p className="text-gray-800 mt-0.5">{confirmation.phone}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onBackToSite}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
              >
                Back to UpLoom
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-full transition-colors"
              >
                Book Another Slot
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Column: Time Selection */}
            <section className="lg:col-span-7 bg-white border border-gray-200/90 rounded-2xl shadow-card p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-950">
                    1. Select Time <span className="text-rose-500">*</span>
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    All slots are {SLOT_DURATION_MINUTES} minutes long · {INTERVIEW_TIMEZONE_LABEL}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchSlots(true)}
                  disabled={refreshing || loading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-950 bg-[#FAFBFC] hover:bg-gray-100 border border-gray-200 disabled:opacity-50 rounded-lg transition-colors shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {loading ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-7 h-7 border-2 border-uploom-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="font-mono text-xs uppercase tracking-wider text-gray-500">
                    Loading available slots...
                  </p>
                </div>
              ) : loadError ? (
                <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-center space-y-3">
                  <p className="text-sm text-rose-800 font-medium">{loadError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchSlots(true)}
                    className="px-4 py-1.5 text-xs font-semibold bg-white border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-100"
                  >
                    Try Again
                  </button>
                </div>
              ) : dateGroups.length === 0 ? (
                <div className="py-12 px-4 text-center border border-dashed border-gray-300 rounded-2xl bg-[#FAFBFC]">
                  <CalendarClock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-gray-900">
                    No available slots right now
                  </h3>
                  <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                    Please check back shortly or contact our team directly so we can share a new meeting time.
                  </p>
                </div>
              ) : (
                <>
                  {/* Date Pills */}
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider font-semibold text-gray-500 mb-2.5">
                      Available Dates
                    </p>
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {dateGroups.map(({ dateKey, slots: daySlots }) => {
                        const parts = getDatePillParts(dateKey);
                        const isSelected = selectedDate === dateKey;
                        return (
                          <button
                            key={dateKey}
                            type="button"
                            onClick={() => {
                              setSelectedDate(dateKey);
                              if (!daySlots.some((s) => s.id === selectedSlotId)) {
                                setSelectedSlotId('');
                              }
                            }}
                            className={`min-w-[82px] px-3 py-2.5 rounded-xl border text-center transition-all shrink-0 ${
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
                            <p
                              className={`text-[10px] font-mono mt-1 ${
                                isSelected ? 'text-uploom-300' : 'text-uploom-700'
                              }`}
                            >
                              {daySlots.length} open
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Slots for Selected Date */}
                  <div className="space-y-4">
                    {groupedByPeriod.map(({ label, items }) => (
                      <div key={label}>
                        <p className="text-xs font-mono uppercase tracking-wider font-semibold text-gray-500 mb-2">
                          {label}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {items.map((slot) => {
                            const isActive = selectedSlotId === slot.id;
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => {
                                  setSelectedSlotId(slot.id);
                                  if (submitError) setSubmitError(null);
                                }}
                                aria-pressed={isActive}
                                className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border text-left transition-all ${
                                  isActive
                                    ? 'bg-slate-950 border-slate-950 text-white shadow-sm'
                                    : 'bg-[#FAFBFC] border-gray-200 text-gray-800 hover:border-uploom-400 hover:bg-uploom-50/40'
                                }`}
                              >
                                <span className="inline-flex items-center gap-2 font-mono text-xs sm:text-sm font-semibold">
                                  <Clock
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      isActive ? 'text-uploom-400' : 'text-uploom-600'
                                    }`}
                                  />
                                  <span>{formatSlotRange(slot.startTime)}</span>
                                </span>
                                {isActive && (
                                  <span className="w-5 h-5 rounded-full bg-uploom-500 text-slate-950 flex items-center justify-center shrink-0">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Right Column: Candidate Details */}
            <section className="lg:col-span-5 bg-white border border-gray-200/90 rounded-2xl shadow-card p-5 sm:p-6 space-y-4">
              <div className="pb-4 border-b border-gray-100">
                <h2 className="text-base sm:text-lg font-bold text-gray-950">2. Your Details</h2>
                <p className="text-xs text-gray-500 mt-0.5">All fields are required.</p>
              </div>

              <div>
                <label
                  htmlFor="timeslot-name"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="timeslot-name"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="timeslot-topic"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Topic <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="timeslot-topic"
                    type="text"
                    required
                    maxLength={160}
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    placeholder="e.g. Project Discussion / Intro Call"
                    className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="timeslot-email"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Email <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="timeslot-email"
                    type="email"
                    required
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="timeslot-phone"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="timeslot-phone"
                    type="tel"
                    required
                    maxLength={20}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 transition-all"
                  />
                </div>
              </div>

              {/* Selected Time Recap */}
              <div
                className={`p-3 rounded-xl border text-xs ${
                  selectedSlot
                    ? 'bg-uploom-50/70 border-uploom-200 text-uploom-950'
                    : 'bg-[#FAFBFC] border-gray-200 text-gray-500'
                }`}
              >
                <p className="font-mono text-[10px] uppercase tracking-wider font-semibold opacity-75">
                  Selected Time Slot
                </p>
                {selectedSlot ? (
                  <p className="font-semibold text-sm mt-0.5">
                    {formatDateKey(selectedSlot.slotDate)} ·{' '}
                    {formatSlotRange(selectedSlot.startTime)} IST
                  </p>
                ) : (
                  <p className="mt-0.5">Please choose an available 30-minute slot from the time selector.</p>
                )}
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs sm:text-sm text-rose-800 font-medium"
                >
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || loading || dateGroups.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 active:scale-[0.99] transition-all rounded-full shadow-[0_4px_16px_-2px_rgba(0,209,178,0.4)] hover:shadow-[0_6px_22px_-2px_rgba(0,209,178,0.5)]"
              >
                <span>{submitting ? 'Booking Slot...' : 'Confirm Meeting Slot'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </section>
          </form>
        )}
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-gray-400">
        © 2026 UpLoom · Meeting Scheduling
      </footer>
    </div>
  );
};
