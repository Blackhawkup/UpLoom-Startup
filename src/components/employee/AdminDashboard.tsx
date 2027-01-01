import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Archive,
  Activity,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
  XCircle,
  Wallet,
  Calendar,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  FileText,
  MessageSquare,
  ShieldCheck,
  Code2,
  FolderKanban,
  ListChecks,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DEPARTMENT_OPTIONS,
  EmployeeDepartment,
  EmployeeRecord,
  EmployeeStoreData,
  LeadRecord,
  LeadStatus,
  MAX_LEADS_PER_EMPLOYEE,
  ProjectAssignmentRecord,
  ProjectStageRecord,
  RETENTION_DAYS,
  getDepartmentConfig,
} from '../../types/employee';
import { computeEmployeeStats } from '../../services/employeeStore';
import {
  sbAssignDeveloperToProject,
  sbFetchProjectAssignments,
  sbFetchProjectStages,
  sbUnassignDeveloperFromProject,
} from '../../services/projectStore';
import {
  HANDBOOK_META,
  HandbookStatus,
  sbGetHandbookDownloadUrl,
  sbGetHandbookStatus,
  sbUploadHandbook,
} from '../../services/handbookStore';
import {
  sbAdminDeleteEmployeeDrafts,
  sbAdminDeleteLead,
  sbApproveLead,
  sbArchiveOrRestoreEmployee,
  sbCreateEmployee,
  sbPermanentlyDeleteEmployee,
  sbRejectLead,
  sbUpdateLeadPayout,
} from '../../services/supabaseStore';
import {
  formatDate,
  formatDateTime,
  formatINR,
  generateTempPassword,
  getDaysRemaining,
  sanitizeMailtoHref,
  sanitizeTelHref,
} from '../../utils/crypto';
import { ConfirmDialog, CopyButton, LeadStatusBadge, PortalModal } from './StatusBadge';
import { ProjectTimeline } from './ProjectTimeline';
import { PortalNavGroup, PortalShell } from './PortalShell';
import { InterviewSlotsPanel } from './InterviewSlotsPanel';
import { InterviewNotesPanel } from './InterviewNotesPanel';
import { InterviewSlot } from '../../types/timeslot';
import {
  sbAdminFetchAllInterviewSlots,
  sbFetchInterviewNotes,
} from '../../services/timeslotStore';

interface AdminDashboardProps {
  store: EmployeeStoreData;
  onStoreChange: (nextStore: EmployeeStoreData) => void;
  onLogout: () => void;
  onBackToSite: () => void;
}

