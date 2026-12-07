import {
  DemoCategory,
  HackmateProject,
  IdeaConcept,
  MemberAnalysisResult,
  RequiredSkill,
  RiskItem,
  RiskSeverity,
  SkillCoverageResult,
  SkillImportance,
  SkillProficiency,
  TeamAnalysisSnapshot,
  TeamMember,
} from '../types/hackmate';

export const PROFICIENCY_RANK: Record<SkillProficiency, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
  Expert: 4,
};

export const IMPORTANCE_WEIGHT: Record<SkillImportance, number> = {
  Critical: 3,
  Important: 2,
  'Nice-to-have': 1,
};

export const DEMO_CATEGORY_LABELS: Array<{ key: DemoCategory; label: string }> = [
  { key: 'problem', label: 'Problem Understanding' },
  { key: 'solution', label: 'Solution Implementation' },
  { key: 'core-features', label: 'Core Features' },
  { key: 'ui-ux', label: 'UI / UX Completion' },
  { key: 'backend', label: 'Backend Completion' },
  { key: 'testing', label: 'Testing' },
  { key: 'documentation', label: 'Documentation' },
  { key: 'presentation', label: 'Presentation Preparation' },
  { key: 'demo-prep', label: 'Demo Preparation' },
  { key: 'submission', label: 'Submission Requirements' },
];

export interface MemberWorkload {
  memberId: string;
  name: string;
  role: string;
  availabilityHours: number;
  assignedHours: number;
  activeHours: number;
  completedCount: number;
  totalCount: number;
  utilizationPercent: number;
}

export interface DemoCategoryScore {
  category: DemoCategory;
  label: string;
  total: number;
  completed: number;
  pending: number;
  blocked: number;
  percent: number;
}

export interface DemoReadinessBreakdown {
  overallScore: number;
  projectCompletion: number;
  completedCount: number;
  pendingCount: number;
  blockedCount: number;
  totalCount: number;
  categoryScores: DemoCategoryScore[];
  testingStatus: number;
  presentationReadiness: number;
  outstandingIssuesCount: number;
  missingRequirements: string[];
  recommendedActions: Array<{
    label: string;
    route: '/team' | '/ideas' | '/tasks' | '/risk-radar' | '/demo-readiness';
  }>;
}

export interface ProjectMetrics {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  reviewTasks: number;
  toDoTasks: number;
  pendingTasks: number;
  blockedTasks: number;
  overdueTasks: number;
  overallProgressPercent: number;
  taskCompletionPercent: number;
  skillCoveragePercent: number;
  teamSkillMatchPercent: number;
  teamFormationPercent: number;
  skillCoverage: SkillCoverageResult[];
  missingSkills: SkillCoverageResult[];
  skillDistribution: Array<{
    skill: string;
    count: number;
    avgLevel: number;
    technicalCount: number;
    nonTechnicalCount: number;
  }>;
  priorityDistribution: Array<{ priority: string; count: number }>;
  memberWorkloads: MemberWorkload[];
  allRisks: RiskItem[];
  openRisksCount: number;
  mitigatedRisksCount: number;
  resolvedRisksCount: number;
  criticalRisksCount: number;
  highRisksCount: number;
  demoReadiness: DemoReadinessBreakdown;
}

