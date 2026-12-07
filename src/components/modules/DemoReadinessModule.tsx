import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import { DemoCategory, DemoCheckItem, DemoCheckStatus } from '../../types/hackmate';
import { DEMO_CATEGORY_LABELS } from '../../utils/projectMetrics';
import {
  CircularReadinessGauge,
  ProgressBarRow,
  StackedBarChart,
  TaskStatusDonutChart,
} from '../charts/HackmateCharts';
import { EmptyWorkspaceGuard } from './EmptyWorkspaceGuard';
import { WorkspaceShell } from './WorkspaceShell';

export const DemoReadinessModule: React.FC = () => {
  const {
    activeProject,
    activeMetrics,
    addDemoCheck,
    updateDemoCheck,
    setDemoCheckStatus,
    deleteDemoCheck,
    navigate,
  } = useHackmate();

  const totalPitchSeconds =
    activeProject?.pitchSegments.reduce((sum, s) => sum + s.seconds, 0) ?? 180;

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  // Add / Edit Requirement Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [labelInput, setLabelInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<DemoCategory>('core-features');
  const [ownerInput, setOwnerInput] = useState('');
  const [statusInput, setStatusInput] = useState<DemoCheckStatus>('pending');
  const [notesInput, setNotesInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Filters
  const [filterCategory, setFilterCategory] = useState<DemoCategory | 'All'>('All');
  const [filterStatus, setFilterStatus] = useState<DemoCheckStatus | 'All'>('All');

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        if (prev + 1 >= totalPitchSeconds) {
          setIsRunning(false);
          return totalPitchSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, totalPitchSeconds]);

  if (!activeProject || !activeMetrics) {
    return (
      <WorkspaceShell
        title="Demo Readiness"
        subtitle="Track requirements across all 10 submission categories, measure readiness score, and rehearse your pitch."
      >
        <EmptyWorkspaceGuard moduleName="Demo Readiness" />
      </WorkspaceShell>
    );
  }

  const { demoReadiness } = activeMetrics;

  const resetForm = () => {
    setEditingId(null);
    setLabelInput('');
    setCategoryInput('core-features');
    setOwnerInput(activeProject.team[0]?.name || '');
    setStatusInput('pending');
    setNotesInput('');
    setFormError(null);
  };

  const startEditItem = (item: DemoCheckItem) => {
    const normalizedCategory: DemoCategory =
      (item.category as string) === 'feature' ? 'core-features' : item.category;
    const normalizedStatus: DemoCheckStatus =
      item.status ?? (item.completed ? 'completed' : 'pending');
    setEditingId(item.id);
    setLabelInput(item.label);
    setCategoryInput(normalizedCategory);
    setOwnerInput(item.owner || '');
    setStatusInput(normalizedStatus);
    setNotesInput(item.notes || '');
    setFormError(null);
  };

  const handleSaveRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelInput.trim()) {
      setFormError('Requirement title is required.');
      return;
    }
    const payload = {
      label: labelInput.trim(),
      category: categoryInput,
      owner: ownerInput.trim() || activeProject.team[0]?.name || 'Unassigned',
      status: statusInput,
      completed: statusInput === 'completed',
      notes: notesInput.trim() || undefined,
    };
    if (editingId) {
      updateDemoCheck(editingId, payload);
    } else {
      addDemoCheck(payload);
    }
    resetForm();
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  let cumulative = 0;
  let activeSegIndex = 0;
  for (let i = 0; i < activeProject.pitchSegments.length; i++) {
    cumulative += activeProject.pitchSegments[i].seconds;
    if (elapsedSeconds < cumulative) {
      activeSegIndex = i;
      break;
    }
    if (i === activeProject.pitchSegments.length - 1) {
      activeSegIndex = i;
    }
  }

  const normalizedChecklist = activeProject.demoChecklist.map((item) => {
    const normalizedCategory: DemoCategory =
      (item.category as string) === 'feature' ? 'core-features' : item.category;
    const normalizedStatus: DemoCheckStatus =
      item.status ?? (item.completed ? 'completed' : 'pending');
    return {
      ...item,
      category: normalizedCategory,
      status: normalizedStatus,
      completed: normalizedStatus === 'completed',
    };
  });

  const filteredChecklist = normalizedChecklist.filter((item) => {
    if (filterCategory !== 'All' && item.category !== filterCategory) return false;
    if (filterStatus !== 'All' && item.status !== filterStatus) return false;
    return true;
  });

  const statusDonutSegments = [
    { label: 'Completed', value: demoReadiness.completedCount, color: '#172A43' },
    { label: 'Pending', value: demoReadiness.pendingCount, color: '#7094BA' },
    { label: 'Blocked', value: demoReadiness.blockedCount, color: '#B7C7D8' },
  ];

  const categoryBreakdownBars = demoReadiness.categoryScores
    .filter((c) => c.total > 0)
    .map((c) => ({
      label: c.label,
      primaryValue: c.completed,
      secondaryValue: c.pending + c.blocked,
      maxValue: Math.max(1, c.total),
      valueLabel: `${c.completed}/${c.total} (${c.percent}%)`,
    }));

  const getCategoryLabel = (key: DemoCategory) =>
    DEMO_CATEGORY_LABELS.find((c) => c.key === key)?.label ?? key;

  return (
    <WorkspaceShell
      title="Demo Readiness"
      subtitle="Evaluate submission readiness across 10 engineering & pitch categories, resolve blockers, and rehearse stage timing."
    >
      {/* Top Score Gauge + Visual Analytics Row */}
      <div className="grid lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 rounded-3xl bg-[#172A43] text-[#F5EFE3] p-7 flex flex-col justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <CircularReadinessGauge
              percent={demoReadiness.overallScore}
              label="Demo Score"
              size={148}
            />
            <div className="space-y-2 text-center sm:text-left">
              <div className="text-xs text-[#F5EFE3]/70">Calculated Demo Readiness</div>
              <div className="text-sm text-[#F5EFE3]/90 leading-relaxed">
                Computed dynamically from entered requirements, sprint tasks, team coverage, and{' '}
                <span className="font-mono font-semibold">
                  {demoReadiness.outstandingIssuesCount}
                </span>{' '}
                open issues.
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F5EFE3]/15 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#F5EFE3]/10 p-2.5">
              <div className="text-[11px] text-[#F5EFE3]/70">Completed</div>
              <div className="font-mono text-lg font-bold tabular-nums">
                {demoReadiness.completedCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#F5EFE3]/10 p-2.5">
              <div className="text-[11px] text-[#F5EFE3]/70">Pending</div>
              <div className="font-mono text-lg font-bold tabular-nums">
                {demoReadiness.pendingCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#F5EFE3]/10 p-2.5">
              <div className="text-[11px] text-[#F5EFE3]/70">Blocked</div>
              <div className="font-mono text-lg font-bold tabular-nums">
                {demoReadiness.blockedCount}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Requirement Status Distribution
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                Completed vs pending vs blocked verification items
              </p>
            </div>
            <span className="text-xs font-mono text-[#4A5F7A] tabular-nums">
              {demoReadiness.totalCount} checks
            </span>
          </div>
          <TaskStatusDonutChart
            segments={statusDonutSegments}
            centerLabel="Completed"
            emptyMessage="No readiness requirements added yet. Log checklist requirements below to calculate readiness."
          />
        </div>
      </div>

      {/* Category Progress Indicators & Breakdown Bar Chart */}
      <div className="grid lg:grid-cols-12 gap-6 mb-6">
        <section className="lg:col-span-7 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Category-Wise Readiness Progress
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                All 10 hackathon evaluation categories tracked from entered items
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
            {demoReadiness.categoryScores.map((cat) => (
              <ProgressBarRow
                key={cat.category}
                label={cat.label}
                percent={cat.percent}
                detail={cat.total > 0 ? `${cat.completed}/${cat.total}` : '0 items'}
              />
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#172A43]">
              Readiness Breakdown Chart
            </h2>
            <p className="text-xs text-[#4A5F7A]">
              Completed vs remaining checks in active categories
            </p>
          </div>
          <StackedBarChart
            items={categoryBreakdownBars}
            primaryLegend="Completed"
            secondaryLegend="Pending / Blocked"
            emptyMessage="Add readiness items across categories to visualize your breakdown chart."
          />
        </section>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Missing Requirements, Recommended Actions & Rehearsal Timer */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#172A43]">
                Missing Requirements &amp; Final Submission Checklist
              </h2>
              <span className="text-xs font-mono text-[#4A5F7A] tabular-nums">
                {demoReadiness.missingRequirements.length} open
              </span>
            </div>
            {demoReadiness.missingRequirements.length === 0 ? (
              <p className="text-xs text-[#394D66]">
                Every entered project, testing, documentation, and presentation requirement is
                verified completed.
              </p>
            ) : (
              <ul className="space-y-2 text-xs text-[#394D66]">
                {demoReadiness.missingRequirements.slice(0, 8).map((req) => (
                  <li
                    key={req}
                    className="px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/10"
                  >
                    {req}
                  </li>
                ))}
              </ul>
            )}

            {demoReadiness.recommendedActions.length > 0 && (
              <div className="pt-3 border-t border-[#172A43]/10 space-y-2">
                <div className="text-xs font-semibold text-[#172A43]">
                  Actionable Recommendations
                </div>
                <div className="space-y-2">
                  {demoReadiness.recommendedActions.map((act) => (
                    <button
                      key={act.label}
                      type="button"
                      onClick={() => navigate(act.route)}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#EAE0CE] hover:bg-[#DFD2BC] text-xs font-medium text-[#172A43] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span>{act.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Pitch Rehearsal Clock */}
          <div className="rounded-3xl bg-[#172A43] text-[#F5EFE3] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#F5EFE3]/70">Live Stage Rehearsal Timer</span>
              <span className="text-xs font-mono text-[#F5EFE3]/75 tabular-nums">
                Target {formatClock(totalPitchSeconds)}
              </span>
            </div>

            <div className="font-mono text-4xl font-semibold tracking-tight tabular-nums">
              {formatClock(elapsedSeconds)}
            </div>

            <div className="h-2 rounded-full bg-[#F5EFE3]/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F5EFE3] transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((elapsedSeconds / Math.max(1, totalPitchSeconds)) * 100)
                  )}%`,
                }}
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="btn-coral px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isRunning ? 'Pause Rehearsal' : 'Start Rehearsal'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setElapsedSeconds(0);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#F5EFE3]/12 hover:bg-[#F5EFE3]/20 text-sm font-medium text-[#F5EFE3] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </div>
          </div>

          {/* Pitch Script Sequencer */}
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-3">
            <div className="text-sm font-semibold text-[#172A43]">Pitch Script Sequencer</div>
            <div className="space-y-2.5">
              {activeProject.pitchSegments.map((seg, idx) => {
                const isActive = idx === activeSegIndex;
                return (
                  <div
                    key={seg.title}
                    className={`rounded-xl p-3.5 border transition-colors ${
                      isActive
                        ? 'bg-[#172A43] text-[#F5EFE3] border-[#172A43]'
                        : 'bg-[#F5EFE3] text-[#172A43] border-[#172A43]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>
                        0{idx + 1}. {seg.title}
                      </span>
                      <span className="font-mono tabular-nums">{seg.seconds}s</span>
                    </div>
                    <p
                      className={`mt-1 text-xs leading-relaxed ${
                        isActive ? 'text-[#F5EFE3]/82' : 'text-[#4A5F7A]'
                      }`}
                    >
                      {seg.cue}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Requirement CRUD Form + Categorized Verification Checklist */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#172A43]">
                {editingId ? 'Edit Readiness Requirement' : 'Add Readiness Requirement'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-[#4A5F7A] underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveRequirement} className="space-y-3">
              {formError && (
                <div
                  role="alert"
                  className="px-3 py-2 rounded-xl bg-[#172A43] text-[#F5EFE3] text-xs"
                >
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#172A43] mb-1">
                  Requirement / Deliverable Title *
                </label>
                <input
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder="e.g., Deploy production demo URL and test mobile view"
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172A43] mb-1">
                    Category
                  </label>
                  <select
                    aria-label="Requirement category"
                    value={categoryInput}
                    onChange={(e) => setCategoryInput(e.target.value as DemoCategory)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                  >
                    {DEMO_CATEGORY_LABELS.map((cat) => (
                      <option key={cat.key} value={cat.key}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172A43] mb-1">
                    Owner
                  </label>
                  <input
                    type="text"
                    list="demo-owner-suggestions"
                    value={ownerInput}
                    onChange={(e) => setOwnerInput(e.target.value)}
                    placeholder={activeProject.team[0]?.name || 'Member name'}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                  />
                  <datalist id="demo-owner-suggestions">
                    {activeProject.team.map((m) => (
                      <option key={m.id} value={m.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172A43] mb-1">
                    Status
                  </label>
                  <select
                    aria-label="Requirement status"
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value as DemoCheckStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172A43] mb-1">
                  Verification Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Evidence link, test result, or blocker reason..."
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn-coral px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingId ? 'Save Requirement' : 'Add Requirement'}
                </button>
              </div>
            </form>
          </div>

          {/* Checklist Filter & Items */}
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#172A43]">
                Demo Readiness Verification Checklist ({filteredChecklist.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter checklist by category"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value as DemoCategory | 'All')}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F5EFE3] border border-[#172A43]/15 text-xs text-[#172A43]"
                >
                  <option value="All">All Categories</option>
                  {DEMO_CATEGORY_LABELS.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter checklist by status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as DemoCheckStatus | 'All')}
                  className="px-2.5 py-1.5 rounded-lg bg-[#F5EFE3] border border-[#172A43]/15 text-xs text-[#172A43]"
                >
                  <option value="All">All Statuses</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
            </div>

            {filteredChecklist.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#4A5F7A] border border-dashed border-[#172A43]/18 rounded-2xl">
                {normalizedChecklist.length === 0
                  ? 'No readiness checks entered yet. Add your first verification item above to start measuring Demo Readiness.'
                  : 'No checklist items match your selected category or status filter.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredChecklist.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#F5EFE3] border border-[#172A43]/10 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            setDemoCheckStatus(
                              item.id,
                              item.status === 'completed' ? 'pending' : 'completed'
                            )
                          }
                          aria-label={`Toggle completion for ${item.label}`}
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            item.status === 'completed'
                              ? 'bg-[#172A43] border-[#172A43] text-[#F5EFE3]'
                              : 'bg-[#FAF7F0] border-[#172A43]/25'
                          }`}
                        >
                          {item.status === 'completed' && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#172A43]">{item.label}</div>
                          <div className="text-xs text-[#4A5F7A] mt-0.5">
                            {getCategoryLabel(item.category)} · Owner: {item.owner}
                          </div>
                          {item.notes && (
                            <div className="text-xs text-[#394D66] mt-1">{item.notes}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          aria-label={`Status for ${item.label}`}
                          value={item.status}
                          onChange={(e) =>
                            setDemoCheckStatus(item.id, e.target.value as DemoCheckStatus)
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FAF7F0] border border-[#172A43]/18 text-xs font-medium text-[#172A43] cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="completed">Completed</option>
                          <option value="blocked">Blocked</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => startEditItem(item)}
                          aria-label={`Edit ${item.label}`}
                          className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDemoCheck(item.id)}
                          aria-label={`Delete ${item.label}`}
                          className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
};
