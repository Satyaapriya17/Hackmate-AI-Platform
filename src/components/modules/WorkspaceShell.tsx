import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Home,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Plus,
  Presentation,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import { ModuleRoute } from '../../types/hackmate';

interface WorkspaceShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: Array<{
  label: string;
  route: ModuleRoute;
  icon: React.FC<{ className?: string }>;
}> = [
  { label: 'Dashboard', route: '/workspace', icon: LayoutDashboard },
  { label: 'Smart Team Formation', route: '/team', icon: Users },
  { label: 'AI Idea Generator', route: '/ideas', icon: Lightbulb },
  { label: 'Intelligent Task Manager', route: '/tasks', icon: CheckSquare },
  { label: 'Risk Radar', route: '/risk-radar', icon: ShieldAlert },
  { label: 'Demo Readiness', route: '/demo-readiness', icon: Presentation },
];

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  title,
  subtitle,
  children,
}) => {
  const {
    route,
    navigate,
    projects,
    activeProject,
    switchProject,
    deleteProject,
    updateProjectSettings,
    openCreateModal,
    bannerNotice,
    dismissBannerNotice,
    notifications,
    markAllNotificationsRead,
    clearNotifications,
  } = useHackmate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [editName, setEditName] = useState(activeProject?.name ?? '');
  const [editHackathonName, setEditHackathonName] = useState(activeProject?.hackathonName ?? '');
  const [editTeamName, setEditTeamName] = useState(activeProject?.teamName ?? '');
  const [editDesiredSize, setEditDesiredSize] = useState(activeProject?.desiredTeamSize ?? 4);
  const [editSubtitle, setEditSubtitle] = useState(activeProject?.subtitle ?? '');
  const [editTrack, setEditTrack] = useState(activeProject?.track ?? '');
  const [editHours, setEditHours] = useState(activeProject?.hoursRemaining ?? 0);

  useEffect(() => {
    if (activeProject) {
      setEditName(activeProject.name);
      setEditHackathonName(activeProject.hackathonName || '');
      setEditTeamName(activeProject.teamName || '');
      setEditDesiredSize(activeProject.desiredTeamSize || 4);
      setEditSubtitle(activeProject.subtitle);
      setEditTrack(activeProject.track);
      setEditHours(activeProject.hoursRemaining);
    }
  }, [activeProject]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleNav = (to: ModuleRoute) => {
    setMobileDrawerOpen(false);
    navigate(to);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    updateProjectSettings({
      name: editName,
      hackathonName: editHackathonName,
      teamName: editTeamName,
      desiredTeamSize: Math.max(1, editDesiredSize),
      subtitle: editSubtitle,
      track: editTrack,
      hoursRemaining: editHours,
    });
    setSettingsOpen(false);
  };

  const renderSidebarContent = (isMobile = false) => {
    const isNarrow = collapsed && !isMobile;
    return (
      <div className="flex flex-col h-full bg-[#172A43] text-[#F5EFE3]">
        {/* Sidebar Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#F5EFE3]/12 shrink-0">
          {!isNarrow && (
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="font-display text-lg font-bold tracking-tight text-[#F5EFE3] whitespace-nowrap cursor-pointer"
            >
              HACKMATE
            </button>
          )}
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation drawer"
              className="p-2 rounded-lg hover:bg-[#F5EFE3]/10 text-[#F5EFE3] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-2 rounded-lg hover:bg-[#F5EFE3]/12 text-[#F5EFE3] transition-colors cursor-pointer ml-auto"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Primary 6 Navigation Links in Exact Required Order */}
        <nav
          aria-label="Workspace navigation"
          className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto"
        >
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                title={isNarrow ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F5EFE3] text-[#172A43] font-semibold shadow-xs'
                    : 'text-[#F5EFE3]/82 hover:bg-[#F5EFE3]/12 hover:text-[#F5EFE3]'
                } ${isNarrow ? 'justify-center' : ''}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!isNarrow && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Utility Actions: Notifications, Settings, Return to Welcome Page */}
        <div className="px-3 py-4 border-t border-[#F5EFE3]/12 space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              setNotifOpen(true);
              markAllNotificationsRead();
            }}
            title={isNarrow ? 'Notifications' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#F5EFE3]/82 hover:bg-[#F5EFE3]/12 hover:text-[#F5EFE3] transition-colors cursor-pointer ${
              isNarrow ? 'justify-center' : 'justify-between'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Bell className="w-4 h-4 shrink-0" />
              {!isNarrow && <span className="truncate">Notifications</span>}
            </span>
            {!isNarrow && (
              <span className="font-mono text-xs px-1.5 py-0.5 rounded-md bg-[#F5EFE3]/15 text-[#F5EFE3] tabular-nums">
                {unreadCount > 0 ? unreadCount : notifications.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              setSettingsOpen(true);
            }}
            title={isNarrow ? 'Settings' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#F5EFE3]/82 hover:bg-[#F5EFE3]/12 hover:text-[#F5EFE3] transition-colors cursor-pointer ${
              isNarrow ? 'justify-center' : ''
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!isNarrow && <span className="truncate">Settings</span>}
          </button>

          <button
            type="button"
            onClick={() => handleNav('/')}
            title={isNarrow ? 'Return to Welcome Page' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#F5EFE3]/82 hover:bg-[#F5EFE3]/12 hover:text-[#F5EFE3] transition-colors cursor-pointer ${
              isNarrow ? 'justify-center' : ''
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            {!isNarrow && <span className="truncate">Return to Welcome Page</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F5EFE3] text-[#172A43]">
      {/* Desktop / Tablet Persistent Collapsible Deep Navy Sidebar */}
      <aside
        className={`hidden md:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(true)}
          </div>
          <div
            className="flex-1 bg-[#172A43]/45"
            onClick={() => setMobileDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Navigation Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAF7F0] border-b border-[#172A43]/12 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/15 text-[#172A43] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#4A5F7A] truncate">
                <span className="font-semibold text-[#172A43]">
                  {activeProject ? activeProject.name : 'No Active Project'}
                </span>
                {activeProject && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{activeProject.track}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums shrink-0">
                      {activeProject.hoursRemaining}h left
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {projects.length > 1 && activeProject && (
              <select
                aria-label="Switch active project"
                value={activeProject.id}
                onChange={(e) => switchProject(e.target.value)}
                className="hidden sm:block max-w-[180px] px-3 py-2 rounded-xl bg-[#F5EFE3] border border-[#172A43]/18 text-xs font-medium text-[#172A43] cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={openCreateModal}
              className="btn-coral px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Project</span>
            </button>
          </div>
        </header>

        {/* Page Heading & Content */}
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-8 py-7 sm:py-9">
          {bannerNotice && (
            <div className="mb-6 px-4 py-3 rounded-xl bg-[#172A43] text-[#F5EFE3] text-xs sm:text-sm flex items-center justify-between gap-3">
              <span>{bannerNotice}</span>
              <button
                type="button"
                onClick={dismissBannerNotice}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg hover:bg-[#F5EFE3]/15 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="mb-7">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172A43]">
              {title}
            </h1>
            <p className="mt-1 text-sm text-[#394D66]">{subtitle}</p>
          </div>

          {children}
        </main>
      </div>

      {/* Notifications Drawer / Modal */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172A43]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notifications-dialog-title"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#F5EFE3] border border-[#172A43]/15 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#172A43] text-[#F5EFE3] px-6 py-4 flex items-center justify-between">
              <h2 id="notifications-dialog-title" className="text-base font-semibold">
                Workspace Notifications
              </h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label="Close notifications"
                className="p-1.5 rounded-lg hover:bg-[#F5EFE3]/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 max-h-80 overflow-y-auto space-y-2.5">
              {notifications.length === 0 ? (
                <p className="text-sm text-[#4A5F7A] py-6 text-center">
                  No notifications yet. Actions across modules appear here.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-xl bg-[#FAF7F0] border border-[#172A43]/10 flex items-start justify-between gap-3 text-xs"
                  >
                    <span className="text-[#172A43] leading-relaxed">{n.message}</span>
                    <span className="font-mono text-[#4A5F7A] shrink-0 tabular-nums">
                      {n.timestamp}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="px-5 py-3.5 border-t border-[#172A43]/12 flex justify-between items-center bg-[#FAF7F0]">
              <button
                type="button"
                onClick={clearNotifications}
                className="text-xs font-medium text-[#4A5F7A] hover:text-[#172A43] cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="btn-coral px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172A43]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-dialog-title"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#F5EFE3] border border-[#172A43]/15 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#172A43] text-[#F5EFE3] px-6 py-4 flex items-center justify-between">
              <h2 id="settings-dialog-title" className="text-base font-semibold">
                Workspace Settings
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="p-1.5 rounded-lg hover:bg-[#F5EFE3]/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeProject ? (
              <form onSubmit={handleSaveSettings} className="p-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#172A43] mb-1">
                      Project Name
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172A43] mb-1">
                      Hackathon Name
                    </label>
                    <input
                      type="text"
                      value={editHackathonName}
                      onChange={(e) => setEditHackathonName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43]"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#172A43] mb-1">
                      Team Name
                    </label>
                    <input
                      type="text"
                      value={editTeamName}
                      onChange={(e) => setEditTeamName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172A43] mb-1">
                      Desired Team Size
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editDesiredSize}
                      onChange={(e) => setEditDesiredSize(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172A43] mb-1">
                      Hours Remaining
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={activeProject.durationHours}
                      value={editHours}
                      onChange={(e) => setEditHours(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172A43] mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172A43] mb-1">
                    Track
                  </label>
                  <input
                    type="text"
                    value={editTrack}
                    onChange={(e) => setEditTrack(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43]"
                  />
                </div>

                {projects.length > 0 && (
                  <div className="pt-2 border-t border-[#172A43]/12 flex items-center justify-between text-xs">
                    <span className="text-[#4A5F7A]">
                      Total saved projects: {projects.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        deleteProject(activeProject.id);
                        setSettingsOpen(false);
                      }}
                      className="text-[#172A43] underline underline-offset-4 hover:text-[#4A5F7A] cursor-pointer"
                    >
                      Remove Active Project
                    </button>
                  </div>
                )}

                <div className="pt-2 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="px-4 py-2 rounded-xl bg-[#EAE0CE] text-xs font-semibold text-[#172A43] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-coral px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Save Settings
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-6 text-sm text-[#4A5F7A] space-y-4">
                <p>
                  No project is currently active. Create a new project or load CampusPulse to
                  configure workspace settings.
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="btn-coral px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
