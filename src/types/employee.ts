export type AccountRole = 'admin' | 'manager' | 'employee' | 'developer';

export type EmployeeDepartment = 'Sales' | 'Management' | 'Development';

export interface DepartmentConfig {
  id: EmployeeDepartment;
  label: string;
  role: 'employee' | 'manager' | 'developer';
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
    description: 'Gets the Sales Employee portal to submit leads, track payouts, and view project timelines.',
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
  {
    id: 'Development',
    label: 'Development',
    role: 'developer',
    accountLabel: 'Developer Account',
    summary: 'Project timelines',
    description:
      'Gets the Developer portal to view assigned approved projects, create timeline stages, and mark stages done.',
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
  role: 'employee' | 'manager' | 'developer';
  department: EmployeeDepartment;
  fullName: string;
  phone: string;
  needsOnboarding: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  purgeAt: string | null;
}

export interface ProjectStageRecord {
  id: string;
  leadId: string;
  title: string;
  description: string;
  sortOrder: number;
  isDone: boolean;
  completedAt: string | null;
  completedBy: string | null;
  completedByName: string | null;
  createdBy: string | null;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectAssignmentRecord {
  id: string;
  leadId: string;
  developerId: string;
  assignedBy: string | null;
  assignedAt: string;
}

export interface DeveloperProjectRecord {
  id: string;
  clientName: string;
  companyName: string;
  requirements: string;
  approvedAt: string | null;
  assignedAt: string;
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
  developers: EmployeeRecord[];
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

export const MAX_LEADS_PER_EMPLOYEE = 200;

export const LEAD_FIELD_LIMITS = {
  clientName: 150,
  companyName: 150,
  email: 254,
  phone: 40,
  estimatedValue: 80,
  requirements: 4000,
  payoutNote: 1000,
  rejectionReason: 1000,
} as const;
