import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  HelpCircle,
  IndianRupee,
  LayoutDashboard,
  ListChecks,
  Lock,
  Mail,
  Phone,
  Plus,
  Search,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  EmployeeRecord,
  EmployeeStoreData,
  LEAD_FIELD_LIMITS,
  LeadRecord,
  LeadStatus,
  MAX_LEADS_PER_EMPLOYEE,
  ProjectStageRecord,
  SaveLeadInput,
} from '../../types/employee';
import { computeEmployeeStats } from '../../services/employeeStore';
import { sbFetchProjectStages } from '../../services/projectStore';
import {
  HANDBOOK_META,
  HandbookStatus,
  sbGetHandbookDownloadUrl,
  sbGetHandbookStatus,
} from '../../services/handbookStore';
import {
  sbCreateLead,
  sbDeleteLead,
  sbSubmitDraftLead,
  sbUpdateEmployeeProfile,
  sbUpdateLead,
  sbWithdrawLead,
} from '../../services/supabaseStore';
import { formatDate, formatINR, getEmailValidationError, getPhoneValidationError } from '../../utils/crypto';
import { ConfirmDialog, LeadStatusBadge, PortalModal } from './StatusBadge';
import { ProjectTimeline } from './ProjectTimeline';
import { PortalNavGroup, PortalShell } from './PortalShell';

interface EmployeeDashboardProps {
  employee: EmployeeRecord;
  store: EmployeeStoreData;
  onStoreChange: (nextStore: EmployeeStoreData) => void;
  onLogout: () => void;
  onBackToSite: () => void;
}

const emptyLeadForm: SaveLeadInput = {
  clientName: '',
  companyName: '',
  email: '',
  phone: '',
  requirements: '',
  estimatedValue: '',
};

type SalesTab = 'overview' | 'leads' | 'approved' | 'faq';

const SALES_FAQS: ReadonlyArray<{
  id: string;
  question: string;
  answer: string;
  ctaTab?: SalesTab;
  ctaLabel?: string;
}> = [
  {
    id: 'find-clients',
    question: 'How do I find clients?',
    answer:
      'Download and use the handbook, or use your own approach using an AI agent, GPT, or whatever works for you.',
  },
  {
    id: 'commission',
    question: 'How much do I get?',
    answer: 'Check your offer letter for the percentage.',
  },
  {
    id: 'active-months',
    question: 'What are active months?',
    answer: 'Active months are ones in which you bring in at least 1 client.',
  },
  {
    id: 'when-paid',
    question: 'When do I get paid?',
    answer:
      'Check the Approved Projects section. When we get paid, we transfer your funds 1-2 days after.',
    ctaTab: 'approved',
    ctaLabel: 'Go to Approved Projects',
  },
  {
    id: 'after-leaving',
    question: 'Will I get paid even after I leave?',
    answer: 'For approved projects, you will get paid even after you leave.',
  },
];

