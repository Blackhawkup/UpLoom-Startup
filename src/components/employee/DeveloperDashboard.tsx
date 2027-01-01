import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react';
import {
  DeveloperProjectRecord,
  EmployeeRecord,
  EmployeeStoreData,
  ProjectStageRecord,
} from '../../types/employee';
import { sbFetchDeveloperProjects, sbFetchProjectStages } from '../../services/projectStore';
import { sbUpdateEmployeeProfile } from '../../services/supabaseStore';
import { formatDate, getEmailValidationError, getPhoneValidationError } from '../../utils/crypto';
import { ProjectTimeline } from './ProjectTimeline';
import { PortalModal } from './StatusBadge';
import { PortalNavGroup, PortalShell } from './PortalShell';

interface DeveloperDashboardProps {
  developer: EmployeeRecord;
  store: EmployeeStoreData;
  onStoreChange: (nextStore: EmployeeStoreData) => void;
  onLogout: () => void;
  onBackToSite: () => void;
}

type DeveloperTab = 'overview' | 'projects';

export const DeveloperDashboard: React.FC<DeveloperDashboardProps> = ({
  developer,
  onStoreChange,
  onLogout,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<DeveloperTab>('overview');
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<DeveloperProjectRecord[]>([]);
  const [stages, setStages] = useState<ProjectStageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Profile & Password Modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState(developer.fullName);
  const [profileEmail, setProfileEmail] = useState(developer.email);
  const [profilePhone, setProfilePhone] = useState(developer.phone);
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

  const loadWorkspace = async () => {
    setLoading(true);
    setLoadError(null);
    const [projRes, stageRes] = await Promise.all([
      sbFetchDeveloperProjects(),
      sbFetchProjectStages(),
    ]);
    if (!projRes.ok) {
      setLoadError(projRes.error);
    } else {
      setProjects(projRes.projects);
    }
    if (stageRes.ok) {
      setStages(stageRes.stages);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadWorkspace();
  }, []);

  const stagesByProject = useMemo(() => {
    const map = new Map<string, ProjectStageRecord[]>();
    for (const stage of stages) {
      const list = map.get(stage.leadId) || [];
      list.push(stage);
      map.set(stage.leadId, list);
    }
    return map;
  }, [stages]);

  const handleStagesChange = (leadId: string, nextLeadStages: ProjectStageRecord[]) => {
    setStages((prev) => [...prev.filter((s) => s.leadId !== leadId), ...nextLeadStages]);
  };

  const stats = useMemo(() => {
    const assignedIds = new Set(projects.map((p) => p.id));
    const relevantStages = stages.filter((s) => assignedIds.has(s.leadId));
    const completedStages = relevantStages.filter((s) => s.isDone).length;
    const completedProjects = projects.filter((p) => {
      const list = stagesByProject.get(p.id) || [];
      return list.length > 0 && list.every((s) => s.isDone);
    }).length;
    return {
      totalProjects: projects.length,
      completedProjects,
      totalStages: relevantStages.length,
      completedStages,
      pendingStages: Math.max(0, relevantStages.length - completedStages),
    };
  }, [projects, stages, stagesByProject]);

  const openProfileModal = () => {
    setProfileName(developer.fullName);
    setProfileEmail(developer.email);
    setProfilePhone(developer.phone);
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
      const res = await sbUpdateEmployeeProfile(developer.id, {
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
          id: 'projects',
          label: 'Assigned Projects',
          icon: <FolderKanban className="w-4 h-4" />,
          badge:
            projects.length > 0 ? { value: projects.length, tone: 'sky' } : undefined,
        },
      ],
    },
  ];

  const pageMeta: Record<DeveloperTab, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview',
      subtitle: 'Snapshot of your assigned projects and stage completion progress.',
    },
    projects: {
      title: 'Assigned Projects',
      subtitle: 'Set up timeline stages, reorder steps, and mark stages done as you build.',
    },
  };

  return (
    <PortalShell
      roleLabel="Developer Portal"
      roleBadgeClassName="bg-sky-950 text-white"
      avatarClassName="bg-sky-50 border-sky-200 text-sky-800"
      userName={developer.fullName || 'Developer'}
      userEmail={developer.email}
      navGroups={navGroups}
      activeId={activeTab}
      onSelect={(id) => {
        setActiveTab(id as DeveloperTab);
        if (id === 'projects') setFocusedProjectId(null);
      }}
      pageTitle={pageMeta[activeTab].title}
      pageSubtitle={pageMeta[activeTab].subtitle}
      onProfileClick={openProfileModal}
      onBackToSite={onBackToSite}
      onLogout={onLogout}
      headerAction={
        <button
          type="button"
          onClick={() => void loadWorkspace()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      }
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-uploom-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {loadError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center space-y-3">
          <div className="w-7 h-7 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-mono text-xs uppercase tracking-wider text-gray-500">
            Loading assigned projects...
          </p>
        </div>
      ) : activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white border border-gray-200/90 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                Assigned Projects
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-gray-950 font-mono mt-1.5">
                {stats.totalProjects}
              </p>
            </div>
            <div className="bg-white border border-sky-200/80 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-sky-700 font-semibold">
                Pending Stages
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-sky-700 font-mono mt-1.5">
                {stats.pendingStages}
              </p>
            </div>
            <div className="bg-white border border-uploom-200 rounded-2xl p-4 sm:p-5 shadow-subtle">
              <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-700 font-semibold">
                Stages Done
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-uploom-700 font-mono mt-1.5">
                {stats.completedStages}
              </p>
            </div>
            <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-5 shadow-card">
              <p className="font-mono text-[10px] uppercase tracking-wider text-uploom-300 font-semibold">
                Projects Finished
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-mono mt-1.5">
                {stats.completedProjects}
              </p>
            </div>
          </div>

          {/* Quick Project List */}
          {projects.length === 0 ? (
            <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-10 text-center">
              <FolderKanban className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <h2 className="text-base font-bold text-gray-900">No projects assigned yet</h2>
              <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                Once the UpLoom admin assigns an approved project to you, it will appear here.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-gray-200/90 rounded-2xl shadow-subtle overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-gray-950">Your Projects</h2>
                <button
                  type="button"
                  onClick={() => {
                    setFocusedProjectId(null);
                    setActiveTab('projects');
                  }}
                  className="text-xs font-semibold text-sky-700 hover:underline"
                >
                  Open All
                </button>
              </div>
              <div className="divide-y divide-gray-100">
                {projects.map((project) => {
                  const list = stagesByProject.get(project.id) || [];
                  const done = list.filter((s) => s.isDone).length;
                  const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
                  const title = project.clientName || project.companyName || 'Assigned Project';
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        setFocusedProjectId(project.id);
                        setActiveTab('projects');
                      }}
                      className="w-full text-left px-5 py-4 hover:bg-[#FAFBFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-gray-950 truncate">{title}</span>
                          {project.companyName && project.clientName && (
                            <span className="text-xs text-gray-500">{project.companyName}</span>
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
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-sky-600 shrink-0 transition-transform group-hover:translate-x-0.5 self-end sm:self-center" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
          <FolderKanban className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <h2 className="text-base font-bold text-gray-900">No projects assigned yet</h2>
          <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
            Once the UpLoom admin assigns an approved project to you, it will appear here so you can create and update its timeline stages.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {focusedProjectId && projects.length > 1 && (
            <button
              type="button"
              onClick={() => setFocusedProjectId(null)}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              Show all {projects.length} assigned projects
            </button>
          )}
          {(focusedProjectId
            ? projects.filter((p) => p.id === focusedProjectId)
            : projects
          ).map((project) => {
            const title = project.clientName || project.companyName || 'Assigned Project';
            const projectStageList = stagesByProject.get(project.id) || [];
            return (
              <section
                key={project.id}
                className="bg-white border border-gray-200/90 rounded-2xl shadow-subtle overflow-hidden"
              >
                <div className="p-4 sm:p-5 border-b border-gray-100 bg-[#FAFBFC]/60 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <h2 className="text-base sm:text-lg font-bold text-gray-950 truncate">
                        {title}
                      </h2>
                      {project.companyName && project.clientName && (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                          <Building2 className="w-3.5 h-3.5" />
                          <span>{project.companyName}</span>
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-gray-500">
                      Assigned {formatDate(project.assignedAt)}
                    </span>
                  </div>

                  {project.requirements && (
                    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line bg-white border border-gray-100 rounded-xl p-3">
                      {project.requirements}
                    </p>
                  )}
                </div>

                <div className="p-4 sm:p-5">
                  <ProjectTimeline
                    leadId={project.id}
                    stages={projectStageList}
                    canEdit={true}
                    onStagesChange={handleStagesChange}
                    onShowToast={showToast}
                  />
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Profile & Password Modal */}
      <PortalModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Profile & Password"
        subtitle="Update your contact details or reset your account password."
      >
        <form onSubmit={handleSaveProfile} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="dev-prof-name"
              className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
            >
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="dev-prof-name"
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
                htmlFor="dev-prof-email"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Personal Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="dev-prof-email"
                type="email"
                required
                value={profileEmail}
                onChange={(e) => {
                  setProfileEmail(e.target.value);
                  if (profileError) setProfileError(null);
                }}
                aria-invalid={Boolean(profileEmailHint)}
                className={`w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
                  profileEmailHint
                    ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-gray-200 focus:ring-uploom-500/30 focus:border-uploom-500'
                }`}
              />
              <p
                className={`text-[11px] mt-1 ${
                  profileEmailHint ? 'text-rose-600' : 'text-gray-500'
                }`}
              >
                {profileEmailHint || 'Add your personal email address.'}
              </p>
            </div>

            <div>
              <label
                htmlFor="dev-prof-phone"
                className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
              >
                Personal Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                id="dev-prof-phone"
                type="tel"
                inputMode="tel"
                required
                value={profilePhone}
                onChange={(e) => {
                  setProfilePhone(e.target.value);
                  if (profileError) setProfileError(null);
                }}
                aria-invalid={Boolean(profilePhoneHint)}
                className={`w-full px-3.5 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
                  profilePhoneHint
                    ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                    : 'border-gray-200 focus:ring-uploom-500/30 focus:border-uploom-500'
                }`}
              />
              <p
                className={`text-[11px] mt-1 ${
                  profilePhoneHint ? 'text-rose-600' : 'text-gray-500'
                }`}
              >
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
    </PortalShell>
  );
};
