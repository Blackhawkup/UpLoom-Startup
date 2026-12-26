import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  IndianRupee,
  Lock,
  LogOut,
  Mail,
  Phone,
  Plus,
  Search,
  Send,
  Trash2,
  Undo2,
  UserCog,
} from 'lucide-react';
import {
  EmployeeRecord,
  EmployeeStoreData,
  LeadRecord,
  LeadStatus,
  SaveLeadInput,
} from '../../types/employee';
import { computeEmployeeStats } from '../../services/employeeStore';
import {
  sbCreateLead,
  sbDeleteLead,
  sbSubmitDraftLead,
  sbUpdateEmployeeProfile,
  sbUpdateLead,
  sbWithdrawLead,
} from '../../services/supabaseStore';
import {
  formatDate,
  formatINR,
  getEmailValidationError,
  getPhoneValidationError,
} from '../../utils/crypto';
import { UpLoomLogo } from '../UpLoomLogo';
import { ConfirmDialog, LeadStatusBadge, PortalModal } from './StatusBadge';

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

export const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({
  employee,
  store,
  onStoreChange,
  onLogout,
  onBackToSite,
}) => {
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

  const stats = useMemo(() => computeEmployeeStats(myLeads), [myLeads]);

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

  return (
    <div className="min-h-screen bg-[#FAFBFC] text-[#0B0F17] flex flex-col">
      {/* Top Portal Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UpLoomLogo size="sm" />
            <span className="hidden sm:inline-block h-5 w-px bg-gray-200" />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-uploom-50 border border-uploom-200 text-uploom-800 font-mono text-[10px] font-semibold uppercase tracking-wider shrink-0">
              {employee.department} Portal
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openProfileModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 hover:text-gray-950 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <UserCog className="w-4 h-4 text-uploom-600" />
              <span className="hidden sm:inline">Profile & Password</span>
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-950 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden md:inline">Website</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-uploom-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Greeting & CTA */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-uploom-700 mb-1">
              Welcome back · {employee.department} Team
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-950">
              {employee.fullName || employee.email}
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Save leads anytime as drafts — add an email or phone number when submitting for approval.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddLeadModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 active:scale-[0.99] rounded-full shadow-[0_4px_16px_-2px_rgba(0,209,178,0.4)] transition-all shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Lead</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
              Total Leads
            </p>
            <p className="text-2xl font-bold text-gray-950 font-mono mt-1">{stats.totalLeads}</p>
          </div>
          <div className="bg-white border border-gray-200/90 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
              Drafts
            </p>
            <p className="text-2xl font-bold text-gray-700 font-mono mt-1">{stats.draftLeads}</p>
          </div>
          <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-amber-700 font-semibold">
              Pending
            </p>
            <p className="text-2xl font-bold text-amber-700 font-mono mt-1">{stats.pendingLeads}</p>
          </div>
          <div className="bg-white border border-uploom-200 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-700 font-semibold">
              Approved
            </p>
            <p className="text-2xl font-bold text-uploom-700 font-mono mt-1">{stats.approvedLeads}</p>
          </div>
          <div className="bg-white border border-rose-200/80 rounded-2xl p-4 shadow-subtle">
            <p className="font-mono text-[10px] uppercase tracking-wider text-rose-600 font-semibold">
              Rejected
            </p>
            <p className="text-2xl font-bold text-rose-600 font-mono mt-1">{stats.rejectedLeads}</p>
          </div>
          <div className="bg-slate-950 text-white rounded-2xl p-4 shadow-card">
            <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-300 font-semibold">
              Total Payout
            </p>
            <p className="text-2xl font-bold font-mono mt-1">{formatINR(stats.totalPayable)}</p>
            <p className="text-[10px] font-mono text-gray-400 mt-0.5">
              Paid: {formatINR(stats.paidAmount)}
            </p>
          </div>
        </div>

        {inlineError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {inlineError}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gray-200">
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
                              ? 'Client Paid · Payout Processing'
                              : 'Payable after client payment'}
                          </span>
                          {lead.payoutNote && (
                            <span className="text-xs text-uploom-800">{lead.payoutNote}</span>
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
      </main>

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
              value={leadForm.estimatedValue}
              onChange={(e) => setLeadForm((p) => ({ ...p, estimatedValue: e.target.value }))}
              placeholder="e.g. ₹1.5 Lakhs"
              className="w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>

          <div>
            <label
              htmlFor="lead-req"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Requirements & Notes
            </label>
            <textarea
              id="lead-req"
              rows={4}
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
    </div>
  );
};