export function normalizeSkillToken(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function skillsMatch(memberSkillName: string, requiredSkillName: string): boolean {
  const a = normalizeSkillToken(memberSkillName);
  const b = normalizeSkillToken(requiredSkillName);
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const aTokens = a.split(' ').filter((t) => t.length >= 2);
  const bTokens = b.split(' ').filter((t) => t.length >= 2);
  return bTokens.some((tok) => aTokens.includes(tok));
}

export function resolveImportance(req: RequiredSkill): SkillImportance {
  if (req.importance) return req.importance;
  return req.priority === 'Helpful' ? 'Nice-to-have' : 'Critical';
}

export function getMemberSkillsList(member: TeamMember) {
  if (Array.isArray(member.skills) && member.skills.length > 0) {
    return member.skills.map((s) => ({
      ...s,
      category: s.category ?? 'technical',
    }));
  }
  const derived: Array<{ name: string; proficiency: SkillProficiency; category: 'technical' | 'non-technical' }> = [];
  if (member.primarySkill) {
    derived.push({ name: member.primarySkill, proficiency: 'Advanced', category: 'technical' });
  }
  if (member.secondarySkill) {
    derived.push({ name: member.secondarySkill, proficiency: 'Intermediate', category: 'technical' });
  }
  return derived;
}

export function suggestMemberRole(member: TeamMember): { suggestedRole: string; rationale: string } {
  const skills = getMemberSkillsList(member);
  const names = skills.map((s) => s.name.toLowerCase()).join(' ');
  if (/(ai|ml|llm|gemini|model|rag|data science|nlp|python)/.test(names)) {
    return {
      suggestedRole: 'AI / Data Lead',
      rationale: 'Strongest profile in AI/model orchestration and data synthesis.',
    };
  }
  if (/(react|frontend|ui|css|tailwind|three|webgl|next|mobile|flutter)/.test(names)) {
    return {
      suggestedRole: 'Frontend & Experience Lead',
      rationale: 'Top capabilities align directly with interactive UI and client delivery.',
    };
  }
  if (/(node|express|api|backend|postgres|sql|docker|cloud|server|firebase)/.test(names)) {
    return {
      suggestedRole: 'Backend & Integrations Lead',
      rationale: 'Core strength in server endpoints, data pipelines, and reliability.',
    };
  }
  if (/(qa|test|playwright|security|devops)/.test(names)) {
    return {
      suggestedRole: 'QA & Reliability Lead',
      rationale: 'Focused skill set in end-to-end validation and failure prevention.',
    };
  }
  if (/(pitch|ux|design|product|research|marketing|presentation|coordination)/.test(names)) {
    return {
      suggestedRole: 'Product & Pitch Strategist',
      rationale: 'Capabilities align best with user framing, storytelling, and stage readiness.',
    };
  }
  return {
    suggestedRole: member.role || 'Full-Stack Contributor',
    rationale: 'Assigned from declared role and generalist capabilities.',
  };
}

export function evaluateSkillCoverage(project: HackmateProject): SkillCoverageResult[] {
  return project.requiredSkills.map((req) => {
    const importance = resolveImportance(req);
    let bestMember: string | null = null;
    let bestProficiency: SkillProficiency | null = null;
    let bestRank = 0;
    let availableCount = 0;
    const membersNeedingSkill: string[] = [];

    for (const member of project.team) {
      const mSkills = getMemberSkillsList(member);
      const match = mSkills.find((s) => skillsMatch(s.name, req.name));
      if (!match) {
        membersNeedingSkill.push(member.name);
      } else {
        availableCount += 1;
        const rank = PROFICIENCY_RANK[match.proficiency];
        if (rank < PROFICIENCY_RANK[req.minimumProficiency]) {
          membersNeedingSkill.push(`${member.name} (upskill from ${match.proficiency})`);
        }
        if (rank > bestRank) {
          bestRank = rank;
          bestMember = member.name;
          bestProficiency = match.proficiency;
        }
      }
    }

    const minRank = PROFICIENCY_RANK[req.minimumProficiency];
    const status: SkillCoverageResult['status'] =
      bestRank >= minRank ? 'Covered' : bestRank > 0 ? 'Partial' : 'Missing';
    const matchPercent =
      bestRank === 0 ? 0 : Math.min(100, Math.round((bestRank / minRank) * 100));

    return {
      skillId: req.id,
      skillName: req.name,
      minimumProficiency: req.minimumProficiency,
      importance,
      description: req.description,
      status,
      matchPercent,
      availableCount,
      requiredCount: 1,
      bestMember,
      bestProficiency,
      membersNeedingSkill,
    };
  });
}

export function analyzeTeam(project: HackmateProject): TeamAnalysisSnapshot {
  const skillCoverage = evaluateSkillCoverage(project);
  const missingSkills = skillCoverage.filter((s) => s.status !== 'Covered');
  const criticalGaps = skillCoverage.filter(
    (s) => s.importance === 'Critical' && s.status !== 'Covered'
  );

  // Weighted skill match across all required skills
  const totalWeight = project.requiredSkills.reduce(
    (sum, r) => sum + IMPORTANCE_WEIGHT[resolveImportance(r)],
    0
  );

  const weightedMatchSum = skillCoverage.reduce((sum, cov) => {
    return sum + cov.matchPercent * IMPORTANCE_WEIGHT[cov.importance];
  }, 0);

  const overallMatchPercent =
    totalWeight > 0 && project.team.length > 0 ? Math.round(weightedMatchSum / totalWeight) : 0;

  const skillCoveragePercent =
    skillCoverage.length > 0 && project.team.length > 0
      ? Math.round(
          (skillCoverage.reduce(
            (sum, s) => sum + (s.status === 'Covered' ? 1 : s.status === 'Partial' ? 0.5 : 0),
            0
          ) /
            skillCoverage.length) *
            100
        )
      : 0;

  // Duplicate / overlapping skills & proficiency breakdown
  const skillHolders = new Map<string, { displayName: string; members: string[] }>();
  const proficiencyBreakdown: Record<SkillProficiency, number> = {
    Beginner: 0,
    Intermediate: 0,
    Advanced: 0,
    Expert: 0,
  };
  let technicalSkillCount = 0;
  let nonTechnicalSkillCount = 0;

  for (const member of project.team) {
    for (const sk of getMemberSkillsList(member)) {
      proficiencyBreakdown[sk.proficiency] += 1;
      if (sk.category === 'non-technical') nonTechnicalSkillCount += 1;
      else technicalSkillCount += 1;

      const key = normalizeSkillToken(sk.name);
      if (!key) continue;
      const prev = skillHolders.get(key) || { displayName: sk.name, members: [] };
      if (!prev.members.includes(member.name)) {
        prev.members.push(member.name);
      }
      skillHolders.set(key, prev);
    }
  }

  const duplicateSkills = Array.from(skillHolders.values())
    .filter((entry) => entry.members.length >= 2)
    .map((entry) => ({ skill: entry.displayName, members: entry.members }));

  // Individual member match percentages against project required skills
  const memberAnalyses: MemberAnalysisResult[] = project.team.map((member) => {
    const skills = getMemberSkillsList(member);
    const matchedSkills: string[] = [];
    let memberScore = 0;

    for (const req of project.requiredSkills) {
      const impWeight = IMPORTANCE_WEIGHT[resolveImportance(req)];
      const minRank = PROFICIENCY_RANK[req.minimumProficiency];
      const match = skills.find((s) => skillsMatch(s.name, req.name));
      if (match) {
        matchedSkills.push(`${match.name} (${match.proficiency})`);
        const ratio = Math.min(1, PROFICIENCY_RANK[match.proficiency] / minRank);
        memberScore += ratio * impWeight;
      }
    }

    const skillMatchPercent =
      totalWeight > 0 ? Math.round((memberScore / totalWeight) * 100) : 0;

    const { suggestedRole } = suggestMemberRole(member);

    return {
      memberId: member.id,
      name: member.name,
      existingSkillsLabel:
        skills.length > 0
          ? skills.map((s) => `${s.name} (${s.proficiency})`).join(', ')
          : 'No skills entered yet',
      skillMatchPercent,
      matchedSkills,
      suggestedRole,
      experienceSummary: member.experienceSummary,
    };
  });

  const suggestedRoles = project.team.map((m) => {
    const roleInfo = suggestMemberRole(m);
    return {
      memberName: m.name,
      suggestedRole: roleInfo.suggestedRole,
      rationale: roleInfo.rationale,
    };
  });

  // Dynamic strengths & weaknesses
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  const coveredCount = skillCoverage.filter((c) => c.status === 'Covered').length;
  if (coveredCount > 0) {
    strengths.push(
      `${coveredCount}/${skillCoverage.length} required skills meet target proficiency (${skillCoveragePercent}% coverage).`
    );
  }
  const expertSkills = skillCoverage.filter((c) => c.bestProficiency === 'Expert');
  if (expertSkills.length > 0) {
    strengths.push(
      `Expert capability confirmed in ${expertSkills.map((e) => e.skillName).join(', ')}.`
    );
  }
  if (nonTechnicalSkillCount > 0 && technicalSkillCount > 0) {
    strengths.push(
      `Balanced mix of ${technicalSkillCount} technical and ${nonTechnicalSkillCount} non-technical team skills.`
    );
  }
  if (project.team.length >= project.desiredTeamSize && project.team.length > 0) {
    strengths.push(
      `Squad headcount (${project.team.length}) meets desired team size (${project.desiredTeamSize}).`
    );
  }

  if (project.team.length === 0) {
    weaknesses.push('No team members have been added yet.');
  } else if (project.team.length < project.desiredTeamSize) {
    weaknesses.push(
      `Roster has ${project.team.length} of ${project.desiredTeamSize} planned members (${project.desiredTeamSize - project.team.length} open slot(s)).`
    );
  }
  if (project.requiredSkills.length === 0) {
    weaknesses.push('No required project skills have been defined for matching.');
  }
  if (criticalGaps.length > 0) {
    weaknesses.push(
      `Critical skill gaps: ${criticalGaps.map((g) => `${g.skillName} (${g.status})`).join(', ')}.`
    );
  }
  if (nonTechnicalSkillCount === 0 && project.team.length > 0) {
    weaknesses.push('No non-technical skills (UX research, pitch, coordination) recorded.');
  }

  // Actionable Recommendations
  const recommendations: string[] = [];
  if (criticalGaps.length > 0) {
    recommendations.push(
      `Priority fill needed for critical gap(s): ${criticalGaps.map((g) => g.skillName).join(', ')}. Recruit a teammate or assign dedicated upskilling before coding.`
    );
  }
  const partialSkills = skillCoverage.filter((s) => s.status === 'Partial');
  if (partialSkills.length > 0) {
    recommendations.push(
      `Partial proficiency detected in ${partialSkills.map((p) => `${p.skillName} (currently ${p.bestProficiency}, need ${p.minimumProficiency})`).join('; ')}.`
    );
  }
  if (duplicateSkills.length > 0) {
    recommendations.push(
      `Overlapping capabilities in ${duplicateSkills.map((d) => `${d.skill} (${d.members.join(' & ')})`).join('; ')} — split frontend/backend/testing tracks cleanly to avoid redundant work.`
    );
  }
  if (suggestedRoles.length > 0) {
    recommendations.push(
      `Recommended ownership: ${suggestedRoles.map((r) => `${r.memberName} -> ${r.suggestedRole}`).join(' · ')}.`
    );
  }
  if (recommendations.length === 0 && project.team.length > 0 && project.requiredSkills.length > 0) {
    recommendations.push(
      'Team skills satisfy all entered project requirements. Proceed to AI Idea Generator and lock sprint tasks.'
    );
  }

  return {
    analyzedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    overallMatchPercent,
    skillCoveragePercent,
    technicalSkillCount,
    nonTechnicalSkillCount,
    proficiencyBreakdown,
    memberAnalyses,
    skillCoverage,
    missingSkills,
    duplicateSkills,
    criticalGaps,
    strengths,
    weaknesses,
    suggestedRoles,
    recommendations,
    formulaExplanation:
      'Skill levels map to Beginner=1, Intermediate=2, Advanced=3, Expert=4. Importance weights map to Critical=3, Important=2, Nice-to-have=1. Each required skill receives min(100%, bestMemberLevel / requiredMinLevel × 100); Overall Team Match is the importance-weighted average across all required skills.',
  };
}

export function calculateIdeaCompatibility(
  idea: Pick<IdeaConcept, 'techStack'>,
  project: HackmateProject
): number {
  const stack = idea.techStack || [];
  if (stack.length === 0) return 0;

  const memberSkills: string[] = [];
  for (const m of project.team) {
    for (const sk of getMemberSkillsList(m)) {
      memberSkills.push(sk.name);
    }
  }
  const briefSkills = (project.ideaGeneratorBrief?.availableSkills || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const pool = [...memberSkills, ...briefSkills];
  if (pool.length === 0) return 0;

  const matched = stack.filter((tech) => pool.some((skill) => skillsMatch(skill, tech))).length;
  return Math.round((matched / stack.length) * 100);
}

export function normalizeSeverityFromScore(score: number): RiskSeverity {
  if (score >= 18) return 'Critical';
  if (score >= 12) return 'High';
  if (score >= 6) return 'Elevated';
  return 'Low';
}

export function evaluateAutoRisks(project: HackmateProject): RiskItem[] {
  const autoRisks: RiskItem[] = [];
  const elapsedHours = Math.max(0, project.durationHours - project.hoursRemaining);
  const resolvedSet = new Set(project.resolvedAutoRiskIds || []);

  // 1. Missing critical / required skills
  const coverage = evaluateSkillCoverage(project);
  const missingCore = coverage.filter((c) => c.status === 'Missing');
  if (missingCore.length > 0) {
    const id = 'auto-risk-missing-skills';
    const hasCritical = missingCore.some((m) => m.importance === 'Critical');
    const prob = hasCritical ? 4 : 3;
    const imp = hasCritical ? 5 : 3;
    const score = prob * imp;
    autoRisks.push({
      id,
      title: `${missingCore.length} required project ${missingCore.length === 1 ? 'skill is' : 'skills are'} uncovered`,
      description: `Missing team capability for: ${missingCore.map((m) => m.skillName).join(', ')}.`,
      category: 'Team & Skills',
      probability: prob as 1 | 2 | 3 | 4 | 5,
      impactLevel: imp as 1 | 2 | 3 | 4 | 5,
      riskScore: score,
      severity: normalizeSeverityFromScore(score),
      affectedEntity: missingCore.map((m) => m.skillName).slice(0, 2).join(', '),
      impact: 'Key architecture or demo tasks may stall without an owner.',
      mitigation: 'Assign or upskill an existing squad member or recruit a teammate in Smart Team Formation.',
      mitigated: resolvedSet.has(id),
      status: resolvedSet.has(id) ? 'Resolved' : 'Active',
      source: 'auto',
    });
  }

  // 2. Overdue tasks
  const overdue = project.tasks.filter(
    (t) => t.status !== 'Completed' && t.deadlineHoursFromStart <= elapsedHours
  );
  if (overdue.length > 0) {
    const id = 'auto-risk-overdue-tasks';
    const score = 5 * 4;
    autoRisks.push({
      id,
      title: `${overdue.length} sprint ${overdue.length === 1 ? 'task is' : 'tasks are'} past deadline`,
      description: `Past due milestones: ${overdue.map((t) => t.title).slice(0, 3).join('; ')}.`,
      category: 'Schedule',
      probability: 5,
      impactLevel: 4,
      riskScore: score,
      severity: normalizeSeverityFromScore(score),
      affectedEntity: overdue.map((t) => t.owner).slice(0, 2).join(', '),
      impact: 'Delays downstream integration and compresses testing time.',
      mitigation: 'Re-scope or reassign overdue tasks immediately in Intelligent Task Manager.',
      mitigated: resolvedSet.has(id),
      status: resolvedSet.has(id) ? 'Resolved' : 'Active',
      source: 'auto',
    });
  }

  // 3. Unassigned tasks
  const teamNames = new Set(project.team.map((m) => m.name));
  const unassigned = project.tasks.filter(
    (t) => t.status !== 'Completed' && (!t.owner || t.owner === 'Unassigned' || !teamNames.has(t.owner))
  );
  if (unassigned.length > 0) {
    const id = 'auto-risk-unassigned-tasks';
    const score = 4 * 3;
    autoRisks.push({
      id,
      title: `${unassigned.length} active ${unassigned.length === 1 ? 'task lacks' : 'tasks lack'} a valid team owner`,
      description: `Unassigned work items: ${unassigned.map((t) => t.title).slice(0, 2).join('; ')}.`,
      category: 'Team & Skills',
      probability: 4,
      impactLevel: 3,
      riskScore: score,
      severity: normalizeSeverityFromScore(score),
      affectedEntity: unassigned[0]?.title,
      impact: 'Unowned deliverables frequently get dropped before code freeze.',
      mitigation: 'Assign every open task to a squad member with spare sprint hours.',
      mitigated: resolvedSet.has(id),
      status: resolvedSet.has(id) ? 'Resolved' : 'Active',
      source: 'auto',
    });
  }

  // 4. Unresolved task dependencies
  const completedTaskIds = new Set(
    project.tasks.filter((t) => t.status === 'Completed').map((t) => t.id)
  );
  const blockedByDeps = project.tasks.filter(
    (t) =>
      t.status !== 'Completed' &&
      Array.isArray(t.dependencies) &&
      t.dependencies.some((depId) => !completedTaskIds.has(depId))
  );
  if (blockedByDeps.length > 0) {
    const id = 'auto-risk-unresolved-deps';
    const score = 3 * 4;
    autoRisks.push({
      id,
      title: `${blockedByDeps.length} active ${blockedByDeps.length === 1 ? 'task has' : 'tasks have'} unresolved dependencies`,
      description: `Waiting on prerequisite tasks: ${blockedByDeps.map((t) => t.title).slice(0, 2).join('; ')}.`,
      category: 'Schedule',
      probability: 3,
      impactLevel: 4,
      riskScore: score,
      severity: normalizeSeverityFromScore(score),
      affectedEntity: blockedByDeps[0]?.title,
      impact: 'Downstream engineers cannot verify integration until prerequisites finish.',
      mitigation: 'Prioritize prerequisite tasks currently in To Do or In Progress.',
      mitigated: resolvedSet.has(id),
      status: resolvedSet.has(id) ? 'Resolved' : 'Active',
      source: 'auto',
    });
  }

  // 5. Uneven team workload
  if (project.team.length >= 2 && project.tasks.length > 0) {
    const hoursPerMember = project.team.map((m) => ({
      name: m.name,
      hours: project.tasks
        .filter((t) => t.owner === m.name && t.status !== 'Completed')
        .reduce((sum, t) => sum + t.estimateHours, 0),
    }));
    const maxMember = hoursPerMember.reduce((a, b) => (b.hours > a.hours ? b : a));
    const minMember = hoursPerMember.reduce((a, b) => (b.hours < a.hours ? b : a));
    if (maxMember.hours - minMember.hours >= 8) {
      const id = 'auto-risk-workload-imbalance';
      const score = 4 * 3;
      autoRisks.push({
        id,
        title: `Workload imbalance around ${maxMember.name}`,
        description: `${maxMember.name} carries ${maxMember.hours}h of open tasks vs ${minMember.hours}h for ${minMember.name}.`,
        category: 'Team & Skills',
        probability: 4,
        impactLevel: 3,
        riskScore: score,
        severity: normalizeSeverityFromScore(score),
        affectedEntity: maxMember.name,
        impact: 'Creates a critical-path bottleneck on one contributor.',
        mitigation: 'Rebalance at least one open task from the heaviest queue to teammates with capacity.',
        mitigated: resolvedSet.has(id),
        status: resolvedSet.has(id) ? 'Resolved' : 'Active',
        source: 'auto',
      });
    }
  }

  // 6. Approaching deadlines / time crunch
  const remainingTaskHours = project.tasks
    .filter((t) => t.status !== 'Completed')
    .reduce((sum, t) => sum + Math.max(0.5, t.estimateHours * (1 - t.progressPercent / 100)), 0);
  if (
    project.tasks.length > 0 &&
    project.hoursRemaining <= 12 &&
    remainingTaskHours > project.hoursRemaining * Math.max(1, project.team.length * 0.6)
  ) {
    const id = 'auto-risk-approaching-deadline';
    const score = 4 * 5;
    autoRisks.push({
      id,
      title: `Tight runway: ${Math.round(remainingTaskHours)}h of work with ${project.hoursRemaining}h left`,
      description: 'Open task effort approaches final code-freeze window.',
      category: 'Schedule',
      probability: 4,
      impactLevel: 5,
      riskScore: score,
      severity: normalizeSeverityFromScore(score),
      affectedEntity: 'Final Code Freeze',
      impact: 'Risk of untested demo or unfinished pitch rehearsal.',
      mitigation: 'Cut secondary features and protect the final 2 hours exclusively for Demo Readiness.',
      mitigated: resolvedSet.has(id),
      status: resolvedSet.has(id) ? 'Resolved' : 'Active',
      source: 'auto',
    });
  }

  // 7. Incomplete project / demo requirements
  const hasTasksOrTeam = project.team.length > 0 || project.tasks.length > 0 || project.demoChecklist.length > 0;
  if (hasTasksOrTeam) {
    const incompleteChecks = project.demoChecklist.filter(
      (c) => (c.status ? c.status !== 'completed' : !c.completed)
    );
    const missingProblem = !project.problemStatement.trim();
    const missingIdea = project.ideas.length > 0 && !project.ideas.some((i) => i.selected);
    if (missingProblem || missingIdea || incompleteChecks.length > 0) {
      const id = 'auto-risk-incomplete-reqs';
      const reasons: string[] = [];
      if (missingProblem) reasons.push('problem statement not specified');
      if (missingIdea) reasons.push('no project idea selected');
      if (incompleteChecks.length > 0) reasons.push(`${incompleteChecks.length} readiness check(s) still open`);
      const prob = 3;
      const imp = missingProblem || missingIdea ? 4 : 3;
      const score = prob * imp;
      autoRisks.push({
        id,
        title: 'Incomplete project & demo requirements',
        description: `Outstanding items: ${reasons.join(', ')}.`,
        category: 'Pitch',
        probability: prob,
        impactLevel: imp as 1 | 2 | 3 | 4 | 5,
        riskScore: score,
        severity: normalizeSeverityFromScore(score),
        affectedEntity: 'Demo & Submission Readiness',
        impact: 'Reduces Demo Readiness score and stage clarity.',
        mitigation: 'Complete entered requirements across Team, Ideas, and Demo Readiness.',
        mitigated: resolvedSet.has(id),
        status: resolvedSet.has(id) ? 'Resolved' : 'Active',
        source: 'auto',
      });
    }
  }

  return autoRisks;
}

export function computeProjectMetrics(project: HackmateProject): ProjectMetrics {
  const totalTasks = project.tasks.length;
  const completedTasks = project.tasks.filter((t) => t.status === 'Completed').length;
  const inProgressTasks = project.tasks.filter((t) => t.status === 'In Progress').length;
  const reviewTasks = project.tasks.filter((t) => t.status === 'Review').length;
  const toDoTasks = project.tasks.filter((t) => t.status === 'To Do').length;
  const pendingTasks = totalTasks - completedTasks;
  const blockedTasks = project.tasks.filter((t) => Boolean(t.blocked)).length;

  const elapsedHours = Math.max(0, project.durationHours - project.hoursRemaining);
  const overdueTasks = project.tasks.filter(
    (t) => t.status !== 'Completed' && t.deadlineHoursFromStart <= elapsedHours
  ).length;

  const taskCompletionPercent =
    totalTasks > 0
      ? Math.round(
          project.tasks.reduce(
            (sum, t) => sum + (t.status === 'Completed' ? 100 : t.progressPercent),
            0
          ) / totalTasks
        )
      : 0;

  const teamAnalysis = analyzeTeam(project);
  const skillCoverage = teamAnalysis.skillCoverage;
  const missingSkills = teamAnalysis.missingSkills;
  const skillCoveragePercent = teamAnalysis.skillCoveragePercent;
  const teamSkillMatchPercent = teamAnalysis.overallMatchPercent;

  const teamFormationPercent =
    project.team.length === 0
      ? 0
      : Math.min(
          100,
          Math.round(
            skillCoveragePercent * 0.65 +
              Math.min(1, project.team.length / Math.max(1, project.desiredTeamSize)) * 35
          )
        );

  // Skill distribution across team members
  const skillMap = new Map<
    string,
    { count: number; totalRank: number; technicalCount: number; nonTechnicalCount: number }
  >();
  for (const member of project.team) {
    for (const sk of getMemberSkillsList(member)) {
      const existing = skillMap.get(sk.name) || {
        count: 0,
        totalRank: 0,
        technicalCount: 0,
        nonTechnicalCount: 0,
      };
      existing.count += 1;
      existing.totalRank += PROFICIENCY_RANK[sk.proficiency];
      if (sk.category === 'non-technical') existing.nonTechnicalCount += 1;
      else existing.technicalCount += 1;
      skillMap.set(sk.name, existing);
    }
  }
  const skillDistribution = Array.from(skillMap.entries())
    .map(([skill, val]) => ({
      skill,
      count: val.count,
      avgLevel: Number((val.totalRank / val.count).toFixed(1)),
      technicalCount: val.technicalCount,
      nonTechnicalCount: val.nonTechnicalCount,
    }))
    .sort((a, b) => b.count - a.count || b.avgLevel - a.avgLevel);

  const priorityDistribution = ['Critical', 'High', 'Standard'].map((p) => ({
    priority: p,
    count: project.tasks.filter((t) => t.priority === p).length,
  }));

  const memberWorkloads: MemberWorkload[] = project.team.map((m) => {
    const memberTasks = project.tasks.filter((t) => t.owner === m.name);
    const assignedHours = memberTasks.reduce((s, t) => s + t.estimateHours, 0);
    const activeHours = memberTasks
      .filter((t) => t.status !== 'Completed')
      .reduce((s, t) => s + t.estimateHours, 0);
    const completedCount = memberTasks.filter((t) => t.status === 'Completed').length;
    return {
      memberId: m.id,
      name: m.name,
      role: m.role,
      availabilityHours: m.availabilityHours,
      assignedHours,
      activeHours,
      completedCount,
      totalCount: memberTasks.length,
      utilizationPercent:
        m.availabilityHours > 0
          ? Math.min(100, Math.round((assignedHours / m.availabilityHours) * 100))
          : 0,
    };
  });

  // Combined Risks
  const autoRisks = evaluateAutoRisks(project);
  const normalizedManualRisks = project.risks.map((r) => ({
    ...r,
    probability: r.probability ?? 3,
    impactLevel: r.impactLevel ?? 3,
    riskScore: r.riskScore ?? (r.probability ?? 3) * (r.impactLevel ?? 3),
    status: r.status ?? (r.mitigated ? 'Mitigated' : 'Active'),
  }));
  const allRisks = [...autoRisks, ...normalizedManualRisks];
  const resolvedRisksCount = allRisks.filter((r) => r.status === 'Resolved').length;
  const mitigatedRisksCount = allRisks.filter((r) => r.mitigated || r.status !== 'Active').length;
  const openRisksCount = allRisks.filter((r) => r.status === 'Active' && !r.mitigated).length;
  const criticalRisksCount = allRisks.filter(
    (r) => (r.status === 'Active' && !r.mitigated) && r.severity === 'Critical'
  ).length;
  const highRisksCount = allRisks.filter(
    (r) => (r.status === 'Active' && !r.mitigated) && r.severity === 'High'
  ).length;

  // Demo Readiness calculated strictly from entered checklist items + project tasks
  const normalizedChecklist = project.demoChecklist.map((item) => {
    const legacyCategory = (item.category as string) === 'feature' ? 'core-features' : item.category;
    const status = item.status ?? (item.completed ? 'completed' : 'pending');
    return {
      ...item,
      category: legacyCategory as DemoCategory,
      status,
      completed: status === 'completed',
    };
  });

  const completedCheckCount = normalizedChecklist.filter((c) => c.status === 'completed').length;
  const pendingCheckCount = normalizedChecklist.filter((c) => c.status === 'pending').length;
  const blockedCheckCount = normalizedChecklist.filter((c) => c.status === 'blocked').length;
  const totalCheckCount = normalizedChecklist.length;

  const categoryScores: DemoCategoryScore[] = DEMO_CATEGORY_LABELS.map((cat) => {
    const items = normalizedChecklist.filter((c) => c.category === cat.key);
    const completed = items.filter((i) => i.status === 'completed').length;
    const pending = items.filter((i) => i.status === 'pending').length;
    const blocked = items.filter((i) => i.status === 'blocked').length;
    return {
      category: cat.key,
      label: cat.label,
      total: items.length,
      completed,
      pending,
      blocked,
      percent: items.length > 0 ? Math.round((completed / items.length) * 100) : 0,
    };
  });

  const checklistCompletionPercent =
    totalCheckCount > 0 ? Math.round((completedCheckCount / totalCheckCount) * 100) : 0;

  const testingCat = categoryScores.find((c) => c.category === 'testing');
  const presCat = categoryScores.find((c) => c.category === 'presentation');
  const testingStatus = testingCat?.percent ?? 0;
  const presentationReadiness = presCat?.percent ?? 0;

  // Overall progress purely from actual tasks + demo checks (0 if neither exists)
  const overallProgressPercent =
    totalTasks === 0 && totalCheckCount === 0
      ? 0
      : totalTasks > 0 && totalCheckCount > 0
        ? Math.round(taskCompletionPercent * 0.65 + checklistCompletionPercent * 0.35)
        : totalTasks > 0
          ? taskCompletionPercent
          : checklistCompletionPercent;

  // Overall Demo Readiness purely from actual entered requirements + task completion
  const overallDemoScore =
    totalCheckCount === 0 && totalTasks === 0
      ? 0
      : totalCheckCount > 0
        ? Math.max(
            0,
            Math.min(
              100,
              Math.round(
                checklistCompletionPercent * 0.7 +
                  taskCompletionPercent * 0.2 +
                  teamFormationPercent * 0.1 -
                  Math.min(15, openRisksCount * 2 + blockedCheckCount * 3)
              )
            )
          )
        : Math.max(0, Math.round(taskCompletionPercent * 0.6));

  const missingRequirements: string[] = [];
  if (project.team.length === 0) missingRequirements.push('No team members added in Smart Team Formation');
  if (missingSkills.length > 0) {
    missingRequirements.push(
      `Uncovered required skills: ${missingSkills.map((m) => m.skillName).join(', ')}`
    );
  }
  if (totalTasks === 0) {
    missingRequirements.push('No project tasks created in Intelligent Task Manager');
  } else if (completedTasks < totalTasks) {
    missingRequirements.push(`${totalTasks - completedTasks} task(s) remain incomplete`);
  }
  if (totalCheckCount === 0) {
    missingRequirements.push('No Demo Readiness requirements logged yet');
  } else {
    normalizedChecklist
      .filter((c) => c.status !== 'completed')
      .forEach((c) =>
        missingRequirements.push(
          `${c.status === 'blocked' ? '[Blocked] ' : ''}${c.label}`
        )
      );
  }
  if (openRisksCount > 0) {
    missingRequirements.push(`${openRisksCount} active risk(s) require mitigation`);
  }

  const recommendedActions: DemoReadinessBreakdown['recommendedActions'] = [];
  if (project.team.length === 0 || missingSkills.length > 0) {
    recommendedActions.push({
      label: 'Enter team members & close skill gaps in Smart Team Formation',
      route: '/team',
    });
  }
  if (project.ideas.length === 0 || !project.ideas.some((i) => i.selected)) {
    recommendedActions.push({
      label: 'Generate & select an MVP concept in AI Idea Generator',
      route: '/ideas',
    });
  }
  if (totalTasks === 0 || completedTasks < totalTasks) {
    recommendedActions.push({
      label: 'Create or complete sprint tasks in Intelligent Task Manager',
      route: '/tasks',
    });
  }
  if (openRisksCount > 0) {
    recommendedActions.push({
      label: 'Review & mitigate active signals in Risk Radar',
      route: '/risk-radar',
    });
  }
  if (totalCheckCount === 0 || checklistCompletionPercent < 100) {
    recommendedActions.push({
      label: 'Complete category checks in Demo Readiness',
      route: '/demo-readiness',
    });
  }

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    reviewTasks,
    toDoTasks,
    pendingTasks,
    blockedTasks,
    overdueTasks,
    overallProgressPercent: Math.max(0, Math.min(100, overallProgressPercent)),
    taskCompletionPercent,
    skillCoveragePercent,
    teamSkillMatchPercent,
    teamFormationPercent,
    skillCoverage,
    missingSkills,
    skillDistribution,
    priorityDistribution,
    memberWorkloads,
    allRisks,
    openRisksCount,
    mitigatedRisksCount,
    resolvedRisksCount,
    criticalRisksCount,
    highRisksCount,
    demoReadiness: {
      overallScore: overallDemoScore,
      projectCompletion: overallProgressPercent,
      completedCount: completedCheckCount,
      pendingCount: pendingCheckCount,
      blockedCount: blockedCheckCount,
      totalCount: totalCheckCount,
      categoryScores,
      testingStatus,
      presentationReadiness,
      outstandingIssuesCount: openRisksCount + blockedTasks + overdueTasks + blockedCheckCount,
      missingRequirements,
      recommendedActions,
    },
  };
}
