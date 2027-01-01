import {
  CreateEmployeeInput,
  EmployeeDepartment,
  EmployeeRecord,
  EmployeeStoreData,
  LEAD_FIELD_LIMITS,
  LeadRecord,
  MAX_LEADS_PER_EMPLOYEE,
  SaveLeadInput,
  SessionUser,
} from '../types/employee';
import { getEmailValidationError, getPhoneValidationError, isValidEmail } from '../utils/crypto';
import { supabase } from './supabaseClient';

interface DbProfileRow {
  id: string;
  email: string;
  role: 'admin' | 'manager' | 'employee' | 'developer';
  department: EmployeeDepartment;
  full_name: string;
  phone: string;
  needs_onboarding: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  purge_at: string | null;
}

interface DbLeadRow {
  id: string;
  employee_id: string;
  client_name: string;
  company_name: string;
  email: string;
  phone: string;
  requirements: string;
  estimated_value: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  payout_amount: number | null;
  payout_note: string;
  payment_received: boolean;
  payout_paid: boolean;
  rejection_reason: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapProfile(row: DbProfileRow): EmployeeRecord {
  const normalizedRole: EmployeeRecord['role'] =
    row.role === 'manager'
      ? 'manager'
      : row.role === 'developer'
      ? 'developer'
      : 'employee';
  return {
    id: row.id,
    email: row.email,
    passwordHash: '',
    role: normalizedRole,
    department: row.department,
    fullName: row.full_name,
    phone: row.phone,
    needsOnboarding: row.needs_onboarding,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    purgeAt: row.purge_at,
  };
}

function mapLead(row: DbLeadRow): LeadRecord {
  return {
    id: row.id,
    employeeId: row.employee_id,
    clientName: row.client_name,
    companyName: row.company_name,
    email: row.email,
    phone: row.phone,
    requirements: row.requirements,
    estimatedValue: row.estimated_value,
    status: row.status,
    payoutAmount: row.payout_amount,
    payoutNote: row.payout_note,
    paymentReceived: row.payment_received,
    payoutPaid: row.payout_paid,
    rejectionReason: row.rejection_reason,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

async function callAdminEdgeFunction<T>(
  method: 'POST' | 'PATCH' | 'DELETE',
  body: Record<string, unknown>
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const client = requireClient();
  const baseUrl = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) {
    return { ok: false, error: 'Supabase environment variables are missing.' };
  }

  const getToken = async (forceRefresh = false): Promise<string | null> => {
    if (forceRefresh) {
      const { data } = await client.auth.refreshSession();
      return data.session?.access_token || null;
    }
    const {
      data: { session },
    } = await client.auth.getSession();
    return session?.access_token || null;
  };

  let token = await getToken(false);
  if (!token) {
    token = await getToken(true);
  }
  if (!token) {
    return { ok: false, error: 'Your admin session has expired. Please sign in again.' };
  }

  const send = (accessToken: string) =>
    fetch(`${baseUrl}/functions/v1/admin-employees`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

  try {
    let res = await send(token);
    if (res.status === 401) {
      const refreshedToken = await getToken(true);
      if (refreshedToken) {
        res = await send(refreshedToken);
      }
    }

    if (res.status === 404) {
      return {
        ok: false,
        error:
          'Edge Function "admin-employees" is not deployed yet. Deploy supabase/functions/admin-employees to enable creating/archiving/purging employees.',
      };
    }

    const payload = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) {
      return { ok: false, error: payload.error || 'Admin request failed.' };
    }
    return { ok: true, data: payload };
  } catch {
    return {
      ok: false,
      error:
        'Could not reach Edge Function "admin-employees". Make sure it is deployed in Supabase.',
    };
  }
}

const PAGE_SIZE = 1000;
const MAX_PAGES = 10; // Safely loads up to 10,000 rows (well above 20 employees x 100 leads = 2,000)
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_RE.test(id.trim());
}

async function fetchAllStaff(): Promise<DbProfileRow[]> {
  const client = requireClient();
  const rows: DbProfileRow[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .in('role', ['employee', 'manager', 'developer'])
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to load team accounts: ${error.message}`);
    }
    if (!data) {
      throw new Error('Failed to load team accounts: empty response.');
    }
    rows.push(...(data as DbProfileRow[]));
    if (data.length < PAGE_SIZE) break;
  }

  return rows;
}

async function fetchAllLeads(employeeId?: string): Promise<DbLeadRow[]> {
  const client = requireClient();
  const rows: DbLeadRow[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let query = client
      .from('leads')
      .select('*')
      .order('updated_at', { ascending: false })
      .range(from, to);

    if (employeeId) {
      query = query.eq('employee_id', employeeId);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to load leads: ${error.message}`);
    }
    if (!data) {
      throw new Error('Failed to load leads: empty response.');
    }
    rows.push(...(data as DbLeadRow[]));
    if (data.length < PAGE_SIZE) break;
  }

  return rows;
}

