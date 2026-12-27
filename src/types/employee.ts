export type AccountRole = 'admin' | 'manager' | 'employee';

export type EmployeeDepartment = 'Sales';

export type LeadStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface AdminAccount {
  id: string;
  email: string;
  passwordHash: string;
  role: 'admin';
  fullName: string;
}

export interface EmployeeRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: 'employee' | 'manager';
  department: EmployeeDepartment;
  fullName: string;
  phone: string;
  needsOnboarding: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  purgeAt: string | null;
}

export interface LeadRecord {
  id: string;
  employeeId: string;
  clientName: string;
  companyName: string;
  email: string;
  phone: string;
  requirements: string;
  estimatedValue: string;
  status: LeadStatus;
  payoutAmount: number | null;
  payoutNote: string;
  paymentReceived: boolean;
  payoutPaid: boolean;
  rejectionReason: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeStoreData {
  version: number;
  admin: AdminAccount;
  employees: EmployeeRecord[];
  managers: EmployeeRecord[];
  leads: LeadRecord[];
}

export interface SessionUser {
  id: string;
  role: AccountRole;
  email: string;
}

export interface EmployeeStats {
  totalLeads: number;
  draftLeads: number;
  pendingLeads: number;
  approvedLeads: number;
  rejectedLeads: number;
  totalPayable: number;
  paidAmount: number;
  unpaidAmount: number;
}

export interface CreateEmployeeInput {
  email: string;
  password: string;
  role?: 'employee' | 'manager';
  department: EmployeeDepartment;
  fullName?: string;
  phone?: string;
}

export interface SaveLeadInput {
  clientName: string;
  companyName: string;
  email: string;
  phone: string;
  requirements: string;
  estimatedValue: string;
}

export const RETENTION_DAYS = 90;
