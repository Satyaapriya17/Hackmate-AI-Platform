import React from 'react';
import { FolderPlus, Layers } from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';

export const EmptyWorkspaceGuard: React.FC<{ moduleName: string }> = ({ moduleName }) => {
  const { openCreateModal, loadSampleProject } = useHackmate();

  return (
    <div className="rounded-3xl bg-[#FAF7F0] border border-[#172A43]/14 p-8 sm:p-10 space-y-5 max-w-2xl">
      <div className="text-xs font-semibold text-[#4A5F7A]">No Active Project</div>
      <h2 className="font-display text-2xl font-bold text-[#172A43]">
        Initialize a project to use {moduleName}
      </h2>
      <p className="text-sm leading-relaxed text-[#394D66]">
        Create a new hackathon project or load the CampusPulse sample workspace to start
        collaborating with shared live data across all modules.
      </p>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={openCreateModal}
          className="btn-coral px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          Create New Project
        </button>
        <button
          type="button"
          onClick={() => loadSampleProject(false)}
          className="px-5 py-2.5 rounded-xl bg-[#172A43] hover:bg-[#253E5E] text-[#F5EFE3] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Layers className="w-4 h-4" />
          Load Sample Project
        </button>
      </div>
    </div>
  );
};
