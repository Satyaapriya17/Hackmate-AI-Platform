import React from 'react';
import { CreateProjectModal } from './components/modals/CreateProjectModal';
import { DemoReadinessModule } from './components/modules/DemoReadinessModule';
import { IdeaGeneratorModule } from './components/modules/IdeaGeneratorModule';
import { RiskRadarModule } from './components/modules/RiskRadarModule';
import { TaskManagerModule } from './components/modules/TaskManagerModule';
import { TeamFormationModule } from './components/modules/TeamFormationModule';
import { WorkspaceOverview } from './components/modules/WorkspaceOverview';
import { WelcomePage } from './components/welcome/WelcomePage';
import { ProjectProvider, useHackmate } from './context/ProjectContext';

function HackmateRouter() {
  const { route } = useHackmate();

  return (
    <div className="min-h-screen bg-[#F5EFE3] text-[#172A43]">
      {route === '/' && <WelcomePage />}
      {route === '/workspace' && <WorkspaceOverview />}
      {route === '/team' && <TeamFormationModule />}
      {route === '/ideas' && <IdeaGeneratorModule />}
      {route === '/tasks' && <TaskManagerModule />}
      {route === '/risk-radar' && <RiskRadarModule />}
      {route === '/demo-readiness' && <DemoReadinessModule />}
      <CreateProjectModal />
    </div>
  );
}

export default function App() {
  return (
    <ProjectProvider>
      <HackmateRouter />
    </ProjectProvider>
  );
}
