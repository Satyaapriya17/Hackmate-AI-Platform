import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Edit3, Plus, Trash2 } from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import { HackathonTask, TaskPriority, TaskStatus } from '../../types/hackmate';
import { PieChart, ProgressBarRow, StackedBarChart } from '../charts/HackmateCharts';
import { EmptyWorkspaceGuard } from './EmptyWorkspaceGuard';
import { WorkspaceShell } from './WorkspaceShell';

const COLUMNS: TaskStatus[] = ['To Do', 'In Progress', 'Review', 'Completed'];

export const TaskManagerModule: React.FC = () => {
  const {
    activeProject,
    activeMetrics,
    addTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
  } = useHackmate();

  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [owner, setOwner] = useState('');
  const [category, setCategory] = useState('Frontend');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [status, setStatus] = useState<TaskStatus>('To Do');
  const [startDate, setStartDate] = useState('2026-12-07');
  const [dueDate, setDueDate] = useState('2026-12-08');
  const [deadlineHours, setDeadlineHours] = useState(24);
  const [estimateHours, setEstimateHours] = useState(3);
  const [progressPercent, setProgressPercent] = useState(0);
  const [dependencies, setDependencies] = useState<string[]>([]);
  const [blocked, setBlocked] = useState(false);

  const categories = useMemo(() => {
    if (!activeProject) return ['All'];
    const set = new Set<string>(['Frontend', 'AI Core', 'Backend', 'Demo']);
    activeProject.tasks.forEach((t) => set.add(t.track));
    return ['All', ...Array.from(set)];
  }, [activeProject]);

  if (!activeProject || !activeMetrics) {
    return (
      <WorkspaceShell
        title="Intelligent Task Manager"
        subtitle="Manage tasks with descriptions, dependencies, start/due dates, Kanban drag-and-drop, and live workload charts."
      >
        <EmptyWorkspaceGuard moduleName="Intelligent Task Manager" />
      </WorkspaceShell>
    );
  }

  const resetForm = () => {
    setEditingTaskId(null);
    setTitle('');
    setDescription('');
    setOwner(activeProject.team[0]?.name || 'Unassigned');
    setCategory('Frontend');
    setPriority('High');
    setStatus('To Do');
    setStartDate('2026-12-07');
    setDueDate('2026-12-08');
    setDeadlineHours(24);
    setEstimateHours(3);
    setProgressPercent(0);
    setDependencies([]);
    setBlocked(false);
  };

  const handleEditStart = (task: HackathonTask) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description || '');
    setOwner(task.owner);
    setCategory(task.track);
    setPriority(task.priority);
    setStatus(task.status);
    setStartDate(task.startDate || '2026-12-07');
    setDueDate(task.dueDate);
    setDeadlineHours(task.deadlineHoursFromStart);
    setEstimateHours(task.estimateHours);
    setProgressPercent(task.progressPercent);
    setDependencies(task.dependencies || []);
    setBlocked(Boolean(task.blocked));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cleanProgress = status === 'Completed' ? 100 : progressPercent;
    const payload = {
      title: title.trim(),
      description: description.trim(),
      owner: owner || activeProject.team[0]?.name || 'Unassigned',
      track: category.trim() || 'Frontend',
      status,
      priority,
      progressPercent: cleanProgress,
      startDate,
      deadlineHoursFromStart: deadlineHours,
      dueDate: dueDate.trim() || `Hour ${deadlineHours}`,
      dependencies,
      blocked: status === 'Completed' ? false : blocked,
      estimateHours: Math.max(1, estimateHours),
    };

    if (editingTaskId) {
      updateTask(editingTaskId, payload);
    } else {
      addTask(payload);
    }
    resetForm();
  };

  const toggleDependency = (depId: string) => {
    setDependencies((prev) =>
      prev.includes(depId) ? prev.filter((d) => d !== depId) : [...prev, depId]
    );
  };

  const nextStatus = (current: TaskStatus): TaskStatus => {
    const idx = COLUMNS.indexOf(current);
    return COLUMNS[(idx + 1) % COLUMNS.length];
  };

  const filteredTasks =
    filterCategory === 'All'
      ? activeProject.tasks
      : activeProject.tasks.filter((t) => t.track === filterCategory);

  const elapsedHours = Math.max(0, activeProject.durationHours - activeProject.hoursRemaining);
  const overdueList = activeProject.tasks.filter(
    (t) => t.status !== 'Completed' && t.deadlineHoursFromStart <= elapsedHours
  );
  const upcomingList = activeProject.tasks
    .filter((t) => t.status !== 'Completed' && t.deadlineHoursFromStart > elapsedHours)
    .sort((a, b) => a.deadlineHoursFromStart - b.deadlineHoursFromStart)
    .slice(0, 4);

  const statusPieSegments = [
    { label: 'Completed', value: activeMetrics.completedTasks, color: '#172A43' },
    { label: 'In Progress', value: activeMetrics.inProgressTasks, color: '#395A82' },
    { label: 'Review', value: activeMetrics.reviewTasks, color: '#7094BA' },
    { label: 'To Do', value: activeMetrics.toDoTasks, color: '#B7C7D8' },
  ];

  const workloadBars = activeMetrics.memberWorkloads.map((w) => ({
    label: w.name,
    subLabel: `${w.completedCount}/${w.totalCount} done`,
    primaryValue: w.assignedHours - w.activeHours,
    secondaryValue: w.activeHours,
    maxValue: Math.max(w.availabilityHours, w.assignedHours, 6),
    valueLabel: `${w.assignedHours}h / ${w.availabilityHours}h`,
  }));

  const priorityBars = activeMetrics.priorityDistribution.map((p) => ({
    label: p.priority,
    primaryValue: p.count,
    maxValue: Math.max(1, activeMetrics.totalTasks),
    valueLabel: `${p.count} tasks`,
  }));

  return (
    <WorkspaceShell
      title="Intelligent Task Manager"
      subtitle="Full task planning with dependencies, drag-and-drop Kanban columns, status analytics, and member workload tracking."
    >
      {/* Top Analytics Grid */}
      <div className="grid lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-4 rounded-2xl bg-[#172A43] text-[#F5EFE3] p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="text-xs text-[#F5EFE3]/70">Overall Task Completion</div>
            <div className="mt-1 font-display text-4xl font-bold tabular-nums">
              {activeMetrics.taskCompletionPercent}%
            </div>
            <div className="mt-1 text-xs text-[#F5EFE3]/80">
              {activeMetrics.completedTasks} Completed · {activeMetrics.pendingTasks} Pending ·{' '}
              {activeMetrics.overdueTasks} Overdue
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#F5EFE3]/15">
            {COLUMNS.map((col) => (
              <div key={col} className="rounded-xl bg-[#F5EFE3]/10 px-2 py-2 text-center">
                <div className="font-mono text-base font-bold tabular-nums">
                  {activeProject.tasks.filter((t) => t.status === col).length}
                </div>
                <div className="text-[10px] text-[#F5EFE3]/75 truncate">{col}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#172A43]">Task Status Pie Chart</h2>
          <PieChart
            segments={statusPieSegments}
            emptyMessage="Add tasks below to see status distribution."
          />
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#172A43]">Priority Distribution</h2>
          <StackedBarChart
            items={priorityBars}
            primaryLegend="Tasks per Priority"
            emptyMessage="No tasks created yet."
          />
        </div>
      </div>

      {/* Member Workload & Deadlines Row */}
      <div className="grid lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-6 rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#172A43]">
            Member-Wise Workload Bar Chart
          </h2>
          <StackedBarChart
            items={workloadBars}
            primaryLegend="Completed Hours"
            secondaryLegend="Open Assigned Hours"
            emptyMessage="Add squad members in Smart Team Formation and assign tasks to track workload."
          />
        </div>

        <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#172A43]">
              Overdue Tasks ({overdueList.length})
            </h3>
            {overdueList.length === 0 ? (
              <p className="text-xs text-[#4A5F7A]">No overdue milestones currently.</p>
            ) : (
              <ul className="space-y-2 text-xs text-[#394D66]">
                {overdueList.map((t) => (
                  <li key={t.id} className="p-2 rounded-lg bg-[#F5EFE3] border border-[#172A43]/10">
                    <div className="font-semibold text-[#172A43]">{t.title}</div>
                    <div className="text-[11px] text-[#4A5F7A]">
                      {t.owner} · Due {t.dueDate}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-[#172A43]">
              Upcoming Deadlines ({upcomingList.length})
            </h3>
            {upcomingList.length === 0 ? (
              <p className="text-xs text-[#4A5F7A]">No upcoming open deadlines.</p>
            ) : (
              <ul className="space-y-2 text-xs text-[#394D66]">
                {upcomingList.map((t) => (
                  <li key={t.id} className="p-2 rounded-lg bg-[#F5EFE3] border border-[#172A43]/10">
                    <div className="font-semibold text-[#172A43]">{t.title}</div>
                    <div className="text-[11px] text-[#4A5F7A]">
                      {t.owner} · Due {t.dueDate} (Hr {t.deadlineHoursFromStart})
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter + Create / Edit Task Form */}
      <div className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  filterCategory === cat
                    ? 'bg-[#172A43] text-[#F5EFE3]'
                    : 'bg-[#F5EFE3] text-[#4A5F7A] hover:text-[#172A43]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#4A5F7A] font-mono tabular-nums">
            {filteredTasks.length} tasks shown
          </span>
        </div>

        <form onSubmit={handleSubmit} className="pt-4 border-t border-[#172A43]/10 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#172A43]">
              {editingTaskId ? 'Edit Sprint Task' : 'Create Task'}
            </span>
            {editingTaskId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-[#4A5F7A] underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
                Task Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Wire live room density endpoint"
                className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-sm text-[#172A43]"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
                Assigned Team Member
              </label>
              <select
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
              >
                <option value="Unassigned">Unassigned</option>
                {activeProject.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
                Category &amp; Priority
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Category"
                  placeholder="Category"
                  className="px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  aria-label="Priority"
                  className="px-2 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Standard">Standard</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="btn-coral w-full py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {editingTaskId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {editingTaskId ? 'Save Task' : 'Add Task'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
              Task Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Acceptance criteria, API contract, or deliverable notes..."
              className="w-full px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
            />
          </div>

          <div className="grid sm:grid-cols-12 gap-3 items-center pt-1">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
                Deadline Date &amp; Sprint Hr
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  placeholder="Due date"
                  className="col-span-2 px-2.5 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                />
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={deadlineHours}
                  onChange={(e) => setDeadlineHours(Number(e.target.value))}
                  aria-label="Deadline hour"
                  className="col-span-1 px-2 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43] tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
                Status &amp; Duration (h)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  aria-label="Column Status"
                  className="px-2 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43]"
                >
                  {COLUMNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={estimateHours}
                  onChange={(e) => setEstimateHours(Number(e.target.value))}
                  aria-label="Estimated duration hours"
                  className="px-2 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs text-[#172A43] tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-[#4A5F7A] mb-1">
                Task Progress: <span className="font-mono">{progressPercent}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={progressPercent}
                onChange={(e) => setProgressPercent(Number(e.target.value))}
                className="w-full accent-[#172A43]"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2 pt-4">
              <input
                id="task-blocked-toggle"
                type="checkbox"
                checked={blocked}
                onChange={(e) => setBlocked(e.target.checked)}
                className="w-4 h-4 accent-[#172A43]"
              />
              <label htmlFor="task-blocked-toggle" className="text-xs font-medium text-[#172A43]">
                Blocked
              </label>
            </div>
          </div>

          {activeProject.tasks.length > 0 && (
            <div className="pt-1">
              <div className="text-[11px] font-semibold text-[#4A5F7A] mb-1.5">
                Task Dependencies (Select prerequisite tasks)
              </div>
              <div className="flex flex-wrap gap-2">
                {activeProject.tasks
                  .filter((candidate) => candidate.id !== editingTaskId)
                  .slice(0, 8)
                  .map((candidate) => {
                    const checked = dependencies.includes(candidate.id);
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => toggleDependency(candidate.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border ${
                          checked
                            ? 'bg-[#172A43] text-[#F5EFE3] border-[#172A43]'
                            : 'bg-[#F5EFE3] text-[#172A43] border-[#172A43]/15'
                        }`}
                      >
                        {checked ? '✓ ' : '+ '}
                        {candidate.title}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </form>
      </div>

      {/* 4-Column Drag-and-Drop Kanban Sprint Board */}
      <div className="mt-6 grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map((column) => {
          const items = filteredTasks.filter((t) => t.status === column);
          return (
            <div
              key={column}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (draggedTaskId) {
                  updateTaskStatus(draggedTaskId, column);
                  setDraggedTaskId(null);
                }
              }}
              className="rounded-2xl bg-[#FAF7F0] border border-[#172A43]/12 p-4 flex flex-col gap-3 min-h-[220px]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#172A43]/10">
                <h2 className="text-sm font-semibold text-[#172A43]">{column}</h2>
                <span className="text-xs font-mono text-[#4A5F7A] tabular-nums">
                  {items.length}
                </span>
              </div>

              <div className="space-y-3">
                {items.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#4A5F7A]">
                    No tasks in {column}
                  </div>
                ) : (
                  items.map((task) => {
                    const isOverdue =
                      task.status !== 'Completed' &&
                      task.deadlineHoursFromStart <= elapsedHours;
                    const depCount = (task.dependencies || []).length;
                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(task.id)}
                        onDragEnd={() => setDraggedTaskId(null)}
                        className="rounded-xl bg-[#F5EFE3] border border-[#172A43]/12 p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#4A5F7A]">
                          <span>
                            {task.track} · {task.priority}
                          </span>
                          <span className="font-mono tabular-nums">{task.estimateHours}h</span>
                        </div>

                        <div className="text-sm font-semibold text-[#172A43] leading-snug">
                          {task.title}
                        </div>

                        {task.description && (
                          <p className="text-[11px] text-[#394D66] leading-snug">
                            {task.description}
                          </p>
                        )}

                        <div className="text-[11px] text-[#4A5F7A] flex flex-wrap items-center gap-1.5">
                          <span>Due: {task.dueDate}</span>
                          {depCount > 0 && <span>· {depCount} dep(s)</span>}
                          {isOverdue && (
                            <span className="font-semibold text-[#172A43]">· Overdue</span>
                          )}
                          {task.blocked && (
                            <span className="font-semibold text-[#172A43]">· Blocked</span>
                          )}
                        </div>

                        <ProgressBarRow
                          label="Progress"
                          percent={task.status === 'Completed' ? 100 : task.progressPercent}
                        />

                        {task.status !== 'Completed' && (
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={10}
                            aria-label={`Progress for ${task.title}`}
                            value={task.progressPercent}
                            onChange={(e) =>
                              updateTask(task.id, { progressPercent: Number(e.target.value) })
                            }
                            className="w-full accent-[#172A43]"
                          />
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#172A43]/8">
                          <span className="text-xs text-[#394D66] truncate">{task.owner}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditStart(task)}
                              aria-label={`Edit ${task.title}`}
                              className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTask(task.id)}
                              aria-label={`Delete ${task.title}`}
                              className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#EAE0CE] text-[#172A43] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateTaskStatus(task.id, nextStatus(task.status))}
                              className="px-2.5 py-1 rounded-lg bg-[#172A43] hover:bg-[#253E5E] text-[#F5EFE3] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              Move
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </WorkspaceShell>
  );
};
