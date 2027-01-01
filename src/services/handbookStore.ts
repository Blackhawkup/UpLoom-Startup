import { supabase } from './supabaseClient';

export const HANDBOOK_BUCKET = 'internal-docs';
export const HANDBOOK_FILE_NAME = 'UpLoom_Internal_Sales_Handbook.pdf';
export const HANDBOOK_META = {
  title: 'UpLoom Internal Sales Handbook',
  subtitle: 'Final edition · 32 pages · A4 PDF (Sections 01–18)',
  fileName: HANDBOOK_FILE_NAME,
} as const;

const MAX_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

export interface HandbookStatus {
  exists: boolean;
  updatedAt: string | null;
  sizeBytes: number | null;
}

export async function sbGetHandbookStatus(): Promise<
  { ok: true; status: HandbookStatus } | { ok: false; error: string }
> {
  try {
    const client = requireClient();
    const { data, error } = await client.storage
      .from(HANDBOOK_BUCKET)
      .list('', { search: HANDBOOK_FILE_NAME, limit: 10 });

    if (error) {
      return { ok: false, error: error.message };
    }

    const match = (data || []).find((f) => f.name === HANDBOOK_FILE_NAME);
    if (!match) {
      return { ok: true, status: { exists: false, updatedAt: null, sizeBytes: null } };
    }

    const meta = (match.metadata || {}) as { size?: number };
    return {
      ok: true,
      status: {
        exists: true,
        updatedAt: match.updated_at || match.created_at || null,
        sizeBytes: typeof meta.size === 'number' ? meta.size : null,
      },
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to check handbook status.' };
  }
}

export async function sbGetHandbookDownloadUrl(
  expiresInSeconds = 300,
  download = false
): Promise<{ ok: true; url: string } | { ok: false; error: string; notFound?: boolean }> {
  try {
    const client = requireClient();
    const { data, error } = await client.storage
      .from(HANDBOOK_BUCKET)
      .createSignedUrl(
        HANDBOOK_FILE_NAME,
        expiresInSeconds,
        download ? { download: HANDBOOK_FILE_NAME } : undefined
      );

    if (!data?.signedUrl) {
      const msg = error?.message || 'Handbook is not available right now.';
      const isNotFound = /not found|does not exist|no such/i.test(msg);
      return {
        ok: false,
        error: isNotFound
          ? 'The Sales Handbook PDF has not been uploaded yet. Please ask your admin to upload it.'
          : msg,
        notFound: isNotFound,
      };
    }

    if (!data.signedUrl.startsWith('https://')) {
      return { ok: false, error: 'Refused to open an insecure download link.' };
    }

    return { ok: true, url: data.signedUrl };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to generate download link.' };
  }
}

export async function sbUploadHandbook(
  file: File
): Promise<{ ok: true } | { ok: false; error: string }> {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return { ok: false, error: 'Please select a valid PDF file.' };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { ok: false, error: 'File must be 20 MB or smaller.' };
  }

  try {
    const client = requireClient();
    const { error } = await client.storage
      .from(HANDBOOK_BUCKET)
      .upload(HANDBOOK_FILE_NAME, file, {
        cacheControl: '3600',
        contentType: 'application/pdf',
        upsert: true,
      });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to upload handbook.' };
  }
}