export async function sbFetchStoreForUser(userId: string): Promise<{
  session: SessionUser;
  store: EmployeeStoreData;
} | null> {
  const client = requireClient();

  const { data: myProfile, error: myErr } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (myErr) {
    throw new Error(`Failed to load profile: ${myErr.message}`);
  }
  if (!myProfile) return null;
  const row = myProfile as DbProfileRow;
  if (row.deleted_at) {
    await client.auth.signOut();
    return null;
  }

  const session: SessionUser = {
    id: row.id,
    role: row.role,
    email: row.email,
  };

  if (row.role === 'admin') {
    const [staffRows, leadRows] = await Promise.all([fetchAllStaff(), fetchAllLeads()]);
    const employees = staffRows.filter((p) => p.role === 'employee').map(mapProfile);
    const managers = staffRows.filter((p) => p.role === 'manager').map(mapProfile);
    const developers = staffRows.filter((p) => p.role === 'developer').map(mapProfile);

    return {
      session,
      store: {
        version: 3,
        admin: {
          id: row.id,
          email: row.email,
          passwordHash: '',
          role: 'admin',
          fullName: row.full_name || 'Admin',
        },
        employees,
        managers,
        developers,
        leads: leadRows.map(mapLead),
      },
    };
  }

  if (row.role === 'manager') {
    return {
      session,
      store: {
        version: 3,
        admin: {
          id: 'admin',
          email: '',
          passwordHash: '',
          role: 'admin',
          fullName: 'Admin',
        },
        employees: [],
        managers: [mapProfile(row)],
        developers: [],
        leads: [],
      },
    };
  }

  if (row.role === 'developer') {
    return {
      session,
      store: {
        version: 3,
        admin: {
          id: 'admin',
          email: '',
          passwordHash: '',
          role: 'admin',
          fullName: 'Admin',
        },
        employees: [],
        managers: [],
        developers: [mapProfile(row)],
        leads: [],
      },
    };
  }

  const leadRows = await fetchAllLeads(row.id);

  return {
    session,
    store: {
      version: 3,
      admin: {
        id: 'admin',
        email: '',
        passwordHash: '',
        role: 'admin',
        fullName: 'Admin',
      },
      employees: [mapProfile(row)],
      managers: [],
      developers: [],
      leads: leadRows.map(mapLead),
    },
  };
}

export async function sbGetCurrentSession(): Promise<{
  session: SessionUser;
  store: EmployeeStoreData;
} | null> {
  const client = requireClient();
  const {
    data: { session },
  } = await client.auth.getSession();
  if (!session?.user?.id) return null;
  return sbFetchStoreForUser(session.user.id);
}