export const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({
  employee,
  store,
  onStoreChange,
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<SalesTab>('overview');
  const [openFaqId, setOpenFaqId] = useState<string | null>(SALES_FAQS[0].id);
  const [projectStages, setProjectStages] = useState<ProjectStageRecord[]>([]);
  const [expandedTimelineIds, setExpandedTimelineIds] = useState<Record<string, boolean>>({});
  const [handbookStatus, setHandbookStatus] = useState<HandbookStatus | null>(null);
  const [handbookBusy, setHandbookBusy] = useState<'view' | 'download' | null>(null);
  const [handbookError, setHandbookError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  // Add / Edit Lead Modal
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [leadForm, setLeadForm] = useState<SaveLeadInput>(emptyLeadForm);
  const [leadFormError, setLeadFormError] = useState<string | null>(null);

  // Confirm delete lead
  const [deleteTarget, setDeleteTarget] = useState<LeadRecord | null>(null);
  const [leadBusy, setLeadBusy] = useState(false);

  // Profile & Password Modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState(employee.fullName);
  const [profileEmail, setProfileEmail] = useState(employee.email);
  const [profilePhone, setProfilePhone] = useState(employee.phone);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const profileEmailHint = profileEmail.trim() ? getEmailValidationError(profileEmail) : null;
  const profilePhoneHint = profilePhone.trim() ? getPhoneValidationError(profilePhone) : null;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const myLeads = useMemo(
    () =>
      store.leads
        .filter((l) => l.employeeId === employee.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [store.leads, employee.id]
  );

  const myApprovedLeads = useMemo(
    () => myLeads.filter((l) => l.status === 'approved'),
    [myLeads]
  );

  const stagesByLead = useMemo(() => {
    const map = new Map<string, ProjectStageRecord[]>();
    for (const s of projectStages) {
      const arr = map.get(s.leadId) || [];
      arr.push(s);
      map.set(s.leadId, arr);
    }
    return map;
  }, [projectStages]);

  useEffect(() => {
    let active = true;
    sbFetchProjectStages().then((res) => {
      if (!active || !res.ok) return;
      setProjectStages(res.stages);
    });
    sbGetHandbookStatus().then((res) => {
      if (!active || !res.ok) return;
      setHandbookStatus(res.status);
    });
    return () => {
      active = false;
    };
  }, [activeTab, myApprovedLeads.length]);

  const handleOpenHandbook = async (download: boolean) => {
    if (handbookBusy) return;
    setHandbookError(null);
    setHandbookBusy(download ? 'download' : 'view');
    try {
      const res = await sbGetHandbookDownloadUrl(300, download);
      if (!res.ok) {
        setHandbookError(res.error);
        if (res.notFound) {
          setHandbookStatus({ exists: false, updatedAt: null, sizeBytes: null });
        }
        return;
      }
      if (download) {
        const a = document.createElement('a');
        a.href = res.url;
        a.download = HANDBOOK_META.fileName;
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('Downloading Sales Handbook PDF...');
      } else {
        window.open(res.url, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setHandbookBusy(null);
    }
  };

  const toggleTimeline = (leadId: string) => {
    setExpandedTimelineIds((prev) => ({ ...prev, [leadId]: !prev[leadId] }));
  };

  const stats = useMemo(() => computeEmployeeStats(myLeads), [myLeads]);
  const isAtLeadLimit = myLeads.length >= MAX_LEADS_PER_EMPLOYEE;
  const isNearLeadLimit =
    !isAtLeadLimit && myLeads.length >= Math.floor(MAX_LEADS_PER_EMPLOYEE * 0.8);
  const leadQuotaPct = Math.min(
    100,
    Math.round((myLeads.length / MAX_LEADS_PER_EMPLOYEE) * 100)
  );

  const filteredLeads = useMemo(() => {
    const byStatus =
      statusFilter === 'all' ? myLeads : myLeads.filter((l) => l.status === statusFilter);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter(
      (l) =>
        l.clientName.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.requirements.toLowerCase().includes(q)
    );
  }, [myLeads, statusFilter, searchQuery]);

  const openAddLeadModal = () => {
    if (isAtLeadLimit) {
      setInlineError(
        `You have reached the maximum of ${MAX_LEADS_PER_EMPLOYEE} stored leads. Remove unused drafts or rejected leads to add new ones.`
      );
      setActiveTab('leads');
      return;
    }
    setInlineError(null);
    setEditingLead(null);
    setLeadForm(emptyLeadForm);
    setLeadFormError(null);
    setLeadModalOpen(true);
  };

  const openEditLeadModal = (lead: LeadRecord) => {
    setEditingLead(lead);
    setLeadForm({
      clientName: lead.clientName,
      companyName: lead.companyName,
      email: lead.email,
      phone: lead.phone,
      requirements: lead.requirements,
      estimatedValue: lead.estimatedValue,
    });
    setLeadFormError(null);
    setLeadModalOpen(true);
  };

  const handleSaveLead = async (submitForApproval: boolean) => {
    if (leadBusy) return;
    setLeadFormError(null);
    setInlineError(null);
    setLeadBusy(true);
    try {
      if (editingLead) {
        const mode = submitForApproval
          ? 'submit'
          : editingLead.status === 'pending'
          ? 'keep'
          : 'draft';
        const res = await sbUpdateLead(employee.id, editingLead.status, editingLead.id, leadForm, mode);
        if (!res.ok) {
          setLeadFormError(res.error);
          return;
        }
        onStoreChange(res.store);
        setLeadModalOpen(false);
        showToast(
          submitForApproval
            ? 'Lead submitted for admin approval.'
            : editingLead.status === 'pending'
            ? 'Pending lead updated.'
            : 'Lead saved as draft.'
        );
      } else {
        const res = await sbCreateLead(employee.id, leadForm, submitForApproval);
        if (!res.ok) {
          setLeadFormError(res.error);
          return;
        }
        onStoreChange(res.store);
        setLeadModalOpen(false);
        showToast(submitForApproval ? 'Lead submitted for admin approval.' : 'Draft lead saved.');
      }
    } finally {
      setLeadBusy(false);
    }
  };

  const handleSubmitDraft = async (lead: LeadRecord) => {
    if (leadBusy) return;
    setInlineError(null);
    setLeadBusy(true);
    try {
      const res = await sbSubmitDraftLead(employee.id, lead);
      if (!res.ok) {
        openEditLeadModal(lead);
        setLeadFormError(res.error);
        return;
      }
      onStoreChange(res.store);
      showToast('Lead submitted for admin approval.');
    } finally {
      setLeadBusy(false);
    }
  };

  const handleWithdraw = async (lead: LeadRecord) => {
    if (leadBusy) return;
    setLeadBusy(true);
    try {
      const res = await sbWithdrawLead(employee.id, lead.id);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      onStoreChange(res.store);
      showToast('Lead moved back to drafts.');
    } finally {
      setLeadBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || leadBusy) return;
    setLeadBusy(true);
    try {
      const res = await sbDeleteLead(employee.id, deleteTarget.id);
      if (!res.ok) {
        showToast(res.error);
        setDeleteTarget(null);
        return;
      }
      onStoreChange(res.store);
      setDeleteTarget(null);
      showToast('Lead removed.');
    } finally {
      setLeadBusy(false);
    }
  };

  const openProfileModal = () => {
    setProfileName(employee.fullName);
    setProfileEmail(employee.email);
    setProfilePhone(employee.phone);
    setNewPassword('');
    setConfirmPassword('');
    setProfileError(null);
    setProfileModalOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    if (profileName.trim().length < 2) {
      setProfileError('Please enter your full name.');
      return;
    }
    const emailErr = getEmailValidationError(profileEmail);
    if (emailErr) {
      setProfileError(emailErr);
      return;
    }
    const phoneErr = getPhoneValidationError(profilePhone);
    if (phoneErr) {
      setProfileError(phoneErr);
      return;
    }

    if (newPassword || confirmPassword) {
      if (newPassword.length < 8) {
        setProfileError('New password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setProfileError('New password and confirmation do not match.');
        return;
      }
    }

    setSavingProfile(true);
    try {
      const res = await sbUpdateEmployeeProfile(employee.id, {
        fullName: profileName,
        email: profileEmail,
        phone: profilePhone,
        newPassword: newPassword || undefined,
      });
      if (!res.ok) {
        setProfileError(res.error);
        return;
      }
      onStoreChange(res.store);
      setProfileModalOpen(false);
      showToast(newPassword ? 'Profile and password updated.' : 'Profile updated.');
    } finally {
      setSavingProfile(false);
    }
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
          id: 'leads',
          label: 'My Leads',
          icon: <FileText className="w-4 h-4" />,
          badge: myLeads.length > 0 ? { value: myLeads.length, tone: 'neutral' } : undefined,
        },
        {
          id: 'approved',
          label: 'Approved Projects',
          icon: <FolderKanban className="w-4 h-4" />,
          badge:
            myApprovedLeads.length > 0
              ? { value: myApprovedLeads.length, tone: 'teal' }
              : undefined,
        },
        {
          id: 'faq',
          label: 'FAQ',
          icon: <HelpCircle className="w-4 h-4" />,
        },
      ],
    },
  ];

  const pageMeta: Record<SalesTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle: `Welcome back, ${employee.fullName || employee.email}. Track leads, approvals, and payouts at a glance.`,
    },
    leads: {
      title: 'My Leads',
      subtitle: 'Save prospects as drafts anytime. Add an email or phone number when submitting for approval.',
    },
    approved: {
      title: 'Approved Projects',
      subtitle: 'Track project timelines and payout status. Funds are transferred 1-2 days after we get paid.',
    },
    faq: {
      title: 'FAQ',
      subtitle: 'Quick answers about finding clients, commissions, active months, and payouts.',
    },
  };

  return (
    <PortalShell
      roleLabel={`${employee.department} Portal`}
      roleBadgeClassName="bg-uploom-50 border border-uploom-200 text-uploom-800"
      avatarClassName="bg-uploom-50 border-uploom-200 text-uploom-800"
      userName={employee.fullName || employee.department}
      userEmail={employee.email}
      navGroups={navGroups}
      activeId={activeTab}
      onSelect={(id) => setActiveTab(id as SalesTab)}
      pageTitle={pageMeta[activeTab].title}
      pageSubtitle={pageMeta[activeTab].subtitle}
      onProfileClick={openProfileModal}
      onBackToSite={onBackToSite}
      onLogout={onLogout}
      headerAction={
        <button
          type="button"
          onClick={openAddLeadModal}
          disabled={isAtLeadLimit}
          title={
            isAtLeadLimit
              ? `Storage limit reached (${MAX_LEADS_PER_EMPLOYEE}/${MAX_LEADS_PER_EMPLOYEE})`
              : `Add a new lead (${myLeads.length}/${MAX_LEADS_PER_EMPLOYEE} used)`
          }
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:bg-gray-200 disabled:text-gray-500 disabled:shadow-none disabled:cursor-not-allowed active:scale-[0.99] rounded-full shadow-[0_4px_14px_-2px_rgba(0,209,178,0.4)] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">
            {isAtLeadLimit ? `Limit Full (${MAX_LEADS_PER_EMPLOYEE})` : 'Add New Lead'}
          </span>
          <span className="sm:hidden">{isAtLeadLimit ? 'Full' : 'Add'}</span>
        </button>
      }
    >
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-uploom-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {inlineError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {inlineError}
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Storage quota card */}
          <div
            className={`rounded-2xl p-4 sm:p-5 border shadow-subtle space-y-2 ${
              isAtLeadLimit
                ? 'bg-rose-50/70 border-rose-200'
                : isNearLeadLimit
                ? 'bg-amber-50/70 border-amber-200'
                : 'bg-white border-gray-200/90'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono uppercase tracking-wider font-semibold text-gray-700">
                Lead Storage Quota
              </span>
              <span
                className={`font-mono font-bold ${
                  isAtLeadLimit
                    ? 'text-rose-700'
                    : isNearLeadLimit
                    ? 'text-amber-800'
                    : 'text-gray-900'
                }`}
              >
                {myLeads.length} / {MAX_LEADS_PER_EMPLOYEE} stored
              </span>
            </div>
            <div className="h-2 bg-gray-200/70 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isAtLeadLimit
                    ? 'bg-rose-500'
                    : isNearLeadLimit
                    ? 'bg-amber-500'
                    : 'bg-uploom-500'
                }`}
                style={{ width: `${leadQuotaPct}%` }}
              />
            </div>
            <p className="text-xs text-gray-600">
              {isAtLeadLimit
                ? 'Storage full. Remove unused drafts or rejected leads to free up slots for new prospects.'
                : isNearLeadLimit
                ? `Almost full — ${MAX_LEADS_PER_EMPLOYEE - myLeads.length} slots left. Clear old drafts or rejected leads anytime.`
                : `You can store up to ${MAX_LEADS_PER_EMPLOYEE} leads at a time (drafts, pending, approved, and rejected combined).`}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Total Leads
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-gray-950 font-mono mt-1.5">
                {stats.totalLeads}
              </p>
            </div>
            <div className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Drafts
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-gray-700 font-mono mt-1.5">
                {stats.draftLeads}
              </p>
            </div>
            <div className="bg-white border border-amber-200/80 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-amber-700 font-semibold">
                Pending
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-amber-700 font-mono mt-1.5">
                {stats.pendingLeads}
              </p>
            </div>
            <div className="bg-white border border-uploom-200 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-700 font-semibold">
                Approved
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-uploom-700 font-mono mt-1.5">
                {stats.approvedLeads}
              </p>
            </div>
            <div className="bg-white border border-rose-200/80 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-rose-600 font-semibold">
                Rejected
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-rose-600 font-mono mt-1.5">
                {stats.rejectedLeads}
              </p>
            </div>
            <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-5 shadow-card">
              <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-300 font-semibold">
                Total Payout
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-mono mt-1.5">
                {formatINR(stats.totalPayable)}
              </p>
              <p className="text-[11px] font-mono text-gray-400 mt-0.5">
                Paid: {formatINR(stats.paidAmount)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className="w-full text-left bg-white hover:border-uploom-400 border border-gray-200/90 rounded-2xl p-5 shadow-subtle hover:shadow-card transition-all flex items-center justify-between gap-4 group"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold text-gray-950">Manage My Leads</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Add drafts, edit contacts, or submit leads for approval.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-uploom-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('approved')}
              className="w-full text-left bg-gradient-to-r from-uploom-50/70 via-white to-white hover:border-uploom-400 border border-uploom-200/90 rounded-2xl p-5 shadow-subtle hover:shadow-card transition-all flex items-center justify-between gap-4 group"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-uploom-100 text-uploom-700 flex items-center justify-center shrink-0">
                  <FolderKanban className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold text-gray-950">Approved Projects & Timelines</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Check project stages and client payment status.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-uploom-600 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('faq')}
            className="w-full text-left bg-white hover:border-gray-300 border border-gray-200/90 rounded-2xl px-5 py-4 shadow-subtle transition-colors flex items-center justify-between gap-3 group"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold text-gray-800">
              <HelpCircle className="w-4 h-4 text-uploom-600 shrink-0" />
              <span>Have questions about commissions, active months, or payouts? Check the FAQ.</span>
            </span>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-gray-700 shrink-0" />
          </button>
        </div>
      )}

      {/* Approved Projects Tab (with read-only timelines) */}
      {activeTab === 'approved' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-gray-950">Approved Projects</h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Track progress timelines and payout status for your approved projects. When client payment arrives, your funds are transferred 1-2 days after.
              </p>
            </div>

            {myApprovedLeads.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                <FolderKanban className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-900">No approved projects yet</h3>
                <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                  Once the admin approves one of your submitted leads, its timeline and payout status will show up here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {myApprovedLeads.map((project) => {
                  const title = project.clientName || project.companyName || 'Approved Project';
                  const projectStageList = stagesByLead.get(project.id) || [];
                  return (
                    <div
                      key={project.id}
                      className="bg-white border border-gray-200/90 rounded-2xl shadow-subtle overflow-hidden"
                    >
                      <div className="p-5 border-b border-gray-100 bg-[#FAFBFC]/60 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base sm:text-lg font-bold text-gray-950">
                                {title}
                              </h3>
                              <LeadStatusBadge status="approved" />
                              {project.companyName && project.clientName && (
                                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                  <Building2 className="w-3.5 h-3.5" />
                                  <span>{project.companyName}</span>
                                </span>
                              )}
                            </div>
                            {project.reviewedAt && (
                              <p className="text-xs text-gray-500">
                                Approved {formatDate(project.reviewedAt)}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-uploom-50 border border-uploom-200 text-xs sm:text-sm font-bold text-uploom-950">
                              <IndianRupee className="w-3.5 h-3.5 text-uploom-600" />
                              <span>
                                {project.payoutAmount !== null
                                  ? formatINR(project.payoutAmount)
                                  : 'Payout pending'}
                              </span>
                            </div>
                            <span
                              className={`text-[11px] font-mono uppercase tracking-wider px-2.5 py-1.5 rounded-xl border font-semibold ${
                                project.payoutPaid
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : project.paymentReceived
                                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                                  : 'bg-white border-gray-200 text-gray-700'
                              }`}
                            >
                              {project.payoutPaid
                                ? 'Paid'
                                : project.paymentReceived
                                ? 'Client Paid · Transfer in 1-2 days'
                                : 'After Client Payment'}
                            </span>
                          </div>
                        </div>

                        {project.payoutNote && (
                          <p className="text-xs text-uploom-900 bg-uploom-50/70 border border-uploom-200/70 rounded-xl px-3 py-2">
                            Note: {project.payoutNote}
                          </p>
                        )}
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
                })}
              </div>
            )}
          </section>
        )}

        {/* FAQ Tab */}
        {activeTab === 'faq' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-gray-950">Frequently Asked Questions</h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Quick answers about finding clients, commissions, active months, and payouts.
              </p>
            </div>

            {/* Official Sales Handbook Resource Card */}
            <div className="bg-gradient-to-r from-uploom-50/80 via-white to-white border border-uploom-200/90 rounded-2xl p-5 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-uploom-100 text-uploom-800 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-gray-950">
                      {HANDBOOK_META.title}
                    </h3>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-uploom-100 text-uploom-900">
                      Use this guide
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-0.5">{HANDBOOK_META.subtitle}</p>
                  {handbookStatus && !handbookStatus.exists && (
                    <p className="text-xs text-amber-700 mt-1.5">
                      PDF pending upload by admin. Check back shortly or ask your team lead.
                    </p>
                  )}
                  {handbookError && (
                    <p className="text-xs text-rose-700 mt-1.5 font-medium">{handbookError}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={handbookBusy !== null}
                  onClick={() => void handleOpenHandbook(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-uploom-900 bg-white hover:bg-uploom-50 border border-uploom-200 disabled:opacity-60 rounded-xl transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-uploom-600" />
                  <span>{handbookBusy === 'view' ? 'Opening...' : 'View PDF'}</span>
                </button>
                <button
                  type="button"
                  disabled={handbookBusy !== null}
                  onClick={() => void handleOpenHandbook(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-xl shadow-sm transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{handbookBusy === 'download' ? 'Preparing...' : 'Download'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {SALES_FAQS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`bg-white border rounded-2xl transition-colors overflow-hidden ${
                      isOpen ? 'border-uploom-300 shadow-subtle' : 'border-gray-200/90'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId((cur) => (cur === item.id ? null : item.id))}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAFBFC] transition-colors"
                      aria-expanded={isOpen}
                    >
                      <span className="text-sm sm:text-base font-bold text-gray-950">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-uploom-600' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 pt-1 border-t border-gray-100 space-y-3">
                        <p className="text-sm text-gray-700 leading-relaxed">{item.answer}</p>
                        <div className="flex flex-wrap items-center gap-2">
                          {item.id === 'find-clients' && (
                            <button
                              type="button"
                              disabled={handbookBusy !== null}
                              onClick={() => void handleOpenHandbook(true)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-lg transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download Sales Handbook</span>
                            </button>
                          )}
                          {item.ctaTab && item.ctaLabel && (
                            <button
                              type="button"
                              onClick={() => setActiveTab(item.ctaTab!)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-uploom-900 bg-uploom-50 hover:bg-uploom-100 border border-uploom-200 rounded-lg transition-colors"
                            >
                              <FolderKanban className="w-3.5 h-3.5 text-uploom-600" />
                              <span>{item.ctaLabel}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Contact Team Lead Card */}
            <div className="bg-[#FAFBFC] border border-gray-200/90 rounded-2xl p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 text-uploom-700 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-gray-950">
                  Your question not listed here?
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                  Reach out to your team lead for more information.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Filter & Search Bar */}
        {activeTab === 'leads' && (
        <>
        <div
          className={`rounded-xl px-4 py-2.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
            isAtLeadLimit
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : isNearLeadLimit
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-white border-gray-200/90 text-gray-600'
          }`}
        >
          <span>
            <strong className="font-mono">
              {myLeads.length} / {MAX_LEADS_PER_EMPLOYEE}
            </strong>{' '}
            leads stored
            {isAtLeadLimit
              ? ' · Limit reached. Delete unused drafts or rejected leads to add new ones.'
              : isNearLeadLimit
              ? ` · ${MAX_LEADS_PER_EMPLOYEE - myLeads.length} slots left.`
              : ` (${MAX_LEADS_PER_EMPLOYEE - myLeads.length} slots remaining)`}
          </span>
          <div className="w-full sm:w-36 h-1.5 bg-gray-200/80 rounded-full overflow-hidden shrink-0">
            <div
              className={`h-full rounded-full ${
                isAtLeadLimit
                  ? 'bg-rose-500'
                  : isNearLeadLimit
                  ? 'bg-amber-500'
                  : 'bg-uploom-500'
              }`}
              style={{ width: `${leadQuotaPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'draft', 'pending', 'approved', 'rejected'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full capitalize transition-colors ${
                  statusFilter === status
                    ? 'bg-slate-950 text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>
        </div>

        {/* Leads List */}
        {filteredLeads.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900">
              {myLeads.length === 0 ? 'No leads added yet' : 'No matching leads'}
            </h3>
            <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
              {myLeads.length === 0
                ? 'Start adding your prospects here. You can save partial info as a draft and submit when you have an email or phone number.'
                : 'Try adjusting your filter or search query.'}
            </p>
            {myLeads.length === 0 && (
              <button
                type="button"
                onClick={openAddLeadModal}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Your First Lead</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLeads.map((lead) => {
              const title = lead.clientName || lead.companyName || 'Untitled Lead';
              const isLocked = lead.status === 'approved';
              return (
                <div
                  key={lead.id}
                  className="bg-white border border-gray-200/90 rounded-2xl p-5 shadow-subtle hover:border-uploom-300 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-gray-950 truncate">{title}</h3>
                        <LeadStatusBadge status={lead.status} />
                        {lead.companyName && lead.clientName && (
                          <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                            <Building2 className="w-3.5 h-3.5" />
                            <span>{lead.companyName}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-gray-700">
                        {lead.email && (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                            <span>{lead.email}</span>
                          </span>
                        )}
                        {lead.phone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-uploom-600 shrink-0" />
                            <span>{lead.phone}</span>
                          </span>
                        )}
                        {lead.estimatedValue && (
                          <span className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md">
                            Est: {lead.estimatedValue}
                          </span>
                        )}
                        {!lead.email && !lead.phone && (
                          <span className="text-xs italic text-amber-700">
                            Add email or phone number to submit for approval
                          </span>
                        )}
                      </div>

                      {lead.requirements && (
                        <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line bg-[#FAFBFC] border border-gray-100 rounded-xl p-3">
                          {lead.requirements}
                        </p>
                      )}

                      {lead.status === 'approved' && (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-uploom-50/70 border border-uploom-200/80">
                            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-uploom-950">
                              <IndianRupee className="w-4 h-4 text-uploom-600" />
                              <span>
                                {lead.payoutAmount !== null
                                  ? `Approved Payout: ${formatINR(lead.payoutAmount)}`
                                  : 'Payout amount pending admin update'}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white border border-uploom-200 text-uploom-800 font-semibold">
                              {lead.payoutPaid
                                ? 'Paid'
                                : lead.paymentReceived
                                ? 'Client Paid · Transfer in 1-2 days'
                                : 'Payable after client payment'}
                            </span>
                            {lead.payoutNote && (
                              <span className="text-xs text-uploom-800">{lead.payoutNote}</span>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleTimeline(lead.id)}
                              className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-uploom-200 text-xs font-semibold text-uploom-900 hover:bg-uploom-50 transition-colors"
                            >
                              <ListChecks className="w-3.5 h-3.5 text-uploom-600" />
                              <span>
                                {expandedTimelineIds[lead.id] ? 'Hide Timeline' : 'View Timeline'}
                                {(() => {
                                  const s = stagesByLead.get(lead.id) || [];
                                  if (s.length === 0) return '';
                                  return ` (${s.filter((x) => x.isDone).length}/${s.length})`;
                                })()}
                              </span>
                            </button>
                          </div>

                          {expandedTimelineIds[lead.id] && (
                            <div className="p-4 rounded-xl bg-[#FAFBFC] border border-gray-200/80">
                              <ProjectTimeline
                                leadId={lead.id}
                                stages={stagesByLead.get(lead.id) || []}
                                canEdit={false}
                                onStagesChange={() => {}}
                                compact={true}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {lead.status === 'rejected' && lead.rejectionReason && (
                        <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/70 text-xs sm:text-sm text-rose-800">
                          <strong>Admin feedback:</strong> {lead.rejectionReason}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0">
                      {(lead.status === 'draft' || lead.status === 'rejected') && (
                        <button
                          type="button"
                          onClick={() => handleSubmitDraft(lead)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-xl shadow-sm transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {lead.status === 'rejected' ? 'Resubmit' : 'Submit for Approval'}
                          </span>
                        </button>
                      )}

                      {lead.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleWithdraw(lead)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors"
                        >
                          <Undo2 className="w-3.5 h-3.5" />
                          <span>Withdraw</span>
                        </button>
                      )}

                      {!isLocked ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditLeadModal(lead)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(lead)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white hover:bg-rose-50 border border-gray-200 hover:border-rose-200 rounded-lg transition-colors"
                            aria-label="Remove lead"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-gray-400"
                          title="Approved leads are locked to preserve payout records"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Locked</span>
                        </span>
                      )}

                      <span className="text-[11px] font-mono text-gray-400">
                        Updated {formatDate(lead.updatedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </>
        )}

      {/* Add / Edit Lead Modal */}
      <PortalModal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        title={editingLead ? 'Edit Lead' : 'Add New Lead'}
        subtitle="Nothing is required to save a draft. An email address or phone number is required when submitting for approval."
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lead-name"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Contact / Lead Name
              </label>
              <input
                id="lead-name"
                type="text"
                maxLength={LEAD_FIELD_LIMITS.clientName}
                value={leadForm.clientName}
                onChange={(e) => setLeadForm((p) => ({ ...p, clientName: e.target.value }))}
                placeholder="e.g. Ananya Verma"
                className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Company / Business
              </label>
              <input
                id="lead-company"
                type="text"
                maxLength={LEAD_FIELD_LIMITS.companyName}
                value={leadForm.companyName}
                onChange={(e) => setLeadForm((p) => ({ ...p, companyName: e.target.value }))}
                placeholder="e.g. Meridian Clinics"
                className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="lead-email"
                type="email"
                maxLength={LEAD_FIELD_LIMITS.email}
                value={leadForm.email}
                onChange={(e) => {
                  setLeadForm((p) => ({ ...p, email: e.target.value }));
                  if (leadFormError) setLeadFormError(null);
                }}
                placeholder="client@company.com"
                className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
            </div>

            <div>
              <label
                htmlFor="lead-phone"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Phone Number
              </label>
              <input
                id="lead-phone"
                type="tel"
                maxLength={LEAD_FIELD_LIMITS.phone}
                value={leadForm.phone}
                onChange={(e) => {
                  setLeadForm((p) => ({ ...p, phone: e.target.value }));
                  if (leadFormError) setLeadFormError(null);
                }}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lead-est"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Estimated Project Value (Optional)
            </label>
            <input
              id="lead-est"
              type="text"
              maxLength={LEAD_FIELD_LIMITS.estimatedValue}
              value={leadForm.estimatedValue}
              onChange={(e) => setLeadForm((p) => ({ ...p, estimatedValue: e.target.value }))}
              placeholder="e.g. ₹1.5 Lakhs"
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="lead-req"
                className="text-xs font-mono uppercase tracking-wider font-semibold text-gray-600"
              >
                Requirements & Notes
              </label>
              <span className="font-mono text-[10px] text-gray-400">
                {leadForm.requirements.length} / {LEAD_FIELD_LIMITS.requirements}
              </span>
            </div>
            <textarea
              id="lead-req"
              rows={4}
              maxLength={LEAD_FIELD_LIMITS.requirements}
              value={leadForm.requirements}
              onChange={(e) => setLeadForm((p) => ({ ...p, requirements: e.target.value }))}
              placeholder="What does the client need? (e.g. website, CRM, AI voice receptionist, timeline, follow-up notes...)"
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 resize-y"
            />
          </div>

          {leadFormError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs sm:text-sm text-rose-800 font-medium"
            >
              {leadFormError}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => handleSaveLead(false)}
              className="px-4 py-2.5 text-sm font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
            >
              {editingLead?.status === 'pending' ? 'Save Changes' : 'Save as Draft'}
            </button>
            <button
              type="button"
              onClick={() => handleSaveLead(true)}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-full shadow-sm transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>
                {editingLead?.status === 'pending' ? 'Update & Keep Pending' : 'Submit for Approval'}
              </span>
            </button>
          </div>
        </div>
      </PortalModal>

      {/* Profile & Password Modal */}
      <PortalModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Profile & Password"
        subtitle="Add your personal email and personal phone number, or reset your account password."
      >
        <form onSubmit={handleSaveProfile} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="prof-name"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={profileName}
              onChange={(e) => {
                setProfileName(e.target.value);
                if (profileError) setProfileError(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prof-email"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Personal Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="prof-email"
                type="email"
                required
                value={profileEmail}
                onChange={(e) => {
                  setProfileEmail(e.target.value);
                  if (profileError) setProfileError(null);
                }}
                placeholder="name@gmail.com"
                aria-invalid={Boolean(profileEmailHint)}
                className={`w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
                  profileEmailHint
                    ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-gray-200 focus:ring-uploom-500/30 focus:border-uploom-500'
                }`}
              />
              <p className={`text-[11px] mt-1 ${profileEmailHint ? 'text-rose-600' : 'text-gray-500'}`}>
                {profileEmailHint || 'Add your personal email address.'}
              </p>
            </div>

            <div>
              <label
                htmlFor="prof-phone"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Personal Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="prof-phone"
                type="tel"
                inputMode="tel"
                required
                value={profilePhone}
                onChange={(e) => {
                  setProfilePhone(e.target.value);
                  if (profileError) setProfileError(null);
                }}
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(profilePhoneHint)}
                className={`w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
                  profilePhoneHint
                    ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-gray-200 focus:ring-uploom-500/30 focus:border-uploom-500'
                }`}
              />
              <p className={`text-[11px] mt-1 ${profilePhoneHint ? 'text-rose-600' : 'text-gray-500'}`}>
                {profilePhoneHint || 'Add your personal phone number.'}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <h4 className="text-sm font-semibold text-gray-950">Reset Password</h4>
                <p className="text-xs text-gray-500">Leave blank to keep your current password.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPasswords ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (profileError) setProfileError(null);
                }}
                placeholder="New password (min 8)"
                className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
              <input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (profileError) setProfileError(null);
                }}
                placeholder="Confirm password"
                className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
              />
            </div>
          </div>

          {profileError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800 font-medium">
              {profileError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-full shadow-sm transition-colors"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </PortalModal>

      {/* Delete Lead Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Lead"
        tone="danger"
        busy={leadBusy}
        description={
          deleteTarget
            ? `Remove "${deleteTarget.clientName || deleteTarget.companyName || 'Untitled Lead'}" from your list? This cannot be undone.`
            : ''
        }
        confirmLabel="Remove Lead"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </PortalShell>
  );
};
