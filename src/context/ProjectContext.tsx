import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CAMPUS_PULSE_PROJECT, createBlankProjectTemplate } from '../data/campusPulse';
import {
  DemoCheckItem,
  DemoCheckStatus,
  HackathonTask,
  HackmateProject,
  IdeaConcept,
  IdeaGeneratorBrief,
  ModuleRoute,
  RequiredSkill,
  RiskItem,
  RiskStatus,
  TaskStatus,
  TeamAnalysisSnapshot,
  TeamMember,
} from '../types/hackmate';
import {
  analyzeTeam,
  computeProjectMetrics,
  ProjectMetrics,
} from '../utils/projectMetrics';

const STORAGE_KEY = 'hackmate_workspace_state_v2';

export interface NotificationItem {
  id: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface PersistedState {
  projects: HackmateProject[];
  activeProjectId: string | null;
}

interface ProjectContextValue {
  route: ModuleRoute;
  navigate: (to: ModuleRoute) => void;
  projects: HackmateProject[];
  activeProject: HackmateProject | null;
  activeMetrics: ProjectMetrics | null;
  switchProject: (id: string) => void;
  deleteProject: (id: string) => void;
  updateProjectSettings: (updates: {
    name: string;
    hackathonName?: string;
    subtitle: string;
    projectDescription?: string;
    problemStatement?: string;
    teamName?: string;
    desiredTeamSize?: number;
    track: string;
    hoursRemaining: number;
  }) => void;
  isCreateModalOpen: boolean;
  openCreateModal: () => void;
  closeCreateModal: () => void;
  loadSampleProject: (navigateToWorkspace?: boolean) => void;
  createProject: (input: {
    name: string;
    hackathonName?: string;
    subtitle: string;
    projectDescription?: string;
    track: string;
    teamName?: string;
    durationHours: number;
    teamSize: number;
    problemStatement: string;
  }) => void;
  addTeamMember: (member: Omit<TeamMember, 'id'>) => void;
  updateTeamMember: (id: string, updates: Partial<Omit<TeamMember, 'id'>>) => void;
  removeTeamMember: (id: string) => void;
  syncTeamSlotsToDesiredSize: (desiredSize: number) => void;
  addRequiredSkill: (skill: Omit<RequiredSkill, 'id'>) => void;
  updateRequiredSkill: (id: string, updates: Partial<Omit<RequiredSkill, 'id'>>) => void;
  removeRequiredSkill: (id: string) => void;
  runAndSaveTeamAnalysis: () => TeamAnalysisSnapshot | null;
  updateIdeaGeneratorBrief: (brief: IdeaGeneratorBrief) => void;
  addIdeaConcept: (idea: Omit<IdeaConcept, 'id'>) => void;
  addIdeaConceptsBatch: (ideas: Array<Omit<IdeaConcept, 'id'>>) => void;
  toggleIdeaSelected: (id: string) => void;
  toggleIdeaSaved: (id: string) => void;
  connectIdeaToProject: (id: string) => void;
  addTask: (task: Omit<HackathonTask, 'id'>) => void;
  updateTask: (id: string, updates: Partial<Omit<HackathonTask, 'id'>>) => void;
  deleteTask: (id: string) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  addRisk: (risk: Omit<RiskItem, 'id'>) => void;
  updateRisk: (id: string, updates: Partial<Omit<RiskItem, 'id'>>) => void;
  deleteRisk: (id: string) => void;
  setRiskStatus: (id: string, status: RiskStatus) => void;
  toggleRiskMitigated: (id: string) => void;
  toggleDemoCheck: (id: string) => void;
  setDemoCheckStatus: (id: string, status: DemoCheckStatus) => void;
  updateDemoCheck: (id: string, updates: Partial<Omit<DemoCheckItem, 'id'>>) => void;
  deleteDemoCheck: (id: string) => void;
  addDemoCheck: (item: Omit<DemoCheckItem, 'id'>) => void;
  bannerNotice: string | null;
  dismissBannerNotice: () => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
}

const VALID_ROUTES: ModuleRoute[] = [
  '/',
  '/workspace',
  '/team',
  '/ideas',
  '/tasks',
  '/risk-radar',
  '/demo-readiness',
];

function normalizePath(pathname: string): ModuleRoute {
  if (VALID_ROUTES.includes(pathname as ModuleRoute)) {
    return pathname as ModuleRoute;
  }
  return '/';
}

function loadInitialPersistedState(): PersistedState {
  if (typeof window === 'undefined') {
    return { projects: [], activeProjectId: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.projects)) {
        const hasActive =
          parsed.activeProjectId !== null &&
          parsed.projects.some((p) => p.id === parsed.activeProjectId);
        return {
          projects: parsed.projects,
          activeProjectId: hasActive
            ? parsed.activeProjectId
            : parsed.projects[0]?.id ?? null,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return { projects: [], activeProjectId: null };
}

function appendProgressSnapshot(project: HackmateProject): HackmateProject {
  const metrics = computeProjectMetrics(project);
  const label = `T-${project.hoursRemaining}h`;
  const history = [...(project.progressHistory || [])];
  const last = history[history.length - 1];
  if (
    !last ||
    last.progressPercent !== metrics.overallProgressPercent ||
    last.completedTasks !== metrics.completedTasks
  ) {
    if (last && last.label === label) {
      history[history.length - 1] = {
        label,
        progressPercent: metrics.overallProgressPercent,
        completedTasks: metrics.completedTasks,
      };
    } else {
      history.push({
        label: history.length === 0 ? 'Start' : `Step ${history.length}`,
        progressPercent: metrics.overallProgressPercent,
        completedTasks: metrics.completedTasks,
      });
    }
  }
  return {
    ...project,
    progressHistory: history.slice(-12),
  };
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<ModuleRoute>(() => {
    if (typeof window === 'undefined') return '/';
    return normalizePath(window.location.pathname);
  });

  const [state, setState] = useState<PersistedState>(loadInitialPersistedState);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const pushNotification = useCallback((message: string) => {
    setBannerNotice(message);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const activeProject = useMemo(() => {
    if (!state.activeProjectId) return null;
    return state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0] ?? null;
  }, [state.projects, state.activeProjectId]);

  const activeMetrics = useMemo(() => {
    if (!activeProject) return null;
    return computeProjectMetrics(activeProject);
  }, [activeProject]);

  const updateActiveProject = useCallback(
    (updater: (prev: HackmateProject) => HackmateProject, recordSnapshot = false) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((proj) => {
          if (proj.id !== prev.activeProjectId) return proj;
          const next = updater(proj);
          return recordSnapshot ? appendProgressSnapshot(next) : next;
        }),
      }));
    },
    []
  );