export async function sbSignIn(
  emailInput: string,
  passwordInput: string
): Promise<{ ok: true; session: SessionUser; store: EmployeeStoreData } | { ok: false; error: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !passwordInput) {
    return { ok: false, error: 'Please enter both your email address and password.' };
  }

  const client = requireClient();
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: passwordInput,
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Invalid email or password.' };
  }

  let loaded: { session: SessionUser; store: EmployeeStoreData } | null;
  try {
    loaded = await sbFetchStoreForUser(data.user.id);
  } catch (err) {
    return {
      ok: false,
      error: (err as Error).message || 'Failed to load portal data. Please retry.',
    };
  }
  if (!loaded) {
    await client.auth.signOut();
    return {
      ok: false,
      error: 'This account is inactive or missing a profile. Please contact the UpLoom admin.',
    };
  }

  // Opportunistically trigger 90-day purge check for admins without blocking login
  if (loaded.session.role === 'admin') {
    void callAdminEdgeFunction('POST', { action: 'purge-expired' });
  }

  return { ok: true, session: loaded.session, store: loaded.store };
}

export async function sbSignOut(): Promise<void> {
  const client = requireClient();
  await client.auth.signOut({ scope: 'local' });
}

export async function sbCreateEmployee(
  input: CreateEmployeeInput
): Promise<{ ok: true; employee: EmployeeRecord; store: EmployeeStoreData } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!input.password || input.password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  const res = await callAdminEdgeFunction<{ employee: DbProfileRow }>('POST', {
    email,
    password: input.password,
    department: input.department || 'Sales',
  });
  if (!res.ok) return res;

  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };

  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to reload admin dashboard.' };

  return {
    ok: true,
    employee: mapProfile(res.data.employee),
    store: loaded.store,
  };
}

export async function sbArchiveOrRestoreEmployee(
  employeeId: string,
  action: 'archive' | 'restore'
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(employeeId)) {
    return { ok: false, error: 'Invalid employee identifier.' };
  }
  const res = await callAdminEdgeFunction('PATCH', { employeeId, action });
  if (!res.ok) return res;

  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };
  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to refresh records.' };
  return { ok: true, store: loaded.store };
}

export async function sbPermanentlyDeleteEmployee(
  employeeId: string
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(employeeId)) {
    return { ok: false, error: 'Invalid employee identifier.' };
  }
  const res = await callAdminEdgeFunction('DELETE', { employeeId });
  if (!res.ok) return res;

  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };
  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to refresh records.' };
  return { ok: true, store: loaded.store };
}

export async function sbUpdateEmployeeProfile(
  employeeId: string,
  payload: {
    fullName: string;
    email: string;
    phone: string;
    newPassword?: string;
    completeOnboarding?: boolean;
  }
): Promise<{ ok: true; employee: EmployeeRecord; store: EmployeeStoreData } | { ok: false; error: string }> {
  const fullName = payload.fullName.trim();
  const email = payload.email.trim().toLowerCase();
  const phone = payload.phone.trim();

  if (fullName.length < 2) return { ok: false, error: 'Please enter your full name.' };
  const emailErr = getEmailValidationError(email);
  if (emailErr) return { ok: false, error: emailErr };
  const phoneErr = getPhoneValidationError(phone);
  if (phoneErr) return { ok: false, error: phoneErr };
  if (payload.newPassword && payload.newPassword.length < 8) {
    return { ok: false, error: 'New password must be at least 8 characters long.' };
  }

  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired. Please sign in again.' };

  // Update password and/or auth email if changed
  const authUpdates: { email?: string; password?: string } = {};
  if (payload.newPassword) authUpdates.password = payload.newPassword;
  if (user.email?.toLowerCase() !== email) authUpdates.email = email;
  if (Object.keys(authUpdates).length > 0) {
    const { error: authErr } = await client.auth.updateUser(authUpdates);
    if (authErr) return { ok: false, error: authErr.message };
  }

  const profilePatch: Record<string, unknown> = {
    full_name: fullName,
    email,
    phone,
  };
  if (payload.completeOnboarding) profilePatch.needs_onboarding = false;

  const { data: updated, error: profErr } = await client
    .from('profiles')
    .update(profilePatch)
    .eq('id', employeeId)
    .select('*')
    .single();

  if (profErr || !updated) {
    return { ok: false, error: profErr?.message || 'Failed to update profile.' };
  }

  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to reload profile.' };

  return {
    ok: true,
    employee: mapProfile(updated as DbProfileRow),
    store: loaded.store,
  };
}