type AdminTab = 'overview' | 'employees' | 'managers' | 'developers' | 'projects' | 'pending' | 'leads' | 'interviews' | 'archived';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  store,
  onStoreChange,
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'meetings' || tab === 'timeslot' || tab === 'interviews') return 'interviews';
    return 'overview';
  });
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [employeeDetailTab, setEmployeeDetailTab] = useState<
    'all' | 'drafts' | 'approved' | 'activity'
  >('all');
  const [leadSort, setLeadSort] = useState<'updated' | 'created' | 'oldest' | 'status'>('updated');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState<'all' | LeadStatus>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Add Account modal state (department automatically determines account type)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpPassword, setNewEmpPassword] = useState('');
  const [newEmpShowPw, setNewEmpShowPw] = useState(true);
  const [newEmpDept, setNewEmpDept] = useState<EmployeeDepartment>('Sales');
  const [newEmpError, setNewEmpError] = useState<string | null>(null);
  const [creatingEmp, setCreatingEmp] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    email: string;
    password: string;
    department: EmployeeDepartment;
  } | null>(null);

  // Approve / Payout modal state
  const [payoutModalLead, setPayoutModalLead] = useState<LeadRecord | null>(null);
  const [payoutModalMode, setPayoutModalMode] = useState<'approve' | 'edit'>('approve');
  const [payoutInput, setPayoutInput] = useState('');
  const [payoutNoteInput, setPayoutNoteInput] = useState('');
  const [payoutPaymentReceived, setPayoutPaymentReceived] = useState(false);
  const [payoutPaid, setPayoutPaid] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  // Reject modal state
  const [rejectModalLead, setRejectModalLead] = useState<LeadRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Confirm dialogs
  const [removeEmpTarget, setRemoveEmpTarget] = useState<EmployeeRecord | null>(null);
  const [purgeEmpTarget, setPurgeEmpTarget] = useState<EmployeeRecord | null>(null);
  const [deleteLeadTarget, setDeleteLeadTarget] = useState<LeadRecord | null>(null);
  const [clearDraftsTarget, setClearDraftsTarget] = useState<EmployeeRecord | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [managerSearch, setManagerSearch] = useState('');
  const [developerSearch, setDeveloperSearch] = useState('');
  const [projectSearch, setProjectSearch] = useState('');
  const [projectStages, setProjectStages] = useState<ProjectStageRecord[]>([]);
  const [projectAssignments, setProjectAssignments] = useState<ProjectAssignmentRecord[]>([]);
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);
  const [assignPickerProjectId, setAssignPickerProjectId] = useState<string | null>(null);
  const [upcomingBookedCount, setUpcomingBookedCount] = useState<number>(0);
  const [upcomingOpenCount, setUpcomingOpenCount] = useState<number>(0);
  const [interviewSlots, setInterviewSlots] = useState<InterviewSlot[]>([]);
  const [interviewSubView, setInterviewSubView] = useState<'schedule' | 'notes'>('schedule');
  const [unreadNotesCount, setUnreadNotesCount] = useState<number>(0);
  const [handbookStatus, setHandbookStatus] = useState<HandbookStatus | null>(null);
  const [handbookBusy, setHandbookBusy] = useState(false);
  const handbookInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    let active = true;
    sbAdminFetchAllInterviewSlots().then((res) => {
      if (!active || !res.ok) return;
      setInterviewSlots(res.slots);
      const nowMs = Date.now();
      setUpcomingBookedCount(
        res.slots.filter((s) => s.status === 'booked' && new Date(s.endsAt).getTime() > nowMs)
          .length
      );
      setUpcomingOpenCount(
        res.slots.filter((s) => s.status === 'available' && new Date(s.startsAt).getTime() > nowMs)
          .length
      );
    });
    sbFetchInterviewNotes().then((res) => {
      if (!active || !res.ok) return;
      setUnreadNotesCount(res.notes.filter((n) => !n.isRead).length);
    });
    sbFetchProjectStages().then((res) => {
      if (!active || !res.ok) return;
      setProjectStages(res.stages);
    });
    sbFetchProjectAssignments().then((res) => {
      if (!active || !res.ok) return;
      setProjectAssignments(res.assignments);
    });
    sbGetHandbookStatus().then((res) => {
      if (!active || !res.ok) return;
      setHandbookStatus(res.status);
    });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const handleUploadHandbook = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || handbookBusy) return;
    setHandbookBusy(true);
    try {
      const res = await sbUploadHandbook(file);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      const statusRes = await sbGetHandbookStatus();
      if (statusRes.ok) setHandbookStatus(statusRes.status);
      showToast('Sales Handbook PDF uploaded to private storage.');
    } finally {
      setHandbookBusy(false);
    }
  };

  const handlePreviewHandbook = async () => {
    if (handbookBusy) return;
    setHandbookBusy(true);
    try {
      const res = await sbGetHandbookDownloadUrl(300, false);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } finally {
      setHandbookBusy(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const activeEmployees = useMemo(
    () => store.employees.filter((e) => !e.deletedAt),
    [store.employees]
  );

  const activeManagers = useMemo(
    () => store.managers.filter((m) => !m.deletedAt),
    [store.managers]
  );

  const activeDevelopers = useMemo(
    () => store.developers.filter((d) => !d.deletedAt),
    [store.developers]
  );

  const archivedEmployees = useMemo(
    () =>
      [...store.employees, ...store.managers, ...store.developers]
        .filter((e) => Boolean(e.deletedAt))
        .sort((a, b) => (a.purgeAt || '').localeCompare(b.purgeAt || '')),
    [store.employees, store.managers, store.developers]
  );

  const filteredDevelopers = useMemo(() => {
    const q = developerSearch.trim().toLowerCase();
    if (!q) return activeDevelopers;
    return activeDevelopers.filter(
      (d) =>
        d.fullName.toLowerCase().includes(q) ||
        d.email.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q)
    );
  }, [activeDevelopers, developerSearch]);

  const approvedProjects = useMemo(() => {
    const base = store.leads
      .filter((l) => l.status === 'approved')
      .sort((a, b) => (b.reviewedAt || b.updatedAt).localeCompare(a.reviewedAt || a.updatedAt));
    const q = projectSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((l) => {
      const emp = store.employees.find((e) => e.id === l.employeeId);
      return (
        l.clientName.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.requirements.toLowerCase().includes(q) ||
        (emp?.fullName || '').toLowerCase().includes(q) ||
        (emp?.email || '').toLowerCase().includes(q)
      );
    });
  }, [store.leads, store.employees, projectSearch]);

  const stagesByLead = useMemo(() => {
    const map = new Map<string, ProjectStageRecord[]>();
    for (const s of projectStages) {
      const arr = map.get(s.leadId) || [];
      arr.push(s);
      map.set(s.leadId, arr);
    }
    return map;
  }, [projectStages]);

  const assignmentsByLead = useMemo(() => {
    const map = new Map<string, ProjectAssignmentRecord[]>();
    for (const a of projectAssignments) {
      const arr = map.get(a.leadId) || [];
      arr.push(a);
      map.set(a.leadId, arr);
    }
    return map;
  }, [projectAssignments]);

  const developerMap = useMemo(() => {
    const map = new Map<string, EmployeeRecord>();
    for (const dev of store.developers) map.set(dev.id, dev);
    return map;
  }, [store.developers]);

  const filteredManagers = useMemo(() => {
    const q = managerSearch.trim().toLowerCase();
    if (!q) return activeManagers;
    return activeManagers.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
    );
  }, [activeManagers, managerSearch]);

  const employeeMap = useMemo(() => {
    const map = new Map<string, EmployeeRecord>();
    for (const emp of store.employees) map.set(emp.id, emp);
    return map;
  }, [store.employees]);

  const activeEmployeeIds = useMemo(
    () => new Set(activeEmployees.map((e) => e.id)),
    [activeEmployees]
  );

  const pendingLeads = useMemo(
    () =>
      store.leads
        .filter((l) => l.status === 'pending' && activeEmployeeIds.has(l.employeeId))
        .sort((a, b) => (b.submittedAt || b.createdAt).localeCompare(a.submittedAt || a.createdAt)),
    [store.leads, activeEmployeeIds]
  );

  const overallStats = useMemo(() => {
    const activeLeads = store.leads.filter((l) => activeEmployeeIds.has(l.employeeId));
    return computeEmployeeStats(activeLeads);
  }, [store.leads, activeEmployeeIds]);

  const filteredEmployees = useMemo(() => {
    const q = employeeSearch.trim().toLowerCase();
    if (!q) return activeEmployees;
    return activeEmployees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
    );
  }, [activeEmployees, employeeSearch]);

  const selectedEmployee = selectedEmployeeId ? employeeMap.get(selectedEmployeeId) || null : null;

  const openEmployeeDetail = (
    empId: string,
    tab: 'all' | 'drafts' | 'approved' | 'activity' = 'all',
    filter: 'all' | LeadStatus = 'all'
  ) => {
    setSelectedEmployeeId(empId);
    setEmployeeDetailTab(tab);
    setLeadFilter(filter);
    setLeadSearch('');
    setLeadSort('updated');
  };

  const selectedEmployeeAllLeads = useMemo(() => {
    if (!selectedEmployee) return [];
    return store.leads.filter((l) => l.employeeId === selectedEmployee.id);
  }, [selectedEmployee, store.leads]);

  const selectedEmployeeDrafts = useMemo(
    () =>
      selectedEmployeeAllLeads
        .filter((l) => l.status === 'draft')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [selectedEmployeeAllLeads]
  );

  const selectedEmployeeApproved = useMemo(
    () =>
      selectedEmployeeAllLeads
        .filter((l) => l.status === 'approved')
        .sort((a, b) => (b.reviewedAt || b.updatedAt).localeCompare(a.reviewedAt || a.updatedAt)),
    [selectedEmployeeAllLeads]
  );

  const selectedEmployeeLeads = useMemo(() => {
    if (!selectedEmployee) return [];
    const byStatus =
      leadFilter === 'all'
        ? selectedEmployeeAllLeads
        : selectedEmployeeAllLeads.filter((l) => l.status === leadFilter);
    const q = leadSearch.trim().toLowerCase();
    const filtered = !q
      ? byStatus
      : byStatus.filter(
          (l) =>
            l.clientName.toLowerCase().includes(q) ||
            l.companyName.toLowerCase().includes(q) ||
            l.email.toLowerCase().includes(q) ||
            l.phone.toLowerCase().includes(q) ||
            l.requirements.toLowerCase().includes(q) ||
            l.payoutNote.toLowerCase().includes(q) ||
            l.rejectionReason.toLowerCase().includes(q)
        );
    const statusOrder: Record<LeadStatus, number> = {
      pending: 0,
      draft: 1,
      approved: 2,
      rejected: 3,
    };
    return [...filtered].sort((a, b) => {
      if (leadSort === 'created') return b.createdAt.localeCompare(a.createdAt);
      if (leadSort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (leadSort === 'status') {
        const diff = statusOrder[a.status] - statusOrder[b.status];
        return diff !== 0 ? diff : b.updatedAt.localeCompare(a.updatedAt);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [selectedEmployee, selectedEmployeeAllLeads, leadFilter, leadSearch, leadSort]);

  const selectedEmployeeActivity = useMemo(() => {
    if (!selectedEmployee) return [];
    type ActivityEvent = {
      id: string;
      timestamp: string;
      type: 'account' | 'profile' | 'draft' | 'submitted' | 'approved' | 'rejected' | 'stage';
      title: string;
      detail: string;
      leadId?: string;
    };
    const events: ActivityEvent[] = [
      {
        id: `acc-${selectedEmployee.id}`,
        timestamp: selectedEmployee.createdAt,
        type: 'account',
        title: 'Account created',
        detail: `${selectedEmployee.department} account provisioned for ${selectedEmployee.email}.`,
      },
    ];
    if (
      Math.abs(
        new Date(selectedEmployee.updatedAt).getTime() -
          new Date(selectedEmployee.createdAt).getTime()
      ) > 1000
    ) {
      events.push({
        id: `prof-${selectedEmployee.id}`,
        timestamp: selectedEmployee.updatedAt,
        type: 'profile',
        title: selectedEmployee.needsOnboarding
          ? 'Profile updated'
          : 'Profile & onboarding saved',
        detail: `${selectedEmployee.fullName || 'Name pending'} · ${
          selectedEmployee.phone || 'No phone'
        }`,
      });
    }

    for (const lead of selectedEmployeeAllLeads) {
      const label = lead.clientName || lead.companyName || 'Untitled Lead';
      const contactInfo =
        [lead.email, lead.phone].filter(Boolean).join(' · ') || 'No contact info';

      events.push({
        id: `create-${lead.id}`,
        timestamp: lead.createdAt,
        type: 'draft',
        title: `Created lead "${label}"`,
        detail: `${lead.companyName && lead.clientName ? `${lead.companyName} · ` : ''}${contactInfo}`,
        leadId: lead.id,
      });

      if (
        lead.status === 'draft' &&
        Math.abs(new Date(lead.updatedAt).getTime() - new Date(lead.createdAt).getTime()) > 1000
      ) {
        events.push({
          id: `edit-${lead.id}`,
          timestamp: lead.updatedAt,
          type: 'draft',
          title: `Updated draft "${label}"`,
          detail: lead.requirements
            ? lead.requirements.slice(0, 120) + (lead.requirements.length > 120 ? '…' : '')
            : contactInfo,
          leadId: lead.id,
        });
      }

      if (lead.submittedAt) {
        events.push({
          id: `sub-${lead.id}`,
          timestamp: lead.submittedAt,
          type: 'submitted',
          title: `Submitted "${label}" for approval`,
          detail: `${contactInfo}${lead.estimatedValue ? ` · Est: ${lead.estimatedValue}` : ''}`,
          leadId: lead.id,
        });
      }

      if (lead.status === 'approved' && lead.reviewedAt) {
        events.push({
          id: `app-${lead.id}`,
          timestamp: lead.reviewedAt,
          type: 'approved',
          title: `Approved "${label}"`,
          detail:
            lead.payoutAmount !== null
              ? `Payout set to ${formatINR(lead.payoutAmount)}${
                  lead.payoutPaid
                    ? ' (Paid)'
                    : lead.paymentReceived
                    ? ' (Client paid)'
                    : ''
                }`
              : 'Payout amount not set yet',
          leadId: lead.id,
        });
      }

      if (lead.status === 'rejected' && lead.reviewedAt) {
        events.push({
          id: `rej-${lead.id}`,
          timestamp: lead.reviewedAt,
          type: 'rejected',
          title: `Rejected "${label}"`,
          detail: lead.rejectionReason || 'No reason provided.',
          leadId: lead.id,
        });
      }

      if (lead.status === 'approved') {
        const stages = stagesByLead.get(lead.id) || [];
        for (const st of stages) {
          if (st.isDone && st.completedAt) {
            events.push({
              id: `stage-${st.id}`,
              timestamp: st.completedAt,
              type: 'stage',
              title: `Project stage done: ${st.title}`,
              detail: `${label}${st.completedByName ? ` · Completed by ${st.completedByName}` : ''}`,
              leadId: lead.id,
            });
          }
        }
      }
    }

    return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [selectedEmployee, selectedEmployeeAllLeads, stagesByLead]);

  const allLeadsFiltered = useMemo(() => {
    const base = store.leads.filter((l) => activeEmployeeIds.has(l.employeeId));
    const byStatus = leadFilter === 'all' ? base : base.filter((l) => l.status === leadFilter);
    const q = leadSearch.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter((l) => {
      const emp = employeeMap.get(l.employeeId);
      return (
        l.clientName.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.requirements.toLowerCase().includes(q) ||
        (emp?.fullName || '').toLowerCase().includes(q) ||
        (emp?.email || '').toLowerCase().includes(q)
      );
    });
  }, [store.leads, activeEmployeeIds, leadFilter, leadSearch, employeeMap]);

  const openAddEmployeeModal = (defaultDepartment: EmployeeDepartment = 'Sales') => {
    setNewEmpEmail('');
    setNewEmpPassword(generateTempPassword(12));
    setNewEmpShowPw(true);
    setNewEmpDept(defaultDepartment);
    setNewEmpError(null);
    setCreatedCredentials(null);
    setAddModalOpen(true);
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewEmpError(null);
    setCreatingEmp(true);
    try {
      const res = await sbCreateEmployee({
        email: newEmpEmail,
        password: newEmpPassword,
        department: newEmpDept,
      });
      if (!res.ok) {
        setNewEmpError(res.error);
        return;
      }
      onStoreChange(res.store);
      setCreatedCredentials({
        email: res.employee.email,
        password: newEmpPassword,
        department: res.employee.department,
      });
      showToast(
        `${res.employee.department} account created for ${res.employee.email}`
      );
    } finally {
      setCreatingEmp(false);
    }
  };

  const openApproveModal = (lead: LeadRecord) => {
    setPayoutModalLead(lead);
    setPayoutModalMode('approve');
    setPayoutInput(lead.payoutAmount !== null ? String(lead.payoutAmount) : '');
    setPayoutNoteInput(lead.payoutNote || '');
    setPayoutPaymentReceived(lead.paymentReceived);
    setPayoutPaid(lead.payoutPaid);
    setPayoutError(null);
  };

  const openEditPayoutModal = (lead: LeadRecord) => {
    setPayoutModalLead(lead);
    setPayoutModalMode('edit');
    setPayoutInput(lead.payoutAmount !== null ? String(lead.payoutAmount) : '');
    setPayoutNoteInput(lead.payoutNote || '');
    setPayoutPaymentReceived(lead.paymentReceived);
    setPayoutPaid(lead.payoutPaid);
    setPayoutError(null);
  };

  const handleSavePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutModalLead || actionBusy) return;
    setPayoutError(null);

    const trimmed = payoutInput.trim();
    let parsedAmount: number | null = null;
    if (trimmed !== '') {
      const num = Number(trimmed);
      if (Number.isNaN(num) || num < 0) {
        setPayoutError('Please enter a valid non-negative payout amount in INR.');
        return;
      }
      parsedAmount = Math.round(num);
    }

    setActionBusy(true);
    try {
      if (payoutModalMode === 'approve') {
        const res = await sbApproveLead(payoutModalLead.id, parsedAmount, payoutNoteInput);
        if (!res.ok) {
          setPayoutError(res.error);
          return;
        }
        onStoreChange(res.store);
        showToast(
          parsedAmount !== null
            ? `Lead approved with ${formatINR(parsedAmount)} payout set.`
            : 'Lead approved. You can set the payout amount anytime.'
        );
      } else {
        const res = await sbUpdateLeadPayout(payoutModalLead.id, {
          payoutAmount: parsedAmount,
          payoutNote: payoutNoteInput,
          paymentReceived: payoutPaymentReceived,
          payoutPaid: payoutPaid,
        });
        if (!res.ok) {
          setPayoutError(res.error);
          return;
        }
        onStoreChange(res.store);
        showToast('Payout details updated.');
      }
      setPayoutModalLead(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalLead || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbRejectLead(rejectModalLead.id, rejectReason);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      onStoreChange(res.store);
      setRejectModalLead(null);
      setRejectReason('');
      showToast('Lead marked as rejected.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveEmployee = async () => {
    if (!removeEmpTarget || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbArchiveOrRestoreEmployee(removeEmpTarget.id, 'archive');
      if (!res.ok) {
        showToast(res.error);
        setRemoveEmpTarget(null);
        return;
      }
      onStoreChange(res.store);
      if (selectedEmployeeId === removeEmpTarget.id) {
        setSelectedEmployeeId(null);
      }
      showToast(`${removeEmpTarget.fullName || removeEmpTarget.email} archived for ${RETENTION_DAYS} days.`);
      setRemoveEmpTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRestoreEmployee = async (emp: EmployeeRecord) => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbArchiveOrRestoreEmployee(emp.id, 'restore');
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      onStoreChange(res.store);
      showToast(`${emp.fullName || emp.email} has been restored.`);
    } finally {
      setActionBusy(false);
    }
  };

  const handlePurgeEmployee = async () => {
    if (!purgeEmpTarget || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbPermanentlyDeleteEmployee(purgeEmpTarget.id);
      if (!res.ok) {
        showToast(res.error);
        setPurgeEmpTarget(null);
        return;
      }
      onStoreChange(res.store);
      if (selectedEmployeeId === purgeEmpTarget.id) {
        setSelectedEmployeeId(null);
      }
      showToast(`Permanently removed ${purgeEmpTarget.fullName || purgeEmpTarget.email}.`);
      setPurgeEmpTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!deleteLeadTarget || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbAdminDeleteLead(deleteLeadTarget.id);
      if (!res.ok) {
        showToast(res.error);
        setDeleteLeadTarget(null);
        return;
      }
      onStoreChange(res.store);
      showToast(
        `Deleted "${deleteLeadTarget.clientName || deleteLeadTarget.companyName || 'Untitled Lead'}".`
      );
      setDeleteLeadTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleClearEmployeeDrafts = async () => {
    if (!clearDraftsTarget || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbAdminDeleteEmployeeDrafts(clearDraftsTarget.id);
      if (!res.ok) {
        showToast(res.error);
        setClearDraftsTarget(null);
        return;
      }
      onStoreChange(res.store);
      showToast(
        `Cleared ${res.deletedCount} draft${res.deletedCount === 1 ? '' : 's'} for ${
          clearDraftsTarget.fullName || clearDraftsTarget.email
        }.`
      );
      setClearDraftsTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const openPendingQueue = () => {
    setSelectedEmployeeId(null);
    setActiveTab('pending');
  };

  const handleStagesChange = (leadId: string, nextLeadStages: ProjectStageRecord[]) => {
    setProjectStages((prev) => [
      ...prev.filter((s) => s.leadId !== leadId),
      ...nextLeadStages,
    ]);
  };

  const handleAssignDeveloper = async (leadId: string, developerId: string) => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbAssignDeveloperToProject(leadId, developerId);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      setProjectAssignments((prev) => [res.assignment, ...prev]);
      setAssignPickerProjectId(null);
      const dev = developerMap.get(developerId);
      showToast(`Assigned ${dev?.fullName || dev?.email || 'developer'} to project.`);
    } finally {
      setActionBusy(false);
    }
  };

  const handleUnassignDeveloper = async (leadId: string, developerId: string) => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const res = await sbUnassignDeveloperFromProject(leadId, developerId);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      setProjectAssignments((prev) =>
        prev.filter((a) => !(a.leadId === leadId && a.developerId === developerId))
      );
      showToast('Developer unassigned from project.');
    } finally {
      setActionBusy(false);
    }
  };

  const openProjectTimeline = (leadId: string) => {
    setSelectedEmployeeId(null);
    setFocusedProjectId(leadId);
    setActiveTab('projects');
  };

  const openMeetingSlots = (subView: 'schedule' | 'notes' = 'schedule') => {
    setSelectedEmployeeId(null);
    setInterviewSubView(subView);
    setActiveTab('interviews');
  };

  const renderLeadCard = (lead: LeadRecord, showEmployee: boolean) => {
    const emp = employeeMap.get(lead.employeeId);
    const title = lead.clientName || lead.companyName || 'Untitled Lead';
    const leadStages = lead.status === 'approved' ? stagesByLead.get(lead.id) || [] : [];
    const leadDevs =
      lead.status === 'approved'
        ? (assignmentsByLead.get(lead.id) || [])
            .map((a) => developerMap.get(a.developerId))
            .filter(Boolean)
            .map((d) => d!.fullName || d!.email)
        : [];
    const isIncompleteDraft =
      lead.status === 'draft' && !lead.email.trim() && !lead.phone.trim();

    return (
      <div
        key={lead.id}
        className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-subtle hover:border-uploom-300 transition-colors"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-bold text-gray-950 truncate">{title}</h4>
              <LeadStatusBadge status={lead.status} />
              {lead.companyName && lead.clientName && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{lead.companyName}</span>
                </span>
              )}
              {isIncompleteDraft && (
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Missing contact info
                </span>
              )}
              {lead.status === 'draft' && !isIncompleteDraft && (
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                  Ready to submit
                </span>
              )}
            </div>

            {showEmployee && emp && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                <span className="font-mono uppercase text-[10px] tracking-wider text-gray-400">
                  Submitted by:
                </span>
                <button
                  type="button"
                  onClick={() => openEmployeeDetail(emp.id)}
                  className="font-semibold text-uploom-700 hover:text-uploom-800 hover:underline"
                >
                  {emp.fullName || emp.email}
                </button>
                <span className="text-gray-300">•</span>
                <span className="font-mono text-[11px] text-gray-500">{emp.department}</span>
                {lead.submittedAt && (
                  <>
                    <span className="text-gray-300">•</span>
                    <span className="text-gray-500">{formatDateTime(lead.submittedAt)}</span>
                  </>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-gray-700">
              {lead.email && (
                <a
                  href={sanitizeMailtoHref(lead.email)}
                  className="inline-flex items-center gap-1.5 hover:text-uploom-700 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                  <span>{lead.email}</span>
                </a>
              )}
              {lead.phone && (
                <a
                  href={sanitizeTelHref(lead.phone)}
                  className="inline-flex items-center gap-1.5 hover:text-uploom-700 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                  <span>{lead.phone}</span>
                </a>
              )}
              {lead.estimatedValue && (
                <span className="inline-flex items-center gap-1 text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                  Est: {lead.estimatedValue}
                </span>
              )}
              {!lead.email && !lead.phone && (
                <span className="text-xs italic text-gray-400">No contact info yet (draft)</span>
              )}
            </div>

            {lead.requirements ? (
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line bg-[#FAFBFC] border border-gray-100 rounded-xl p-3">
                {lead.requirements}
              </p>
            ) : lead.status === 'draft' ? (
              <p className="text-xs italic text-gray-400">No requirements or notes saved yet.</p>
            ) : null}

            {lead.status === 'approved' && (
              <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-uploom-50/60 border border-uploom-200/70">
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-uploom-900">
                  <IndianRupee className="w-4 h-4 text-uploom-600" />
                  <span>
                    {lead.payoutAmount !== null
                      ? `Payout: ${formatINR(lead.payoutAmount)}`
                      : 'Payout amount not set'}
                  </span>
                </div>
                <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-white border border-uploom-200 text-uploom-800 font-semibold">
                  {lead.payoutPaid
                    ? 'Paid to Employee'
                    : lead.paymentReceived
                    ? 'Client Paid · Ready to Pay'
                    : 'After Client Payment'}
                </span>
                {leadStages.length > 0 && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700">
                    Stages: {leadStages.filter((s) => s.isDone).length}/{leadStages.length} done
                  </span>
                )}
                {leadDevs.length > 0 && (
                  <span className="text-[11px] text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full font-medium">
                    Dev: {leadDevs.join(', ')}
                  </span>
                )}
                {lead.payoutNote && (
                  <span className="text-xs text-uploom-800/90">Note: {lead.payoutNote}</span>
                )}
              </div>
            )}

            {lead.status === 'rejected' && lead.rejectionReason && (
              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/70 text-xs sm:text-sm text-rose-800">
                <strong>Rejection reason:</strong> {lead.rejectionReason}
              </div>
            )}

            {/* Stored timestamps metadata */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-gray-400 pt-1">
              <span>Created {formatDateTime(lead.createdAt)}</span>
              {Math.abs(new Date(lead.updatedAt).getTime() - new Date(lead.createdAt).getTime()) >
                1000 && (
                <>
                  <span className="text-gray-300">•</span>
                  <span>Updated {formatDateTime(lead.updatedAt)}</span>
                </>
              )}
              {lead.submittedAt && (
                <>
                  <span className="text-gray-300">•</span>
                  <span>Submitted {formatDateTime(lead.submittedAt)}</span>
                </>
              )}
              {lead.reviewedAt && (
                <>
                  <span className="text-gray-300">•</span>
                  <span>Reviewed {formatDateTime(lead.reviewedAt)}</span>
                </>
              )}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex flex-row flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0">
            {lead.status === 'pending' && (
              <>
                <button
                  type="button"
                  onClick={() => openApproveModal(lead)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-xl shadow-sm transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRejectModalLead(lead);
                    setRejectReason('');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject</span>
                </button>
              </>
            )}

            {lead.status === 'approved' && (
              <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                <button
                  type="button"
                  onClick={() => openProjectTimeline(lead.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-xl shadow-sm transition-colors"
                >
                  <ListChecks className="w-4 h-4" />
                  <span>
                    Timeline
                    {leadStages.length > 0
                      ? ` (${leadStages.filter((x) => x.isDone).length}/${leadStages.length})`
                      : ''}
                  </span>
                </button>
                {!emp?.deletedAt && (
                  <button
                    type="button"
                    onClick={() => openEditPayoutModal(lead)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-uploom-900 bg-white hover:bg-uploom-50 border border-uploom-200 rounded-xl transition-colors"
                  >
                    <Wallet className="w-4 h-4 text-uploom-600" />
                    <span>{lead.payoutAmount !== null ? 'Manage Payout' : 'Set Payout Amount'}</span>
                  </button>
                )}
              </div>
            )}

            {lead.status === 'rejected' && !emp?.deletedAt && (
              <button
                type="button"
                onClick={() => openApproveModal(lead)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-uploom-600" />
                <span>Approve Instead</span>
              </button>
            )}

            {lead.status !== 'approved' && (
              <button
                type="button"
                onClick={() => setDeleteLeadTarget(lead)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white hover:bg-rose-50 border border-gray-200 hover:border-rose-200 rounded-lg transition-colors"
                title="Delete stored lead"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const navGroups: PortalNavGroup[] = [
    {
      label: 'Workspace',
      items: [
        {
          id: 'overview',
          label: 'Overview',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
        {
          id: 'pending',
          label: 'Pending Approvals',
          icon: <Clock className="w-4 h-4" />,
          badge:
            pendingLeads.length > 0
              ? { value: pendingLeads.length, tone: 'amber' }
              : undefined,
        },
        {
          id: 'projects',
          label: 'Approved Projects',
          icon: <FolderKanban className="w-4 h-4" />,
          badge:
            approvedProjects.length > 0
              ? { value: approvedProjects.length, tone: 'teal' }
              : undefined,
        },
        {
          id: 'leads',
          label: 'All Leads & Payouts',
          icon: <Wallet className="w-4 h-4" />,
        },
      ],
    },
    {
      label: 'Team',
      items: [
        {
          id: 'employees',
          label: 'Sales Team',
          icon: <Users className="w-4 h-4" />,
          badge: { value: activeEmployees.length, tone: 'neutral' },
        },
        {
          id: 'managers',
          label: 'Managers',
          icon: <ShieldCheck className="w-4 h-4" />,
          badge: { value: activeManagers.length, tone: 'neutral' },
        },
        {
          id: 'developers',
          label: 'Developers',
          icon: <Code2 className="w-4 h-4" />,
          badge: { value: activeDevelopers.length, tone: 'neutral' },
        },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          id: 'interviews',
          label: 'Meeting Slots',
          icon: <CalendarClock className="w-4 h-4" />,
          badge:
            upcomingBookedCount > 0
              ? { value: upcomingBookedCount, tone: 'teal' }
              : undefined,
          secondaryBadge:
            unreadNotesCount > 0
              ? { value: unreadNotesCount, tone: 'indigo' }
              : undefined,
        },
        {
          id: 'archived',
          label: 'Archived',
          icon: <Archive className="w-4 h-4" />,
          badge:
            archivedEmployees.length > 0
              ? { value: archivedEmployees.length, tone: 'neutral' }
              : undefined,
        },
      ],
    },
  ];

  const pageMeta: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle: 'Quick summary of pending approvals, meetings, projects, and team totals.',
    },
    employees: {
      title: 'Sales Team',
      subtitle: 'Click any sales member to view their leads, approvals, rejections, and payouts.',
    },
    managers: {
      title: 'Managers',
      subtitle: 'Managers can open/close meeting slots and send updates or transcripts.',
    },
    developers: {
      title: 'Developers',
      subtitle: 'Developers manage timelines and mark stages done on assigned approved projects.',
    },
    projects: {
      title: 'Approved Projects',
      subtitle: 'Set up timeline stages, assign developers, and track progress across approved deals.',
    },
    pending: {
      title: 'Pending Approvals',
      subtitle: 'Review newly submitted leads and set payouts when approving.',
    },
    leads: {
      title: 'All Leads & Payouts',
      subtitle: 'Track statuses, client payment receipts, and employee payouts.',
    },
    interviews: {
      title: 'Meeting Slots',
      subtitle: 'Manage /timeslot availability, candidate bookings, and manager notes.',
    },
    archived: {
      title: `Archived (${RETENTION_DAYS}-Day Retention)`,
      subtitle: `Restore or permanently remove deactivated accounts within ${RETENTION_DAYS} days.`,
    },
  };

  const activeHeaderTitle = selectedEmployee
    ? selectedEmployee.fullName || selectedEmployee.email
    : pageMeta[activeTab].title;

  const activeHeaderSubtitle = selectedEmployee
    ? `${selectedEmployee.department} member details, submitted leads, and payout summary.`
    : pageMeta[activeTab].subtitle;

  const addActionDefaultDept: EmployeeDepartment =
    activeTab === 'managers'
      ? 'Management'
      : activeTab === 'developers'
      ? 'Development'
      : 'Sales';

  const addActionLabel =
    activeTab === 'managers'
      ? 'Add Manager'
      : activeTab === 'developers'
      ? 'Add Developer'
      : 'Add Account';

  return (
    <PortalShell
      roleLabel="Admin Console"
      roleBadgeClassName="bg-slate-950 text-white"
      avatarClassName="bg-slate-950 border-slate-800 text-uploom-400"
      userName={store.admin.fullName || 'Admin'}
      userEmail={store.admin.email}
      navGroups={navGroups}
      activeId={activeTab}
      onSelect={(id) => {
        const next = id as AdminTab;
        setSelectedEmployeeId(null);
        if (next === 'projects') setFocusedProjectId(null);
        if (next === 'leads') {
          setLeadFilter('all');
          setLeadSearch('');
        }
        setActiveTab(next);
      }}
      pageTitle={activeHeaderTitle}
      pageSubtitle={activeHeaderSubtitle}
      onBackToSite={onBackToSite}
      onLogout={onLogout}
      headerAction={
        <button
          type="button"
          onClick={() => openAddEmployeeModal(addActionDefaultDept)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-[0_4px_14px_-2px_rgba(0,209,178,0.4)] transition-all shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span className="hidden sm:inline">{addActionLabel}</span>
          <span className="sm:hidden">Add</span>
        </button>
      }
    >
      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-uploom-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

        {/* Selected Employee Detail View */}
        {selectedEmployee ? (() => {
          const empStats = computeEmployeeStats(selectedEmployeeAllLeads);
          const quotaPct = Math.min(
            100,
            Math.round((empStats.totalLeads / MAX_LEADS_PER_EMPLOYEE) * 100)
          );
          const lastLeadTs = selectedEmployeeAllLeads.reduce<string | null>(
            (latest, l) => (!latest || l.updatedAt > latest ? l.updatedAt : latest),
            null
          );
          const lastActivityTs =
            lastLeadTs && lastLeadTs > selectedEmployee.updatedAt
              ? lastLeadTs
              : selectedEmployee.updatedAt;

          return (
          <section className="space-y-5">
            <button
              type="button"
              onClick={() => {
                setSelectedEmployeeId(null);
                setLeadFilter('all');
                setLeadSearch('');
              }}
              className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-uploom-700 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to {selectedEmployee.deletedAt ? 'Archived Accounts' : 'Sales Team'}</span>
            </button>

            <div className="bg-white border border-gray-200/90 rounded-2xl p-5 sm:p-6 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-gray-100">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-uploom-50 border border-uploom-200 text-uploom-800 flex items-center justify-center font-bold text-lg shrink-0">
                    {(selectedEmployee.fullName || selectedEmployee.email).charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-bold text-gray-950 truncate">
                        {selectedEmployee.fullName || 'Name pending first login'}
                      </h2>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-uploom-50 text-uploom-800 border border-uploom-200">
                        {selectedEmployee.department}
                      </span>
                      {selectedEmployee.needsOnboarding && !selectedEmployee.deletedAt && (
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          Awaiting First Login Setup
                        </span>
                      )}
                      {selectedEmployee.deletedAt && (
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                          Archived · {getDaysRemaining(selectedEmployee.purgeAt)}d left
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 mt-1.5">
                      <a
                        href={sanitizeMailtoHref(selectedEmployee.email)}
                        className="inline-flex items-center gap-1.5 hover:text-uploom-700 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-gray-400" />
                        <span>{selectedEmployee.email}</span>
                      </a>
                      {selectedEmployee.phone ? (
                        <a
                          href={sanitizeTelHref(selectedEmployee.phone)}
                          className="inline-flex items-center gap-1.5 hover:text-uploom-700 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          <span>{selectedEmployee.phone}</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-gray-400">
                          <Phone className="w-3.5 h-3.5" />
                          <span>Not provided yet</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-400">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Joined {formatDate(selectedEmployee.createdAt)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Last activity {formatDateTime(lastActivityTs)}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {selectedEmployee.deletedAt ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRestoreEmployee(selectedEmployee)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-uploom-900 bg-uploom-50 hover:bg-uploom-100 border border-uploom-200 rounded-xl transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPurgeEmpTarget(selectedEmployee)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete Now</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRemoveEmpTarget(selectedEmployee)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 rounded-xl transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove Employee</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Storage Quota Bar */}
              <div className="pt-4 pb-4 border-b border-gray-100 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono uppercase tracking-wider font-semibold text-gray-600">
                    Stored Lead Quota
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono font-bold ${
                        empStats.totalLeads >= MAX_LEADS_PER_EMPLOYEE
                          ? 'text-rose-700'
                          : empStats.totalLeads >= Math.floor(MAX_LEADS_PER_EMPLOYEE * 0.8)
                          ? 'text-amber-700'
                          : 'text-gray-900'
                      }`}
                    >
                      {empStats.totalLeads} / {MAX_LEADS_PER_EMPLOYEE}
                    </span>
                    <span className="text-gray-400">
                      ({Math.max(0, MAX_LEADS_PER_EMPLOYEE - empStats.totalLeads)} slots left)
                    </span>
                  </div>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      empStats.totalLeads >= MAX_LEADS_PER_EMPLOYEE
                        ? 'bg-rose-500'
                        : empStats.totalLeads >= Math.floor(MAX_LEADS_PER_EMPLOYEE * 0.8)
                        ? 'bg-amber-500'
                        : 'bg-uploom-500'
                    }`}
                    style={{ width: `${quotaPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-500">
                  Enforced at database level: {empStats.draftLeads} drafts · {empStats.pendingLeads} pending · {empStats.approvedLeads} approved · {empStats.rejectedLeads} rejected.
                </p>
              </div>

              {/* Employee Dashboard Stats (clickable filters) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setEmployeeDetailTab('all');
                    setLeadFilter('all');
                  }}
                  className="text-left p-3.5 rounded-xl bg-[#FAFBFC] hover:bg-gray-100/80 border border-gray-100 transition-colors"
                >
                  <p className="font-mono text-[10px] uppercase text-gray-500 font-semibold">
                    Total Stored
                  </p>
                  <p className="text-xl font-bold font-mono text-gray-950 mt-1">
                    {empStats.totalLeads}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setEmployeeDetailTab('drafts')}
                  className="text-left p-3.5 rounded-xl bg-[#FAFBFC] hover:bg-gray-100/80 border border-gray-200/70 transition-colors"
                >
                  <p className="font-mono text-[10px] uppercase text-gray-600 font-semibold">
                    Drafts
                  </p>
                  <p className="text-xl font-bold font-mono text-gray-800 mt-1">
                    {empStats.draftLeads}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmployeeDetailTab('all');
                    setLeadFilter('pending');
                  }}
                  className="text-left p-3.5 rounded-xl bg-amber-50/60 hover:bg-amber-50 border border-amber-200/60 transition-colors"
                >
                  <p className="font-mono text-[10px] uppercase text-amber-800 font-semibold">
                    Pending
                  </p>
                  <p className="text-xl font-bold font-mono text-amber-800 mt-1">
                    {empStats.pendingLeads}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setEmployeeDetailTab('approved')}
                  className="text-left p-3.5 rounded-xl bg-uploom-50/60 hover:bg-uploom-50 border border-uploom-200/70 transition-colors"
                >
                  <p className="font-mono text-[10px] uppercase text-uploom-800 font-semibold">
                    Approved
                  </p>
                  <p className="text-xl font-bold font-mono text-uploom-800 mt-1">
                    {empStats.approvedLeads}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmployeeDetailTab('all');
                    setLeadFilter('rejected');
                  }}
                  className="text-left p-3.5 rounded-xl bg-rose-50/60 hover:bg-rose-50 border border-rose-200/60 transition-colors"
                >
                  <p className="font-mono text-[10px] uppercase text-rose-700 font-semibold">
                    Rejected
                  </p>
                  <p className="text-xl font-bold font-mono text-rose-700 mt-1">
                    {empStats.rejectedLeads}
                  </p>
                </button>
                <div className="p-3.5 rounded-xl bg-slate-950 text-white">
                  <p className="font-mono text-[10px] uppercase text-uploom-300 font-semibold">
                    Payable Total
                  </p>
                  <p className="text-xl font-bold font-mono mt-1">
                    {formatINR(empStats.totalPayable)}
                  </p>
                  <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                    Paid: {formatINR(empStats.paidAmount)}
                  </p>
                </div>
              </div>
            </div>

            {/* Sub-tabs for everything this sales person has stored & done */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: 'All Stored Leads', count: empStats.totalLeads },
                    { id: 'drafts', label: 'Drafts', count: empStats.draftLeads },
                    { id: 'approved', label: 'Approved Projects', count: empStats.approvedLeads },
                    { id: 'activity', label: 'Activity Log', count: selectedEmployeeActivity.length },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEmployeeDetailTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors ${
                      employeeDetailTab === tab.id
                        ? 'bg-slate-950 border-slate-950 text-white'
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                        employeeDetailTab === tab.id
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {empStats.draftLeads > 0 &&
                (employeeDetailTab === 'all' || employeeDetailTab === 'drafts') && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setClearDraftsTarget(selectedEmployee)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All Drafts ({empStats.draftLeads})</span>
                  </button>
                )}
            </div>

            {/* Sub-tab: All Stored Leads */}
            {employeeDetailTab === 'all' && (
              <div className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All', count: empStats.totalLeads },
                        { id: 'draft', label: 'Drafts', count: empStats.draftLeads },
                        { id: 'pending', label: 'Pending', count: empStats.pendingLeads },
                        { id: 'approved', label: 'Approved', count: empStats.approvedLeads },
                        { id: 'rejected', label: 'Rejected', count: empStats.rejectedLeads },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setLeadFilter(s.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                          leadFilter === s.id
                            ? 'bg-slate-950 text-white'
                            : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        {s.label} ({s.count})
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="relative">
                      <select
                        value={leadSort}
                        onChange={(e) =>
                          setLeadSort(
                            e.target.value as 'updated' | 'created' | 'oldest' | 'status'
                          )
                        }
                        aria-label="Sort leads"
                        className="w-full sm:w-auto appearance-none pl-3 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 cursor-pointer"
                      >
                        <option value="updated">Sort: Recently Updated</option>
                        <option value="created">Sort: Newest Created</option>
                        <option value="oldest">Sort: Oldest First</option>
                        <option value="status">Sort: Status</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={leadSearch}
                        onChange={(e) => setLeadSearch(e.target.value)}
                        placeholder="Search leads, notes, contact..."
                        className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {selectedEmployeeLeads.length === 0 ? (
                    <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-10 text-center">
                      <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700">
                        No stored leads match this filter.
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Every draft, pending, approved, and rejected lead saved by this person appears here.
                      </p>
                    </div>
                  ) : (
                    selectedEmployeeLeads.map((lead) => renderLeadCard(lead, false))
                  )}
                </div>
              </div>
            )}

            {/* Sub-tab: Drafts Only */}
            {employeeDetailTab === 'drafts' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 text-xs text-gray-600">
                  These are unsubmitted drafts stored by{' '}
                  <strong className="text-gray-900">
                    {selectedEmployee.fullName || selectedEmployee.email}
                  </strong>
                  . Drafts count toward their {MAX_LEADS_PER_EMPLOYEE}-lead storage limit and can be deleted anytime if they are clutter or spam.
                </div>
                {selectedEmployeeDrafts.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-10 text-center">
                    <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700">No drafts stored right now.</p>
                  </div>
                ) : (
                  selectedEmployeeDrafts.map((lead) => renderLeadCard(lead, false))
                )}
              </div>
            )}

            {/* Sub-tab: Approved Projects & Timelines */}
            {employeeDetailTab === 'approved' && (
              <div className="space-y-4">
                {selectedEmployeeApproved.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-10 text-center">
                    <FolderKanban className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-700">
                      No approved projects yet for this sales member.
                    </p>
                  </div>
                ) : (
                  selectedEmployeeApproved.map((project) => {
                    const projectStageList = stagesByLead.get(project.id) || [];
                    const assignedDevs = (assignmentsByLead.get(project.id) || [])
                      .map((a) => developerMap.get(a.developerId))
                      .filter(Boolean) as EmployeeRecord[];
                    const title = project.clientName || project.companyName || 'Untitled Project';
                    return (
                      <div
                        key={project.id}
                        className="bg-white border border-gray-200/90 rounded-2xl shadow-subtle overflow-hidden"
                      >
                        <div className="p-5 border-b border-gray-100 bg-[#FAFBFC]/60 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-base font-bold text-gray-950">{title}</h4>
                              <LeadStatusBadge status="approved" />
                              {project.companyName && project.clientName && (
                                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                  <Building2 className="w-3.5 h-3.5" />
                                  <span>{project.companyName}</span>
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
                              <span className="font-mono font-semibold text-uploom-800">
                                {project.payoutAmount !== null
                                  ? formatINR(project.payoutAmount)
                                  : 'Payout not set'}
                              </span>
                              <span className="text-gray-300">•</span>
                              <span>
                                {project.payoutPaid
                                  ? 'Paid to sales'
                                  : project.paymentReceived
                                  ? 'Client paid · Ready to pay'
                                  : 'Awaiting client payment'}
                              </span>
                              {assignedDevs.length > 0 && (
                                <>
                                  <span className="text-gray-300">•</span>
                                  <span>
                                    Devs: {assignedDevs.map((d) => d.fullName || d.email).join(', ')}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!selectedEmployee.deletedAt && (
                              <button
                                type="button"
                                onClick={() => openEditPayoutModal(project)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-uploom-900 bg-white hover:bg-uploom-50 border border-uploom-200 rounded-lg transition-colors"
                              >
                                <Wallet className="w-3.5 h-3.5 text-uploom-600" />
                                <span>Payout</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openProjectTimeline(project.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-lg transition-colors"
                            >
                              <ListChecks className="w-3.5 h-3.5" />
                              <span>Manage</span>
                            </button>
                          </div>
                        </div>
                        <div className="p-5">
                          <ProjectTimeline
                            leadId={project.id}
                            stages={projectStageList}
                            canEdit={false}
                            onStagesChange={() => {}}
                            compact={true}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Sub-tab: Chronological Activity Log */}
            {employeeDetailTab === 'activity' && (
              <div className="bg-white border border-gray-200/90 rounded-2xl shadow-subtle overflow-hidden">
                <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-uploom-600" />
                  <h3 className="text-sm font-bold text-gray-950">Chronological Activity Log</h3>
                </div>
                <div className="divide-y divide-gray-100">
                  {selectedEmployeeActivity.map((event) => {
                    const dotColor =
                      event.type === 'approved' || event.type === 'stage'
                        ? 'bg-uploom-500'
                        : event.type === 'rejected'
                        ? 'bg-rose-500'
                        : event.type === 'submitted'
                        ? 'bg-amber-500'
                        : event.type === 'draft'
                        ? 'bg-slate-400'
                        : 'bg-indigo-500';
                    return (
                      <div key={event.id} className="px-5 py-3.5 flex items-start gap-3.5">
                        <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <p className="text-sm font-semibold text-gray-950">{event.title}</p>
                            <span className="font-mono text-[11px] text-gray-400 shrink-0">
                              {formatDateTime(event.timestamp)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 mt-0.5 break-words">{event.detail}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
          );
        })() : (
          <>
            {/* Tab 0: Overview */}
            {activeTab === 'overview' && (
              <section className="space-y-6">
                {/* Action Banners */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={openPendingQueue}
                    className={`w-full text-left rounded-2xl p-5 border transition-all duration-200 flex items-center justify-between gap-4 group cursor-pointer ${
                      pendingLeads.length > 0
                        ? 'bg-gradient-to-r from-amber-50 via-white to-amber-50/40 border-amber-300/90 hover:border-amber-400 shadow-card'
                        : 'bg-white border-gray-200/90 hover:border-uploom-300 shadow-subtle'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          pendingLeads.length > 0
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        <Clock className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                          Pending Approvals
                        </span>
                        <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                          <span className="text-2xl font-bold font-mono text-gray-950">
                            {pendingLeads.length}
                          </span>
                          <span className="text-sm font-medium text-gray-700">
                            {pendingLeads.length === 1 ? 'lead waiting' : 'leads waiting'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-amber-700 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openMeetingSlots(unreadNotesCount > 0 ? 'notes' : 'schedule')}
                    className="w-full text-left rounded-2xl p-5 border bg-gradient-to-r from-uploom-50/60 via-white to-white border-uploom-200/90 hover:border-uploom-400 shadow-subtle hover:shadow-card transition-all duration-200 flex items-center justify-between gap-4 group cursor-pointer"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-uploom-100 text-uploom-700 flex items-center justify-center shrink-0">
                        <CalendarClock className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-uploom-800">
                            Meeting Slots
                          </span>
                          {unreadNotesCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white font-mono text-[10px] font-bold">
                              {unreadNotesCount} note{unreadNotesCount === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                          <span className="text-2xl font-bold font-mono text-gray-950">
                            {upcomingBookedCount}
                          </span>
                          <span className="text-sm font-medium text-gray-700">
                            booked · {upcomingOpenCount} open
                          </span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-uploom-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('employees')}
                    className="text-left bg-white border border-gray-200/90 hover:border-uploom-300 rounded-2xl p-4 sm:p-5 shadow-subtle transition-colors"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                      Team Accounts
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold font-mono text-gray-950 mt-1.5">
                      {activeEmployees.length + activeManagers.length + activeDevelopers.length}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {activeEmployees.length} Sales · {activeManagers.length} Mgr · {activeDevelopers.length} Dev
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('leads');
                      setLeadFilter('all');
                    }}
                    className="text-left bg-white border border-gray-200/90 hover:border-uploom-300 rounded-2xl p-4 sm:p-5 shadow-subtle transition-colors"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                      Total Leads
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold font-mono text-gray-950 mt-1.5">
                      {overallStats.totalLeads}
                    </p>
                    <p className="text-[11px] text-rose-600 mt-1">
                      {overallStats.rejectedLeads} rejected
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('projects')}
                    className="text-left bg-white border border-uploom-200 hover:border-uploom-400 rounded-2xl p-4 sm:p-5 shadow-subtle transition-colors"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-700 font-semibold">
                      Approved Projects
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold font-mono text-uploom-700 mt-1.5">
                      {approvedProjects.length}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {projectStages.filter((s) => s.isDone).length}/{projectStages.length} stages done
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('leads');
                      setLeadFilter('approved');
                    }}
                    className="text-left bg-slate-950 text-white rounded-2xl p-4 sm:p-5 shadow-card hover:bg-slate-900 transition-colors"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-300 font-semibold">
                      Total Payable
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold font-mono mt-1.5">
                      {formatINR(overallStats.totalPayable)}
                    </p>
                    <p className="text-[11px] font-mono text-gray-400 mt-1">
                      Paid: {formatINR(overallStats.paidAmount)}
                    </p>
                  </button>
                </div>

                {/* Recent Approved Projects Snapshot */}
                <div className="bg-white border border-gray-200/90 rounded-2xl shadow-subtle overflow-hidden">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-gray-950">Approved Projects Progress</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusedProjectId(null);
                        setActiveTab('projects');
                      }}
                      className="text-xs font-semibold text-uploom-700 hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {approvedProjects.length === 0 ? (
                    <div className="p-8 text-center text-sm text-gray-500">
                      No approved projects yet. Approve a lead to set up its timeline and assign a developer.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {approvedProjects.slice(0, 5).map((project) => {
                        const list = stagesByLead.get(project.id) || [];
                        const done = list.filter((s) => s.isDone).length;
                        const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                        const title =
                          project.clientName || project.companyName || 'Untitled Project';
                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => openProjectTimeline(project.id)}
                            className="w-full text-left px-5 py-3.5 hover:bg-[#FAFBFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                          >
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-gray-950 truncate">
                                  {title}
                                </span>
                                {project.companyName && project.clientName && (
                                  <span className="text-xs text-gray-500">
                                    {project.companyName}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 max-w-sm">
                                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-uploom-500 rounded-full transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="font-mono text-[11px] text-gray-500 shrink-0">
                                  {list.length > 0 ? `${done}/${list.length} done` : 'No stages'}
                                </span>
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-uploom-600 shrink-0 self-end sm:self-center" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Tab 1: Employees List */}
            {activeTab === 'employees' && (
              <section className="space-y-4">
                {/* Private Sales Handbook Manager */}
                <div className="bg-gradient-to-r from-uploom-50/70 via-white to-white border border-uploom-200/90 rounded-2xl p-4 sm:p-5 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-uploom-100 text-uploom-800 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-gray-950">{HANDBOOK_META.title}</h3>
                        <span
                          className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            handbookStatus?.exists
                              ? 'bg-uploom-100 border-uploom-200 text-uploom-900'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          {handbookStatus?.exists ? 'Live (Private)' : 'Not uploaded yet'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {handbookStatus?.exists
                          ? `Available to signed-in Sales employees in FAQ${
                              handbookStatus.sizeBytes
                                ? ` · ${(handbookStatus.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                                : ''
                            }${
                              handbookStatus.updatedAt
                                ? ` · Updated ${formatDate(handbookStatus.updatedAt)}`
                                : ''
                            }`
                          : 'Upload docs/UpLoom_Internal_Sales_Handbook.pdf (32 pages) so Sales can view & download it privately.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      ref={handbookInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={handleUploadHandbook}
                    />
                    {handbookStatus?.exists && (
                      <button
                        type="button"
                        disabled={handbookBusy}
                        onClick={() => void handlePreviewHandbook()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-uploom-900 bg-white hover:bg-uploom-50 border border-uploom-200 disabled:opacity-60 rounded-lg transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-uploom-600" />
                        <span>Preview</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={handbookBusy}
                      onClick={() => handbookInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-lg transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {handbookBusy
                          ? 'Uploading...'
                          : handbookStatus?.exists
                          ? 'Replace PDF'
                          : 'Upload PDF'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-950">Team Directory</h2>
                    <p className="text-xs sm:text-sm text-gray-500">
                      Click any employee to view their dashboard, leads submitted, approvals, rejections, and payout totals.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={employeeSearch}
                      onChange={(e) => setEmployeeSearch(e.target.value)}
                      placeholder="Search by name, email, or phone..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                    />
                  </div>
                </div>

                {filteredEmployees.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                    <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-gray-900">
                      {activeEmployees.length === 0
                        ? 'No employees added yet'
                        : 'No matching employees'}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                      {activeEmployees.length === 0
                        ? 'Create a Sales employee account with an email and password to share with your intern or team member.'
                        : 'Try clearing your search query.'}
                    </p>
                    {activeEmployees.length === 0 && (
                      <button
                        type="button"
                        onClick={() => openAddEmployeeModal('Sales')}
                        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Add First Employee</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {filteredEmployees.map((emp) => {
                      const empLeads = store.leads.filter((l) => l.employeeId === emp.id);
                      const stats = computeEmployeeStats(empLeads);
                      return (
                        <div
                          key={emp.id}
                          onClick={() => openEmployeeDetail(emp.id)}
                          className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-5 shadow-subtle hover:border-uploom-400 hover:shadow-card transition-all cursor-pointer group"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-uploom-50 border border-uploom-200 text-uploom-800 flex items-center justify-center font-bold text-base shrink-0">
                                {(emp.fullName || emp.email).charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-bold text-gray-950 truncate group-hover:text-uploom-700 transition-colors">
                                    {emp.fullName || 'Setup pending'}
                                  </h3>
                                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-uploom-50 text-uploom-800 border border-uploom-200">
                                    {emp.department}
                                  </span>
                                  <span
                                    className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                      stats.totalLeads >= MAX_LEADS_PER_EMPLOYEE
                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                        : stats.totalLeads >=
                                          Math.floor(MAX_LEADS_PER_EMPLOYEE * 0.8)
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : 'bg-gray-50 text-gray-600 border-gray-200'
                                    }`}
                                  >
                                    {stats.totalLeads}/{MAX_LEADS_PER_EMPLOYEE} stored
                                  </span>
                                  {emp.needsOnboarding && (
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      First login pending
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:text-sm text-gray-500 mt-0.5">
                                  <span className="truncate">{emp.email}</span>
                                  {emp.phone && (
                                    <>
                                      <span className="text-gray-300">•</span>
                                      <span>{emp.phone}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 sm:gap-6">
                              <div className="grid grid-cols-5 gap-2.5 sm:gap-4 text-center">
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-gray-400 font-semibold">
                                    Total
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-gray-950">
                                    {stats.totalLeads}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-gray-500 font-semibold">
                                    Drafts
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-gray-700">
                                    {stats.draftLeads}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-amber-600 font-semibold">
                                    Pending
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-amber-700">
                                    {stats.pendingLeads}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-uploom-700 font-semibold">
                                    Approved
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-uploom-700">
                                    {stats.approvedLeads}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-rose-600 font-semibold">
                                    Rejected
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-rose-600">
                                    {stats.rejectedLeads}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 pl-2 border-l border-gray-100">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setRemoveEmpTarget(emp);
                                  }}
                                  className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Remove employee (90-day retention)"
                                  aria-label={`Remove ${emp.fullName || emp.email}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-uploom-600 group-hover:translate-x-0.5 transition-all" />
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Tab 1b: Managers Directory */}
            {activeTab === 'managers' && (
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-950">Managers</h2>
                    <p className="text-xs sm:text-sm text-gray-500">
                      Managers can view and open interview/meeting slots (with creator attribution) and send notes directly to you.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={managerSearch}
                      onChange={(e) => setManagerSearch(e.target.value)}
                      placeholder="Search managers..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                    />
                  </div>
                </div>

                {filteredManagers.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                    <ShieldCheck className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-gray-900">
                      {activeManagers.length === 0
                        ? 'No managers added yet'
                        : 'No matching managers'}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                      {activeManagers.length === 0
                        ? 'Add a manager account so they can manage meeting slots and message you with interview updates.'
                        : 'Try clearing your search query.'}
                    </p>
                    {activeManagers.length === 0 && (
                      <button
                        type="button"
                        onClick={() => openAddEmployeeModal('Management')}
                        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Add First Manager</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {filteredManagers.map((mgr) => {
                      const openedSlots = interviewSlots.filter((s) => s.createdBy === mgr.id);
                      const openCount = openedSlots.filter((s) => s.status === 'available').length;
                      const bookedCount = openedSlots.filter((s) => s.status === 'booked').length;
                      return (
                        <div
                          key={mgr.id}
                          className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-5 shadow-subtle hover:border-indigo-300 transition-all"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 flex items-center justify-center font-bold text-base shrink-0">
                                {(mgr.fullName || mgr.email).charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-bold text-gray-950 truncate">
                                    {mgr.fullName || 'Setup pending'}
                                  </h3>
                                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                                    Manager
                                  </span>
                                  {mgr.needsOnboarding && (
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      First login pending
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:text-sm text-gray-500 mt-0.5">
                                  <span className="truncate">{mgr.email}</span>
                                  {mgr.phone && (
                                    <>
                                      <span className="text-gray-300">•</span>
                                      <span>{mgr.phone}</span>
                                    </>
                                  )}
                                  <span className="text-gray-300">•</span>
                                  <span>Joined {formatDate(mgr.createdAt)}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 sm:gap-6">
                              <div className="grid grid-cols-3 gap-4 text-center">
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-gray-400 font-semibold">
                                    Slots Opened
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-gray-950">
                                    {openedSlots.length}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-uploom-700 font-semibold">
                                    Open
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-uploom-700">
                                    {openCount}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-indigo-700 font-semibold">
                                    Booked
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-indigo-700">
                                    {bookedCount}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 pl-2 border-l border-gray-100">
                                <button
                                  type="button"
                                  onClick={() => openMeetingSlots('notes')}
                                  className="px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
                                >
                                  View Notes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRemoveEmpTarget(mgr)}
                                  className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Remove manager (90-day retention)"
                                  aria-label={`Remove ${mgr.fullName || mgr.email}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Tab 1c: Developers Directory */}
            {activeTab === 'developers' && (
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-950">Developers</h2>
                    <p className="text-xs sm:text-sm text-gray-500">
                      Assign developers to approved projects. They can set up project timeline stages and mark them done themselves (without seeing sales payout info).
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={developerSearch}
                      onChange={(e) => setDeveloperSearch(e.target.value)}
                      placeholder="Search developers..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                    />
                  </div>
                </div>

                {filteredDevelopers.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                    <Code2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-gray-900">
                      {activeDevelopers.length === 0
                        ? 'No developers added yet'
                        : 'No matching developers'}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                      {activeDevelopers.length === 0
                        ? 'Create a Developer account so you can assign them to approved projects to create and update timelines.'
                        : 'Try clearing your search query.'}
                    </p>
                    {activeDevelopers.length === 0 && (
                      <button
                        type="button"
                        onClick={() => openAddEmployeeModal('Development')}
                        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Add First Developer</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {filteredDevelopers.map((dev) => {
                      const assignedLeadIds = projectAssignments
                        .filter((a) => a.developerId === dev.id)
                        .map((a) => a.leadId);
                      const devStages = projectStages.filter((s) =>
                        assignedLeadIds.includes(s.leadId)
                      );
                      const doneStages = devStages.filter((s) => s.isDone).length;
                      return (
                        <div
                          key={dev.id}
                          className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-5 shadow-subtle hover:border-sky-300 transition-all"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 flex items-center justify-center font-bold text-base shrink-0">
                                {(dev.fullName || dev.email).charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-bold text-gray-950 truncate">
                                    {dev.fullName || 'Setup pending'}
                                  </h3>
                                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                                    Developer
                                  </span>
                                  {dev.needsOnboarding && (
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      First login pending
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:text-sm text-gray-500 mt-0.5">
                                  <span className="truncate">{dev.email}</span>
                                  {dev.phone && (
                                    <>
                                      <span className="text-gray-300">•</span>
                                      <span>{dev.phone}</span>
                                    </>
                                  )}
                                  <span className="text-gray-300">•</span>
                                  <span>Joined {formatDate(dev.createdAt)}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 sm:gap-6">
                              <div className="grid grid-cols-3 gap-4 text-center">
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-gray-400 font-semibold">
                                    Projects
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-gray-950">
                                    {assignedLeadIds.length}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-uploom-700 font-semibold">
                                    Done
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-uploom-700">
                                    {doneStages}
                                  </p>
                                </div>
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-sky-700 font-semibold">
                                    Stages
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-sky-700">
                                    {devStages.length}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 pl-2 border-l border-gray-100">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTab('projects');
                                    setFocusedProjectId(null);
                                  }}
                                  className="px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors"
                                >
                                  Assign Projects
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRemoveEmpTarget(dev)}
                                  className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Remove developer (90-day retention)"
                                  aria-label={`Remove ${dev.fullName || dev.email}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Tab 1d: Approved Projects & Timelines */}
            {activeTab === 'projects' && (
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-950">
                      Approved Projects & Timelines
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500">
                      Set up project stages, assign developers, and mark stages done as work progresses. The sales member who brought each project sees its timeline automatically (read-only).
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      placeholder="Search project, company, or sales..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                    />
                  </div>
                </div>

                {approvedProjects.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                    <FolderKanban className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-gray-900">
                      {store.leads.some((l) => l.status === 'approved')
                        ? 'No matching approved projects'
                        : 'No approved projects yet'}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                      Approve a submitted lead in Pending Approvals to set up its timeline stages and assign a developer.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {approvedProjects.map((project) => {
                      const salesEmp = employeeMap.get(project.employeeId);
                      const projectStageList = stagesByLead.get(project.id) || [];
                      const assignedList = assignmentsByLead.get(project.id) || [];
                      const assignedIds = new Set(assignedList.map((a) => a.developerId));
                      const unassignedDevs = activeDevelopers.filter(
                        (d) => !assignedIds.has(d.id)
                      );
                      const isExpanded =
                        focusedProjectId === project.id ||
                        (focusedProjectId === null && approvedProjects.length <= 5);
                      const title = project.clientName || project.companyName || 'Untitled Project';

                      return (
                        <div
                          key={project.id}
                          className={`bg-white border rounded-2xl shadow-subtle overflow-hidden transition-colors ${
                            focusedProjectId === project.id
                              ? 'border-uploom-400 shadow-card'
                              : 'border-gray-200/90'
                          }`}
                        >
                          {/* Project Header */}
                          <div className="p-5 space-y-3 border-b border-gray-100 bg-[#FAFBFC]/60">
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                              <div className="space-y-1.5 min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base sm:text-lg font-bold text-gray-950 truncate">
                                    {title}
                                  </h3>
                                  <LeadStatusBadge status="approved" />
                                  {project.companyName && project.clientName && (
                                    <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                      <Building2 className="w-3.5 h-3.5" />
                                      <span>{project.companyName}</span>
                                    </span>
                                  )}
                                  {salesEmp?.deletedAt && (
                                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      Sales Left · Payout Protected
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
                                  {salesEmp && (
                                    <span>
                                      Sales:{' '}
                                      <button
                                        type="button"
                                        onClick={() => openEmployeeDetail(salesEmp.id, 'approved')}
                                        className="font-semibold text-uploom-700 hover:underline"
                                      >
                                        {salesEmp.fullName || salesEmp.email}
                                      </button>
                                    </span>
                                  )}
                                  {project.reviewedAt && (
                                    <>
                                      <span className="text-gray-300">•</span>
                                      <span>Approved {formatDate(project.reviewedAt)}</span>
                                    </>
                                  )}
                                  <span className="text-gray-300">•</span>
                                  <span className="font-mono font-semibold text-uploom-800">
                                    {project.payoutPaid
                                      ? 'Sales Paid'
                                      : project.paymentReceived
                                      ? 'Client Paid · Ready to Transfer'
                                      : 'Awaiting Client Payment'}
                                    {project.payoutAmount !== null
                                      ? ` (${formatINR(project.payoutAmount)})`
                                      : ''}
                                  </span>
                                </div>

                                {project.requirements && (
                                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed whitespace-pre-line pt-1">
                                    {project.requirements}
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {!salesEmp?.deletedAt && (
                                  <button
                                    type="button"
                                    onClick={() => openEditPayoutModal(project)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-uploom-900 bg-white hover:bg-uploom-50 border border-uploom-200 rounded-lg transition-colors"
                                  >
                                    <Wallet className="w-3.5 h-3.5 text-uploom-600" />
                                    <span>Payout</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFocusedProjectId((cur) =>
                                      cur === project.id ? '__none__' : project.id
                                    )
                                  }
                                  className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
                                >
                                  {isExpanded ? 'Collapse' : 'Open Timeline'}
                                </button>
                              </div>
                            </div>

                            {/* Assigned Developers Row */}
                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                                <Code2 className="w-3.5 h-3.5 text-sky-600" />
                                Assigned Developers:
                              </span>

                              {assignedList.map((assignment) => {
                                const dev = developerMap.get(assignment.developerId);
                                if (!dev) return null;
                                return (
                                  <span
                                    key={assignment.id}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900"
                                  >
                                    <UserCheck className="w-3.5 h-3.5 text-sky-600" />
                                    <span>{dev.fullName || dev.email}</span>
                                    <button
                                      type="button"
                                      disabled={actionBusy}
                                      onClick={() => handleUnassignDeveloper(project.id, dev.id)}
                                      className="p-0.5 text-sky-500 hover:text-rose-600 rounded-full transition-colors"
                                      title="Unassign developer"
                                      aria-label={`Unassign ${dev.fullName || dev.email}`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </span>
                                );
                              })}

                              {assignedList.length === 0 && (
                                <span className="text-xs italic text-gray-400">None yet</span>
                              )}

                              {assignPickerProjectId === project.id ? (
                                <div className="inline-flex flex-wrap items-center gap-1.5">
                                  {unassignedDevs.length === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAssignPickerProjectId(null);
                                        openAddEmployeeModal('Development');
                                      }}
                                      className="text-xs font-semibold text-uploom-700 hover:underline"
                                    >
                                      + Create Developer Account
                                    </button>
                                  ) : (
                                    unassignedDevs.map((dev) => (
                                      <button
                                        key={dev.id}
                                        type="button"
                                        disabled={actionBusy}
                                        onClick={() => handleAssignDeveloper(project.id, dev.id)}
                                        className="px-2.5 py-1 text-xs font-semibold rounded-full bg-white hover:bg-sky-50 text-sky-800 border border-sky-300 transition-colors"
                                      >
                                        + {dev.fullName || dev.email}
                                      </button>
                                    ))
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setAssignPickerProjectId(null)}
                                    className="px-2 py-1 text-xs text-gray-500 hover:text-gray-800"
                                  >
                                    Done
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setAssignPickerProjectId(project.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-sky-50 border border-dashed border-sky-300 text-xs font-semibold text-sky-800 transition-colors"
                                >
                                  <UserPlus className="w-3 h-3" />
                                  <span>Assign Developer</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Timeline Body */}
                          {isExpanded && (
                            <div className="p-5">
                              <ProjectTimeline
                                leadId={project.id}
                                stages={projectStageList}
                                canEdit={true}
                                onStagesChange={handleStagesChange}
                                onShowToast={showToast}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Tab 2: Pending Approvals Queue */}
            {activeTab === 'pending' && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-950">Pending Lead Approvals</h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Review leads submitted by your Sales team. After approving a lead, set the payout amount payable once the client makes their payment.
                  </p>
                </div>

                {pendingLeads.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                    <CheckCircle2 className="w-10 h-10 text-uploom-400 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-gray-900">All caught up!</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      There are no leads waiting for your approval right now.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingLeads.map((lead) => renderLeadCard(lead, true))}
                  </div>
                )}
              </section>
            )}

            {/* Tab 3: All Leads & Payouts */}
            {activeTab === 'leads' && (
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-950">All Leads & Payouts</h2>
                    <p className="text-xs sm:text-sm text-gray-500">
                      Track payout amounts, client payment status, and paid settlements across all active employees.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={leadSearch}
                      onChange={(e) => setLeadSearch(e.target.value)}
                      placeholder="Search lead, company, or employee..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'approved', 'pending', 'rejected', 'draft'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setLeadFilter(status)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-full capitalize transition-colors ${
                        leadFilter === status
                          ? 'bg-slate-950 text-white'
                          : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {allLeadsFiltered.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                    <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-700">No leads found.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {allLeadsFiltered.map((lead) => renderLeadCard(lead, true))}
                  </div>
                )}
              </section>
            )}

            {/* Tab 4: Meeting Slots & Manager Notes */}
            {activeTab === 'interviews' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInterviewSubView('schedule')}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors ${
                      interviewSubView === 'schedule'
                        ? 'bg-uploom-50 border-uploom-400 text-uploom-950'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <CalendarClock className="w-4 h-4" />
                    <span>Schedule & Bookings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInterviewSubView('notes')}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors ${
                      interviewSubView === 'notes'
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-950'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Updates & Transcripts</span>
                    {unreadNotesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-600 text-white">
                        {unreadNotesCount}
                      </span>
                    )}
                  </button>
                </div>

                {interviewSubView === 'schedule' ? (
                  <InterviewSlotsPanel
                    currentUserId={store.admin.id}
                    currentRole="admin"
                    onShowToast={showToast}
                    onUpcomingBookedCountChange={setUpcomingBookedCount}
                    onUpcomingOpenCountChange={setUpcomingOpenCount}
                    onSlotsLoaded={setInterviewSlots}
                  />
                ) : (
                  <InterviewNotesPanel
                    mode="admin"
                    slots={interviewSlots}
                    onUnreadCountChange={setUnreadNotesCount}
                    onShowToast={showToast}
                  />
                )}
              </div>
            )}

            {/* Tab 5: Archived Employees (90-Day Retention) */}
            {activeTab === 'archived' && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-950">
                    Archived Accounts ({RETENTION_DAYS}-Day Retention)
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Removed employees, managers, and developers lose portal login immediately. Their profile and data stay here for {RETENTION_DAYS} days before being permanently purged.
                  </p>
                </div>

                {archivedEmployees.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                    <Archive className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-700">No archived accounts.</p>
                    <p className="text-xs text-gray-500 mt-1">
                      When you remove an employee or manager, their records remain recoverable here for {RETENTION_DAYS} days.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {archivedEmployees.map((emp) => {
                      const daysLeft = getDaysRemaining(emp.purgeAt);
                      const isManager = emp.role === 'manager';
                      const isDeveloper = emp.role === 'developer';
                      const stats = computeEmployeeStats(
                        store.leads.filter((l) => l.employeeId === emp.id)
                      );
                      return (
                        <div
                          key={emp.id}
                          className="bg-white border border-gray-200 rounded-2xl p-5 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold text-gray-950 truncate">
                                {emp.fullName || emp.email}
                              </h3>
                              <span
                                className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                  isManager
                                    ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                    : isDeveloper
                                    ? 'bg-sky-50 text-sky-800 border-sky-200'
                                    : 'bg-uploom-50 text-uploom-800 border-uploom-200'
                                }`}
                              >
                                {isManager ? 'Manager' : isDeveloper ? 'Developer' : emp.department}
                              </span>
                              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                                {daysLeft} {daysLeft === 1 ? 'day' : 'days'} until permanent deletion
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-gray-500">
                              {emp.email} {emp.phone ? `· ${emp.phone}` : ''} · Removed {formatDate(emp.deletedAt)}
                            </p>
                            {!isManager && !isDeveloper && (
                              <p className="text-xs font-mono text-gray-500">
                                Leads preserved: {stats.totalLeads} total ({stats.approvedLeads} approved,{' '}
                                {stats.rejectedLeads} rejected)
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {!isManager && !isDeveloper && (
                              <button
                                type="button"
                                onClick={() => openEmployeeDetail(emp.id)}
                                className="px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
                              >
                                View Data
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRestoreEmployee(emp)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-uploom-900 bg-uploom-50 border border-uploom-200 hover:bg-uploom-100 rounded-xl transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Restore</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPurgeEmpTarget(emp)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Purge Now</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}

      {/* Add Account Modal (department automatically determines account type) */}
      <PortalModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={
          createdCredentials
            ? `${createdCredentials.department} Account Ready`
            : 'Add Team Member'
        }
        subtitle={
          createdCredentials
            ? 'Share these login details so they can complete first-time setup.'
            : 'Choose a department — the matching account type and portal permissions are assigned automatically.'
        }
      >
        {createdCredentials ? (() => {
          const deptCfg = getDepartmentConfig(createdCredentials.department);
          return (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-uploom-50 border border-uploom-200 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase text-uploom-800">Department</span>
                  <span className="font-semibold text-uploom-950">
                    {deptCfg.label}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase text-uploom-800">Auto-Assigned</span>
                  <span className="font-semibold text-uploom-950">
                    {deptCfg.accountLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase text-uploom-800">Email</span>
                  <span className="font-mono font-semibold text-gray-950 break-all">
                    {createdCredentials.email}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase text-uploom-800">Password</span>
                  <span className="font-mono font-semibold text-gray-950">
                    {createdCredentials.password}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase text-uploom-800">Portal URL</span>
                  <span className="font-mono text-xs text-gray-700 break-all">
                    {`${window.location.origin}/employee`}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <CopyButton
                  label="Copy Credentials"
                  text={`UpLoom ${deptCfg.label} Portal Login (${deptCfg.accountLabel})\nURL: ${window.location.origin}/employee\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}\n\nNote: On your first login, you'll be asked to confirm your name, email, and phone number (and optionally reset your password).`}
                />
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-5 py-2 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          );
        })() : (() => {
          const selectedDeptCfg = getDepartmentConfig(newEmpDept);
          return (
            <form onSubmit={handleCreateEmployee} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="add-emp-department"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Account Type / Department <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    id="add-emp-department"
                    value={newEmpDept}
                    onChange={(e) => setNewEmpDept(e.target.value as EmployeeDepartment)}
                    className="w-full appearance-none pl-3.5 pr-10 py-2.5 text-sm font-semibold text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 cursor-pointer transition-all"
                  >
                    {DEPARTMENT_OPTIONS.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.label} — {dept.accountLabel} ({dept.summary})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border text-xs leading-relaxed ${
                  selectedDeptCfg.id === 'Management'
                    ? 'bg-indigo-50/70 border-indigo-200/80 text-indigo-900'
                    : selectedDeptCfg.id === 'Development'
                    ? 'bg-sky-50/70 border-sky-200/80 text-sky-900'
                    : 'bg-uploom-50/70 border-uploom-200/80 text-uploom-900'
                }`}
              >
                <span className="font-mono font-semibold uppercase tracking-wider">
                  {selectedDeptCfg.accountLabel}:
                </span>{' '}
                {selectedDeptCfg.description}
              </div>

            <div>
              <label
                htmlFor="add-emp-email"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Login Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="add-emp-email"
                type="email"
                required
                value={newEmpEmail}
                onChange={(e) => {
                  setNewEmpEmail(e.target.value);
                  if (newEmpError) setNewEmpError(null);
                }}
                placeholder="intern@uploom.co.in"
                className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="add-emp-password"
                  className="text-xs font-mono uppercase tracking-wider font-semibold text-gray-600"
                >
                  Initial Password <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setNewEmpPassword(generateTempPassword(12))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-uploom-700 hover:text-uploom-800"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Generate</span>
                </button>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="add-emp-password"
                  type={newEmpShowPw ? 'text' : 'password'}
                  required
                  value={newEmpPassword}
                  onChange={(e) => {
                    setNewEmpPassword(e.target.value);
                    if (newEmpError) setNewEmpError(null);
                  }}
                  placeholder="Min 8 characters"
                  className="w-full pl-10 pr-10 py-2.5 text-sm font-mono text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                />
                <button
                  type="button"
                  onClick={() => setNewEmpShowPw((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1"
                  aria-label="Toggle password visibility"
                >
                  {newEmpShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {newEmpError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800 font-medium">
                {newEmpError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingEmp}
                className="px-5 py-2 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-full shadow-sm transition-colors"
              >
                {creatingEmp ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
          );
        })()}
      </PortalModal>

      {/* Approve / Manage Payout Modal */}
      <PortalModal
        open={Boolean(payoutModalLead)}
        onClose={() => setPayoutModalLead(null)}
        title={payoutModalMode === 'approve' ? 'Approve Lead & Set Payout' : 'Manage Lead Payout'}
        subtitle={
          payoutModalLead
            ? `${payoutModalLead.clientName || payoutModalLead.companyName || 'Lead'} · Submitted by ${
                employeeMap.get(payoutModalLead.employeeId)?.fullName ||
                employeeMap.get(payoutModalLead.employeeId)?.email ||
                'Employee'
              }`
            : undefined
        }
      >
        <form onSubmit={handleSavePayout} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-uploom-50/60 border border-uploom-200/70 text-xs sm:text-sm text-uploom-900">
            This amount is shown to the employee as their payout for this lead <strong>after the client makes their payment</strong>.
          </div>

          <div>
            <label
              htmlFor="payout-amount"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Payout Amount (INR ₹)
            </label>
            <div className="relative">
              <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="payout-amount"
                type="number"
                min="0"
                step="1"
                value={payoutInput}
                onChange={(e) => {
                  setPayoutInput(e.target.value);
                  if (payoutError) setPayoutError(null);
                }}
                placeholder="e.g. 5000 (optional now, can set later)"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="payout-note"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Payout Note (Optional)
            </label>
            <textarea
              id="payout-note"
              rows={2}
              value={payoutNoteInput}
              onChange={(e) => setPayoutNoteInput(e.target.value)}
              placeholder="e.g. 10% commission released once advance payment clears"
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 resize-none"
            />
          </div>

          {payoutModalMode === 'edit' && (
            <div className="space-y-2.5 pt-2 border-t border-gray-100">
              <label className="flex items-center gap-2.5 cursor-pointer text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={payoutPaymentReceived}
                  onChange={(e) => setPayoutPaymentReceived(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-uploom-600 focus:ring-uploom-500"
                />
                <span>Client payment received</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={payoutPaid}
                  onChange={(e) => setPayoutPaid(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-uploom-600 focus:ring-uploom-500"
                />
                <span>Payout already sent to employee</span>
              </label>
            </div>
          )}

          {payoutError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800 font-medium">
              {payoutError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPayoutModalLead(null)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
            >
              {payoutModalMode === 'approve' ? 'Confirm Approval' : 'Save Payout'}
            </button>
          </div>
        </form>
      </PortalModal>

      {/* Reject Lead Modal */}
      <PortalModal
        open={Boolean(rejectModalLead)}
        onClose={() => setRejectModalLead(null)}
        title="Reject Lead"
        subtitle={
          rejectModalLead
            ? `Rejecting "${rejectModalLead.clientName || rejectModalLead.companyName || 'Untitled Lead'}"`
            : undefined
        }
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <div>
            <label
              htmlFor="reject-reason"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Reason / Feedback (Optional)
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Duplicate lead, unreachable contact, or out of service scope"
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRejectModalLead(null)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-colors"
            >
              Mark as Rejected
            </button>
          </div>
        </form>
      </PortalModal>

      {/* Soft Delete Employee/Manager/Developer Confirm */}
      <ConfirmDialog
        open={Boolean(removeEmpTarget)}
        title={
          removeEmpTarget?.role === 'manager'
            ? 'Remove Manager'
            : removeEmpTarget?.role === 'developer'
            ? 'Remove Developer'
            : 'Remove Employee'
        }
        tone="warning"
        busy={actionBusy}
        description={
          removeEmpTarget
            ? `Remove ${removeEmpTarget.fullName || removeEmpTarget.email} from active ${
                removeEmpTarget.role === 'manager'
                  ? 'managers'
                  : removeEmpTarget.role === 'developer'
                  ? 'developers'
                  : 'employees'
              }? They will be signed out immediately, and their data will remain stored for ${RETENTION_DAYS} days before being permanently deleted. You can restore them anytime during those ${RETENTION_DAYS} days.`
            : ''
        }
        confirmLabel={`Archive for ${RETENTION_DAYS} Days`}
        onConfirm={handleRemoveEmployee}
        onCancel={() => setRemoveEmpTarget(null)}
      />

      {/* Delete Single Lead Confirm (non-approved) */}
      <ConfirmDialog
        open={Boolean(deleteLeadTarget)}
        title="Delete Stored Lead"
        tone="danger"
        busy={actionBusy}
        description={
          deleteLeadTarget
            ? `Permanently delete "${
                deleteLeadTarget.clientName || deleteLeadTarget.companyName || 'Untitled Lead'
              }" (${deleteLeadTarget.status})? This frees up 1 storage slot for the salesperson and cannot be undone.`
            : ''
        }
        confirmLabel="Delete Lead"
        onConfirm={handleDeleteLead}
        onCancel={() => setDeleteLeadTarget(null)}
      />

      {/* Clear All Drafts for Employee Confirm */}
      <ConfirmDialog
        open={Boolean(clearDraftsTarget)}
        title="Clear All Drafts"
        tone="danger"
        busy={actionBusy}
        description={
          clearDraftsTarget
            ? `Delete every unsubmitted draft saved by ${
                clearDraftsTarget.fullName || clearDraftsTarget.email
              }? Pending, approved, and rejected leads will not be affected. This cannot be undone.`
            : ''
        }
        confirmLabel="Clear Drafts"
        onConfirm={handleClearEmployeeDrafts}
        onCancel={() => setClearDraftsTarget(null)}
      />

      {/* Permanent Purge Confirm */}
      <ConfirmDialog
        open={Boolean(purgeEmpTarget)}
        title={
          purgeEmpTarget?.role === 'manager'
            ? 'Permanently Delete Manager'
            : purgeEmpTarget?.role === 'developer'
            ? 'Permanently Delete Developer'
            : 'Permanently Delete Employee & Leads'
        }
        tone="danger"
        busy={actionBusy}
        description={
          purgeEmpTarget
            ? `This will immediately and permanently delete ${purgeEmpTarget.fullName || purgeEmpTarget.email}${
                purgeEmpTarget.role === 'manager'
                  ? ' (slots they opened will keep their name for attribution).'
                  : purgeEmpTarget.role === 'developer'
                  ? ' (completed stages will keep their name for attribution).'
                  : ' along with all of their submitted leads.'
              } This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Forever"
        onConfirm={handlePurgeEmployee}
        onCancel={() => setPurgeEmpTarget(null)}
      />
    </PortalShell>
  );
};
