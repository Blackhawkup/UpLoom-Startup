import {
  AvailableInterviewSlot,
  BookInterviewSlotInput,
  BookingConfirmation,
  CreateInterviewNoteInput,
  InterviewNote,
  InterviewSlot,
} from '../types/timeslot';
import { isValidEmail, isValidPhone } from '../utils/crypto';
import { buildSlotTimestamps, normalizeTimeHHMM } from '../utils/timeslot';
import { supabase } from './supabaseClient';

interface DbAvailableSlotRow {
  id: string;
  slot_date: string;
  start_time: string;
  starts_at: string;
  ends_at: string;
}

interface DbInterviewSlotRow extends DbAvailableSlotRow {
  status: 'available' | 'booked';
  candidate_name: string | null;
  topic: string | null;
  candidate_email: string | null;
  candidate_phone: string | null;
  booked_at: string | null;
  meeting_link: string | null;
  created_by: string | null;
  created_by_name: string | null;
  created_by_role: 'admin' | 'manager' | null;
  created_at: string;
  updated_at: string;
}

interface DbInterviewNoteRow {
  id: string;
  slot_id: string | null;
  sender_id: string;
  sender_name: string;
  sender_role: 'manager' | 'admin';
  subject: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  admin_reply: string;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

interface DbBookingConfirmRow extends DbAvailableSlotRow {
  booked_at: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const HALF_HOUR_RE = /^([01]\d|2[0-3]):(00|30)$/;

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

function mapAvailableSlot(row: DbAvailableSlotRow): AvailableInterviewSlot {
  return {
    id: row.id,
    slotDate: row.slot_date,
    startTime: normalizeTimeHHMM(row.start_time),
    startsAt: row.starts_at,
    endsAt: row.ends_at,
  };
}

function mapInterviewSlot(row: DbInterviewSlotRow): InterviewSlot {
  return {
    ...mapAvailableSlot(row),
    status: row.status,
    candidateName: row.candidate_name,
    topic: row.topic,
    candidateEmail: row.candidate_email,
    candidatePhone: row.candidate_phone,
    bookedAt: row.booked_at,
    meetingLink: row.meeting_link,
    createdBy: row.created_by,
    createdByName: row.created_by_name,
    createdByRole: row.created_by_role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInterviewNote(row: DbInterviewNoteRow): InterviewNote {
  return {
    id: row.id,
    slotId: row.slot_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderRole: row.sender_role,
    subject: row.subject,
    message: row.message,
    isRead: row.is_read,
    readAt: row.read_at,
    adminReply: row.admin_reply,
    repliedAt: row.replied_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Public: fetch only upcoming unbooked 30-min interview slots (no PII).
 */
export async function sbGetAvailableInterviewSlots(): Promise<
  { ok: true; slots: AvailableInterviewSlot[] } | { ok: false; error: string }
> {
  try {
    const client = requireClient();
    const { data, error } = await client.rpc('get_available_interview_slots');
    if (error) {
      return { ok: false, error: error.message || 'Could not load available time slots.' };
    }
    const rows = (data || []) as DbAvailableSlotRow[];
    return { ok: true, slots: rows.map(mapAvailableSlot) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Could not load available time slots.' };
  }
}

/**
 * Public: atomically book an available upcoming interview slot.
 */
export async function sbBookInterviewSlot(
  input: BookInterviewSlotInput
): Promise<{ ok: true; confirmation: BookingConfirmation } | { ok: false; error: string }> {
  const name = input.name.trim();
  const topic = input.topic.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const slotId = input.slotId.trim();

  if (name.length < 2) return { ok: false, error: 'Please enter your full name.' };
  if (name.length > 100) return { ok: false, error: 'Name must be 100 characters or fewer.' };
  if (topic.length < 2) return { ok: false, error: 'Please enter the meeting topic.' };
  if (topic.length > 160) return { ok: false, error: 'Topic must be 160 characters or fewer.' };
  if (!email) return { ok: false, error: 'Please enter your email address.' };
  if (!isValidEmail(email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (!phone) return { ok: false, error: 'Please enter your phone number.' };
  if (!isValidPhone(phone)) {
    return {
      ok: false,
      error: 'Enter a valid 10-digit mobile number (e.g. 9876543210 or +91 98765 43210).',
    };
  }
  if (!UUID_RE.test(slotId)) {
    return { ok: false, error: 'Please select an available time slot.' };
  }

  try {
    const client = requireClient();
    const { data, error } = await client.rpc('book_interview_slot', {
      p_slot_id: slotId,
      p_name: name,
      p_topic: topic,
      p_email: email,
      p_phone: phone,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not book this slot. Please try another time.',
      };
    }

    const row = (Array.isArray(data) ? data[0] : data) as DbBookingConfirmRow | undefined;
    if (!row) {
      return {
        ok: false,
        error: 'This time slot is no longer available. Please choose another slot.',
      };
    }

    return {
      ok: true,
      confirmation: {
        id: row.id,
        slotDate: row.slot_date,
        startTime: normalizeTimeHHMM(row.start_time),
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        bookedAt: row.booked_at,
        name,
        topic,
        email,
        phone,
      },
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Could not complete your booking.' };
  }
}

/**
 * Admin: fetch all interview slots (available + booked with candidate details).
 */
export async function sbAdminFetchAllInterviewSlots(): Promise<
  { ok: true; slots: InterviewSlot[] } | { ok: false; error: string }
> {
  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_slots')
      .select('*')
      .order('starts_at', { ascending: true });

    if (error) {
      return { ok: false, error: error.message || 'Failed to load meeting slots.' };
    }

    return { ok: true, slots: ((data || []) as DbInterviewSlotRow[]).map(mapInterviewSlot) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to load meeting slots.' };
  }
}

/**
 * Admin: open a 30-min slot (insert available row).
 */
export async function sbAdminOpenInterviewSlot(
  slotDate: string,
  startTimeHHMM: string
): Promise<{ ok: true; slot: InterviewSlot } | { ok: false; error: string }> {
  const hhmm = normalizeTimeHHMM(startTimeHHMM);
  if (!DATE_KEY_RE.test(slotDate) || !HALF_HOUR_RE.test(hhmm)) {
    return { ok: false, error: 'Invalid date or 30-minute time slot.' };
  }

  const { startsAt, endsAt } = buildSlotTimestamps(slotDate, hhmm);
  if (new Date(startsAt).getTime() <= Date.now()) {
    return { ok: false, error: 'Cannot open a time slot in the past.' };
  }

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_slots')
      .insert({
        slot_date: slotDate,
        start_time: `${hhmm}:00`,
        starts_at: startsAt,
        ends_at: endsAt,
        status: 'available',
      })
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to open time slot.' };
    }
    return { ok: true, slot: mapInterviewSlot(data as DbInterviewSlotRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to open time slot.' };
  }
}

/**
 * Admin: bulk-open multiple 30-min slots on a date (skips existing/past slots).
 */
export async function sbAdminBulkOpenInterviewSlots(
  slotDate: string,
  startTimesHHMM: string[]
): Promise<{ ok: true; slots: InterviewSlot[]; addedCount: number } | { ok: false; error: string }> {
  if (!DATE_KEY_RE.test(slotDate)) {
    return { ok: false, error: 'Invalid date.' };
  }

  const nowMs = Date.now();
  const payload = startTimesHHMM
    .map(normalizeTimeHHMM)
    .filter((t) => HALF_HOUR_RE.test(t))
    .map((hhmm) => {
      const { startsAt, endsAt } = buildSlotTimestamps(slotDate, hhmm);
      return {
        slot_date: slotDate,
        start_time: `${hhmm}:00`,
        starts_at: startsAt,
        ends_at: endsAt,
        status: 'available' as const,
      };
    })
    .filter((row) => new Date(row.starts_at).getTime() > nowMs);

  if (payload.length === 0) {
    return { ok: false, error: 'All slots in this range are already in the past.' };
  }

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_slots')
      .upsert(payload, { onConflict: 'slot_date,start_time', ignoreDuplicates: true })
      .select('*');

    if (error) {
      return { ok: false, error: error.message || 'Failed to open time slots.' };
    }

    const refreshed = await sbAdminFetchAllInterviewSlots();
    if (!refreshed.ok) return refreshed;
    return {
      ok: true,
      slots: refreshed.slots,
      addedCount: (data || []).length,
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to open time slots.' };
  }
}

/**
 * Admin: delete an unbooked (available) slot. Never deletes a booked slot.
 */
export async function sbAdminRemoveAvailableSlot(
  slotId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!UUID_RE.test(slotId)) {
    return { ok: false, error: 'Invalid slot identifier.' };
  }
  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_slots')
      .delete()
      .eq('id', slotId)
      .eq('status', 'available')
      .select('id')
      .maybeSingle();

    if (error) {
      return { ok: false, error: error.message || 'Failed to remove time slot.' };
    }
    if (!data) {
      return {
        ok: false,
        error: 'This slot may have just been booked. Refreshing to show latest status.',
      };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to remove time slot.' };
  }
}

/**
 * Admin/Manager: clear unbooked (available) slots for a specific date.
 * Pass onlyCreatedBy when a manager clears only their own slots.
 */
export async function sbAdminClearAvailableSlotsForDate(
  slotDate: string,
  onlyCreatedBy?: string
): Promise<{ ok: true; removedCount: number } | { ok: false; error: string }> {
  if (!DATE_KEY_RE.test(slotDate)) {
    return { ok: false, error: 'Invalid date.' };
  }
  try {
    const client = requireClient();
    let query = client
      .from('interview_slots')
      .delete()
      .eq('slot_date', slotDate)
      .eq('status', 'available');

    if (onlyCreatedBy && UUID_RE.test(onlyCreatedBy)) {
      query = query.eq('created_by', onlyCreatedBy);
    }

    const { data, error } = await query.select('id');

    if (error) {
      return { ok: false, error: error.message || 'Failed to clear open slots.' };
    }
    return { ok: true, removedCount: (data || []).length };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to clear open slots.' };
  }
}

/**
 * Validate and sanitize an optional meeting URL (Google Meet, Zoom, Teams, etc.).
 * Only http:// and https:// URLs are allowed.
 */
export function sanitizeMeetingLink(raw: string | null | undefined): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (trimmed.length > 500) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Admin/Manager: add, update, or clear the optional meeting link on a booked slot.
 */
export async function sbUpdateSlotMeetingLink(
  slotId: string,
  rawMeetingLink: string
): Promise<{ ok: true; slot: InterviewSlot } | { ok: false; error: string }> {
  if (!UUID_RE.test(slotId)) {
    return { ok: false, error: 'Invalid slot identifier.' };
  }

  const trimmed = rawMeetingLink.trim();
  let normalized: string | null = null;
  if (trimmed) {
    normalized = sanitizeMeetingLink(trimmed);
    if (!normalized) {
      return {
        ok: false,
        error: 'Please enter a valid meeting link starting with https:// or http:// (max 500 characters).',
      };
    }
  }

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_slots')
      .update({ meeting_link: normalized })
      .eq('id', slotId)
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to save meeting link.' };
    }
    return { ok: true, slot: mapInterviewSlot(data as DbInterviewSlotRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to save meeting link.' };
  }
}

/**
 * Admin/Manager: cancel a booked interview — either reopen the slot as available or delete it completely.
 */
export async function sbAdminCancelInterviewBooking(
  slotId: string,
  mode: 'reopen' | 'delete'
): Promise<{ ok: true; slots: InterviewSlot[] } | { ok: false; error: string }> {
  if (!UUID_RE.test(slotId)) {
    return { ok: false, error: 'Invalid slot identifier.' };
  }

  try {
    const client = requireClient();
    if (mode === 'reopen') {
      const { error } = await client
        .from('interview_slots')
        .update({
          status: 'available',
          candidate_name: null,
          topic: null,
          candidate_email: null,
          candidate_phone: null,
          booked_at: null,
          meeting_link: null,
        })
        .eq('id', slotId);

      if (error) {
        return { ok: false, error: error.message || 'Failed to reopen slot.' };
      }
    } else {
      const { error } = await client.from('interview_slots').delete().eq('id', slotId);
      if (error) {
        return { ok: false, error: error.message || 'Failed to delete slot.' };
      }
    }

    return sbAdminFetchAllInterviewSlots();
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to cancel booking.' };
  }
}

// =============================================================================
// Manager -> Admin Interview Notes / Messages
// =============================================================================

export async function sbFetchInterviewNotes(): Promise<
  { ok: true; notes: InterviewNote[] } | { ok: false; error: string }
> {
  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_notes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, error: error.message || 'Failed to load messages.' };
    }
    return { ok: true, notes: ((data || []) as DbInterviewNoteRow[]).map(mapInterviewNote) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to load messages.' };
  }
}

export async function sbCreateInterviewNote(
  input: CreateInterviewNoteInput
): Promise<{ ok: true; note: InterviewNote } | { ok: false; error: string }> {
  const message = input.message.trim();
  const subject = (input.subject || '').trim();
  const slotId = input.slotId?.trim() || null;

  if (!message) {
    return { ok: false, error: 'Please write a message before sending.' };
  }
  if (message.length > 20000) {
    return { ok: false, error: 'Message or transcript must be 20,000 characters or fewer.' };
  }
  if (subject.length > 160) {
    return { ok: false, error: 'Subject must be 160 characters or fewer.' };
  }
  if (slotId && !UUID_RE.test(slotId)) {
    return { ok: false, error: 'Invalid meeting slot selected.' };
  }

  try {
    const client = requireClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) {
      return { ok: false, error: 'Your session has expired. Please sign in again.' };
    }

    const { data, error } = await client
      .from('interview_notes')
      .insert({
        sender_id: user.id,
        slot_id: slotId,
        subject,
        message,
      })
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to send message.' };
    }
    return { ok: true, note: mapInterviewNote(data as DbInterviewNoteRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to send message.' };
  }
}

export async function sbAdminUpdateInterviewNote(
  noteId: string,
  patch: { isRead?: boolean; adminReply?: string }
): Promise<{ ok: true; note: InterviewNote } | { ok: false; error: string }> {
  if (!UUID_RE.test(noteId)) {
    return { ok: false, error: 'Invalid message identifier.' };
  }

  const updatePayload: Record<string, unknown> = {};
  if (patch.isRead !== undefined) {
    updatePayload.is_read = patch.isRead;
    updatePayload.read_at = patch.isRead ? new Date().toISOString() : null;
  }
  if (patch.adminReply !== undefined) {
    const reply = patch.adminReply.trim();
    if (reply.length > 2000) {
      return { ok: false, error: 'Reply must be 2,000 characters or fewer.' };
    }
    updatePayload.admin_reply = reply;
    updatePayload.replied_at = reply ? new Date().toISOString() : null;
    if (reply) {
      updatePayload.is_read = true;
      updatePayload.read_at = new Date().toISOString();
    }
  }

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_notes')
      .update(updatePayload)
      .eq('id', noteId)
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to update message.' };
    }
    return { ok: true, note: mapInterviewNote(data as DbInterviewNoteRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to update message.' };
  }
}

export async function sbDeleteInterviewNote(
  noteId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!UUID_RE.test(noteId)) {
    return { ok: false, error: 'Invalid message identifier.' };
  }
  try {
    const client = requireClient();
    const { data, error } = await client
      .from('interview_notes')
      .delete()
      .eq('id', noteId)
      .select('id')
      .maybeSingle();

    if (error) {
      return { ok: false, error: error.message || 'Failed to delete message.' };
    }
    if (!data) {
      return { ok: false, error: 'Message could not be removed (it may already have been read by admin).' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to delete message.' };
  }
}
