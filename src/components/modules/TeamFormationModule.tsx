import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import {
  MemberSkill,
  SkillCategory,
  SkillImportance,
  SkillProficiency,
  TeamMember,
} from '../../types/hackmate';
import { analyzeTeam, getMemberSkillsList, resolveImportance } from '../../utils/projectMetrics';
import {
  GroupedComparisonBarChart,
  PieChart,
  ProgressBarRow,
  StackedBarChart,
  TaskStatusDonutChart,
} from '../charts/HackmateCharts';
import { EmptyWorkspaceGuard } from './EmptyWorkspaceGuard';
import { WorkspaceShell } from './WorkspaceShell';

const PROFICIENCIES: SkillProficiency[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
const IMPORTANCES: SkillImportance[] = ['Critical', 'Important', 'Nice-to-have'];

export const TeamFormationModule: React.FC = () => {
  const {
    activeProject,
    updateProjectSettings,
    addTeamMember,
    updateTeamMember,
    removeTeamMember,
    syncTeamSlotsToDesiredSize,
    addRequiredSkill,
    updateRequiredSkill,
    removeRequiredSkill,
    runAndSaveTeamAnalysis,
  } = useHackmate();

  // Step 1: Project Information state
  const [projectName, setProjectName] = useState(activeProject?.name ?? '');
  const [hackathonName, setHackathonName] = useState(activeProject?.hackathonName ?? '');
  const [problemStatement, setProblemStatement] = useState(activeProject?.problemStatement ?? '');
  const [projectDescription, setProjectDescription] = useState(
    activeProject?.projectDescription ?? ''
  );

  // Step 2: Team Information state (NO hardcoded 4-member cap)
  const [teamName, setTeamName] = useState(activeProject?.teamName ?? '');
  const [desiredTeamSize, setDesiredTeamSize] = useState(activeProject?.desiredTeamSize ?? 1);

  // Step 3: Member Builder / Editor state
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [activeSlotLabel, setActiveSlotLabel] = useState<string | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [preferredRole, setPreferredRole] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');
  const [availabilityHours, setAvailabilityHours] = useState(24);
  const [allocation, setAllocation] = useState('');
  const [skillInputName, setSkillInputName] = useState('');
  const [skillInputLevel, setSkillInputLevel] = useState<SkillProficiency>('Intermediate');
  const [skillInputCategory, setSkillInputCategory] = useState<SkillCategory>('technical');
  const [memberSkills, setMemberSkills] = useState<MemberSkill[]>([]);

  // Step 4: Required Skill Builder / Editor state
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [reqSkillName, setReqSkillName] = useState('');
  const [reqSkillImportance, setReqSkillImportance] = useState<SkillImportance>('Critical');
  const [reqSkillMin, setReqSkillMin] = useState<SkillProficiency>('Intermediate');
  const [reqSkillDesc, setReqSkillDesc] = useState('');

  // Track whether analysis has been run in this view or loaded from saved snapshot
  const [analysisVisible, setAnalysisVisible] = useState(false);

  useEffect(() => {
    if (!activeProject) return;
    setProjectName(activeProject.name);
    setHackathonName(activeProject.hackathonName || '');
    setProblemStatement(activeProject.problemStatement || '');
    setProjectDescription(activeProject.projectDescription || '');
    setTeamName(activeProject.teamName || `${activeProject.name} Team`);
    setDesiredTeamSize(Math.max(1, activeProject.desiredTeamSize || 1));
    if (activeProject.teamAnalysis) {
      setAnalysisVisible(true);
    }
  }, [activeProject]);

  const liveAnalysis = useMemo(() => {
    if (!activeProject) return null;
    return analyzeTeam(activeProject);
  }, [activeProject]);

  if (!activeProject || !liveAnalysis) {
    return (
      <WorkspaceShell
        title="Smart Team Formation"
        subtitle="Enter project requirements, build unlimited team profiles, and run skill-match analytics."
      >
        <EmptyWorkspaceGuard moduleName="Smart Team Formation" />
      </WorkspaceShell>
    );
  }

  const displayedAnalysis =
    analysisVisible && activeProject.teamAnalysis ? activeProject.teamAnalysis : liveAnalysis;

  const handleSaveProjectTeamMeta = (e: React.FormEvent) => {
    e.preventDefault();
    updateProjectSettings({
      name: projectName,
      hackathonName,
      subtitle: activeProject.subtitle,
      projectDescription,
      problemStatement,
      teamName,
      desiredTeamSize: Math.max(1, desiredTeamSize),
      track: activeProject.track,
      hoursRemaining: activeProject.hoursRemaining,
    });
  };

  const handleDesiredSizeChange = (val: number) => {
    const clean = Math.max(1, val);
    setDesiredTeamSize(clean);
    syncTeamSlotsToDesiredSize(clean);
  };

  const resetMemberForm = () => {
    setEditingMemberId(null);
    setActiveSlotLabel(null);
    setMemberName('');
    setMemberEmail('');
    setPreferredRole('');
    setExperienceSummary('');
    setAvailabilityHours(24);
    setAllocation('');
    setSkillInputName('');
    setMemberSkills([]);
  };

  const handleEditMember = (member: TeamMember) => {
    setEditingMemberId(member.id);
    setActiveSlotLabel(null);
    setMemberName(member.name);
    setMemberEmail(member.email || '');
    setPreferredRole(member.role);
    setExperienceSummary(member.experienceSummary || '');
    setAvailabilityHours(member.availabilityHours);
    setAllocation(member.allocation);
    setMemberSkills(getMemberSkillsList(member));
  };

  const handleAddSkillToMember = () => {
    const clean = skillInputName.trim();
    if (!clean) return;
    setMemberSkills((prev) => {
      const idx = prev.findIndex((s) => s.name.toLowerCase() === clean.toLowerCase());
      const entry: MemberSkill = {
        name: clean,
        proficiency: skillInputLevel,
        category: skillInputCategory,
      };
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [...prev, entry];
    });
    setSkillInputName('');
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const payload: Omit<TeamMember, 'id'> = {
      name: memberName.trim(),
      email: memberEmail.trim() || undefined,
      role: preferredRole.trim() || 'Team Contributor',
      experienceSummary: experienceSummary.trim() || undefined,
      skills: memberSkills,
      primarySkill: memberSkills[0]?.name || 'General',
      secondarySkill: memberSkills[1]?.name || '',
      availabilityHours: Math.max(1, availabilityHours),
      allocation: allocation.trim() || preferredRole.trim() || 'Sprint Delivery',
    };

    if (editingMemberId) {
      updateTeamMember(editingMemberId, payload);
    } else {
      addTeamMember(payload);
    }
    resetMemberForm();
  };

  const handleSaveRequiredSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqSkillName.trim()) return;
    const payload = {
      name: reqSkillName.trim(),
      importance: reqSkillImportance,
      priority: (reqSkillImportance === 'Nice-to-have' ? 'Helpful' : 'Core') as 'Core' | 'Helpful',
      minimumProficiency: reqSkillMin,
      description: reqSkillDesc.trim() || undefined,
    };

    if (editingReqId) {
      updateRequiredSkill(editingReqId, payload);
      setEditingReqId(null);
    } else {
      addRequiredSkill(payload);
    }
    setReqSkillName('');
    setReqSkillDesc('');
  };

  const handleEditRequiredSkill = (skillId: string) => {
    const target = activeProject.requiredSkills.find((r) => r.id === skillId);
    if (!target) return;
    setEditingReqId(target.id);
    setReqSkillName(target.name);
    setReqSkillImportance(resolveImportance(target));
    setReqSkillMin(target.minimumProficiency);
    setReqSkillDesc(target.description || '');
  };

  const handleAnalyseTeam = () => {
    runAndSaveTeamAnalysis();
    setAnalysisVisible(true);
  };

  const unfilledSlotCount = Math.max(0, desiredTeamSize - activeProject.team.length);

  // Visualization Data (100% derived from live inputs/analysis)
  const techVsNonTechPie = [
    {
      label: 'Technical Skills',
      value: liveAnalysis.technicalSkillCount,
      color: '#172A43',
    },
    {
      label: 'Non-Technical Skills',
      value: liveAnalysis.nonTechnicalSkillCount,
      color: '#7E9EC0',
    },
  ];

  const capabilityDonutSegments = [
    { label: 'Expert', value: liveAnalysis.proficiencyBreakdown.Expert, color: '#172A43' },
    { label: 'Advanced', value: liveAnalysis.proficiencyBreakdown.Advanced, color: '#395A82' },
    {
      label: 'Intermediate',
      value: liveAnalysis.proficiencyBreakdown.Intermediate,
      color: '#7094BA',
    },
    { label: 'Beginner', value: liveAnalysis.proficiencyBreakdown.Beginner, color: '#B7C7D8' },
  ];

  const reqVsAvailBars = liveAnalysis.skillCoverage.map((sc) => ({
    label: sc.skillName,
    targetValue: sc.requiredCount,
    actualValue: sc.availableCount,
    maxValue: Math.max(1, activeProject.team.length, sc.availableCount),
  }));

  const memberMatchBars = liveAnalysis.memberAnalyses.map((m) => ({
    label: m.name,
    subLabel: `Suggested: ${m.suggestedRole}`,
    primaryValue: m.skillMatchPercent,
    maxValue: 100,
    valueLabel: `${m.skillMatchPercent}% match`,
  }));

  return (
    <WorkspaceShell
      title="Smart Team Formation"
      subtitle="Step-by-step project requirements, unrestricted dynamic team builder, skill matching, and gap analytics."
    >
      <div className="space-y-8">
        {/* STEP 1 & STEP 2: PROJECT & TEAM INFORMATION */}
        <form
          onSubmit={handleSaveProjectTeamMeta}
          className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-[#4A5F7A]">Step 1 &amp; Step 2</div>
              <h2 className="text-lg font-semibold text-[#172A43]">
                Project Information &amp; Dynamic Team Sizing
              </h2>
            </div>
            <button
              type="submit"
              className="btn-coral px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Save Project &amp; Team Info
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1">
                Project Name
              </label>
              <input
                type="text"
                required
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1">
                Hackathon Name
              </label>
              <input
                type="text"
                value={hackathonName}
                onChange={(e) => setHackathonName(e.target.value)}
                placeholder="e.g., AI Innovation Hack"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1">
                Team Name
              </label>
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g., Quantum Builders"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1">
                Desired Team Size (No Limit)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  aria-label="Desired team size"
                  value={desiredTeamSize}
                  onChange={(e) => handleDesiredSizeChange(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => handleDesiredSizeChange(desiredTeamSize + 1)}
                  className="px-3 py-2 rounded-xl bg-[#172A43] text-[#F5EFE3] text-xs font-semibold cursor-pointer shrink-0"
                >
                  +1
                </button>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1">
                Problem Statement (Manual Entry)
              </label>
              <textarea
                rows={2}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="Describe the core user or industry problem your team is tackling..."
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43] resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1">
                Project Description
              </label>
              <textarea
                rows={2}
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="Summarize what your team plans to build and deliver..."
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43] resize-none"
              />
            </div>
          </div>
        </form>

        {/* STEP 3 & STEP 4: REQUIRED SKILLS BUILDER + UNRESTRICTED TEAM MEMBER FORMS */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Step 4: Required Project Skills */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl bg-[#172A43] text-[#F5EFE3] p-6 space-y-4">
              <div>
                <div className="text-xs text-[#F5EFE3]/70 font-mono">Step 4 · Custom Requirements</div>
                <h2 className="mt-1 text-lg font-semibold">Required Project Skills</h2>
                <p className="text-xs text-[#F5EFE3]/78 mt-1">
                  Add unlimited custom skills, importance weights, minimum proficiencies, and descriptions.
                </p>
              </div>

              <form onSubmit={handleSaveRequiredSkill} className="space-y-3 pt-1">
                <input
                  type="text"
                  required
                  value={reqSkillName}
                  onChange={(e) => setReqSkillName(e.target.value)}
                  placeholder="Skill name (e.g., WebGL / Three.js, Python, Figma)"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={reqSkillImportance}
                    onChange={(e) => setReqSkillImportance(e.target.value as SkillImportance)}
                    aria-label="Required skill importance"
                    className="px-2.5 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                  >
                    {IMPORTANCES.map((imp) => (
                      <option key={imp} value={imp}>
                        Importance: {imp}
                      </option>
                    ))}
                  </select>
                  <select
                    value={reqSkillMin}
                    onChange={(e) => setReqSkillMin(e.target.value as SkillProficiency)}
                    aria-label="Minimum required proficiency"
                    className="px-2.5 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                  >
                    {PROFICIENCIES.map((p) => (
                      <option key={p} value={p}>
                        Min: {p}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={reqSkillDesc}
                  onChange={(e) => setReqSkillDesc(e.target.value)}
                  placeholder="Optional context (where this skill is used)..."
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] text-[#172A43] text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="btn-coral flex-1 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {editingReqId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    {editingReqId ? 'Save Required Skill' : 'Add Required Skill'}
                  </button>
                  {editingReqId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingReqId(null);
                        setReqSkillName('');
                        setReqSkillDesc('');
                      }}
                      className="px-3 py-2 rounded-xl bg-[#F5EFE3]/15 text-xs text-[#F5EFE3] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-2 pt-2 border-t border-[#F5EFE3]/15 max-h-72 overflow-y-auto pr-1">
                {activeProject.requiredSkills.length === 0 ? (
                  <p className="text-xs text-[#F5EFE3]/70 py-2">
                    No required skills added yet. Define skills above to compute matching percentages.
                  </p>
                ) : (
                  liveAnalysis.skillCoverage.map((item) => (
                    <div
                      key={item.skillId}
                      className="rounded-xl bg-[#F5EFE3]/10 px-3.5 py-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#F5EFE3]">
                          {item.skillName} · {item.importance} ({item.minimumProficiency}+)
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[#F5EFE3]/90">{item.status}</span>
                          <button
                            type="button"
                            onClick={() => handleEditRequiredSkill(item.skillId)}
                            aria-label={`Edit required skill ${item.skillName}`}
                            className="p-1 rounded hover:bg-[#F5EFE3]/15 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRequiredSkill(item.skillId)}
                            aria-label={`Remove required skill ${item.skillName}`}
                            className="p-1 rounded hover:bg-[#F5EFE3]/15 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {item.description && (
                        <div className="text-[11px] text-[#F5EFE3]/75">{item.description}</div>
                      )}
                      <div className="text-[11px] text-[#F5EFE3]/75">
                        {item.bestMember
                          ? `Best match: ${item.bestMember} (${item.bestProficiency}) · ${item.matchPercent}%`
                          : 'Gap: No member covers this required skill yet (0%)'}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Individual Member Details Form + Dynamic Team Slots */}
          <div className="lg:col-span-7 space-y-6">
            <form
              onSubmit={handleSaveMember}
              className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-[#4A5F7A]">
                    Step 3 · Unlimited Member Builder
                    {activeSlotLabel ? ` (${activeSlotLabel})` : ''}
                  </div>
                  <h2 className="text-lg font-semibold text-[#172A43]">
                    {editingMemberId ? 'Edit Team Member' : 'Add Team Member'}
                  </h2>
                </div>
                {(editingMemberId || activeSlotLabel) && (
                  <button
                    type="button"
                    onClick={resetMemberForm}
                    className="text-xs font-medium text-[#4A5F7A] underline cursor-pointer"
                  >
                    Clear Form
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="e.g., Samira Chen"
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="samira@example.com"
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                    Preferred Role (Optional)
                  </label>
                  <input
                    type="text"
                    value={preferredRole}
                    onChange={(e) => setPreferredRole(e.target.value)}
                    placeholder="e.g., AI Lead"
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                    Previous Experience (Optional)
                  </label>
                  <input
                    type="text"
                    value={experienceSummary}
                    onChange={(e) => setExperienceSummary(e.target.value)}
                    placeholder="e.g., 2 hackathons, API backend"
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A5F7A] mb-1">
                    Availability (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={availabilityHours}
                    onChange={(e) => setAvailabilityHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43] tabular-nums"
                  />
                </div>
              </div>

              {/* Technical & Non-Technical Skills Builder */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-medium text-[#4A5F7A]">
                  Existing Technical &amp; Non-Technical Skills (Custom Unlimited Skills)
                </label>
                <div className="grid sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={skillInputName}
                    onChange={(e) => setSkillInputName(e.target.value)}
                    placeholder="Skill name (e.g., Python, Pitching, UX Research)"
                    className="sm:col-span-5 px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                  />
                  <select
                    value={skillInputCategory}
                    onChange={(e) => setSkillInputCategory(e.target.value as SkillCategory)}
                    aria-label="Skill type"
                    className="sm:col-span-3 px-2 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                  >
                    <option value="technical">Technical</option>
                    <option value="non-technical">Non-Technical</option>
                  </select>
                  <select
                    value={skillInputLevel}
                    onChange={(e) => setSkillInputLevel(e.target.value as SkillProficiency)}
                    aria-label="Skill proficiency level"
                    className="sm:col-span-2 px-2 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                  >
                    {PROFICIENCIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSkillToMember}
                    className="sm:col-span-2 py-2 rounded-xl bg-[#172A43] text-[#F5EFE3] text-xs font-semibold cursor-pointer"
                  >
                    Add Skill
                  </button>
                </div>

                {memberSkills.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-1.5 pt-1">
                    {memberSkills.map((sk) => (
                      <div
                        key={sk.name}
                        className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#F5EFE3] border border-[#172A43]/10 text-xs"
                      >
                        <span className="truncate text-[#172A43]">
                          <strong>{sk.name}</strong> · {sk.proficiency} ({sk.category ?? 'technical'})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setMemberSkills((prev) => prev.filter((item) => item.name !== sk.name))
                          }
                          aria-label={`Remove ${sk.name}`}
                          className="text-[#4A5F7A] hover:text-[#172A43] cursor-pointer ml-2 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn-coral w-full py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {editingMemberId ? <Check className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                {editingMemberId ? 'Save Member Changes' : 'Add Member to Team'}
              </button>
            </form>

            {/* Current Team Roster + Dynamic Slots Matching Desired Team Size */}
            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#172A43]" />
                  <h2 className="text-base font-semibold text-[#172A43]">
                    {activeProject.teamName || 'Team Roster'} ({activeProject.team.length} /{' '}
                    {desiredTeamSize} Planned)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleAnalyseTeam}
                  className="btn-coral px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Analyse Team
                </button>
              </div>

              {activeProject.team.length === 0 ? (
                <p className="text-xs text-[#4A5F7A] py-2">
                  No members added yet. Use the form above to add 1, 4, 6, 10, or more members.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeProject.team.map((member) => {
                    const skills = getMemberSkillsList(member);
                    return (
                      <div
                        key={member.id}
                        className="rounded-xl bg-[#F5EFE3] border border-[#172A43]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm text-[#172A43]">
                              {member.name}
                            </span>
                            <span className="text-xs text-[#4A5F7A]">· {member.role}</span>
                            {member.email && (
                              <span className="text-xs text-[#4A5F7A]">· {member.email}</span>
                            )}
                          </div>
                          <div className="text-xs text-[#394D66]">
                            {skills.length === 0
                              ? 'No skills entered yet'
                              : skills
                                  .map((s) => `${s.name} (${s.proficiency}, ${s.category ?? 'tech'})`)
                                  .join(' · ')}
                          </div>
                          {member.experienceSummary && (
                            <div className="text-[11px] text-[#4A5F7A]">
                              Experience: {member.experienceSummary}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs text-[#172A43] tabular-nums mr-1">
                            {member.availabilityHours}h
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEditMember(member)}
                            aria-label={`Edit ${member.name}`}
                            className="p-2 rounded-lg bg-[#FAF7F0] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeTeamMember(member.id)}
                            aria-label={`Remove ${member.name}`}
                            className="p-2 rounded-lg bg-[#FAF7F0] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {unfilledSlotCount > 0 && (
                <div className="pt-2 border-t border-[#172A43]/10 space-y-2">
                  <div className="text-xs font-medium text-[#4A5F7A]">
                    Open Planned Member Slots ({unfilledSlotCount} remaining for desired team size of{' '}
                    {desiredTeamSize})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: unfilledSlotCount }).map((_, idx) => {
                      const slotNumber = activeProject.team.length + idx + 1;
                      return (
                        <button
                          key={slotNumber}
                          type="button"
                          onClick={() => {
                            resetMemberForm();
                            setActiveSlotLabel(`Member Slot #${slotNumber}`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#EAE0CE] hover:bg-[#DFD2BC] text-xs font-medium text-[#172A43] cursor-pointer"
                        >
                          + Fill Slot #{slotNumber}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* STEP 5, STEP 6 & STEP 7: ANALYSIS RESULTS, VISUALIZATIONS, TABLES & RECOMMENDATIONS */}
        <section className="space-y-6">
          <div className="rounded-3xl bg-[#172A43] text-[#F5EFE3] p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-[#F5EFE3]/70">
                  Step 5 · Transparent Skill-Match Analysis
                </div>
                <h2 className="font-display text-2xl font-bold mt-1">
                  Team Capability &amp; Match Score
                </h2>
              </div>
              <button
                type="button"
                onClick={handleAnalyseTeam}
                className="btn-coral px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
              >
                <BarChart3 className="w-4 h-4" />
                {activeProject.teamAnalysis ? 'Re-Run & Save Analysis' : 'Analyse Team'}
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="rounded-2xl bg-[#F5EFE3]/10 p-4">
                <div className="text-xs text-[#F5EFE3]/70">Overall Skill Match</div>
                <div className="mt-1 font-display text-3xl font-bold tabular-nums">
                  {displayedAnalysis.overallMatchPercent}%
                </div>
              </div>
              <div className="rounded-2xl bg-[#F5EFE3]/10 p-4">
                <div className="text-xs text-[#F5EFE3]/70">Skill Coverage</div>
                <div className="mt-1 font-display text-3xl font-bold tabular-nums">
                  {displayedAnalysis.skillCoveragePercent}%
                </div>
              </div>
              <div className="rounded-2xl bg-[#F5EFE3]/10 p-4">
                <div className="text-xs text-[#F5EFE3]/70">Critical Skill Gaps</div>
                <div className="mt-1 font-display text-3xl font-bold tabular-nums">
                  {displayedAnalysis.criticalGaps.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[#F5EFE3]/10 p-4">
                <div className="text-xs text-[#F5EFE3]/70">Overlapping Skills</div>
                <div className="mt-1 font-display text-3xl font-bold tabular-nums">
                  {displayedAnalysis.duplicateSkills.length}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#F5EFE3]/78 leading-relaxed border-t border-[#F5EFE3]/15 pt-3">
              <strong>Scoring Formula:</strong> {displayedAnalysis.formulaExplanation}
            </p>
          </div>

          {/* Step 6: Required Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#172A43]">
                1. Pie Chart — Team Skill Distribution (Technical vs Non-Technical)
              </h3>
              <PieChart
                segments={techVsNonTechPie}
                emptyMessage="Add skills to squad members to view technical vs non-technical distribution."
              />
            </div>

            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#172A43]">
                2. Donut Chart — Team Capability Proficiency Distribution
              </h3>
              <TaskStatusDonutChart
                segments={capabilityDonutSegments}
                centerLabel="Total Skills"
                emptyMessage="Add member skills with proficiencies to view capability breakdown."
              />
            </div>

            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#172A43]">
                3. Bar Chart — Required Skills vs Available Team Coverage
              </h3>
              <GroupedComparisonBarChart
                groups={reqVsAvailBars}
                targetLegend="Required (Target)"
                actualLegend="Available Team Builders"
                emptyMessage="Define required project skills in Step 4 to compare coverage."
              />
            </div>

            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#172A43]">
                4. Horizontal Bar Chart — Individual Member Skill Match %
              </h3>
              <StackedBarChart
                items={memberMatchBars}
                primaryLegend="Skill Match Percentage"
                emptyMessage="Add team members and required skills to calculate individual matches."
              />
            </div>
          </div>

          {/* Step 6B: Progress Bars + Member-Wise Comparison Table + Skill-Gap Table */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#172A43]">
                5. Skill Coverage Progress Bars
              </h3>
              {displayedAnalysis.skillCoverage.length === 0 ? (
                <p className="text-xs text-[#4A5F7A]">No required skills configured yet.</p>
              ) : (
                <div className="space-y-3">
                  {displayedAnalysis.skillCoverage.map((cov) => (
                    <ProgressBarRow
                      key={cov.skillId}
                      label={`${cov.skillName} (${cov.importance})`}
                      percent={cov.matchPercent}
                      detail={cov.status}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4 overflow-x-auto">
              <h3 className="text-base font-semibold text-[#172A43]">
                6. Member-Wise Skill Comparison &amp; Suggested Roles
              </h3>
              {displayedAnalysis.memberAnalyses.length === 0 ? (
                <p className="text-xs text-[#4A5F7A]">Add squad members above to generate comparison rows.</p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#172A43]/15 text-[#4A5F7A]">
                      <th className="py-2 pr-3 font-semibold">Member</th>
                      <th className="py-2 pr-3 font-semibold">Existing Skills</th>
                      <th className="py-2 pr-3 font-semibold">Skill Match</th>
                      <th className="py-2 font-semibold">Suggested Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedAnalysis.memberAnalyses.map((row) => (
                      <tr key={row.memberId} className="border-b border-[#172A43]/8">
                        <td className="py-2.5 pr-3 font-semibold text-[#172A43] whitespace-nowrap">
                          {row.name}
                        </td>
                        <td className="py-2.5 pr-3 text-[#394D66]">{row.existingSkillsLabel}</td>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-[#172A43] tabular-nums whitespace-nowrap">
                          {row.skillMatchPercent}%
                        </td>
                        <td className="py-2.5 text-[#172A43]">{row.suggestedRole}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Step 7: Skill-Gap Analysis & Recommendations */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#172A43]">Team Strengths</h3>
              {displayedAnalysis.strengths.length === 0 ? (
                <p className="text-xs text-[#4A5F7A]">Add members and skills to identify strengths.</p>
              ) : (
                <ul className="space-y-1.5 text-xs text-[#394D66]">
                  {displayedAnalysis.strengths.map((s) => (
                    <li key={s}>· {s}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#172A43]">Weaknesses &amp; Gaps</h3>
              {displayedAnalysis.weaknesses.length === 0 ? (
                <p className="text-xs text-[#4A5F7A]">No team weaknesses identified.</p>
              ) : (
                <ul className="space-y-1.5 text-xs text-[#394D66]">
                  {displayedAnalysis.weaknesses.map((w) => (
                    <li key={w}>· {w}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#172A43]">Actionable Recommendations</h3>
              {displayedAnalysis.recommendations.length === 0 ? (
                <p className="text-xs text-[#4A5F7A]">Run analysis after adding skills for tailored guidance.</p>
              ) : (
                <ul className="space-y-1.5 text-xs text-[#394D66]">
                  {displayedAnalysis.recommendations.map((rec) => (
                    <li key={rec}>· {rec}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
};
