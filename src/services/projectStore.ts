import {
  DeveloperProjectRecord,
  ProjectAssignmentRecord,
  ProjectStageRecord,
} from '../types/employee';
import { supabase } from './supabaseClient';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(id: string): boolean {
  return UUID_RE.test(id.trim());
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

interface DbProjectStageRow {
  id: string;
  lead_id: string;
  title: string;
  description: string;
  sort_order: number;
  is_done: boolean;
  completed_at: string | null;
  completed_by: string | null;
  completed_by_name: string | null;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

interface DbProjectAssignmentRow {
  id: string;
  lead_id: string;
  developer_id: string;
  assigned_by: string | null;
  assigned_at: string;
}

interface DbDeveloperProjectRow {
  id: string;
  client_name: string;
  company_name: string;
  requirements: string;
  approved_at: string | null;
  assigned_at: string;
}

function mapStage(row: DbProjectStageRow): ProjectStageRecord {
  return {
    id: row.id,
    leadId: row.lead_id,
    title: row.title,
    description: row.description,
    sortOrder: row.sort_order,
    isDone: row.is_done,
    completedAt: row.completed_at,
    completedBy: row.completed_by,
    completedByName: row.completed_by_name,
    createdBy: row.created_by,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAssignment(row: DbProjectAssignmentRow): ProjectAssignmentRecord {
  return {
    id: row.id,
    leadId: row.lead_id,
    developerId: row.developer_id,
    assignedBy: row.assigned_by,
    assignedAt: row.assigned_at,
  };
}

export const DEFAULT_TIMELINE_STAGES: ReadonlyArray<{ title: string; description: string }> = [
  {
    title: 'Discovery & Requirements',
    description: 'Confirm project scope, goals, assets, and final deliverables.',
  },
  {
    title: 'Design & Wireframes',
    description: 'Create layouts, user flow, and visual direction for sign-off.',
  },
  {
    title: 'Development',
    description: 'Build core features, integrations, and responsive UI.',
  },
  {
    title: 'Testing & QA',
    description: 'Verify bugs, mobile responsiveness, and end-to-end flows.',
  },
  {
    title: 'Deployment & Handover',
    description: 'Launch to production, share access, and complete handover.',
  },
];

export async function sbFetchProjectStages(
  leadId?: string
): Promise<{ ok: true; stages: ProjectStageRecord[] } | { ok: false; error: string }> {
  try {
    const client = requireClient();
    let query = client
      .from('project_stages')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (leadId) {
      if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid project identifier.' };
      query = query.eq('lead_id', leadId);
    }

    const { data, error } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true, stages: ((data || []) as DbProjectStageRow[]).map(mapStage) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to load timeline stages.' };
  }
}

export async function sbCreateProjectStage(input: {
  leadId: string;
  title: string;
  description?: string;
  sortOrder: number;
}): Promise<{ ok: true; stage: ProjectStageRecord } | { ok: false; error: string }> {
  const title = input.title.trim();
  if (!isValidUuid(input.leadId)) return { ok: false, error: 'Invalid project identifier.' };
  if (!title) return { ok: false, error: 'Stage title is required.' };
  if (title.length > 120) return { ok: false, error: 'Stage title must be 120 characters or less.' };

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('project_stages')
      .insert({
        lead_id: input.leadId,
        title,
        description: (input.description || '').trim(),
        sort_order: Math.max(0, Math.round(input.sortOrder)),
        is_done: false,
      })
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not create stage.' };
    }
    return { ok: true, stage: mapStage(data as DbProjectStageRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to create stage.' };
  }
}

export async function sbSeedDefaultStages(
  leadId: string,
  startingOrder = 0
): Promise<{ ok: true; stages: ProjectStageRecord[] } | { ok: false; error: string }> {
  if (!isValidUuid(leadId)) return { ok: false, error: 'Invalid project identifier.' };

  try {
    const client = requireClient();
    const payload = DEFAULT_TIMELINE_STAGES.map((stage, idx) => ({
      lead_id: leadId,
      title: stage.title,
      description: stage.description,
      sort_order: Math.max(0, startingOrder + idx),
      is_done: false,
    }));

    const { data, error } = await client
      .from('project_stages')
      .insert(payload)
      .select('*');

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not create default stages.' };
    }
    return {
      ok: true,
      stages: (data as DbProjectStageRow[])
        .map(mapStage)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to seed default stages.' };
  }
}

export async function sbToggleProjectStageDone(
  stageId: string,
  isDone: boolean
): Promise<{ ok: true; stage: ProjectStageRecord } | { ok: false; error: string }> {
  if (!isValidUuid(stageId)) return { ok: false, error: 'Invalid stage identifier.' };

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('project_stages')
      .update({ is_done: isDone })
      .eq('id', stageId)
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not update stage status.' };
    }
    return { ok: true, stage: mapStage(data as DbProjectStageRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to update stage status.' };
  }
}

export async function sbUpdateProjectStage(
  stageId: string,
  patch: { title?: string; description?: string; sortOrder?: number }
): Promise<{ ok: true; stage: ProjectStageRecord } | { ok: false; error: string }> {
  if (!isValidUuid(stageId)) return { ok: false, error: 'Invalid stage identifier.' };

  const dbPatch: Record<string, unknown> = {};
  if (patch.title !== undefined) {
    const title = patch.title.trim();
    if (!title) return { ok: false, error: 'Stage title cannot be empty.' };
    if (title.length > 120) return { ok: false, error: 'Stage title must be 120 characters or less.' };
    dbPatch.title = title;
  }
  if (patch.description !== undefined) {
    dbPatch.description = patch.description.trim();
  }
  if (patch.sortOrder !== undefined) {
    dbPatch.sort_order = Math.max(0, Math.round(patch.sortOrder));
  }

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('project_stages')
      .update(dbPatch)
      .eq('id', stageId)
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not update stage.' };
    }
    return { ok: true, stage: mapStage(data as DbProjectStageRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to update stage.' };
  }
}

export async function sbSwapProjectStageOrder(
  stageA: ProjectStageRecord,
  stageB: ProjectStageRecord
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const client = requireClient();
    const orderA = stageA.sortOrder;
    const orderB = stageB.sortOrder === orderA ? orderA + 1 : stageB.sortOrder;

    const [resA, resB] = await Promise.all([
      client.from('project_stages').update({ sort_order: orderB }).eq('id', stageA.id),
      client.from('project_stages').update({ sort_order: orderA }).eq('id', stageB.id),
    ]);

    if (resA.error) return { ok: false, error: resA.error.message };
    if (resB.error) return { ok: false, error: resB.error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to reorder stages.' };
  }
}

export async function sbDeleteProjectStage(
  stageId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isValidUuid(stageId)) return { ok: false, error: 'Invalid stage identifier.' };

  try {
    const client = requireClient();
    const { error } = await client.from('project_stages').delete().eq('id', stageId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to delete stage.' };
  }
}

export async function sbFetchProjectAssignments(): Promise<
  { ok: true; assignments: ProjectAssignmentRecord[] } | { ok: false; error: string }
> {
  try {
    const client = requireClient();
    const { data, error } = await client
      .from('project_assignments')
      .select('*')
      .order('assigned_at', { ascending: false });

    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      assignments: ((data || []) as DbProjectAssignmentRow[]).map(mapAssignment),
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to load assignments.' };
  }
}

export async function sbAssignDeveloperToProject(
  leadId: string,
  developerId: string
): Promise<{ ok: true; assignment: ProjectAssignmentRecord } | { ok: false; error: string }> {
  if (!isValidUuid(leadId) || !isValidUuid(developerId)) {
    return { ok: false, error: 'Invalid project or developer identifier.' };
  }

  try {
    const client = requireClient();
    const { data, error } = await client
      .from('project_assignments')
      .insert({ lead_id: leadId, developer_id: developerId })
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not assign developer.' };
    }
    return { ok: true, assignment: mapAssignment(data as DbProjectAssignmentRow) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to assign developer.' };
  }
}

export async function sbUnassignDeveloperFromProject(
  leadId: string,
  developerId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isValidUuid(leadId) || !isValidUuid(developerId)) {
    return { ok: false, error: 'Invalid project or developer identifier.' };
  }

  try {
    const client = requireClient();
    const { error } = await client
      .from('project_assignments')
      .delete()
      .eq('lead_id', leadId)
      .eq('developer_id', developerId);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to unassign developer.' };
  }
}

export async function sbFetchDeveloperProjects(): Promise<
  { ok: true; projects: DeveloperProjectRecord[] } | { ok: false; error: string }
> {
  try {
    const client = requireClient();
    const { data, error } = await client.rpc('get_developer_projects');
    if (error) return { ok: false, error: error.message };

    return {
      ok: true,
      projects: ((data || []) as DbDeveloperProjectRow[]).map((row) => ({
        id: row.id,
        clientName: row.client_name,
        companyName: row.company_name,
        requirements: row.requirements,
        approvedAt: row.approved_at,
        assignedAt: row.assigned_at,
      })),
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message || 'Failed to load assigned projects.' };
  }
}
