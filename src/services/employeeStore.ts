import { EmployeeStats, LeadRecord } from '../types/employee';

/**
 * Pure client-side aggregation helper for employee/admin KPI cards.
 * All authentication, authorization, and persistence are enforced by
 * Supabase Auth, Postgres Row-Level Security (RLS), and Edge Functions.
 */
export function computeEmployeeStats(leads: LeadRecord[]): EmployeeStats {
  let draftLeads = 0;
  let pendingLeads = 0;
  let approvedLeads = 0;
  let rejectedLeads = 0;
  let totalPayable = 0;
  let paidAmount = 0;

  for (const lead of leads) {
    if (lead.status === 'draft') draftLeads++;
    else if (lead.status === 'pending') pendingLeads++;
    else if (lead.status === 'approved') {
      approvedLeads++;
      const amount = lead.payoutAmount ?? 0;
      totalPayable += amount;
      if (lead.payoutPaid) paidAmount += amount;
    } else if (lead.status === 'rejected') rejectedLeads++;
  }

  return {
    totalLeads: leads.length,
    draftLeads,
    pendingLeads,
    approvedLeads,
    rejectedLeads,
    totalPayable,
    paidAmount,
    unpaidAmount: Math.max(0, totalPayable - paidAmount),
  };
}