  const navigate = useCallback((to: ModuleRoute) => {
    setRoute(to);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== to) {
        window.history.pushState({}, '', to);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openCreateModal = useCallback(() => setIsCreateModalOpen(true), []);
  const closeCreateModal = useCallback(() => setIsCreateModalOpen(false), []);

  const switchProject = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === id);
        if (!target) return prev;
        pushNotification(`Switched active workspace to ${target.name}.`);
        return { ...prev, activeProjectId: id };
      });
    },
    [pushNotification]
  );

  const deleteProject = useCallback(
    (id: string) => {
      setState((prev) => {
        const remaining = prev.projects.filter((p) => p.id !== id);
        const nextActive =
          prev.activeProjectId === id ? remaining[0]?.id ?? null : prev.activeProjectId;
        return { projects: remaining, activeProjectId: nextActive };
      });
      pushNotification('Removed project from workspace.');
    },
    [pushNotification]
  );

  const updateProjectSettings = useCallback(
    (updates: {
      name: string;
      hackathonName?: string;
      subtitle: string;
      projectDescription?: string;
      problemStatement?: string;
      teamName?: string;
      desiredTeamSize?: number;
      track: string;
      hoursRemaining: number;
    }) => {
      updateActiveProject((prev) => ({
        ...prev,
        name: updates.name.trim() || prev.name,
        hackathonName:
          updates.hackathonName !== undefined ? updates.hackathonName.trim() : prev.hackathonName,
        subtitle: updates.subtitle.trim() || prev.subtitle,
        projectDescription:
          updates.projectDescription !== undefined
            ? updates.projectDescription.trim()
            : prev.projectDescription,
        problemStatement:
          updates.problemStatement !== undefined
            ? updates.problemStatement.trim()
            : prev.problemStatement,
        teamName: updates.teamName !== undefined ? updates.teamName.trim() : prev.teamName,
        desiredTeamSize:
          updates.desiredTeamSize !== undefined
            ? Math.max(1, updates.desiredTeamSize)
            : prev.desiredTeamSize,
        track: updates.track.trim() || prev.track,
        hoursRemaining: Math.max(0, Math.min(prev.durationHours, updates.hoursRemaining)),
      }));
      pushNotification('Updated project details.');
    },
    [updateActiveProject, pushNotification]
  );

  const loadSampleProject = useCallback(
    (navigateToWorkspace = true) => {
      setState((prev) => {
        const existingIndex = prev.projects.findIndex(
          (p) => p.id === CAMPUS_PULSE_PROJECT.id
        );
        if (existingIndex >= 0) {
          const updated = [...prev.projects];
          updated[existingIndex] = CAMPUS_PULSE_PROJECT;
          return {
            projects: updated,
            activeProjectId: CAMPUS_PULSE_PROJECT.id,
          };
        }
        return {
          projects: [CAMPUS_PULSE_PROJECT, ...prev.projects],
          activeProjectId: CAMPUS_PULSE_PROJECT.id,
        };
      });
      pushNotification('Loaded sample project: CampusPulse — AI Smart Campus & Event Assistant.');
      if (navigateToWorkspace) {
        navigate('/workspace');
      }
    },
    [navigate, pushNotification]
  );

  const createProject = useCallback(
    (input: {
      name: string;
      hackathonName?: string;
      subtitle: string;
      projectDescription?: string;
      track: string;
      teamName?: string;
      durationHours: number;
      teamSize: number;
      problemStatement: string;
    }) => {
      const next = createBlankProjectTemplate(input);
      setState((prev) => ({
        projects: [next, ...prev.projects],
        activeProjectId: next.id,
      }));
      setIsCreateModalOpen(false);
      pushNotification(`Created project workspace: ${next.name}`);
      navigate('/workspace');
    },
    [navigate, pushNotification]
  );

  const addTeamMember = useCallback(
    (member: Omit<TeamMember, 'id'>) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          team: [
            ...prev.team,
            { ...member, id: `tm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
          ],
        }),
        true
      );
      pushNotification(`Added ${member.name} to team.`);
    },
    [updateActiveProject, pushNotification]
  );

  const updateTeamMember = useCallback(
    (id: string, updates: Partial<Omit<TeamMember, 'id'>>) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          team: prev.team.map((m) => (m.id === id ? { ...m, ...updates } : m)),
        }),
        true
      );
      pushNotification('Updated member profile and skills.');
    },
    [updateActiveProject, pushNotification]
  );

  const removeTeamMember = useCallback(
    (id: string) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          team: prev.team.filter((m) => m.id !== id),
        }),
        true
      );
      pushNotification('Removed member from team.');
    },
    [updateActiveProject, pushNotification]
  );

  const syncTeamSlotsToDesiredSize = useCallback(
    (desiredSize: number) => {
      const target = Math.max(1, desiredSize);
      updateActiveProject((prev) => ({
        ...prev,
        desiredTeamSize: target,
      }));
    },
    [updateActiveProject]
  );

  const addRequiredSkill = useCallback(
    (skill: Omit<RequiredSkill, 'id'>) => {
      updateActiveProject((prev) => ({
        ...prev,
        requiredSkills: [
          ...prev.requiredSkills,
          { ...skill, id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
        ],
      }));
      pushNotification(`Added required skill: ${skill.name}`);
    },
    [updateActiveProject, pushNotification]
  );

  const updateRequiredSkill = useCallback(
    (id: string, updates: Partial<Omit<RequiredSkill, 'id'>>) => {
      updateActiveProject((prev) => ({
        ...prev,
        requiredSkills: prev.requiredSkills.map((r) => (r.id === id ? { ...r, ...updates } : r)),
      }));
      pushNotification('Updated required skill.');
    },
    [updateActiveProject, pushNotification]
  );

  const removeRequiredSkill = useCallback(
    (id: string) => {
      updateActiveProject((prev) => ({
        ...prev,
        requiredSkills: prev.requiredSkills.filter((r) => r.id !== id),
      }));
    },
    [updateActiveProject]
  );

  const runAndSaveTeamAnalysis = useCallback(() => {
    if (!activeProject) return null;
    const result = analyzeTeam(activeProject);
    updateActiveProject((prev) => ({
      ...prev,
      teamAnalysis: result,
    }));
    pushNotification(
      `Team analysis saved: ${result.overallMatchPercent}% overall skill match.`
    );
    return result;
  }, [activeProject, updateActiveProject, pushNotification]);

  const updateIdeaGeneratorBrief = useCallback(
    (brief: IdeaGeneratorBrief) => {
      updateActiveProject((prev) => ({
        ...prev,
        ideaGeneratorBrief: brief,
      }));
    },
    [updateActiveProject]
  );

  const addIdeaConcept = useCallback(
    (idea: Omit<IdeaConcept, 'id'>) => {
      updateActiveProject((prev) => ({
        ...prev,
        ideas: [
          { ...idea, id: `idea-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
          ...prev.ideas,
        ],
      }));
      pushNotification(`Saved concept: ${idea.title}`);
    },
    [updateActiveProject, pushNotification]
  );

  const addIdeaConceptsBatch = useCallback(
    (ideas: Array<Omit<IdeaConcept, 'id'>>) => {
      const stamped = ideas.map((idea, i) => ({
        ...idea,
        id: `idea-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      }));
      updateActiveProject((prev) => ({
        ...prev,
        ideas: [...stamped, ...prev.ideas],
      }));
      pushNotification(`Generated ${stamped.length} structured project concepts.`);
    },
    [updateActiveProject, pushNotification]
  );

  const toggleIdeaSelected = useCallback(
    (id: string) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          ideas: prev.ideas.map((idea) =>
            idea.id === id ? { ...idea, selected: !idea.selected } : idea
          ),
        }),
        true
      );
    },
    [updateActiveProject]
  );

  const toggleIdeaSaved = useCallback(
    (id: string) => {
      updateActiveProject((prev) => ({
        ...prev,
        ideas: prev.ideas.map((idea) =>
          idea.id === id ? { ...idea, saved: !idea.saved } : idea
        ),
      }));
      pushNotification('Updated saved status for idea.');
    },
    [updateActiveProject, pushNotification]
  );

  const connectIdeaToProject = useCallback(
    (id: string) => {
      updateActiveProject((prev) => {
        const target = prev.ideas.find((i) => i.id === id);
        if (!target) return prev;
        return {
          ...prev,
          problemStatement: target.problemStatement || prev.problemStatement,
          solutionSummary: target.proposedSolution || target.tagline || prev.solutionSummary,
          ideas: prev.ideas.map((i) =>
            i.id === id ? { ...i, selected: true, saved: true } : i
          ),
        };
      }, true);
      pushNotification('Connected selected idea blueprint to active project.');
    },
    [updateActiveProject, pushNotification]
  );

  const addTask = useCallback(
    (task: Omit<HackathonTask, 'id'>) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          tasks: [
            { ...task, id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
            ...prev.tasks,
          ],
        }),
        true
      );
      pushNotification(`Added task: ${task.title}`);
    },
    [updateActiveProject, pushNotification]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Omit<HackathonTask, 'id'>>) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => {
            if (t.id !== id) return t;
            const merged = { ...t, ...updates };
            if (updates.status === 'Completed' && updates.progressPercent === undefined) {
              merged.progressPercent = 100;
              merged.blocked = false;
            }
            return merged;
          }),
        }),
        true
      );
    },
    [updateActiveProject]
  );

  const deleteTask = useCallback(
    (id: string) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          tasks: prev.tasks
            .filter((t) => t.id !== id)
            .map((t) => ({
              ...t,
              dependencies: (t.dependencies || []).filter((d) => d !== id),
            })),
        }),
        true
      );
      pushNotification('Deleted sprint task.');
    },
    [updateActiveProject, pushNotification]
  );

  const updateTaskStatus = useCallback(
    (id: string, status: TaskStatus) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  progressPercent:
                    status === 'Completed'
                      ? 100
                      : status === 'Review'
                        ? Math.max(t.progressPercent, 85)
                        : status === 'In Progress'
                          ? Math.max(t.progressPercent, 35)
                          : t.progressPercent === 100
                            ? 0
                            : t.progressPercent,
                  blocked: status === 'Completed' ? false : t.blocked,
                }
              : t
          ),
        }),
        true
      );
    },
    [updateActiveProject]
  );

  const addRisk = useCallback(
    (risk: Omit<RiskItem, 'id'>) => {
      updateActiveProject((prev) => ({
        ...prev,
        risks: [
          {
            ...risk,
            id: `risk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            source: 'manual',
          },
          ...prev.risks,
        ],
      }));
      pushNotification(`Logged risk signal: ${risk.title}`);
    },
    [updateActiveProject, pushNotification]
  );

  const updateRisk = useCallback(
    (id: string, updates: Partial<Omit<RiskItem, 'id'>>) => {
      updateActiveProject((prev) => ({
        ...prev,
        risks: prev.risks.map((r) => (r.id === id ? { ...r, ...updates } : r)),
      }));
      pushNotification('Updated risk entry.');
    },
    [updateActiveProject, pushNotification]
  );

  const deleteRisk = useCallback(
    (id: string) => {
      updateActiveProject((prev) => ({
        ...prev,
        risks: prev.risks.filter((r) => r.id !== id),
      }));
      pushNotification('Removed custom risk.');
    },
    [updateActiveProject, pushNotification]
  );

  const setRiskStatus = useCallback(
    (id: string, status: RiskStatus) => {
      updateActiveProject((prev) => {
        const isMitigated = status === 'Resolved' || status === 'Mitigated';
        if (id.startsWith('auto-risk-')) {
          const exists = (prev.resolvedAutoRiskIds || []).includes(id);
          let nextResolved = prev.resolvedAutoRiskIds || [];
          if (isMitigated && !exists) nextResolved = [...nextResolved, id];
          if (!isMitigated && exists) nextResolved = nextResolved.filter((r) => r !== id);
          return { ...prev, resolvedAutoRiskIds: nextResolved };
        }
        return {
          ...prev,
          risks: prev.risks.map((r) =>
            r.id === id ? { ...r, status, mitigated: isMitigated } : r
          ),
        };
      }, true);
    },
    [updateActiveProject]
  );

  const toggleRiskMitigated = useCallback(
    (id: string) => {
      updateActiveProject((prev) => {
        if (id.startsWith('auto-risk-')) {
          const exists = (prev.resolvedAutoRiskIds || []).includes(id);
          return {
            ...prev,
            resolvedAutoRiskIds: exists
              ? prev.resolvedAutoRiskIds.filter((r) => r !== id)
              : [...(prev.resolvedAutoRiskIds || []), id],
          };
        }
        return {
          ...prev,
          risks: prev.risks.map((r) => {
            if (r.id !== id) return r;
            const nextMit = !r.mitigated;
            return {
              ...r,
              mitigated: nextMit,
              status: nextMit ? 'Resolved' : 'Active',
            };
          }),
        };
      }, true);
    },
    [updateActiveProject]
  );

  const toggleDemoCheck = useCallback(
    (id: string) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          demoChecklist: prev.demoChecklist.map((item) => {
            if (item.id !== id) return item;
            const nextCompleted = !item.completed;
            return {
              ...item,
              completed: nextCompleted,
              status: nextCompleted ? 'completed' : 'pending',
            };
          }),
        }),
        true
      );
    },
    [updateActiveProject]
  );

  const setDemoCheckStatus = useCallback(
    (id: string, status: DemoCheckStatus) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          demoChecklist: prev.demoChecklist.map((item) =>
            item.id === id
              ? { ...item, status, completed: status === 'completed' }
              : item
          ),
        }),
        true
      );
    },
    [updateActiveProject]
  );

  const updateDemoCheck = useCallback(
    (id: string, updates: Partial<Omit<DemoCheckItem, 'id'>>) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          demoChecklist: prev.demoChecklist.map((item) => {
            if (item.id !== id) return item;
            const nextStatus =
              updates.status ??
              (updates.completed !== undefined
                ? updates.completed
                  ? 'completed'
                  : 'pending'
                : item.status);
            return {
              ...item,
              ...updates,
              status: nextStatus,
              completed: nextStatus === 'completed',
            };
          }),
        }),
        true
      );
      pushNotification('Updated requirement check.');
    },
    [updateActiveProject, pushNotification]
  );

  const deleteDemoCheck = useCallback(
    (id: string) => {
      updateActiveProject(
        (prev) => ({
          ...prev,
          demoChecklist: prev.demoChecklist.filter((item) => item.id !== id),
        }),
        true
      );
    },
    [updateActiveProject]
  );

  const addDemoCheck = useCallback(
    (item: Omit<DemoCheckItem, 'id'>) => {
      const nextStatus: DemoCheckStatus =
        item.status ?? (item.completed ? 'completed' : 'pending');
      updateActiveProject(
        (prev) => ({
          ...prev,
          demoChecklist: [
            ...prev.demoChecklist,
            {
              ...item,
              id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              status: nextStatus,
              completed: nextStatus === 'completed',
            },
          ],
        }),
        true
      );
      pushNotification(`Added verification requirement: ${item.label}`);
    },
    [updateActiveProject, pushNotification]
  );

  const dismissBannerNotice = useCallback(() => setBannerNotice(null), []);
  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);
  const clearNotifications = useCallback(() => setNotifications([]), []);

  return (
    <ProjectContext.Provider
      value={{
        route,
        navigate,
        projects: state.projects,
        activeProject,
        activeMetrics,
        switchProject,
        deleteProject,
        updateProjectSettings,
        isCreateModalOpen,
        openCreateModal,
        closeCreateModal,
        loadSampleProject,
        createProject,
        addTeamMember,
        updateTeamMember,
        removeTeamMember,
        syncTeamSlotsToDesiredSize,
        addRequiredSkill,
        updateRequiredSkill,
        removeRequiredSkill,
        runAndSaveTeamAnalysis,
        updateIdeaGeneratorBrief,
        addIdeaConcept,
        addIdeaConceptsBatch,
        toggleIdeaSelected,
        toggleIdeaSaved,
        connectIdeaToProject,
        addTask,
        updateTask,
        deleteTask,
        updateTaskStatus,
        addRisk,
        updateRisk,
        deleteRisk,
        setRiskStatus,
        toggleRiskMitigated,
        toggleDemoCheck,
        setDemoCheckStatus,
        updateDemoCheck,
        deleteDemoCheck,
        addDemoCheck,
        bannerNotice,
        dismissBannerNotice,
        notifications,
        markAllNotificationsRead,
        clearNotifications,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useHackmate() {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error('useHackmate must be used within ProjectProvider');
  }
  return ctx;
}
