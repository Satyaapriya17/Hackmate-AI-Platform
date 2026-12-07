import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';

export const CreateProjectModal: React.FC = () => {
  const { isCreateModalOpen, closeCreateModal, createProject, loadSampleProject } =
    useHackmate();

  const [name, setName] = useState('');
  const [hackathonName, setHackathonName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [track, setTrack] = useState('AI & Developer Tools');
  const [teamName, setTeamName] = useState('');
  const [durationHours, setDurationHours] = useState(36);
  const [teamSize, setTeamSize] = useState(4);
  const [problemStatement, setProblemStatement] = useState('');

  useEffect(() => {
    if (!isCreateModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCreateModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCreateModalOpen, closeCreateModal]);

  if (!isCreateModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createProject({
      name: name.trim() || 'Untitled Hack',
      hackathonName: hackathonName.trim() || 'Hackathon Sprint',
      subtitle: subtitle.trim() || 'Custom Hackathon Build',
      projectDescription: subtitle.trim(),
      track,
      teamName: teamName.trim() || `${name.trim() || 'Hack'} Team`,
      durationHours,
      teamSize: Math.max(1, teamSize),
      problemStatement,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#172A43]/45 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
      onClick={closeCreateModal}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-[#F5EFE3] border border-[#172A43]/15 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#172A43] text-[#F5EFE3] px-6 py-5 sm:px-8 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#F5EFE3]/70">Zero-Assumption Workspace Setup</div>
            <h2 id="create-project-title" className="text-xl font-semibold">
              Create New Hackathon Project
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCreateModal}
            aria-label="Close modal"
            className="w-9 h-9 rounded-xl bg-[#F5EFE3]/10 hover:bg-[#F5EFE3]/20 text-[#F5EFE3] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
                Project Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., PulseGrid"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] focus:outline-none focus:border-[#172A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
                Hackathon Name
              </label>
              <input
                type="text"
                value={hackathonName}
                onChange={(e) => setHackathonName(e.target.value)}
                placeholder="e.g., HackMIT 2026"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] focus:outline-none focus:border-[#172A43]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
                One-Line Project Description
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g., Real-time transit assistant"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] focus:outline-none focus:border-[#172A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
                Team Name
              </label>
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g., GridBuilders"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] focus:outline-none focus:border-[#172A43]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
                Duration (Hours)
              </label>
              <input
                type="number"
                min={1}
                max={720}
                value={durationHours}
                onChange={(e) => setDurationHours(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] tabular-nums focus:outline-none focus:border-[#172A43]"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
                Desired Team Size
              </label>
              <input
                type="number"
                min={1}
                value={teamSize}
                onChange={(e) => setTeamSize(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] tabular-nums focus:outline-none focus:border-[#172A43]"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
                Track / Theme
              </label>
              <input
                type="text"
                value={track}
                onChange={(e) => setTrack(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] focus:outline-none focus:border-[#172A43]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172A43] mb-1.5">
              Core Problem Statement
            </label>
            <textarea
              rows={3}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="Enter your actual problem statement manually (no automatic assumptions will be invented)."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#172A43]/18 text-sm text-[#172A43] focus:outline-none focus:border-[#172A43] resize-none"
            />
          </div>

          <div className="pt-3 border-t border-[#172A43]/12 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                closeCreateModal();
                loadSampleProject(true);
              }}
              className="text-xs font-semibold text-[#172A43] underline underline-offset-4 hover:text-[#394D66] cursor-pointer"
            >
              Or load CampusPulse sample instead
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={closeCreateModal}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#172A43] bg-[#EAE0CE] hover:bg-[#DFD2BC] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-coral px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                Launch Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