function validateLeadFieldLengths(input: SaveLeadInput): string | null {
  if (input.clientName.trim().length > LEAD_FIELD_LIMITS.clientName) {
    return `Contact name must be ${LEAD_FIELD_LIMITS.clientName} characters or fewer.`;
  }
  if (input.companyName.trim().length > LEAD_FIELD_LIMITS.companyName) {
    return `Company name must be ${LEAD_FIELD_LIMITS.companyName} characters or fewer.`;
  }
  if (input.email.trim().length > LEAD_FIELD_LIMITS.email) {
    return `Email address must be ${LEAD_FIELD_LIMITS.email} characters or fewer.`;
  }
  if (input.phone.trim().length > LEAD_FIELD_LIMITS.phone) {
    return `Phone number must be ${LEAD_FIELD_LIMITS.phone} characters or fewer.`;
  }
  if (input.estimatedValue.trim().length > LEAD_FIELD_LIMITS.estimatedValue) {
    return `Estimated value must be ${LEAD_FIELD_LIMITS.estimatedValue} characters or fewer.`;
  }
  if (input.requirements.trim().length > LEAD_FIELD_LIMITS.requirements) {
    return `Requirements & notes must be ${LEAD_FIELD_LIMITS.requirements} characters or fewer.`;
  }
  return null;
}

function formatLeadWriteError(rawMessage: string, fallback: string): string {
  if (!rawMessage) return fallback;
  if (/Lead storage limit reached/i.test(rawMessage)) {
    return rawMessage;
  }
  if (/leads_requirements_len/i.test(rawMessage)) {
    return `Requirements & notes must be ${LEAD_FIELD_LIMITS.requirements} characters or fewer.`;
  }
  if (/leads_client_name_len|leads_company_name_len/i.test(rawMessage)) {
    return `Contact and company names must be ${LEAD_FIELD_LIMITS.clientName} characters or fewer.`;
  }
  if (/leads_email_len/i.test(rawMessage)) {
    return `Email address must be ${LEAD_FIELD_LIMITS.email} characters or fewer.`;
  }
  if (/leads_phone_len/i.test(rawMessage)) {
    return `Phone number must be ${LEAD_FIELD_LIMITS.phone} characters or fewer.`;
  }
  if (/leads_estimated_value_len/i.test(rawMessage)) {
    return `Estimated value must be ${LEAD_FIELD_LIMITS.estimatedValue} characters or fewer.`;
  }
  if (/leads_payout_note_len/i.test(rawMessage)) {
    return `Payout note must be ${LEAD_FIELD_LIMITS.payoutNote} characters or fewer.`;
  }
  if (/leads_rejection_reason_len/i.test(rawMessage)) {
    return `Rejection reason must be ${LEAD_FIELD_LIMITS.rejectionReason} characters or fewer.`;
  }
  return rawMessage;
}

export async function sbCreateLead(
  employeeId: string,
  input: SaveLeadInput,
  submitForApproval: boolean
): Promise<{ ok: true; lead: LeadRecord; store: EmployeeStoreData } | { ok: false; error: string }> {
  const lengthErr = validateLeadFieldLengths(input);
  if (lengthErr) return { ok: false, error: lengthErr };

  const email = input.email.trim();
  const phone = input.phone.trim();
  if (submitForApproval && !email && !phone) {
    return {
      ok: false,
      error: 'An email address or phone number is required to submit a lead for approval.',
    };
  }
  if (submitForApproval && email && !isValidEmail(email)) {
    return { ok: false, error: 'Please enter a valid email address before submitting.' };
  }

  const client = requireClient();
  const now = new Date().toISOString();
  const { data, error } = await client
    .from('leads')
    .insert({
      employee_id: employeeId,
      client_name: input.clientName.trim(),
      company_name: input.companyName.trim(),
      email,
      phone,
      requirements: input.requirements.trim(),
      estimated_value: input.estimatedValue.trim(),
      status: submitForApproval ? 'pending' : 'draft',
      submitted_at: submitForApproval ? now : null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: formatLeadWriteError(
        error?.message || '',
        `Failed to save lead (max ${MAX_LEADS_PER_EMPLOYEE} leads per account).`
      ),
    };
  }

  const loaded = await sbFetchStoreForUser(employeeId);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };

  return { ok: true, lead: mapLead(data as DbLeadRow), store: loaded.store };
}

