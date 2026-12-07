import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Columns,
  Eye,
  Link2,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import { IdeaConcept } from '../../types/hackmate';
import { calculateIdeaCompatibility, getMemberSkillsList } from '../../utils/projectMetrics';
import { StackedBarChart } from '../charts/HackmateCharts';
import { EmptyWorkspaceGuard } from './EmptyWorkspaceGuard';
import { WorkspaceShell } from './WorkspaceShell';

export const IdeaGeneratorModule: React.FC = () => {
  const {
    activeProject,
    updateIdeaGeneratorBrief,
    addIdeaConcept,
    addIdeaConceptsBatch,
    toggleIdeaSelected,
    toggleIdeaSaved,
    connectIdeaToProject,
  } = useHackmate();

  // Form inputs (shared cleanly from project & team skills without inventing data)
  const teamSkillSummary = useMemo(() => {
    if (!activeProject) return '';
    const unique = new Set<string>();
    activeProject.team.forEach((m) =>
      getMemberSkillsList(m).forEach((s) => unique.add(s.name))
    );
    return Array.from(unique).join(', ');
  }, [activeProject]);

  const [problemStatement, setProblemStatement] = useState(
    activeProject?.ideaGeneratorBrief?.problemStatement ?? activeProject?.problemStatement ?? ''
  );
  const [description, setDescription] = useState(
    activeProject?.ideaGeneratorBrief?.description ?? activeProject?.projectDescription ?? ''
  );
  const [theme, setTheme] = useState(
    activeProject?.ideaGeneratorBrief?.theme ?? activeProject?.track ?? ''
  );
  const [targetAudience, setTargetAudience] = useState(
    activeProject?.ideaGeneratorBrief?.targetAudience ?? ''
  );
  const [preferredTech, setPreferredTech] = useState(
    activeProject?.ideaGeneratorBrief?.preferredTech ?? ''
  );
  const [availableSkills, setAvailableSkills] = useState(
    activeProject?.ideaGeneratorBrief?.availableSkills || teamSkillSummary
  );
  const [timeAvailable, setTimeAvailable] = useState(
    activeProject?.ideaGeneratorBrief?.timeAvailable ??
      (activeProject ? `${activeProject.durationHours} Hours` : '36 Hours')
  );
  const [complexityPreference, setComplexityPreference] = useState<
    'Focused' | 'Moderate' | 'Ambitious'
  >(activeProject?.ideaGeneratorBrief?.complexityPreference ?? 'Moderate');

  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [detailIdea, setDetailIdea] = useState<IdeaConcept | null>(null);

  // Manual Entry fallback form
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualProblem, setManualProblem] = useState('');
  const [manualSolution, setManualSolution] = useState('');
  const [manualUsers, setManualUsers] = useState('');
  const [manualFeatures, setManualFeatures] = useState('');
  const [manualInnovation, setManualInnovation] = useState('');
  const [manualStack, setManualStack] = useState('React, TypeScript, Express');
  const [manualApproach, setManualApproach] = useState('');
  const [manualImpact, setManualImpact] = useState('');
  const [manualComplexity, setManualComplexity] = useState<'Focused' | 'Moderate' | 'Ambitious'>(
    'Focused'
  );
  const [manualFeasibility, setManualFeasibility] = useState<'High' | 'Medium' | 'Exploratory'>(
    'High'
  );

  useEffect(() => {
    if (!activeProject) return;
    setProblemStatement(
      activeProject.ideaGeneratorBrief?.problemStatement || activeProject.problemStatement || ''
    );
    setDescription(
      activeProject.ideaGeneratorBrief?.description || activeProject.projectDescription || ''
    );
    setTheme(activeProject.ideaGeneratorBrief?.theme || activeProject.track || '');
    setTargetAudience(activeProject.ideaGeneratorBrief?.targetAudience || '');
    setPreferredTech(activeProject.ideaGeneratorBrief?.preferredTech || '');
    setAvailableSkills(activeProject.ideaGeneratorBrief?.availableSkills || teamSkillSummary);
    setTimeAvailable(
      activeProject.ideaGeneratorBrief?.timeAvailable || `${activeProject.durationHours} Hours`
    );
    setComplexityPreference(activeProject.ideaGeneratorBrief?.complexityPreference || 'Moderate');
  }, [activeProject, teamSkillSummary]);

  if (!activeProject) {
    return (
      <WorkspaceShell
        title="AI Idea Generator"
        subtitle="Generate distinct structured hackathon concepts, compare feasibility vs team compatibility, and select your MVP."
      >
        <EmptyWorkspaceGuard moduleName="AI Idea Generator" />
      </WorkspaceShell>
    );
  }

  const runGenerateIdeas = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setAiError(null);

    updateIdeaGeneratorBrief({
      problemStatement,
      description,
      theme,
      targetAudience,
      preferredTech,
      availableSkills,
      timeAvailable,
      complexityPreference,
    });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 40000);

    try {
      const response = await fetch('/api/generate-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          projectName: activeProject.name,
          problemStatement,
          projectDescription: description,
          hackathonTheme: theme,
          targetAudience,
          preferredTech,
          availableSkills,
          timeAvailable,
          complexityPreference,
        }),
      });
      window.clearTimeout(timeoutId);

      const data = await response.json().catch(() => null);

      if (response.ok && data?.available && Array.isArray(data?.concepts)) {
        const mapped: Array<Omit<IdeaConcept, 'id'>> = data.concepts.map((c: any) => ({
          title: c.title || 'Generated Hackathon Concept',
          tagline: c.tagline || c.proposedSolution || '',
          problemStatement: c.problemStatement || problemStatement,
          proposedSolution: c.proposedSolution || '',
          targetUsers: c.targetUsers || targetAudience || 'End users',
          keyFeatures: Array.isArray(c.keyFeatures) ? c.keyFeatures : [],
          innovation: c.innovation || 'Targeted workflow simplification.',
          techStack: Array.isArray(c.techStack) ? c.techStack : [],
          implementationApproach: c.implementationApproach || '',
          feasibility: c.feasibility || 'High',
          architectureNote: c.implementationApproach || '',
          impactFocus: c.potentialImpact || '',
          potentialImpact: c.potentialImpact || '',
          complexity: c.complexity || complexityPreference,
          selected: false,
          saved: false,
          source: 'gemini',
        }));
        addIdeaConceptsBatch(mapped);
        setIsGenerating(false);
        return;
      }

      setAiError(
        data?.error ||
          'Live AI idea generation is unavailable right now. Author a structured concept manually below instead.'
      );
      setShowManualForm(true);
    } catch (err) {
      window.clearTimeout(timeoutId);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      setAiError(
        isAbort
          ? 'Gemini AI idea synthesis timed out after 40s. Try Regenerate or author a structured concept manually below.'
          : 'Network error reaching the Gemini API endpoint. Author a structured concept manually below instead.'
      );
      setShowManualForm(true);
    }
    setIsGenerating(false);
  };

  const handleSubmitBrief = (e: React.FormEvent) => {
    e.preventDefault();
    runGenerateIdeas();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim() || !manualSolution.trim()) return;

    const featuresList = manualFeatures
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const stackList = manualStack
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    addIdeaConcept({
      title: manualTitle.trim(),
      tagline: manualSolution.trim(),
      problemStatement: manualProblem.trim() || problemStatement || activeProject.problemStatement,
      proposedSolution: manualSolution.trim(),
      targetUsers: manualUsers.trim() || targetAudience || 'Target adopters',
      keyFeatures: featuresList.length > 0 ? featuresList : ['Core end-to-end MVP workflow'],
      innovation: manualInnovation.trim() || 'Focused solution tailored to hackathon constraints.',
      techStack: stackList.length > 0 ? stackList : ['React', 'TypeScript'],
      implementationApproach:
        manualApproach.trim() || `Built with ${stackList.join(', ')} inside ${timeAvailable}.`,
      feasibility: manualFeasibility,
      architectureNote: manualApproach.trim() || stackList.join(' + '),
      impactFocus: manualImpact.trim() || 'Immediate value during stage evaluation.',
      potentialImpact: manualImpact.trim() || 'Measurable productivity improvement for end users.',
      complexity: manualComplexity,
      selected: false,
      saved: true,
      source: 'manual',
    });

    setManualTitle('');
    setManualProblem('');
    setManualSolution('');
    setManualUsers('');
    setManualFeatures('');
    setManualInnovation('');
    setManualApproach('');
    setManualImpact('');
    setShowManualForm(false);
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id].slice(-3)
    );
  };

  const feasibilityScore = (f: IdeaConcept['feasibility']) =>
    f === 'High' ? 90 : f === 'Medium' ? 65 : 40;
  const complexityScore = (c: IdeaConcept['complexity']) =>
    c === 'Focused' ? 35 : c === 'Moderate' ? 65 : 95;

  const compatibilityBars = activeProject.ideas.map((idea) => {
    const compat = calculateIdeaCompatibility(idea, activeProject);
    const feas = feasibilityScore(idea.feasibility);
    return {
      label: idea.title,
      subLabel: `Complexity: ${idea.complexity} · Feasibility: ${idea.feasibility}`,
      primaryValue: compat,
      secondaryValue: Math.max(0, Math.round((feas - compat) * 0.4)),
      maxValue: 100,
      valueLabel: `${compat}% team match · ${feas}% feasibility`,
    };
  });

  const complexityBars = activeProject.ideas.map((idea) => ({
    label: idea.title,
    primaryValue: complexityScore(idea.complexity),
    maxValue: 100,
    valueLabel: idea.complexity,
  }));

  const comparedIdeas = activeProject.ideas.filter((i) => compareIds.includes(i.id));

  return (
    <WorkspaceShell
      title="AI Idea Generator"
      subtitle="Generate, evaluate, compare, and connect structured project concepts grounded in your team skills and hackathon brief."
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Full Dedicated Input Form & Manual Authoring */}
        <div className="lg:col-span-5 space-y-5 self-start">
          <form
            onSubmit={handleSubmitBrief}
            className="rounded-2xl bg-[#172A43] text-[#F5EFE3] p-6 space-y-3.5"
          >
            <div>
              <div className="text-xs text-[#F5EFE3]/70">Gemini 4 Concept Brief</div>
              <h2 className="font-display text-xl font-semibold mt-0.5">
                Idea Generation Parameters
              </h2>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                Project Problem Statement
              </label>
              <textarea
                rows={2}
                required
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What concrete user friction are you solving?"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs resize-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                Project Description &amp; Constraints
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe desired user experience, data sources, or guardrails..."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                  Hackathon Theme
                </label>
                <input
                  type="text"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="e.g., Civic AI"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                  Target Audience
                </label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g., Students & Faculty"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                  Preferred Technology
                </label>
                <input
                  type="text"
                  value={preferredTech}
                  onChange={(e) => setPreferredTech(e.target.value)}
                  placeholder="React, Express, Gemini"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                  Time Available
                </label>
                <input
                  type="text"
                  value={timeAvailable}
                  onChange={(e) => setTimeAvailable(e.target.value)}
                  placeholder="e.g., 36 Hours"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                Available Team Skills (Auto-synced from Smart Team Formation)
              </label>
              <input
                type="text"
                value={availableSkills}
                onChange={(e) => setAvailableSkills(e.target.value)}
                placeholder="React, Node.js, Python, Pitching..."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#F5EFE3]/80 mb-1">
                Complexity Preference
              </label>
              <select
                value={complexityPreference}
                onChange={(e) =>
                  setComplexityPreference(e.target.value as 'Focused' | 'Moderate' | 'Ambitious')
                }
                aria-label="Complexity preference"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
              >
                <option value="Focused">Focused (Fast Reliable MVP)</option>
                <option value="Moderate">Moderate (Multi-Workflow Prototype)</option>
                <option value="Ambitious">Ambitious (Full System Architecture)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isGenerating}
                className="btn-coral py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-65"
              >
                <Sparkles className="w-4 h-4" />
                {isGenerating ? 'Generating...' : 'Generate Ideas'}
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={runGenerateIdeas}
                className="py-2.5 rounded-xl bg-[#F5EFE3]/14 hover:bg-[#F5EFE3]/22 text-xs sm:text-sm font-semibold text-[#F5EFE3] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className="w-4 h-4" />
                Regenerate
              </button>
            </div>

            {aiError && (
              <div
                role="alert"
                className="rounded-xl bg-[#F5EFE3] text-[#172A43] p-3.5 text-xs leading-relaxed flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#172A43]" />
                <span>{aiError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowManualForm((v) => !v)}
              className="w-full py-2 rounded-xl bg-[#F5EFE3]/10 hover:bg-[#F5EFE3]/18 text-xs font-medium text-[#F5EFE3] transition-colors cursor-pointer"
            >
              {showManualForm ? 'Hide Manual Concept Form' : 'Author Manual Concept'}
            </button>
          </form>

          {showManualForm && (
            <form
              onSubmit={handleManualSubmit}
              className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-3"
            >
              <h3 className="text-base font-semibold text-[#172A43]">
                Add Structured Concept Manually
              </h3>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="e.g., Smart Transit Queue Estimator"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
              />
              <input
                type="text"
                value={manualProblem}
                onChange={(e) => setManualProblem(e.target.value)}
                placeholder="Problem being solved..."
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
              />
              <textarea
                rows={2}
                required
                value={manualSolution}
                onChange={(e) => setManualSolution(e.target.value)}
                placeholder="Proposed solution..."
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43] resize-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={manualUsers}
                  onChange={(e) => setManualUsers(e.target.value)}
                  placeholder="Target users..."
                  className="px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
                <input
                  type="text"
                  value={manualInnovation}
                  onChange={(e) => setManualInnovation(e.target.value)}
                  placeholder="Key innovation..."
                  className="px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
              </div>
              <input
                type="text"
                value={manualFeatures}
                onChange={(e) => setManualFeatures(e.target.value)}
                placeholder="Main features (comma-separated)"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
              />
              <input
                type="text"
                value={manualStack}
                onChange={(e) => setManualStack(e.target.value)}
                placeholder="Suggested tech stack (comma-separated)"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={manualApproach}
                  onChange={(e) => setManualApproach(e.target.value)}
                  placeholder="Implementation approach..."
                  className="px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
                <input
                  type="text"
                  value={manualImpact}
                  onChange={(e) => setManualImpact(e.target.value)}
                  placeholder="Potential impact..."
                  className="px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={manualFeasibility}
                  onChange={(e) =>
                    setManualFeasibility(e.target.value as 'High' | 'Medium' | 'Exploratory')
                  }
                  aria-label="Manual feasibility"
                  className="px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  <option value="High">Feasibility: High</option>
                  <option value="Medium">Feasibility: Medium</option>
                  <option value="Exploratory">Feasibility: Exploratory</option>
                </select>
                <select
                  value={manualComplexity}
                  onChange={(e) =>
                    setManualComplexity(e.target.value as 'Focused' | 'Moderate' | 'Ambitious')
                  }
                  aria-label="Manual complexity"
                  className="px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  <option value="Focused">Complexity: Focused</option>
                  <option value="Moderate">Complexity: Moderate</option>
                  <option value="Ambitious">Complexity: Ambitious</option>
                </select>
              </div>
              <button
                type="submit"
                className="btn-coral w-full py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Save Concept Blueprint
              </button>
            </form>
          )}
        </div>

        {/* Right: Ideas List, Charts & Side-by-Side Comparison */}
        <div className="lg:col-span-7 space-y-6">
          {/* Analytics & Comparison Charts */}
          {activeProject.ideas.length > 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#172A43]">
                  Team Compatibility &amp; Feasibility Comparison
                </h3>
                <StackedBarChart
                  items={compatibilityBars}
                  primaryLegend="Team Skill Match %"
                  secondaryLegend="Feasibility Margin"
                  emptyMessage="Generate or add ideas to compare compatibility."
                />
              </div>

              <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#172A43]">
                  Idea Complexity Footprint
                </h3>
                <StackedBarChart
                  items={complexityBars}
                  primaryLegend="Scope Intensity"
                  emptyMessage="Generate or add ideas to visualize complexity."
                />
              </div>
            </div>
          )}

          {/* Side-by-side Idea Comparison Matrix */}
          {comparedIdeas.length >= 2 && (
            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/15 p-5 space-y-3 overflow-x-auto">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#172A43]">
                  Compare Ideas ({comparedIdeas.length} selected)
                </h3>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs text-[#4A5F7A] underline cursor-pointer"
                >
                  Clear Comparison
                </button>
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#172A43]/15 text-[#4A5F7A]">
                    <th className="py-2 pr-3 font-semibold">Metric</th>
                    {comparedIdeas.map((ci) => (
                      <th key={ci.id} className="py-2 pr-3 font-semibold text-[#172A43]">
                        {ci.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-[#172A43]/8">
                    <td className="py-2 pr-3 font-medium text-[#4A5F7A]">Team Compatibility</td>
                    {comparedIdeas.map((ci) => (
                      <td key={ci.id} className="py-2 pr-3 font-mono font-semibold text-[#172A43]">
                        {calculateIdeaCompatibility(ci, activeProject)}%
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-[#172A43]/8">
                    <td className="py-2 pr-3 font-medium text-[#4A5F7A]">Feasibility</td>
                    {comparedIdeas.map((ci) => (
                      <td key={ci.id} className="py-2 pr-3 text-[#172A43]">{ci.feasibility}</td>
                    ))}
                  </tr>
                  <tr className="border-b border-[#172A43]/8">
                    <td className="py-2 pr-3 font-medium text-[#4A5F7A]">Complexity</td>
                    {comparedIdeas.map((ci) => (
                      <td key={ci.id} className="py-2 pr-3 text-[#172A43]">{ci.complexity}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-medium text-[#4A5F7A]">Innovation</td>
                    {comparedIdeas.map((ci) => (
                      <td key={ci.id} className="py-2 pr-3 text-[#394D66]">{ci.innovation}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Concept Cards */}
          {activeProject.ideas.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-8 text-center text-sm text-[#4A5F7A]">
              No project ideas generated or saved yet. Fill out the brief on the left and click{' '}
              <strong className="text-[#172A43]">Generate Ideas</strong> or add a concept manually.
            </div>
          ) : (
            activeProject.ideas.map((idea) => {
              const compatPct = calculateIdeaCompatibility(idea, activeProject);
              const isComparing = compareIds.includes(idea.id);
              return (
                <div
                  key={idea.id}
                  className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#4A5F7A]">
                        Feasibility: {idea.feasibility} · Complexity: {idea.complexity} · Team
                        Match: <strong className="text-[#172A43]">{compatPct}%</strong>
                      </div>
                      <h3 className="mt-1 text-lg font-semibold text-[#172A43]">{idea.title}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleIdeaSaved(idea.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                          idea.saved
                            ? 'bg-[#172A43] text-[#F5EFE3]'
                            : 'bg-[#EAE0CE] text-[#172A43] hover:bg-[#DFD2BC]'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        {idea.saved ? 'Saved' : 'Save Idea'}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleCompare(idea.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                          isComparing
                            ? 'bg-[#172A43] text-[#F5EFE3]'
                            : 'bg-[#EAE0CE] text-[#172A43] hover:bg-[#DFD2BC]'
                        }`}
                      >
                        <Columns className="w-3.5 h-3.5" />
                        {isComparing ? 'Comparing' : 'Compare'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setDetailIdea(idea)}
                        className="px-3 py-1.5 rounded-xl bg-[#EAE0CE] hover:bg-[#DFD2BC] text-xs font-medium text-[#172A43] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Details
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleIdeaSelected(idea.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          idea.selected
                            ? 'bg-[#172A43] text-[#F5EFE3]'
                            : 'bg-[#EAE0CE] text-[#172A43] hover:bg-[#DFD2BC]'
                        }`}
                      >
                        {idea.selected && <Check className="w-3.5 h-3.5" />}
                        {idea.selected ? 'Selected' : 'Select Idea'}
                      </button>

                      <button
                        type="button"
                        onClick={() => connectIdeaToProject(idea.id)}
                        className="btn-coral px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        Connect to Project
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="font-semibold text-[#172A43] mb-1">Problem Being Solved</div>
                      <p className="text-[#394D66] leading-relaxed">{idea.problemStatement}</p>
                    </div>
                    <div>
                      <div className="font-semibold text-[#172A43] mb-1">Proposed Solution</div>
                      <p className="text-[#394D66] leading-relaxed">{idea.proposedSolution}</p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-[#172A43]/10 text-xs">
                    <div>
                      <div className="font-semibold text-[#172A43] mb-1">Target Users</div>
                      <p className="text-[#4A5F7A]">{idea.targetUsers}</p>
                    </div>
                    <div>
                      <div className="font-semibold text-[#172A43] mb-1">Innovation</div>
                      <p className="text-[#4A5F7A]">{idea.innovation || idea.impactFocus}</p>
                    </div>
                    <div>
                      <div className="font-semibold text-[#172A43] mb-1">Tech Stack</div>
                      <p className="text-[#4A5F7A]">{idea.techStack.join(' · ')}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Full Concept Details Modal */}
      {detailIdea && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172A43]/50"
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailIdea(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-[#F5EFE3] border border-[#172A43]/15 shadow-2xl overflow-hidden max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#172A43] text-[#F5EFE3] px-6 py-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-[#F5EFE3]/70">
                  {detailIdea.feasibility} Feasibility · {detailIdea.complexity} Complexity
                </div>
                <h2 className="text-lg font-semibold">{detailIdea.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailIdea(null)}
                aria-label="Close idea details"
                className="p-1.5 rounded-lg hover:bg-[#F5EFE3]/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs sm:text-sm text-[#394D66]">
              <div>
                <div className="font-semibold text-[#172A43]">Problem Being Solved</div>
                <p className="mt-1">{detailIdea.problemStatement}</p>
              </div>
              <div>
                <div className="font-semibold text-[#172A43]">Proposed Solution</div>
                <p className="mt-1">{detailIdea.proposedSolution}</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="font-semibold text-[#172A43]">Target Users</div>
                  <p className="mt-1">{detailIdea.targetUsers}</p>
                </div>
                <div>
                  <div className="font-semibold text-[#172A43]">Innovation</div>
                  <p className="mt-1">{detailIdea.innovation}</p>
                </div>
              </div>
              <div>
                <div className="font-semibold text-[#172A43]">Main Features</div>
                <ul className="mt-1 space-y-1">
                  {detailIdea.keyFeatures.map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-[#172A43]">Implementation Approach</div>
                <p className="mt-1">{detailIdea.implementationApproach || detailIdea.architectureNote}</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="font-semibold text-[#172A43]">Suggested Technology Stack</div>
                  <p className="mt-1">{detailIdea.techStack.join(' · ')}</p>
                </div>
                <div>
                  <div className="font-semibold text-[#172A43]">Potential Impact</div>
                  <p className="mt-1">{detailIdea.potentialImpact || detailIdea.impactFocus}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};
