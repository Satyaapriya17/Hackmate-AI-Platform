import { FeatureDefinition } from '../types/hackmate';

export const HACKMATE_FEATURES: FeatureDefinition[] = [
  {
    id: 'team',
    route: '/team',
    index: '01',
    title: 'Smart Team Formation',
    shortTag: 'Role & Skill Topology',
    description:
      'Balance engineering, AI, product design, and storytelling strengths across your squad in seconds.',
    extendedDetails:
      'Maps complementary technical skills, flags coverage blind spots before sprint kickoff, and assigns ownership boundaries with zero overlap.',
    previewHighlights: [
      'Automatic skill-gap detection across Frontend, AI, Backend, and Pitch',
      'Balanced workload allocation calibrated to hackathon hours',
      'Instant squad roster export for submission portals',
    ],
    sampleMetricLabel: 'Coverage Balance',
    sampleMetricValue: '4 / 4 Core Pillars',
    anchor3D: [-2.65, 0.95, 0.55],
    desktopOffset: { xPercent: -35.5, yPercent: -22, depthLayer: 'near' },
  },
  {
    id: 'ideas',
    route: '/ideas',
    index: '02',
    title: 'AI Idea Generator',
    shortTag: 'Concept & Architecture Synthesis',
    description:
      'Transform track prompts into scoped, judge-ready product concepts with clear technical blueprints.',
    extendedDetails:
      'Evaluates novelty, 36-hour build feasibility, and real-world impact while outlining concrete APIs, data flows, and interactive demo hooks.',
    previewHighlights: [
      'Generates scoped MVP architectures tailored to your team stack',
      'Separates core demo magic from distracting nice-to-haves',
      'Live Gemini synthesis for rapid track pivoting',
    ],
    sampleMetricLabel: 'MVP Blueprints',
    sampleMetricValue: '3 Scoped Concepts',
    anchor3D: [2.65, 0.95, 0.45],
    desktopOffset: { xPercent: 35.5, yPercent: -21, depthLayer: 'mid' },
  },
  {
    id: 'tasks',
    route: '/tasks',
    index: '03',
    title: 'Intelligent Task Manager',
    shortTag: 'Sprint Dependency Graph',
    description:
      'Orchestrate critical-path milestones from hour one to code freeze without losing momentum.',
    extendedDetails:
      'Keeps frontend, AI endpoints, and pitch assets synchronized on a unified sprint board with clear hour budgets and blocker visibility.',
    previewHighlights: [
      'Track-aligned Kanban pipeline from Backlog to Shipped',
      'Critical-path priority flags tied directly to live demo milestones',
      'One-click task creation and real-time completion tracking',
    ],
    sampleMetricLabel: 'Sprint Velocity',
    sampleMetricValue: '6 of 8 Milestones Active',
    anchor3D: [-2.85, -0.75, 0.9],
    desktopOffset: { xPercent: -37.5, yPercent: 18, depthLayer: 'near' },
  },
  {
    id: 'risk-radar',
    route: '/risk-radar',
    index: '04',
    title: 'Risk Radar',
    shortTag: 'Bottleneck & Scope Sentinel',
    description:
      'Detect integration bottlenecks, API limits, and scope creep hours before they stall your build.',
    extendedDetails:
      'Continuously surfaces technical and timing vulnerabilities—from brittle third-party webhooks to untested demo environments—paired with actionable fallbacks.',
    previewHighlights: [
      'Early detection of scope drift and external dependency risks',
      'Pre-built fallback playbooks for live stage reliability',
      'Mitigation status tracking across engineering and pitch tracks',
    ],
    sampleMetricLabel: 'Active Guardrails',
    sampleMetricValue: '5 Risks Tracked',
    anchor3D: [2.85, -0.7, 0.85],
    desktopOffset: { xPercent: 37.5, yPercent: 17, depthLayer: 'mid' },
  },
  {
    id: 'demo-readiness',
    route: '/demo-readiness',
    index: '05',
    title: 'Demo Readiness',
    shortTag: 'Stage & Judge Calibration',
    description:
      'Rehearse a crisp three-minute pitch with live verification checklists and judge Q&A preparation.',
    extendedDetails:
      'Aligns your narrative arc, live walkthrough cues, and technical resilience checks so your team steps onto the stage calm and rehearsed.',
    previewHighlights: [
      'Timed 180-second pitch segment sequencer with live rehearsal clock',
      'Pre-stage technical verification checklist for zero surprises',
      'Curated judge Q&A briefs grounded in your architecture',
    ],
    sampleMetricLabel: 'Stage Verification',
    sampleMetricValue: '83% Ready for Judges',
    anchor3D: [0.0, -1.65, 1.15],
    desktopOffset: { xPercent: 0, yPercent: 34, depthLayer: 'far' },
  },
];
