export type ModuleRoute =
  | '/'
  | '/workspace'
  | '/team'
  | '/ideas'
  | '/tasks'
  | '/risk-radar'
  | '/demo-readiness';

export interface FeatureDefinition {
  id: 'team' | 'ideas' | 'tasks' | 'risk-radar' | 'demo-readiness';
  route: ModuleRoute;
  index: string;
  title: string;
  shortTag: string;
  description: string;
  extendedDetails: string;
  previewHighlights: string[];
  sampleMetricLabel: string;
  sampleMetricValue: string;
  anchor3D: [number, number, number];
  desktopOffset: {
    xPercent: number;
    yPercent: number;
    depthLayer: 'near' | 'mid' | 'far';
  };
}

export type SkillProficiency = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
export type SkillCategory = 'technical' | 'non-technical';
export type SkillImportance = 'Critical' | 'Important' | 'Nice-to-have';

export interface MemberSkill {
  name: string;
  proficiency: SkillProficiency;
  category?: SkillCategory;
}

export interface RequiredSkill {
  id: string;
  name: string;
  minimumProficiency: SkillProficiency;
  importance: SkillImportance;
  /** Legacy compatibility alias */
  priority?: 'Core' | 'Helpful';
  description?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email?: string;
  role: string;
  skills: MemberSkill[];
  experienceSummary?: string;
  primarySkill: string;
  secondarySkill: string;
  availabilityHours: number;
  allocation: string;
}

export interface MemberAnalysisResult {
  memberId: string;
  name: string;
  existingSkillsLabel: string;
  skillMatchPercent: number;
  matchedSkills: string[];
  suggestedRole: string;
  experienceSummary?: string;
}

export interface SkillCoverageResult {
  skillId: string;
  skillName: string;
  minimumProficiency: SkillProficiency;
  importance: SkillImportance;
  description?: string;
  status: 'Covered' | 'Partial' | 'Missing';
  matchPercent: number;
  availableCount: number;
  requiredCount: number;
  bestMember: string | null;
  bestProficiency: SkillProficiency | null;
  membersNeedingSkill: string[];
}

export interface TeamAnalysisSnapshot {
  analyzedAt: string;
  overallMatchPercent: number;
  skillCoveragePercent: number;
  technicalSkillCount: number;
  nonTechnicalSkillCount: number;
  proficiencyBreakdown: Record<SkillProficiency, number>;
  memberAnalyses: MemberAnalysisResult[];
  skillCoverage: SkillCoverageResult[];
  missingSkills: SkillCoverageResult[];
  duplicateSkills: Array<{ skill: string; members: string[] }>;
  criticalGaps: SkillCoverageResult[];
  strengths: string[];
  weaknesses: string[];
  suggestedRoles: Array<{ memberName: string; suggestedRole: string; rationale: string }>;
  recommendations: string[];
  formulaExplanation: string;
}

export interface IdeaGeneratorBrief {
  problemStatement: string;
  description: string;
  theme: string;
  targetAudience: string;
  preferredTech: string;
  availableSkills: string;
  timeAvailable: string;
  complexityPreference: 'Focused' | 'Moderate' | 'Ambitious';
}

export interface IdeaConcept {
  id: string;
  title: string;
  tagline: string;
  problemStatement: string;
  proposedSolution: string;
  targetUsers: string;
  keyFeatures: string[];
  innovation: string;
  techStack: string[];
  implementationApproach: string;
  feasibility: 'High' | 'Medium' | 'Exploratory';
  architectureNote: string;
  impactFocus: string;
  potentialImpact: string;
  complexity: 'Focused' | 'Moderate' | 'Ambitious';
  selected: boolean;
  saved?: boolean;
  source?: 'gemini' | 'manual';
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Completed';
export type TaskPriority = 'Critical' | 'High' | 'Standard';

export interface HackathonTask {
  id: string;
  title: string;
  description?: string;
  owner: string;
  track: string;
  status: TaskStatus;
  priority: TaskPriority;
  progressPercent: number;
  startDate: string;
  deadlineHoursFromStart: number;
  dueDate: string;
  dependencies: string[];
  blocked?: boolean;
  estimateHours: number;
}

export type RiskSeverity = 'Critical' | 'High' | 'Elevated' | 'Medium' | 'Controlled' | 'Low';
export type RiskStatus = 'Active' | 'Mitigated' | 'Resolved';

export interface RiskItem {
  id: string;
  title: string;
  description: string;
  category: 'Scope' | 'API & Data' | 'Infrastructure' | 'Pitch' | 'Team & Skills' | 'Schedule';
  probability: 1 | 2 | 3 | 4 | 5;
  impactLevel: 1 | 2 | 3 | 4 | 5;
  riskScore: number;
  severity: RiskSeverity;
  affectedEntity?: string;
  impact: string;
  mitigation: string;
  mitigated: boolean;
  status: RiskStatus;
  source?: 'manual' | 'auto';
}

export type DemoCategory =
  | 'problem'
  | 'solution'
  | 'core-features'
  | 'ui-ux'
  | 'backend'
  | 'testing'
  | 'documentation'
  | 'presentation'
  | 'demo-prep'
  | 'submission';

export type DemoCheckStatus = 'completed' | 'pending' | 'blocked';

export interface DemoCheckItem {
  id: string;
  label: string;
  owner: string;
  category: DemoCategory;
  status: DemoCheckStatus;
  completed: boolean;
  notes?: string;
}

export interface ProgressSnapshot {
  label: string;
  progressPercent: number;
  completedTasks: number;
}

export interface HackmateProject {
  id: string;
  name: string;
  hackathonName: string;
  subtitle: string;
  projectDescription: string;
  track: string;
  teamName: string;
  desiredTeamSize: number;
  durationHours: number;
  hoursRemaining: number;
  problemStatement: string;
  solutionSummary: string;
  isSample: boolean;
  requiredSkills: RequiredSkill[];
  team: TeamMember[];
  teamAnalysis?: TeamAnalysisSnapshot | null;
  ideaGeneratorBrief?: IdeaGeneratorBrief;
  ideas: IdeaConcept[];
  tasks: HackathonTask[];
  risks: RiskItem[];
  resolvedAutoRiskIds: string[];
  demoChecklist: DemoCheckItem[];
  pitchSegments: {
    title: string;
    seconds: number;
    cue: string;
  }[];
  progressHistory: ProgressSnapshot[];
}