export async function sbUpdateLead(
  employeeId: string,
  existingStatus: LeadRecord['status'],
  leadId: string,
  input: SaveLeadInput,
  mode: 'keep' | 'draft' | 'submit'
): Promise<{ ok: true; lead: LeadRecord; store: EmployeeStoreData } | { ok: false; error: string }> {
  const lengthErr = validateLeadFieldLengths(input);
  if (lengthErr) return { ok: false, error: lengthErr };

  const email = input.email.trim();
  const phone = input.phone.trim();
  const shouldSubmit = mode === 'submit' || (mode === 'keep' && existingStatus === 'pending');

  if (shouldSubmit && !email && !phone) {
    return {
      ok: false,
      error: 'An email address or phone number is required to submit a lead for approval.',
    };
  }
  if (shouldSubmit && email && !isValidEmail(email)) {
    return { ok: false, error: 'Please enter a valid email address before submitting.' };
  }

  const nextStatus = mode === 'submit' ? 'pending' : mode === 'draft' ? 'draft' : existingStatus;
  const now = new Date().toISOString();

  const patch: Record<string, unknown> = {
    client_name: input.clientName.trim(),
    company_name: input.companyName.trim(),
    email,
    phone,
    requirements: input.requirements.trim(),
    estimated_value: input.estimatedValue.trim(),
    status: nextStatus,
  };
  if (mode === 'submit') {
    patch.submitted_at = now;
    patch.rejection_reason = '';
  } else if (mode === 'draft') {
    patch.submitted_at = null;
  }

  const client = requireClient();
  const { data, error } = await client
    .from('leads')
    .update(patch)
    .eq('id', leadId)
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: formatLeadWriteError(error?.message || '', 'Failed to update lead.'),
    };
  }

  const loaded = await sbFetchStoreForUser(employeeId);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };

  return { ok: true, lead: mapLead(data as DbLeadRow), store: loaded.store };
}

export async function sbSubmitDraftLead(
  employeeId: string,
  lead: LeadRecord
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!lead.email.trim() && !lead.phone.trim()) {
    return {
      ok: false,
      error: 'Please edit this lead and add an email address or phone number before submitting.',
    };
  }
  if (lead.email.trim() && !isValidEmail(lead.email.trim())) {
    return { ok: false, error: 'Please enter a valid email address before submitting.' };
  }

  const client = requireClient();
  const { data: updated, error } = await client
    .from('leads')
    .update({
      status: 'pending',
      submitted_at: new Date().toISOString(),
      rejection_reason: '',
    })
    .eq('id', lead.id)
    .eq('employee_id', employeeId)
    .neq('status', 'approved')
    .select('id')
    .single();

  if (error || !updated) return { ok: false, error: error?.message || 'Lead could not be submitted.' };
  const loaded = await sbFetchStoreForUser(employeeId);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, store: loaded.store };
}

export async function sbWithdrawLead(
  employeeId: string,
  leadId: string
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid lead identifier.' };
  const client = requireClient();
  const { data: updated, error } = await client
    .from('leads')
    .update({ status: 'draft', submitted_at: null })
    .eq('id', leadId)
    .eq('employee_id', employeeId)
    .eq('status', 'pending')
    .select('id')
    .single();
  if (error || !updated) return { ok: false, error: error?.message || 'Only pending leads can be withdrawn.' };
  const loaded = await sbFetchStoreForUser(employeeId);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, store: loaded.store };
}

