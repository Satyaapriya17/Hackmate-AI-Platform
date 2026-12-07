import React, { useState } from 'react';
import { Check, Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import { RiskItem, RiskSeverity, RiskStatus } from '../../types/hackmate';
import { normalizeSeverityFromScore } from '../../utils/projectMetrics';
import {
  ProbabilityImpactMatrix,
  ProgressBarRow,
  StackedBarChart,
} from '../charts/HackmateCharts';
import { EmptyWorkspaceGuard } from './EmptyWorkspaceGuard';
import { WorkspaceShell } from './WorkspaceShell';

const CATEGORIES: RiskItem['category'][] = [
  'Team & Skills',
  'Schedule',
  'API & Data',
  'Infrastructure',
  'Scope',
  'Pitch',
];

export const RiskRadarModule: React.FC = () => {
  const {
    activeProject,
    activeMetrics,
    addRisk,
    updateRisk,
    deleteRisk,
    setRiskStatus,
  } = useHackmate();

  const [editingRiskId, setEditingRiskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [impact, setImpact] = useState('');
  const [category, setCategory] = useState<RiskItem['category']>('API & Data');
  const [probability, setProbability] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [impactLevel, setImpactLevel] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [severityOverride, setSeverityOverride] = useState<RiskSeverity | 'Auto'>('Auto');
  const [affectedEntity, setAffectedEntity] = useState('');
  const [mitigation, setMitigation] = useState('');
  const [status, setStatus] = useState<RiskStatus>('Active');

  if (!activeProject || !activeMetrics) {
    return (
      <WorkspaceShell
        title="Risk Radar"
        subtitle="Identify missing skills, overdue tasks, unresolved dependencies, workload imbalance, and custom project risks."
      >
        <EmptyWorkspaceGuard moduleName="Risk Radar" />
      </WorkspaceShell>
    );
  }

  const allRisks = activeMetrics.allRisks;
  const resolvedCount = activeMetrics.resolvedRisksCount;
  const mitigatedCount = activeMetrics.mitigatedRisksCount;
  const activeCount = activeMetrics.openRisksCount;
  const mitigationPct =
    allRisks.length > 0 ? Math.round((mitigatedCount / allRisks.length) * 100) : 100;

  const resetForm = () => {
    setEditingRiskId(null);
    setTitle('');
    setDescription('');
    setImpact('');
    setCategory('API & Data');
    setProbability(3);
    setImpactLevel(4);
    setSeverityOverride('Auto');
    setAffectedEntity('');
    setMitigation('');
    setStatus('Active');
  };

  const handleEditStart = (risk: RiskItem) => {
    setEditingRiskId(risk.id);
    setTitle(risk.title);
    setDescription(risk.description);
    setImpact(risk.impact);
    setCategory(risk.category);
    setProbability(risk.probability);
    setImpactLevel(risk.impactLevel);
    setSeverityOverride(risk.severity);
    setAffectedEntity(risk.affectedEntity || '');
    setMitigation(risk.mitigation);
    setStatus(risk.status);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !mitigation.trim()) return;

    const riskScore = probability * impactLevel;
    const computedSeverity =
      severityOverride === 'Auto' ? normalizeSeverityFromScore(riskScore) : severityOverride;

    const payload: Omit<RiskItem, 'id'> = {
      title: title.trim(),
      description: description.trim() || title.trim(),
      category,
      probability,
      impactLevel,
      riskScore,
      severity: computedSeverity,
      affectedEntity: affectedEntity.trim() || undefined,
      impact: impact.trim() || 'Could impact sprint delivery or live demonstration.',
      mitigation: mitigation.trim(),
      mitigated: status !== 'Active',
      status,
      source: 'manual',
    };

    if (editingRiskId) {
      updateRisk(editingRiskId, payload);
    } else {
      addRisk(payload);
    }
    resetForm();
  };

  const categoryBars = CATEGORIES.map((cat) => {
    const catRisks = allRisks.filter((r) => r.category === cat);
    const closed = catRisks.filter((r) => r.mitigated || r.status !== 'Active').length;
    const open = catRisks.length - closed;
    return {
      label: cat,
      primaryValue: closed,
      secondaryValue: open,
      maxValue: Math.max(1, allRisks.length),
      valueLabel: `${open} active · ${closed} closed`,
    };
  }).filter((b) => b.primaryValue + (b.secondaryValue ?? 0) > 0);

  return (
    <WorkspaceShell
      title="Risk Radar"
      subtitle="Live deterministic project risk detection paired with Probability × Impact scoring and mitigation controls."
    >
      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-[#172A43] text-[#F5EFE3] p-5">
          <div className="text-xs text-[#F5EFE3]/70">Total Active Risks</div>
          <div className="mt-1 font-display text-3xl font-bold tabular-nums">{activeCount}</div>
        </div>
        <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5">
          <div className="text-xs text-[#4A5F7A]">Critical Risks</div>
          <div className="mt-1 font-display text-3xl font-bold text-[#172A43] tabular-nums">
            {activeMetrics.criticalRisksCount}
          </div>
        </div>
        <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5">
          <div className="text-xs text-[#4A5F7A]">High Severity Risks</div>
          <div className="mt-1 font-display text-3xl font-bold text-[#172A43] tabular-nums">
            {activeMetrics.highRisksCount}
          </div>
        </div>
        <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5">
          <div className="text-xs text-[#4A5F7A]">Resolved / Mitigated</div>
          <div className="mt-1 font-display text-3xl font-bold text-[#172A43] tabular-nums">
            {Math.max(resolvedCount, mitigatedCount)}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Risk Charts, Matrix & Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#172A43]">
              Probability × Impact Risk Matrix
            </h2>
            <ProbabilityImpactMatrix risks={allRisks} />
          </div>

          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#172A43]">
              Severity &amp; Category Breakdown
            </h2>
            <ProgressBarRow
              label="Risk Resolution Progress"
              percent={mitigationPct}
              detail={`${mitigatedCount}/${allRisks.length}`}
            />
            <StackedBarChart
              items={categoryBars}
              primaryLegend="Mitigated / Resolved"
              secondaryLegend="Active"
              emptyMessage="No active or custom risks logged yet."
            />
          </div>

          {/* Add / Edit Risk Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#172A43]">
                {editingRiskId ? 'Edit Project Risk' : 'Log Custom Risk'}
              </h2>
              {editingRiskId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-[#4A5F7A] underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5F7A] mb-1">Risk Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Third-party webhook timeout"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5F7A] mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What scenario triggers this risk?"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A5F7A] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RiskItem['category'])}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                  Affected Task / Member (Optional)
                </label>
                <input
                  type="text"
                  value={affectedEntity}
                  onChange={(e) => setAffectedEntity(e.target.value)}
                  placeholder="e.g., Devon · API Sync"
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#4A5F7A] mb-1">
                  Probability (1-5)
                </label>
                <select
                  value={probability}
                  onChange={(e) => setProbability(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  aria-label="Probability"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#4A5F7A] mb-1">
                  Impact (1-5)
                </label>
                <select
                  value={impactLevel}
                  onChange={(e) => setImpactLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  aria-label="Impact level"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#4A5F7A] mb-1">
                  Severity
                </label>
                <select
                  value={severityOverride}
                  onChange={(e) => setSeverityOverride(e.target.value as RiskSeverity | 'Auto')}
                  aria-label="Severity"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  <option value="Auto">Auto (Score {probability * impactLevel})</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Elevated">Elevated</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                Impact Summary
              </label>
              <input
                type="text"
                value={impact}
                onChange={(e) => setImpact(e.target.value)}
                placeholder="What breaks if this occurs?"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                Recommended Mitigation Action
              </label>
              <textarea
                rows={2}
                required
                value={mitigation}
                onChange={(e) => setMitigation(e.target.value)}
                placeholder="Concrete fallback plan..."
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43] resize-none"
              />
            </div>

            <button
              type="submit"
              className="btn-coral w-full py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {editingRiskId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingRiskId ? 'Save Risk Changes' : 'Add Risk Guardrail'}
            </button>
          </form>
        </div>

        {/* Right: Auto-Detected & Custom Risk Cards */}
        <div className="lg:col-span-7 space-y-4">
          {allRisks.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-8 text-center text-sm text-[#4A5F7A]">
              No active risks detected for this project.
            </div>
          ) : (
            allRisks.map((risk) => {
              const isResolved = risk.status === 'Resolved' || risk.mitigated;
              return (
                <div
                  key={risk.id}
                  className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#4A5F7A]">
                        {risk.source === 'auto' ? 'Deterministic Rule' : 'Manual Entry'} ·{' '}
                        {risk.category} · {risk.severity} (P{risk.probability}×I{risk.impactLevel}=
                        {risk.riskScore}) ·{' '}
                        <strong className="text-[#172A43]">{risk.status}</strong>
                      </div>
                      <h3 className="mt-1 text-base sm:text-lg font-semibold text-[#172A43]">
                        {risk.title}
                      </h3>
                      {risk.affectedEntity && (
                        <div className="text-[11px] text-[#4A5F7A] mt-0.5">
                          Affected: {risk.affectedEntity}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {risk.source !== 'auto' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEditStart(risk)}
                            aria-label={`Edit risk ${risk.title}`}
                            className="p-1.5 rounded-lg bg-[#F5EFE3] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRisk(risk.id)}
                            aria-label={`Delete risk ${risk.title}`}
                            className="p-1.5 rounded-lg bg-[#F5EFE3] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      {isResolved ? (
                        <button
                          type="button"
                          onClick={() => setRiskStatus(risk.id, 'Active')}
                          className="px-3 py-1.5 rounded-xl bg-[#EAE0CE] hover:bg-[#DFD2BC] text-xs font-semibold text-[#172A43] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reopen
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setRiskStatus(risk.id, 'Resolved')}
                            className="px-3 py-1.5 rounded-xl bg-[#172A43] hover:bg-[#253E5E] text-xs font-semibold text-[#F5EFE3] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Resolve
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#394D66] leading-relaxed">
                    {risk.description}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[#172A43]/10 text-xs">
                    <div>
                      <span className="font-semibold text-[#172A43]">Impact: </span>
                      <span className="text-[#4A5F7A]">{risk.impact}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#172A43]">Recommended Action: </span>
                      <span className="text-[#4A5F7A]">{risk.mitigation}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
};
