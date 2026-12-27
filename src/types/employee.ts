export type AccountRole = 'admin' | 'manager' | 'employee';

export type EmployeeDepartment = 'Sales' | 'Management';

export interface DepartmentConfig {
  id: EmployeeDepartment;
  label: string;
  role: 'employee' | 'manager';
  accountLabel: string;
  summary: string;
  description: string;
}

export const DEPARTMENT_OPTIONS: readonly DepartmentConfig[] = [
  {
    id: 'Sales',
    label: 'Sales',
    role: 'employee',
    accountLabel: 'Employee Account',
    summary: 'Leads & payouts',
    description: 'Gets the Sales Employee portal to submit leads and track payouts.',
  },
  {
    id: 'Management',
    label: 'Management',
    role: 'manager',
    accountLabel: 'Manager Account',
    summary: 'Meeting slots & notes',
    description:
      'Gets the Manager portal to view booked interviews, open/close meeting slots (tracked with their name), and send notes to admin.',
  },
] as const;

export function getDepartmentConfig(department: EmployeeDepartment): DepartmentConfig {
  return (
    DEPARTMENT_OPTIONS.find((opt) => opt.id === department) || DEPARTMENT_OPTIONS[0]
  );
}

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