export async function sbDeleteLead(
  employeeId: string,
  leadId: string
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid lead identifier.' };
  const client = requireClient();
  const { data: deleted, error } = await client
    .from('leads')
    .delete()
    .eq('id', leadId)
    .eq('employee_id', employeeId)
    .neq('status', 'approved')
    .select('id')
    .single();
  if (error || !deleted) {
    return {
      ok: false,
      error: error?.message || 'Lead could not be removed (approved leads are locked).',
    };
  }
  const loaded = await sbFetchStoreForUser(employeeId);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, store: loaded.store };
}

export async function sbApproveLead(
  leadId: string,
  payoutAmount: number | null,
  payoutNote: string
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid lead identifier.' };
  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };

  const patch: Record<string, unknown> = {
    status: 'approved',
    payout_note: payoutNote.trim(),
    rejection_reason: '',
    reviewed_at: new Date().toISOString(),
  };
  if (payoutAmount !== null && !Number.isNaN(payoutAmount) && payoutAmount >= 0) {
    patch.payout_amount = Math.round(payoutAmount);
  }

  const { data: updated, error } = await client
    .from('leads')
    .update(patch)
    .eq('id', leadId)
    .select('id')
    .single();
  if (error || !updated) return { ok: false, error: error?.message || 'Lead could not be approved.' };
  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, store: loaded.store };
}

export async function sbRejectLead(
  leadId: string,
  reason: string
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid lead identifier.' };
  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };

  const { data: updated, error } = await client
    .from('leads')
    .update({
      status: 'rejected',
      rejection_reason: reason.trim(),
      payout_amount: null,
      payout_note: '',
      payment_received: false,
      payout_paid: false,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', leadId)
    .select('id')
    .single();

  if (error || !updated) return { ok: false, error: error?.message || 'Lead could not be rejected.' };
  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, store: loaded.store };
}

export async function sbUpdateLeadPayout(
  leadId: string,
  payload: {
    payoutAmount: number | null;
    payoutNote?: string;
    paymentReceived?: boolean;
    payoutPaid?: boolean;
  }
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid lead identifier.' };
  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };

  const patch: Record<string, unknown> = {
    payout_amount:
      payload.payoutAmount !== null && !Number.isNaN(payload.payoutAmount) && payload.payoutAmount >= 0
        ? Math.round(payload.payoutAmount)
        : null,
  };
  if (payload.payoutNote !== undefined) patch.payout_note = payload.payoutNote.trim();
  if (payload.paymentReceived !== undefined) patch.payment_received = payload.paymentReceived;
  if (payload.payoutPaid !== undefined) patch.payout_paid = payload.payoutPaid;

  const { data: updated, error } = await client
    .from('leads')
    .update(patch)
    .eq('id', leadId)
    .eq('status', 'approved')
    .select('id')
    .single();
  if (error || !updated) return { ok: false, error: error?.message || 'Payout could not be updated.' };
  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, store: loaded.store };
}

export async function sbAdminDeleteLead(
  leadId: string
): Promise<{ ok: true; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid lead identifier.' };
  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };

  const { data: deleted, error } = await client
    .from('leads')
    .delete()
    .eq('id', leadId)
    .neq('status', 'approved')
    .select('id')
    .single();
  if (error || !deleted) {
    return {
      ok: false,
      error: error?.message || 'Lead could not be deleted (approved leads are protected).',
    };
  }
  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, store: loaded.store };
}

export async function sbAdminDeleteEmployeeDrafts(
  employeeId: string
): Promise<{ ok: true; deletedCount: number; store: EmployeeStoreData } | { ok: false; error: string }> {
  if (!isValidUuid(employeeId)) return { ok: false, error: 'Invalid employee identifier.' };
  const client = requireClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return { ok: false, error: 'Session expired.' };

  const { data: deleted, error } = await client
    .from('leads')
    .delete()
    .eq('employee_id', employeeId)
    .eq('status', 'draft')
    .select('id');
  if (error) {
    return { ok: false, error: error.message || 'Failed to delete drafts.' };
  }
  const loaded = await sbFetchStoreForUser(user.id);
  if (!loaded) return { ok: false, error: 'Failed to reload leads.' };
  return { ok: true, deletedCount: (deleted || []).length, store: loaded.store };
}
