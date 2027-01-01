import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Edit3,
  ListChecks,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ProjectStageRecord } from '../../types/employee';
import {
  sbCreateProjectStage,
  sbDeleteProjectStage,
  sbSeedDefaultStages,
  sbSwapProjectStageOrder,
  sbToggleProjectStageDone,
  sbUpdateProjectStage,
} from '../../services/projectStore';
import { formatDateTime } from '../../utils/crypto';

interface ProjectTimelineProps {
  leadId: string;
  stages: ProjectStageRecord[];
  canEdit: boolean;
  onStagesChange: (leadId: string, nextStages: ProjectStageRecord[]) => void;
  onShowToast?: (msg: string) => void;
  compact?: boolean;
}

export const ProjectTimeline: React.FC<ProjectTimelineProps> = ({
  leadId,
  stages,
  canEdit,
  onStagesChange,
  onShowToast,
  compact = false,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [addingOpen, setAddingOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const sortedStages = [...stages].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const doneCount = sortedStages.filter((s) => s.isDone).length;
  const totalCount = sortedStages.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const notify = (msg: string) => {
    if (onShowToast) onShowToast(msg);
  };

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || busyId) return;
    setError(null);

    const trimmed = newTitle.trim();
    if (!trimmed) {
      setError('Please enter a stage name.');
      return;
    }

    const nextOrder =
      sortedStages.length > 0
        ? Math.max(...sortedStages.map((s) => s.sortOrder)) + 1
        : 0;

    setBusyId('add');
    try {
      const res = await sbCreateProjectStage({
        leadId,
        title: trimmed,
        description: newDesc.trim(),
        sortOrder: nextOrder,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onStagesChange(leadId, [...sortedStages, res.stage]);
      setNewTitle('');
      setNewDesc('');
      setAddingOpen(false);
      notify(`Added stage "${res.stage.title}"`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDefaults = async () => {
    if (!canEdit || busyId) return;
    setError(null);
    setBusyId('seed');
    try {
      const startOrder =
        sortedStages.length > 0
          ? Math.max(...sortedStages.map((s) => s.sortOrder)) + 1
          : 0;
      const res = await sbSeedDefaultStages(leadId, startOrder);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onStagesChange(leadId, [...sortedStages, ...res.stages]);
      notify('Default project stages created.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleDone = async (stage: ProjectStageRecord) => {
    if (!canEdit || busyId) return;
    setError(null);
    setBusyId(stage.id);
    try {
      const res = await sbToggleProjectStageDone(stage.id, !stage.isDone);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const next = sortedStages.map((s) => (s.id === stage.id ? res.stage : s));
      onStagesChange(leadId, next);
      notify(res.stage.isDone ? `Marked "${stage.title}" as done.` : `Reopened "${stage.title}".`);
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (stage: ProjectStageRecord) => {
    setEditingStageId(stage.id);
    setEditTitle(stage.title);
    setEditDesc(stage.description);
    setError(null);
  };

  const handleSaveEdit = async (stage: ProjectStageRecord) => {
    if (!canEdit || busyId) return;
    setError(null);
    if (!editTitle.trim()) {
      setError('Stage name cannot be empty.');
      return;
    }
    setBusyId(stage.id);
    try {
      const res = await sbUpdateProjectStage(stage.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const next = sortedStages.map((s) => (s.id === stage.id ? res.stage : s));
      onStagesChange(leadId, next);
      setEditingStageId(null);
      notify('Stage updated.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!canEdit || busyId) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedStages.length) return;

    const a = sortedStages[index];
    const b = sortedStages[targetIndex];
    setError(null);
    setBusyId(a.id);
    try {
      const res = await sbSwapProjectStageOrder(a, b);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const nextOrderA = b.sortOrder === a.sortOrder ? a.sortOrder + 1 : b.sortOrder;
      const nextOrderB = a.sortOrder;
      const next = sortedStages.map((s) => {
        if (s.id === a.id) return { ...s, sortOrder: nextOrderA };
        if (s.id === b.id) return { ...s, sortOrder: nextOrderB };
        return s;
      });
      onStagesChange(leadId, next);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (stage: ProjectStageRecord) => {
    if (!canEdit || busyId) return;
    setError(null);
    setBusyId(stage.id);
    try {
      const res = await sbDeleteProjectStage(stage.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onStagesChange(
        leadId,
        sortedStages.filter((s) => s.id !== stage.id)
      );
      notify(`Removed stage "${stage.title}".`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Header & Progress Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <ListChecks className="w-4 h-4 text-uploom-600 shrink-0" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-gray-700">
            Project Timeline
          </span>
          {totalCount > 0 ? (
            <span
              className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                doneCount === totalCount
                  ? 'bg-uploom-50 text-uploom-800 border-uploom-200'
                  : 'bg-gray-100 text-gray-700 border-gray-200'
              }`}
            >
              {doneCount}/{totalCount} done · {progressPct}%
            </span>
          ) : (
            <span className="font-mono text-[10px] text-gray-400 uppercase tracking-wider">
              Not started
            </span>
          )}
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            {totalCount === 0 && (
              <button
                type="button"
                disabled={busyId !== null}
                onClick={handleSeedDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-uploom-900 bg-uploom-50 hover:bg-uploom-100 border border-uploom-200 disabled:opacity-50 rounded-lg transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-uploom-600" />
                <span>{busyId === 'seed' ? 'Setting up...' : 'Use Default Stages'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setAddingOpen((prev) => !prev);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-lg transition-colors"
            >
              {addingOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{addingOpen ? 'Close' : 'Add Stage'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      {totalCount > 0 && (
        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-uploom-500 to-emerald-400 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
          {error}
        </div>
      )}

      {/* Add Stage Form */}
      {canEdit && addingOpen && (
        <form
          onSubmit={handleAddStage}
          className="p-3.5 rounded-xl bg-[#FAFBFC] border border-uploom-200 space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Stage title (e.g. Wireframes, Backend API, QA)"
              maxLength={120}
              className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Optional short note or deliverable"
              maxLength={500}
              className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setAddingOpen(false);
                setNewTitle('');
                setNewDesc('');
              }}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 bg-white border border-gray-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{busyId === 'add' ? 'Adding...' : 'Save Stage'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Stage List / Vertical Stepper */}
      {totalCount === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-gray-200 bg-[#FAFBFC] text-center">
          <p className="text-xs sm:text-sm text-gray-500">
            {canEdit
              ? 'No stages set up yet. Click "Use Default Stages" for a quick 5-step timeline or add custom stages.'
              : 'The project timeline has not been set up yet. Stages will appear here once added by the team.'}
          </p>
        </div>
      ) : (
        <ol className="relative space-y-2.5">
          {sortedStages.map((stage, idx) => {
            const isEditing = editingStageId === stage.id;
            const isBusy = busyId === stage.id;
            const isLast = idx === sortedStages.length - 1;

            return (
              <li key={stage.id} className="relative flex items-start gap-3">
                {/* Vertical connector line */}
                {!isLast && (
                  <span
                    className={`absolute left-[13px] top-7 bottom-[-12px] w-0.5 ${
                      stage.isDone ? 'bg-uploom-400' : 'bg-gray-200'
                    }`}
                    aria-hidden="true"
                  />
                )}

                {/* Check / Step indicator */}
                {canEdit ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleDone(stage)}
                    title={stage.isDone ? 'Mark as not done' : 'Mark stage as done'}
                    aria-label={
                      stage.isDone
                        ? `Mark "${stage.title}" as not done`
                        : `Mark "${stage.title}" as done`
                    }
                    className={`relative z-10 mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 transition-all ${
                      stage.isDone
                        ? 'bg-uploom-500 border-uploom-500 text-slate-950 shadow-sm hover:bg-uploom-400'
                        : 'bg-white border-gray-300 text-gray-400 hover:border-uploom-500 hover:text-uploom-600'
                    } ${isBusy ? 'opacity-50' : ''}`}
                  >
                    {stage.isDone ? (
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    ) : (
                      <span className="font-mono text-[11px] font-bold">{idx + 1}</span>
                    )}
                  </button>
                ) : (
                  <div
                    className={`relative z-10 mt-0.5 w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 ${
                      stage.isDone
                        ? 'bg-uploom-500 border-uploom-500 text-slate-950'
                        : 'bg-white border-gray-300 text-gray-500'
                    }`}
                  >
                    {stage.isDone ? (
                      <Check className="w-4 h-4 stroke-[2.75]" />
                    ) : (
                      <span className="font-mono text-[11px] font-bold">{idx + 1}</span>
                    )}
                  </div>
                )}

                {/* Stage Content */}
                <div
                  className={`flex-1 min-w-0 rounded-xl border p-3 transition-colors ${
                    stage.isDone
                      ? 'bg-uploom-50/40 border-uploom-200/80'
                      : 'bg-white border-gray-200/90'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        maxLength={120}
                        className="w-full px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                      />
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Optional description"
                        maxLength={500}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingStageId(null)}
                          className="px-2.5 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveEdit(stage)}
                          className="px-3 py-1 text-xs font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 rounded-lg"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              stage.isDone ? 'text-uploom-950' : 'text-gray-900'
                            }`}
                          >
                            {stage.title}
                          </span>
                          {stage.isDone ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-uploom-100 text-uploom-900">
                              <CheckCircle2 className="w-3 h-3 text-uploom-700" />
                              Done
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                              Pending
                            </span>
                          )}
                        </div>
                        {stage.description && (
                          <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                            {stage.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-400 mt-1.5 font-mono">
                          {stage.isDone && stage.completedAt ? (
                            <span className="text-uploom-700">
                              Completed {formatDateTime(stage.completedAt)}
                              {stage.completedByName ? ` · ${stage.completedByName}` : ''}
                            </span>
                          ) : (
                            stage.createdByName && <span>Added by {stage.createdByName}</span>
                          )}
                        </div>
                      </div>

                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleDone(stage)}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors ${
                              stage.isDone
                                ? 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                                : 'bg-uploom-500 border-uploom-500 text-slate-950 hover:bg-uploom-400'
                            }`}
                          >
                            {stage.isDone ? 'Undo' : 'Mark Done'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || idx === 0}
                            onClick={() => handleMove(idx, -1)}
                            title="Move up"
                            aria-label="Move stage up"
                            className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 rounded-md transition-colors"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || idx === sortedStages.length - 1}
                            onClick={() => handleMove(idx, 1)}
                            title="Move down"
                            aria-label="Move stage down"
                            className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 rounded-md transition-colors"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(stage)}
                            title="Edit stage"
                            aria-label="Edit stage"
                            className="p-1 text-gray-400 hover:text-uploom-700 hover:bg-uploom-50 rounded-md transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(stage)}
                            title="Delete stage"
                            aria-label="Delete stage"
                            className="p-1 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};
