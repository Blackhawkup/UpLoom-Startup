import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquare,
  RefreshCw,
  Reply,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { InterviewNote, InterviewSlot } from '../../types/timeslot';
import {
  sbAdminUpdateInterviewNote,
  sbCreateInterviewNote,
  sbDeleteInterviewNote,
  sbFetchInterviewNotes,
} from '../../services/timeslotStore';
import { formatDateTime } from '../../utils/crypto';
import { formatDateKey, formatSlotRange } from '../../utils/timeslot';
import { ConfirmDialog } from './StatusBadge';

interface InterviewNotesPanelProps {
  mode: 'manager' | 'admin';
  slots: InterviewSlot[];
  preselectedSlotId?: string | null;
  onClearPreselectedSlot?: () => void;
  onUnreadCountChange?: (count: number) => void;
  onShowToast: (msg: string) => void;
}

export const InterviewNotesPanel: React.FC<InterviewNotesPanelProps> = ({
  mode,
  slots,
  preselectedSlotId,
  onClearPreselectedSlot,
  onUnreadCountChange,
  onShowToast,
}) => {
  const [notes, setNotes] = useState<InterviewNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Manager compose form state
  const [selectedSlotId, setSelectedSlotId] = useState<string>(preselectedSlotId || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Admin filter & reply state
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [replyingNoteId, setReplyingNoteId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InterviewNote | null>(null);

  useEffect(() => {
    if (preselectedSlotId) {
      setSelectedSlotId(preselectedSlotId);
      if (onClearPreselectedSlot) {
        onClearPreselectedSlot();
      }
    }
  }, [preselectedSlotId, onClearPreselectedSlot]);

  const slotMap = useMemo(() => {
    const map = new Map<string, InterviewSlot>();
    for (const s of slots) map.set(s.id, s);
    return map;
  }, [slots]);

  const loadNotes = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setLoadError(null);
      const res = await sbFetchInterviewNotes();
      if (!res.ok) {
        setLoadError(res.error);
      } else {
        setNotes(res.notes);
        if (onUnreadCountChange) {
          onUnreadCountChange(res.notes.filter((n) => !n.isRead).length);
        }
      }
      setLoading(false);
      setRefreshing(false);
    },
    [onUnreadCountChange]
  );

  useEffect(() => {
    void loadNotes(false);
  }, [loadNotes]);

  useEffect(() => {
    if (onUnreadCountChange) {
      onUnreadCountChange(notes.filter((n) => !n.isRead).length);
    }
  }, [notes, onUnreadCountChange]);

  const visibleNotes = useMemo(() => {
    if (mode === 'admin' && filter === 'unread') {
      return notes.filter((n) => !n.isRead);
    }
    return notes;
  }, [notes, mode, filter]);

  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);
    if (!message.trim()) {
      setSendError('Please enter the information you want to share with the admin.');
      return;
    }
    setSending(true);
    try {
      const res = await sbCreateInterviewNote({
        slotId: selectedSlotId || null,
        subject,
        message,
      });
      if (!res.ok) {
        setSendError(res.error);
        return;
      }
      setNotes((prev) => [res.note, ...prev]);
      setSubject('');
      setMessage('');
      setSelectedSlotId('');
      onShowToast('Message sent to admin.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleRead = async (note: InterviewNote) => {
    if (busyNoteId) return;
    setBusyNoteId(note.id);
    try {
      const res = await sbAdminUpdateInterviewNote(note.id, { isRead: !note.isRead });
      if (!res.ok) {
        onShowToast(res.error);
        return;
      }
      setNotes((prev) => prev.map((n) => (n.id === note.id ? res.note : n)));
      onShowToast(res.note.isRead ? 'Marked as read.' : 'Marked as unread.');
    } finally {
      setBusyNoteId(null);
    }
  };

  const handleSaveReply = async (note: InterviewNote) => {
    const trimmed = replyDraft.trim();
    if (!trimmed || busyNoteId) return;
    setBusyNoteId(note.id);
    try {
      const res = await sbAdminUpdateInterviewNote(note.id, { adminReply: trimmed });
      if (!res.ok) {
        onShowToast(res.error);
        return;
      }
      setNotes((prev) => prev.map((n) => (n.id === note.id ? res.note : n)));
      setReplyingNoteId(null);
      setReplyDraft('');
      onShowToast('Reply sent to manager.');
    } finally {
      setBusyNoteId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || busyNoteId) return;
    setBusyNoteId(deleteTarget.id);
    try {
      const res = await sbDeleteInterviewNote(deleteTarget.id);
      if (!res.ok) {
        onShowToast(res.error);
      } else {
        setNotes((prev) => prev.filter((n) => n.id !== deleteTarget.id));
        onShowToast('Message removed.');
      }
      setDeleteTarget(null);
    } finally {
      setBusyNoteId(null);
    }
  };

  const unreadCount = notes.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-950">
            {mode === 'manager'
              ? 'Send Update or Meeting Transcript'
              : 'Meeting Updates & Transcripts'}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {mode === 'manager'
              ? 'Share what happened in a meeting, send an update, or paste the meeting transcript.'
              : 'Review updates and meeting transcripts submitted by the management team.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadNotes(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 disabled:opacity-60 rounded-xl transition-colors self-start sm:self-auto shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Manager Compose Card */}
      {mode === 'manager' && (
        <form
          onSubmit={handleSendNote}
          className="bg-white border border-gray-200/90 rounded-2xl p-5 sm:p-6 shadow-card space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-gray-950">
                New Meeting Update / Transcript
              </h3>
              <p className="text-xs text-gray-500">
                Enter a subject and the update or transcript of what happened.
              </p>
            </div>
          </div>

          {selectedSlotId && slotMap.get(selectedSlotId) && (() => {
            const linked = slotMap.get(selectedSlotId)!;
            return (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 text-white text-xs font-mono">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-uploom-400 shrink-0" />
                  <span>
                    {formatDateKey(linked.slotDate)} · {formatSlotRange(linked.startTime)}
                  </span>
                  {linked.candidateName && (
                    <span className="text-uploom-300">· {linked.candidateName}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSlotId('')}
                  className="text-slate-300 hover:text-white underline text-[11px]"
                >
                  Clear
                </button>
              </div>
            );
          })()}

          <div>
            <label
              htmlFor="note-subject"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Subject
            </label>
            <input
              id="note-subject"
              type="text"
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Call with Rahul — next steps"
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>

          <div>
            <label
              htmlFor="note-message"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Message / Transcript <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="note-message"
              rows={5}
              maxLength={20000}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (sendError) setSendError(null);
              }}
              placeholder="Write what happened in the meeting or paste the transcript here..."
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 resize-y"
            />
            <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
              <span>Visible to you and the admin.</span>
              <span className="font-mono">{message.length}/20000</span>
            </div>
          </div>

          {sendError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800 font-medium">
              {sendError}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-full shadow-sm transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? 'Sending...' : 'Send Update'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Admin Filter Pills */}
      {mode === 'admin' && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors ${
              filter === 'all'
                ? 'bg-slate-950 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            All ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors ${
              filter === 'unread'
                ? 'bg-slate-950 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] font-bold ${
                  filter === 'unread' ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      )}

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadNotes(false)}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-rose-200 rounded-lg hover:bg-rose-100 shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="bg-white border border-gray-200/90 rounded-2xl p-10 text-center shadow-subtle">
          <div className="w-6 h-6 border-2 border-uploom-500 border-t-transparent rounded-full animate-spin mx-auto mb-2.5" />
          <p className="font-mono text-xs uppercase tracking-wider text-gray-500">
            Loading messages...
          </p>
        </div>
      ) : visibleNotes.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-10 text-center">
          <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-gray-800">
            {mode === 'manager'
              ? 'No messages sent yet'
              : filter === 'unread'
              ? 'No unread messages from managers'
              : 'No messages from managers yet'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {mode === 'manager'
              ? 'Any updates you send to the admin about interviews or meetings will appear here.'
              : 'Updates sent by managers regarding interviews or meetings will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleNotes.map((note) => {
            const linkedSlot = note.slotId ? slotMap.get(note.slotId) : null;
            const isReplying = replyingNoteId === note.id;
            const isBusy = busyNoteId === note.id;

            return (
              <div
                key={note.id}
                className={`bg-white border rounded-2xl p-5 shadow-subtle transition-colors space-y-3 ${
                  !note.isRead && mode === 'admin'
                    ? 'border-indigo-300 bg-gradient-to-r from-indigo-50/40 via-white to-white'
                    : 'border-gray-200/90'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!note.isRead ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-mono text-[10px] font-semibold uppercase">
                          <Clock className="w-3 h-3" />
                          <span>{mode === 'admin' ? 'Unread' : 'Sent · Unread'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-uploom-50 border border-uploom-200 text-uploom-800 font-mono text-[10px] font-semibold uppercase">
                          <CheckCircle2 className="w-3 h-3 text-uploom-600" />
                          <span>Read</span>
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-800">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span>{note.senderName}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full font-mono text-[10px] uppercase bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                        {note.senderRole === 'admin' ? 'Admin' : 'Manager'}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">
                        {formatDateTime(note.createdAt)}
                      </span>
                    </div>

                    {note.subject && (
                      <h4 className="text-sm sm:text-base font-bold text-gray-950">
                        {note.subject}
                      </h4>
                    )}

                    {linkedSlot && (
                      <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 text-white text-[11px] font-mono">
                        <Calendar className="w-3 h-3 text-uploom-400 shrink-0" />
                        <span>
                          {formatDateKey(linkedSlot.slotDate)} · {formatSlotRange(linkedSlot.startTime)}
                        </span>
                        {linkedSlot.candidateName && (
                          <span className="text-uploom-300">
                            · {linkedSlot.candidateName}
                            {linkedSlot.topic ? ` (${linkedSlot.topic})` : ''}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {mode === 'admin' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleRead(note)}
                          className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl transition-colors"
                        >
                          {note.isRead ? 'Mark Unread' : 'Mark Read'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isReplying) {
                              setReplyingNoteId(null);
                              setReplyDraft('');
                            } else {
                              setReplyingNoteId(note.id);
                              setReplyDraft(note.adminReply || '');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-uploom-900 bg-uploom-50 hover:bg-uploom-100 border border-uploom-200 rounded-xl transition-colors"
                        >
                          <Reply className="w-3.5 h-3.5" />
                          <span>{note.adminReply ? 'Edit Reply' : 'Reply'}</span>
                        </button>
                      </>
                    )}
                    {(mode === 'admin' || !note.isRead) && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(note)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title={mode === 'admin' ? 'Delete message' : 'Retract unread message'}
                        aria-label="Delete message"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line bg-[#FAFBFC] border border-gray-100 rounded-xl p-3.5">
                  {note.message}
                </p>

                {note.adminReply && !isReplying && (
                  <div className="p-3.5 rounded-xl bg-uploom-50/70 border border-uploom-200/80 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-semibold uppercase tracking-wider text-uploom-800">
                        Admin Reply
                      </span>
                      {note.repliedAt && (
                        <span className="text-uploom-700/80">{formatDateTime(note.repliedAt)}</span>
                      )}
                    </div>
                    <p className="text-sm text-uploom-950 whitespace-pre-line">{note.adminReply}</p>
                  </div>
                )}

                {mode === 'admin' && isReplying && (
                  <div className="p-3.5 rounded-xl bg-uploom-50/50 border border-uploom-200 space-y-2.5">
                    <label className="block text-[11px] font-mono uppercase tracking-wider font-semibold text-uploom-900">
                      Reply to {note.senderName}
                    </label>
                    <textarea
                      rows={2}
                      maxLength={2000}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Write a reply for the manager..."
                      className="w-full px-3 py-2 text-sm bg-white border border-uploom-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 resize-y"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingNoteId(null);
                          setReplyDraft('');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!replyDraft.trim() || isBusy}
                        onClick={() => void handleSaveReply(note)}
                        className="px-4 py-1.5 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-50 rounded-full"
                      >
                        {isBusy ? 'Saving...' : 'Send Reply'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={mode === 'admin' ? 'Delete Message' : 'Retract Message'}
        tone="danger"
        busy={Boolean(busyNoteId)}
        description={
          mode === 'admin'
            ? 'Permanently delete this message from the manager?'
            : 'Retract this unread message before the admin reviews it?'
        }
        confirmLabel={mode === 'admin' ? 'Delete' : 'Retract'}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
