import React from 'react';
import { ArrowRight, Check, FolderPlus, Layers } from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import {
  ProgressBarRow,
  ProgressTrendLineChart,
  StackedBarChart,
  TaskStatusDonutChart,
} from '../charts/HackmateCharts';
import { WorkspaceShell } from './WorkspaceShell';

export const WorkspaceOverview: React.FC = () => {
  const {
    projects,
    activeProject,
    activeMetrics,
    switchProject,
    openCreateModal,
    loadSampleProject,
    notifications,
    navigate,
  } = useHackmate();

  // Empty Initial Dashboard State (no automatic data invented)
  if (!activeProject || !activeMetrics) {
    return (
      <WorkspaceShell
        title="Dashboard"
        subtitle="Your hackathon workspace at a glance."
      >
        <div className="rounded-3xl bg-[#FAF7F0] border border-[#172A43]/14 p-7 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-semibold tracking-wide text-[#4A5F7A]">
              Workspace Initialization
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172A43]">
              Welcome to your HACKMATE Workspace
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#394D66]">
              Your workspace starts completely clean—zero sample tasks, fake teammates, or assumed
              scores. Create a new hackathon project from scratch or load the interactive{' '}
              <span className="font-semibold text-[#172A43]">
                CampusPulse — AI Smart Campus &amp; Event Assistant
              </span>{' '}
              sample project to explore all five modules and dynamic visualizations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-coral px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              Create New Project
            </button>

            <button
              type="button"
              onClick={() => loadSampleProject(false)}
              className="px-6 py-3 rounded-xl bg-[#172A43] hover:bg-[#253E5E] text-[#F5EFE3] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Layers className="w-4 h-4" />
              Load Sample Project
            </button>
          </div>

          <div className="pt-6 border-t border-[#172A43]/12 grid md:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-[#F5EFE3] border border-[#172A43]/10 p-5 space-y-1.5">
              <div className="text-xs font-mono text-[#4A5F7A]">01 · Scope &amp; Team</div>
              <h3 className="text-sm font-semibold text-[#172A43]">
                Assemble Skills &amp; Concepts
              </h3>
              <p className="text-xs leading-relaxed text-[#394D66]">
                Configure squad proficiencies in Smart Team Formation and connect an MVP concept in
                AI Idea Generator.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5EFE3] border border-[#172A43]/10 p-5 space-y-1.5">
              <div className="text-xs font-mono text-[#4A5F7A]">02 · Execute Sprint</div>
              <h3 className="text-sm font-semibold text-[#172A43]">
                Track Milestones &amp; Risks
              </h3>
              <p className="text-xs leading-relaxed text-[#394D66]">
                Move tasks across the Kanban board while Risk Radar highlights skill gaps, overdue
                items, and workload balance.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5EFE3] border border-[#172A43]/10 p-5 space-y-1.5">
              <div className="text-xs font-mono text-[#4A5F7A]">03 · Stage Delivery</div>
              <h3 className="text-sm font-semibold text-[#172A43]">
                Verify Demo Readiness
              </h3>
              <p className="text-xs leading-relaxed text-[#394D66]">
                Monitor your dynamic readiness score across 10 categories and rehearse with the
                180-second live pitch clock.
              </p>
            </div>
          </div>
        </div>
      </WorkspaceShell>
    );
  }

  const pendingTasks = activeMetrics.totalTasks - activeMetrics.completedTasks;

  // All 8 Dashboard Statistic Cards calculated strictly from entered project data
  const statCards = [
    {
      label: 'Total Projects',
      value: String(projects.length),
      note: 'Saved workspaces',
    },
    {
      label: 'Team Members',
      value: String(activeProject.team.length),
      note: `Target ${activeProject.desiredTeamSize} · ${activeProject.team.reduce((s, m) => s + m.availabilityHours, 0)}h`,
    },
    {
      label: 'Total Tasks',
      value: String(activeMetrics.totalTasks),
      note: 'Across 4 Kanban columns',
    },
    {
      label: 'Completed Tasks',
      value: String(activeMetrics.completedTasks),
      note: 'Verified finished',
    },
    {
      label: 'Pending Tasks',
      value: String(pendingTasks),
      note: `${activeMetrics.overdueTasks} overdue`,
    },
    {
      label: 'Overall Project Progress',
      value: `${activeMetrics.overallProgressPercent}%`,
      note: 'Tasks & readiness weighted',
    },
    {
      label: 'Active Risks',
      value: String(activeMetrics.openRisksCount),
      note: `${activeMetrics.criticalRisksCount} critical · ${activeMetrics.highRisksCount} high`,
    },
    {
      label: 'Demo Readiness',
      value: `${activeMetrics.demoReadiness.overallScore}%`,
      note: `${activeMetrics.demoReadiness.completedCount}/${activeMetrics.demoReadiness.totalCount} checks`,
    },
  ];

  const donutSegments = [
    { label: 'Completed', value: activeMetrics.completedTasks, color: '#172A43' },
    { label: 'In Progress', value: activeMetrics.inProgressTasks, color: '#395A82' },
    { label: 'Review', value: activeMetrics.reviewTasks, color: '#7094BA' },
    { label: 'To Do', value: activeMetrics.toDoTasks, color: '#B7C7D8' },
  ];

  const skillBars = activeMetrics.skillDistribution.slice(0, 6).map((sk) => ({
    label: sk.skill,
    primaryValue: sk.count,
    maxValue: Math.max(1, activeProject.team.length),
    valueLabel: `${sk.count} member${sk.count === 1 ? '' : 's'} · lvl ${sk.avgLevel}/4`,
  }));

  const workloadBars = activeMetrics.memberWorkloads.map((w) => ({
    label: w.name,
    subLabel: `${w.completedCount}/${w.totalCount} tasks completed`,
    primaryValue: w.assignedHours - w.activeHours,
    secondaryValue: w.activeHours,
    maxValue: Math.max(w.availabilityHours, w.assignedHours, 8),
    valueLabel: `${w.assignedHours}h / ${w.availabilityHours}h`,
  }));

  const categoryProgressBars = activeMetrics.demoReadiness.categoryScores
    .filter((c) => c.total > 0)
    .map((c) => ({
      label: c.label,
      primaryValue: c.completed,
      secondaryValue: c.pending + c.blocked,
      maxValue: Math.max(1, c.total),
      valueLabel: `${c.completed}/${c.total} (${c.percent}%)`,
    }));

  return (
    <WorkspaceShell
      title="Dashboard"
      subtitle="Your hackathon workspace metrics, live charts, and deliverables at a glance."
    >
      {/* Active Project Header Card */}
      <div className="rounded-3xl bg-[#172A43] text-[#F5EFE3] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#F5EFE3]/75">
            <span>{activeProject.hackathonName || 'Active Project'}</span>
            {activeProject.teamName && (
              <>
                <span aria-hidden="true">·</span>
                <span>Team {activeProject.teamName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{activeProject.track}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {activeProject.hoursRemaining}h of {activeProject.durationHours}h left
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            {activeProject.name} — {activeProject.subtitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#F5EFE3]/82 leading-relaxed">
            {activeProject.solutionSummary ||
              activeProject.projectDescription ||
              activeProject.problemStatement}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!activeProject.isSample && (
            <button
              type="button"
              onClick={() => loadSampleProject(false)}
              className="px-4 py-2.5 rounded-xl bg-[#F5EFE3]/12 hover:bg-[#F5EFE3]/20 text-xs font-semibold text-[#F5EFE3] transition-colors cursor-pointer whitespace-nowrap"
            >
              Load Sample Project
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/demo-readiness')}
            className="btn-coral px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            Open Demo Readiness
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* All 8 Calculated Statistic Cards */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3.5">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-4 flex flex-col justify-between"
          >
            <div className="text-xs font-medium text-[#4A5F7A] leading-snug">{card.label}</div>
            <div className="mt-2 font-display text-2xl font-bold text-[#172A43] tabular-nums">
              {card.value}
            </div>
            <div className="mt-1 text-[11px] text-[#4A5F7A]">{card.note}</div>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Donut Chart (Task Status) + Line Chart (Progress Over Time) */}
      <div className="mt-6 grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Task Status Distribution
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                Live breakdown across To Do, In Progress, Review, and Completed
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="text-xs font-semibold text-[#172A43] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Manage Tasks
            </button>
          </div>
          <TaskStatusDonutChart
            segments={donutSegments}
            blockedCount={activeMetrics.blockedTasks}
          />
        </section>

        <section className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Project Progress &amp; Completion Trend
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                Dynamic trajectory updated whenever milestones or deliverables change
              </p>
            </div>
          </div>
          <ProgressTrendLineChart
            snapshots={activeProject.progressHistory || []}
            currentProgress={activeMetrics.overallProgressPercent}
            currentCompletedTasks={activeMetrics.completedTasks}
          />
        </section>
      </div>

      {/* Charts Row 2: Bar Charts (Team Skill Distribution + Workload & Task Completion) */}
      <div className="mt-6 grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Team Skill Distribution
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                Available squad capabilities compared against project skill demand
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/team')}
              className="text-xs font-semibold text-[#172A43] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Edit Team
            </button>
          </div>
          <StackedBarChart
            items={skillBars}
            primaryLegend="Members with Skill"
            emptyMessage="No team skills recorded yet. Add members in Smart Team Formation."
          />
        </section>

        <section className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Team Workload &amp; Task Completion
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                Completed vs remaining assigned hours relative to member availability
              </p>
            </div>
          </div>
          <StackedBarChart
            items={workloadBars}
            primaryLegend="Completed Hours"
            secondaryLegend="Open Assigned Hours"
            emptyMessage="Add squad members and tasks to track workload distribution."
          />
        </section>
      </div>

      {/* Charts Row 3: Category Progress + Core Progress Bars + Individual Tasks Preview */}
      <div className="mt-6 grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Project Progress by Category
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                Readiness completion across verification &amp; delivery tracks
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/demo-readiness')}
              className="text-xs font-semibold text-[#172A43] underline underline-offset-4 cursor-pointer shrink-0"
            >
              View Readiness
            </button>
          </div>
          <StackedBarChart
            items={categoryProgressBars}
            primaryLegend="Completed Checks"
            secondaryLegend="Pending / Blocked"
            emptyMessage="Add requirements in Demo Readiness to view category completion."
          />
        </section>

        <section className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#172A43]">
              Core Workspace Progress Indicators
            </h2>
            <p className="text-xs text-[#4A5F7A]">
              Synchronized automatically across all five modules
            </p>
          </div>

          <div className="space-y-4 pt-1">
            <ProgressBarRow
              label="Overall Project Progress"
              percent={activeMetrics.overallProgressPercent}
            />
            <ProgressBarRow
              label="Task Completion"
              percent={activeMetrics.taskCompletionPercent}
              detail={`${activeMetrics.completedTasks}/${activeMetrics.totalTasks}`}
            />
            <ProgressBarRow
              label="Team Skill Coverage"
              percent={activeMetrics.skillCoveragePercent}
              detail={`${activeProject.requiredSkills.length - activeMetrics.missingSkills.length}/${activeProject.requiredSkills.length} reqs`}
            />
            <ProgressBarRow
              label="Team Formation Progress"
              percent={activeMetrics.teamFormationPercent}
              detail={`${activeProject.team.length}/${activeProject.desiredTeamSize} members`}
            />
            <ProgressBarRow
              label="Demo Readiness"
              percent={activeMetrics.demoReadiness.overallScore}
            />
          </div>
        </section>
      </div>

      {/* Individual Task Progress + Saved Projects + Notifications */}
      <div className="mt-6 grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#172A43]">
                Individual Task Progress
              </h2>
              <p className="text-xs text-[#4A5F7A]">
                Live status of active sprint deliverables
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="text-xs font-semibold text-[#172A43] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Open Task Manager
            </button>
          </div>
          {activeProject.tasks.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#4A5F7A]">
              No sprint tasks logged yet. Create tasks in Intelligent Task Manager to track
              deliverable progress.
            </div>
          ) : (
            <div className="space-y-3">
              {activeProject.tasks.slice(0, 6).map((t) => (
                <ProgressBarRow
                  key={t.id}
                  label={t.title}
                  percent={t.status === 'Completed' ? 100 : t.progressPercent}
                  detail={`${t.owner} · ${t.status}`}
                />
              ))}
            </div>
          )}
        </section>

        <div className="lg:col-span-6 space-y-6">
          {/* Saved Projects Switcher */}
          <section className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#172A43]">Saved Projects</h2>
              <span className="text-xs font-mono text-[#4A5F7A] tabular-nums">
                {projects.length} total
              </span>
            </div>
            <div className="space-y-2">
              {projects.map((proj) => {
                const isCurrent = proj.id === activeProject.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => switchProject(proj.id)}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#172A43] text-[#F5EFE3] border-[#172A43]'
                        : 'bg-[#F5EFE3] text-[#172A43] border-[#172A43]/10 hover:bg-[#EAE0CE]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{proj.name}</div>
                      <div
                        className={`text-xs truncate ${
                          isCurrent ? 'text-[#F5EFE3]/75' : 'text-[#4A5F7A]'
                        }`}
                      >
                        {proj.subtitle}
                      </div>
                    </div>
                    {isCurrent && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recent Activity & Notifications */}
          <section className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#172A43]">
              Recent Activity &amp; Notifications
            </h2>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#4A5F7A]">
                Updates from Team, Ideas, Tasks, Risk Radar, and Demo Readiness appear here in
                real time.
              </p>
            ) : (
              <ul className="space-y-2">
                {notifications.slice(0, 5).map((n) => (
                  <li
                    key={n.id}
                    className="flex items-start justify-between gap-3 text-xs text-[#394D66] border-b border-[#172A43]/8 pb-2 last:border-0 last:pb-0"
                  >
                    <span>{n.message}</span>
                    <span className="font-mono text-[#4A5F7A] shrink-0 tabular-nums">
                      {n.timestamp}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
};
