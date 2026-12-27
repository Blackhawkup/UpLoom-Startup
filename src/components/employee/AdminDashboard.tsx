import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Archive,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  IndianRupee,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Users,
  XCircle,
  Wallet,
  Calendar,
  CalendarClock,
  ChevronRight,
  FileText,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import {
  EmployeeDepartment,
  EmployeeRecord,
  EmployeeStoreData,
  LeadRecord,
  LeadStatus,
  RETENTION_DAYS,
} from '../../types/employee';
import { computeEmployeeStats } from '../../services/employeeStore';
import {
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
import { UpLoomLogo } from '../UpLoomLogo';
import { ConfirmDialog, CopyButton, LeadStatusBadge, PortalModal } from './StatusBadge';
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

type AdminTab = 'employees' | 'managers' | 'pending' | 'leads' | 'interviews' | 'archived';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  store,
  onStoreChange,
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'meetings' || tab === 'timeslot' || tab === 'interviews') return 'interviews';
    return 'employees';
  });
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState<'all' | LeadStatus>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Add Account modal state (employee or manager)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newEmpRole, setNewEmpRole] = useState<'employee' | 'manager'>('employee');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpPassword, setNewEmpPassword] = useState('');
  const [newEmpShowPw, setNewEmpShowPw] = useState(true);
  const [newEmpDept, setNewEmpDept] = useState<EmployeeDepartment>('Sales');
  const [newEmpError, setNewEmpError] = useState<string | null>(null);
  const [creatingEmp, setCreatingEmp] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    email: string;
    password: string;
    role: 'employee' | 'manager';
    department: string;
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
  const [actionBusy, setActionBusy] = useState(false);
  const [managerSearch, setManagerSearch] = useState('');
  const [upcomingBookedCount, setUpcomingBookedCount] = useState<number>(0);
  const [upcomingOpenCount, setUpcomingOpenCount] = useState<number>(0);
  const [interviewSlots, setInterviewSlots] = useState<InterviewSlot[]>([]);
  const [interviewSubView, setInterviewSubView] = useState<'schedule' | 'notes'>('schedule');
  const [unreadNotesCount, setUnreadNotesCount] = useState<number>(0);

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
    return () => {
      active = false;
    };
  }, [activeTab]);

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

  const archivedEmployees = useMemo(
    () =>
      [...store.employees, ...store.managers]
        .filter((e) => Boolean(e.deletedAt))
        .sort((a, b) => (a.purgeAt || '').localeCompare(b.purgeAt || '')),
    [store.employees, store.managers]
  );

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

  const selectedEmployeeLeads = useMemo(() => {
    if (!selectedEmployee) return [];
    const base = store.leads.filter((l) => l.employeeId === selectedEmployee.id);
    const byStatus = leadFilter === 'all' ? base : base.filter((l) => l.status === leadFilter);
    const q = leadSearch.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter(
      (l) =>
        l.clientName.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.requirements.toLowerCase().includes(q)
    );
  }, [selectedEmployee, store.leads, leadFilter, leadSearch]);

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

  const openAddEmployeeModal = (defaultRole: 'employee' | 'manager' = 'employee') => {
    setNewEmpRole(defaultRole);
    setNewEmpEmail('');
    setNewEmpPassword(generateTempPassword(12));
    setNewEmpShowPw(true);
    setNewEmpDept('Sales');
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
        role: newEmpRole,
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
        role: res.employee.role,
        department: res.employee.department,
      });
      showToast(
        `${res.employee.role === 'manager' ? 'Manager' : 'Employee'} account created for ${res.employee.email}`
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

  const openPendingQueue = () => {
    setSelectedEmployeeId(null);
    setActiveTab('pending');
  };

  const openMeetingSlots = (subView: 'schedule' | 'notes' = 'schedule') => {
    setSelectedEmployeeId(null);
    setInterviewSubView(subView);
    setActiveTab('interviews');
  };

  const renderLeadCard = (lead: LeadRecord, showEmployee: boolean) => {
    const emp = employeeMap.get(lead.employeeId);
    const title = lead.clientName || lead.companyName || 'Untitled Lead';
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
            </div>

            {showEmployee && emp && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                <span className="font-mono uppercase text-[10px] tracking-wider text-gray-400">
                  Submitted by:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEmployeeId(emp.id);
                    setLeadFilter('all');
                    setLeadSearch('');
                  }}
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

            {lead.requirements && (
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line bg-[#FAFBFC] border border-gray-100 rounded-xl p-3">
                {lead.requirements}
              </p>
            )}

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
          </div>

          {/* Right Actions */}
          <div className="flex flex-row lg:flex-col items-center lg:items-end gap-2 shrink-0">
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

            {lead.status === 'approved' && !emp?.deletedAt && (
              <button
                type="button"
                onClick={() => openEditPayoutModal(lead)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-uploom-900 bg-white hover:bg-uploom-50 border border-uploom-200 rounded-xl transition-colors"
              >
                <Wallet className="w-4 h-4 text-uploom-600" />
                <span>{lead.payoutAmount !== null ? 'Manage Payout' : 'Set Payout Amount'}</span>
              </button>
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

            {!showEmployee && (
              <span className="text-[11px] font-mono text-gray-400">
                {lead.submittedAt ? formatDate(lead.submittedAt) : `Draft · ${formatDate(lead.createdAt)}`}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] text-[#0B0F17] flex flex-col">
      {/* Portal Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setSelectedEmployeeId(null);
                setActiveTab('employees');
              }}
              className="focus:outline-none shrink-0"
              aria-label="Admin Dashboard Home"
            >
              <UpLoomLogo size="sm" />
            </button>
            <span className="hidden sm:inline-block h-5 w-px bg-gray-200" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950 text-white font-mono text-[10px] font-semibold uppercase tracking-wider shrink-0">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openMeetingSlots(unreadNotesCount > 0 ? 'notes' : 'schedule')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
                activeTab === 'interviews' && !selectedEmployeeId
                  ? 'bg-slate-950 text-white'
                  : 'text-uploom-900 bg-uploom-50 border border-uploom-200 hover:bg-uploom-100'
              }`}
            >
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Meeting Slots</span>
              <span className="sm:hidden">Slots</span>
              {upcomingBookedCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                    activeTab === 'interviews' && !selectedEmployeeId
                      ? 'bg-uploom-400 text-slate-950'
                      : 'bg-slate-950 text-white'
                  }`}
                >
                  {upcomingBookedCount}
                </span>
              )}
              {unreadNotesCount > 0 && (
                <span
                  className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-indigo-600 text-white"
                  title={`${unreadNotesCount} unread message(s) from managers`}
                >
                  {unreadNotesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-950 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Website</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Toast notification */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <CheckCircle2 className="w-4 h-4 text-uploom-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Top Quick-Access Action Banners (Always Visible Above the Fold) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={openPendingQueue}
            className={`w-full text-left rounded-2xl p-5 border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer ${
              pendingLeads.length > 0
                ? 'bg-gradient-to-r from-amber-50 via-white to-amber-50/40 border-amber-300/90 hover:border-amber-400 shadow-card hover:shadow-card-hover'
                : 'bg-white border-gray-200/90 hover:border-uploom-300 shadow-subtle'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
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
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Pending Approval Queue
                  </span>
                  {pendingLeads.length > 0 && (
                    <span className="inline-flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                  )}
                </div>
                <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-bold tracking-tight text-gray-950 font-mono">
                    {pendingLeads.length}
                  </span>
                  <span className="text-sm font-medium text-gray-700">
                    {pendingLeads.length === 1
                      ? 'lead waiting for review'
                      : 'leads waiting for review'}
                  </span>
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-950 text-white text-xs font-semibold group-hover:bg-uploom-600 transition-colors self-start sm:self-center shrink-0">
              <span>{pendingLeads.length > 0 ? 'Review Leads' : 'Open Queue'}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => openMeetingSlots('schedule')}
            className={`w-full text-left rounded-2xl p-5 border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group cursor-pointer ${
              activeTab === 'interviews' && !selectedEmployeeId
                ? 'bg-gradient-to-r from-uploom-50 via-white to-uploom-50/40 border-uploom-400 shadow-card'
                : 'bg-gradient-to-r from-uploom-50/60 via-white to-white border-uploom-200/90 hover:border-uploom-400 shadow-subtle hover:shadow-card'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-uploom-100 text-uploom-700 flex items-center justify-center shrink-0">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-uploom-800">
                    Meeting Slots · /timeslot
                  </span>
                  {upcomingBookedCount > 0 && (
                    <span className="inline-flex h-2 w-2 rounded-full bg-uploom-500 animate-pulse" />
                  )}
                  {unreadNotesCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white font-mono text-[10px] font-bold">
                      <MessageSquare className="w-2.5 h-2.5" />
                      <span>{unreadNotesCount} manager note{unreadNotesCount === 1 ? '' : 's'}</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-bold tracking-tight text-gray-950 font-mono">
                    {upcomingBookedCount}
                  </span>
                  <span className="text-sm font-medium text-gray-700">
                    booked · <span className="font-mono font-semibold text-uploom-800">{upcomingOpenCount}</span> open
                  </span>
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-uploom-500 text-slate-950 text-xs font-semibold group-hover:bg-uploom-400 transition-colors self-start sm:self-center shrink-0">
              <span>Manage Slots</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        </div>

        {/* Overview Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
              Active Employees
            </p>
            <p className="text-2xl font-bold text-gray-950 font-mono mt-1.5">
              {activeEmployees.length}
            </p>
          </div>
          <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
              Total Leads
            </p>
            <p className="text-2xl font-bold text-gray-950 font-mono mt-1.5">
              {overallStats.totalLeads}
            </p>
          </div>
          <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-700 font-semibold">
              Approved Leads
            </p>
            <p className="text-2xl font-bold text-uploom-700 font-mono mt-1.5">
              {overallStats.approvedLeads}
            </p>
          </div>
          <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-rose-600 font-semibold">
              Rejected Leads
            </p>
            <p className="text-2xl font-bold text-rose-600 font-mono mt-1.5">
              {overallStats.rejectedLeads}
            </p>
          </div>
          <div className="col-span-2 md:col-span-1 bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
              Total Payable
            </p>
            <p className="text-2xl font-bold text-gray-950 font-mono mt-1.5">
              {formatINR(overallStats.totalPayable)}
            </p>
          </div>
        </div>

        {/* Selected Employee Detail View */}
        {selectedEmployee ? (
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
              <span>Back to {selectedEmployee.deletedAt ? 'Archived Employees' : 'All Employees'}</span>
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
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-gray-400" />
                        <span>{selectedEmployee.email}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        <span>{selectedEmployee.phone || 'Not provided yet'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-400">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Joined {formatDate(selectedEmployee.createdAt)}</span>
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

              {/* Employee Dashboard Stats */}
              {(() => {
                const empLeads = store.leads.filter((l) => l.employeeId === selectedEmployee.id);
                const stats = computeEmployeeStats(empLeads);
                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-5">
                    <div className="p-3.5 rounded-xl bg-[#FAFBFC] border border-gray-100">
                      <p className="font-mono text-[10px] uppercase text-gray-500 font-semibold">
                        Total Leads
                      </p>
                      <p className="text-xl font-bold font-mono text-gray-950 mt-1">
                        {stats.totalLeads}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FAFBFC] border border-gray-100">
                      <p className="font-mono text-[10px] uppercase text-gray-500 font-semibold">
                        Drafts
                      </p>
                      <p className="text-xl font-bold font-mono text-gray-700 mt-1">
                        {stats.draftLeads}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/60">
                      <p className="font-mono text-[10px] uppercase text-amber-800 font-semibold">
                        Pending
                      </p>
                      <p className="text-xl font-bold font-mono text-amber-800 mt-1">
                        {stats.pendingLeads}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-uploom-50/60 border border-uploom-200/70">
                      <p className="font-mono text-[10px] uppercase text-uploom-800 font-semibold">
                        Approved
                      </p>
                      <p className="text-xl font-bold font-mono text-uploom-800 mt-1">
                        {stats.approvedLeads}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200/60">
                      <p className="font-mono text-[10px] uppercase text-rose-700 font-semibold">
                        Rejected
                      </p>
                      <p className="text-xl font-bold font-mono text-rose-700 mt-1">
                        {stats.rejectedLeads}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-950 text-white">
                      <p className="font-mono text-[10px] uppercase text-uploom-300 font-semibold">
                        Payable Total
                      </p>
                      <p className="text-xl font-bold font-mono mt-1">
                        {formatINR(stats.totalPayable)}
                      </p>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                        Paid: {formatINR(stats.paidAmount)}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Filter employee leads */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'pending', 'approved', 'rejected', 'draft'] as const).map((status) => (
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
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search this employee's leads..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                />
              </div>
            </div>

            <div className="space-y-3">
              {selectedEmployeeLeads.length === 0 ? (
                <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-10 text-center">
                  <FileText className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-gray-700">No leads match this filter.</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Leads added by this employee will appear here automatically.
                  </p>
                </div>
              ) : (
                selectedEmployeeLeads.map((lead) => renderLeadCard(lead, false))
              )}
            </div>
          </section>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('employees')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                    activeTab === 'employees'
                      ? 'bg-slate-950 text-white'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Employees ({activeEmployees.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('managers')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                    activeTab === 'managers'
                      ? 'bg-slate-950 text-white'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Managers ({activeManagers.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pending')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                    activeTab === 'pending'
                      ? 'bg-slate-950 text-white'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Pending Approvals</span>
                  {pendingLeads.length > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                        activeTab === 'pending'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {pendingLeads.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('leads');
                    setLeadFilter('all');
                    setLeadSearch('');
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                    activeTab === 'leads'
                      ? 'bg-slate-950 text-white'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
                  }`}
                >
                  <Wallet className="w-4 h-4" />
                  <span>All Leads & Payouts</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('interviews')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                    activeTab === 'interviews'
                      ? 'bg-slate-950 text-white'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
                  }`}
                >
                  <CalendarClock className="w-4 h-4" />
                  <span>Meeting Slots</span>
                  {upcomingBookedCount > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                        activeTab === 'interviews'
                          ? 'bg-uploom-400 text-slate-950'
                          : 'bg-uploom-100 text-uploom-800'
                      }`}
                    >
                      {upcomingBookedCount}
                    </span>
                  )}
                  {unreadNotesCount > 0 && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-600 text-white"
                      title={`${unreadNotesCount} unread message(s) from managers`}
                    >
                      {unreadNotesCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('archived')}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                    activeTab === 'archived'
                      ? 'bg-slate-950 text-white'
                      : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
                  }`}
                >
                  <Archive className="w-4 h-4" />
                  <span>Archived ({archivedEmployees.length})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  openAddEmployeeModal(activeTab === 'managers' ? 'manager' : 'employee')
                }
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-[0_4px_14px_-2px_rgba(0,209,178,0.4)] transition-all shrink-0 self-start sm:self-auto"
              >
                <UserPlus className="w-4 h-4" />
                <span>{activeTab === 'managers' ? 'Add Manager' : 'Add Account'}</span>
              </button>
            </div>

            {/* Tab 1: Employees List */}
            {activeTab === 'employees' && (
              <section className="space-y-4">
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
                        onClick={() => openAddEmployeeModal('employee')}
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
                          onClick={() => {
                            setSelectedEmployeeId(emp.id);
                            setLeadFilter('all');
                            setLeadSearch('');
                          }}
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
                              <div className="grid grid-cols-4 gap-3 sm:gap-5 text-center">
                                <div>
                                  <p className="font-mono text-[10px] uppercase text-gray-400 font-semibold">
                                    Total
                                  </p>
                                  <p className="text-sm sm:text-base font-bold font-mono text-gray-950">
                                    {stats.totalLeads}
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
                        onClick={() => openAddEmployeeModal('manager')}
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
                    <span>Messages from Managers</span>
                    {unreadNotesCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-600 text-white">
                        {unreadNotesCount}
                      </span>
                    )}
                  </button>
                </div>

                {interviewSubView === 'schedule' ? (
                  <InterviewSlotsPanel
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
                    Removed employees and managers lose portal login immediately. Their profile and data stay here for {RETENTION_DAYS} days before being permanently purged.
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
                                    : 'bg-uploom-50 text-uploom-800 border-uploom-200'
                                }`}
                              >
                                {isManager ? 'Manager' : emp.department}
                              </span>
                              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                                {daysLeft} {daysLeft === 1 ? 'day' : 'days'} until permanent deletion
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-gray-500">
                              {emp.email} {emp.phone ? `· ${emp.phone}` : ''} · Removed {formatDate(emp.deletedAt)}
                            </p>
                            {!isManager && (
                              <p className="text-xs font-mono text-gray-500">
                                Leads preserved: {stats.totalLeads} total ({stats.approvedLeads} approved,{' '}
                                {stats.rejectedLeads} rejected)
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {!isManager && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedEmployeeId(emp.id);
                                  setLeadFilter('all');
                                  setLeadSearch('');
                                }}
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
      </main>

      {/* Add Account Modal (Sales Employee or Manager) */}
      <PortalModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={
          createdCredentials
            ? `${createdCredentials.role === 'manager' ? 'Manager' : 'Employee'} Account Ready`
            : newEmpRole === 'manager'
            ? 'Add New Manager'
            : 'Add New Employee'
        }
        subtitle={
          createdCredentials
            ? 'Share these login details so they can complete first-time setup.'
            : 'Create login credentials for a new team member. They will enter their name and phone on first login.'
        }
      >
        {createdCredentials ? (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-uploom-50 border border-uploom-200 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs uppercase text-uploom-800">Account Type</span>
                <span className="font-semibold text-uploom-950">
                  {createdCredentials.role === 'manager'
                    ? 'Manager'
                    : `Employee · ${createdCredentials.department}`}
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
                text={`UpLoom ${
                  createdCredentials.role === 'manager'
                    ? 'Manager'
                    : createdCredentials.department
                } Portal Login\nURL: ${window.location.origin}/employee\nEmail: ${
                  createdCredentials.email
                }\nPassword: ${
                  createdCredentials.password
                }\n\nNote: On your first login, you'll be asked to confirm your name, email, and phone number (and optionally reset your password).`}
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
        ) : (
          <form onSubmit={handleCreateEmployee} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5">
                Account Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewEmpRole('employee')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    newEmpRole === 'employee'
                      ? 'bg-uploom-50 border-uploom-500 text-uploom-950'
                      : 'bg-[#FAFBFC] border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <p className="text-sm font-bold">Employee</p>
                  <p className="text-[11px] opacity-80 mt-0.5">Sales leads & payouts</p>
                </button>
                <button
                  type="button"
                  onClick={() => setNewEmpRole('manager')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    newEmpRole === 'manager'
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-950'
                      : 'bg-[#FAFBFC] border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <p className="text-sm font-bold">Manager</p>
                  <p className="text-[11px] opacity-80 mt-0.5">Meeting slots & notes</p>
                </button>
              </div>
            </div>

            {newEmpRole === 'employee' && (
              <div>
                <label
                  htmlFor="add-emp-dept"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Department
                </label>
                <select
                  id="add-emp-dept"
                  value={newEmpDept}
                  onChange={(e) => setNewEmpDept(e.target.value as EmployeeDepartment)}
                  className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                >
                  <option value="Sales">Sales</option>
                </select>
              </div>
            )}

            {newEmpRole === 'manager' && (
              <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-indigo-900 leading-relaxed">
                Managers can view booked interviews, open or close meeting slots (tracked with their name), and send notes directly to you.
              </div>
            )}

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
        )}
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

      {/* Soft Delete Employee/Manager Confirm */}
      <ConfirmDialog
        open={Boolean(removeEmpTarget)}
        title={removeEmpTarget?.role === 'manager' ? 'Remove Manager' : 'Remove Employee'}
        tone="warning"
        busy={actionBusy}
        description={
          removeEmpTarget
            ? `Remove ${removeEmpTarget.fullName || removeEmpTarget.email} from active ${
                removeEmpTarget.role === 'manager' ? 'managers' : 'employees'
              }? They will be signed out immediately, and their data will remain stored for ${RETENTION_DAYS} days before being permanently deleted. You can restore them anytime during those ${RETENTION_DAYS} days.`
            : ''
        }
        confirmLabel={`Archive for ${RETENTION_DAYS} Days`}
        onConfirm={handleRemoveEmployee}
        onCancel={() => setRemoveEmpTarget(null)}
      />

      {/* Permanent Purge Confirm */}
      <ConfirmDialog
        open={Boolean(purgeEmpTarget)}
        title={
          purgeEmpTarget?.role === 'manager'
            ? 'Permanently Delete Manager'
            : 'Permanently Delete Employee & Leads'
        }
        tone="danger"
        busy={actionBusy}
        description={
          purgeEmpTarget
            ? `This will immediately and permanently delete ${purgeEmpTarget.fullName || purgeEmpTarget.email}${
                purgeEmpTarget.role === 'manager'
                  ? ' (slots they opened will keep their name for attribution).'
                  : ' along with all of their submitted leads.'
              } This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Forever"
        onConfirm={handlePurgeEmployee}
        onCancel={() => setPurgeEmpTarget(null)}
      />
    </div>
  );
};
