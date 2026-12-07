import React, { useState } from 'react';
import { ProgressSnapshot, RiskItem } from '../../types/hackmate';

/* ========================================================================= */
/* 1. DONUT & PIE CHARTS — TASK STATUS / CAPABILITY / READINESS              */
/* ========================================================================= */
export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export const TaskStatusDonutChart: React.FC<{
  segments: DonutSegment[];
  blockedCount?: number;
  centerLabel?: string;
  emptyMessage?: string;
}> = ({
  segments,
  blockedCount,
  centerLabel = 'Completed',
  emptyMessage = 'No tasks created yet. Add tasks in Intelligent Task Manager to view status distribution.',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = segments.reduce((s, item) => s + item.value, 0);

  if (total === 0) {
    return <div className="py-10 text-center text-xs text-[#4A5F7A]">{emptyMessage}</div>;
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const firstSeg = segments[0];
  const primaryPct = Math.round(((firstSeg?.value ?? 0) / total) * 100);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-44 h-44 shrink-0">
        <svg
          viewBox="0 0 160 160"
          className="w-full h-full -rotate-90"
          role="img"
          aria-label="Donut chart breakdown"
        >
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#EAE0CE" strokeWidth="22" />
          {segments.map((seg, idx) => {
            if (seg.value === 0) return null;
            const fraction = seg.value / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulative * circumference;
            cumulative += fraction;
            const isHovered = hoveredIdx === idx;

            return (
              <circle
                key={seg.label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 26 : 22}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-display text-2xl font-bold text-[#172A43] tabular-nums">
            {hoveredIdx !== null ? segments[hoveredIdx]?.value ?? 0 : `${primaryPct}%`}
          </span>
          <span className="text-[11px] text-[#4A5F7A] max-w-[82px] truncate">
            {hoveredIdx !== null ? segments[hoveredIdx]?.label : centerLabel}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg, idx) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                hoveredIdx === idx ? 'bg-[#EAE0CE]' : 'bg-[#F5EFE3]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-medium text-[#172A43] truncate">{seg.label}</span>
              </div>
              <div className="font-mono text-[#172A43] tabular-nums shrink-0">
                {seg.value} <span className="text-[#4A5F7A]">({pct}%)</span>
              </div>
            </div>
          );
        })}
        {blockedCount !== undefined && (
          <div className="flex items-center justify-between px-3 pt-1 text-[11px] text-[#4A5F7A]">
            <span>Blocked tasks</span>
            <span className="font-mono text-[#172A43] tabular-nums">{blockedCount}</span>
          </div>
        )}
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 1B. FILLED PIE CHART — TEAM SKILL & CAPABILITY PROPORTIONS                */
/* ========================================================================= */
export const PieChart: React.FC<{
  segments: DonutSegment[];
  emptyMessage: string;
}> = ({ segments, emptyMessage }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const nonZero = segments.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  if (total === 0) {
    return <div className="py-10 text-center text-xs text-[#4A5F7A]">{emptyMessage}</div>;
  }

  let currentAngle = -Math.PI / 2;
  const cx = 75;
  const cy = 75;
  const r = 64;

  const slices = nonZero.map((seg, idx) => {
    const sliceAngle = (seg.value / total) * Math.PI * 2;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    currentAngle = endAngle;

    if (nonZero.length === 1) {
      return { seg, idx, isFullCircle: true, d: '' };
    }

    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = sliceAngle > Math.PI ? 1 : 0;

    return {
      seg,
      idx,
      isFullCircle: false,
      d: `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
    };
  });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <svg
        viewBox="0 0 150 150"
        className="w-40 h-40 shrink-0"
        role="img"
        aria-label="Pie chart distribution"
      >
        {slices.map((s) =>
          s.isFullCircle ? (
            <circle key={s.seg.label} cx={cx} cy={cy} r={r} fill={s.seg.color} />
          ) : (
            <path
              key={s.seg.label}
              d={s.d}
              fill={s.seg.color}
              stroke="#FAF7F0"
              strokeWidth="1.5"
              opacity={hoveredIdx === null || hoveredIdx === s.idx ? 1 : 0.72}
              className="transition-opacity cursor-pointer"
              onMouseEnter={() => setHoveredIdx(s.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          )
        )}
      </svg>

      <div className="flex-1 w-full space-y-2">
        {nonZero.map((seg, idx) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors ${
                hoveredIdx === idx ? 'bg-[#EAE0CE]' : 'bg-[#F5EFE3]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-xs shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-medium text-[#172A43] truncate">{seg.label}</span>
              </div>
              <span className="font-mono text-[#172A43] tabular-nums shrink-0">
                {seg.value} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 2. STACKED & HORIZONTAL BAR CHARTS                                        */
/* ========================================================================= */
export interface HorizontalBarItem {
  label: string;
  primaryValue: number;
  secondaryValue?: number;
  maxValue: number;
  valueLabel: string;
  subLabel?: string;
}

export const StackedBarChart: React.FC<{
  items: HorizontalBarItem[];
  primaryLegend: string;
  secondaryLegend?: string;
  emptyMessage: string;
}> = ({ items, primaryLegend, secondaryLegend, emptyMessage }) => {
  if (items.length === 0) {
    return <div className="py-10 text-center text-xs text-[#4A5F7A]">{emptyMessage}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#4A5F7A]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-xs bg-[#172A43]" />
          <span>{primaryLegend}</span>
        </div>
        {secondaryLegend && (
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-2.5 rounded-xs bg-[#7E9EC0]" />
            <span>{secondaryLegend}</span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const safeMax = Math.max(1, item.maxValue);
          const pWidth = Math.min(100, Math.round((item.primaryValue / safeMax) * 100));
          const sWidth = item.secondaryValue
            ? Math.min(100 - pWidth, Math.round((item.secondaryValue / safeMax) * 100))
            : 0;

          return (
            <div key={item.label} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-[#172A43] break-words">
                    {item.label}
                  </span>
                  {item.subLabel && (
                    <span className="text-[11px] text-[#4A5F7A] block">{item.subLabel}</span>
                  )}
                </div>
                <span className="font-mono text-[#172A43] tabular-nums shrink-0 text-[11px]">
                  {item.valueLabel}
                </span>
              </div>
              <div className="h-3 w-full rounded-md bg-[#EAE0CE] overflow-hidden flex">
                <div
                  className="h-full bg-[#172A43] transition-all duration-300"
                  style={{ width: `${pWidth}%` }}
                />
                {sWidth > 0 && (
                  <div
                    className="h-full bg-[#7E9EC0] transition-all duration-300"
                    style={{ width: `${sWidth}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 2B. GROUPED COMPARISON BAR CHART (REQUIRED VS AVAILABLE / READINESS)      */
/* ========================================================================= */
export interface ComparisonBarGroup {
  label: string;
  targetValue: number;
  actualValue: number;
  maxValue?: number;
  unit?: string;
}

export const GroupedComparisonBarChart: React.FC<{
  groups: ComparisonBarGroup[];
  targetLegend: string;
  actualLegend: string;
  emptyMessage: string;
}> = ({ groups, targetLegend, actualLegend, emptyMessage }) => {
  if (groups.length === 0) {
    return <div className="py-10 text-center text-xs text-[#4A5F7A]">{emptyMessage}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#4A5F7A]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-xs bg-[#8CA5C0]" />
          <span>{targetLegend}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-xs bg-[#172A43]" />
          <span>{actualLegend}</span>
        </div>
      </div>

      <div className="space-y-3">
        {groups.map((g) => {
          const max = Math.max(1, g.maxValue ?? Math.max(g.targetValue, g.actualValue, 1));
          const targetPct = Math.min(100, Math.round((g.targetValue / max) * 100));
          const actualPct = Math.min(100, Math.round((g.actualValue / max) * 100));
          return (
            <div key={g.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#172A43] truncate">{g.label}</span>
                <span className="font-mono text-[#4A5F7A] tabular-nums shrink-0">
                  Req: {g.targetValue}
                  {g.unit ?? ''} · Avail: <strong className="text-[#172A43]">{g.actualValue}{g.unit ?? ''}</strong>
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 rounded bg-[#EAE0CE] overflow-hidden">
                  <div
                    className="h-full bg-[#8CA5C0] transition-all duration-300"
                    style={{ width: `${targetPct}%` }}
                  />
                </div>
                <div className="h-2 rounded bg-[#EAE0CE] overflow-hidden">
                  <div
                    className="h-full bg-[#172A43] transition-all duration-300"
                    style={{ width: `${actualPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 3. LINE CHART — PROJECT PROGRESS & TASK COMPLETION TRENDS OVER TIME       */
/* ========================================================================= */
export const ProgressTrendLineChart: React.FC<{
  snapshots: ProgressSnapshot[];
  currentProgress: number;
  currentCompletedTasks: number;
}> = ({ snapshots, currentProgress, currentCompletedTasks }) => {
  if (snapshots.length === 0 && currentProgress === 0 && currentCompletedTasks === 0) {
    return (
      <div className="py-10 text-center text-xs text-[#4A5F7A]">
        No historical progress checkpoints yet. Create or complete tasks to record progress trends.
      </div>
    );
  }

  const pointsData =
    snapshots.length >= 2
      ? snapshots
      : snapshots.length === 1
        ? snapshots
        : [
            {
              label: 'Current',
              progressPercent: currentProgress,
              completedTasks: currentCompletedTasks,
            },
          ];

  const width = 440;
  const height = 180;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const coords = pointsData.map((pt, i) => {
    const x =
      pointsData.length === 1
        ? padL + plotW / 2
        : padL + (i / (pointsData.length - 1)) * plotW;
    const y = padT + plotH - (Math.min(100, Math.max(0, pt.progressPercent)) / 100) * plotH;
    return { x, y, ...pt };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} ` +
        coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ') +
        ` L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="space-y-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible"
        role="img"
        aria-label="Project progress over time line chart"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padT + plotH - (tick / 100) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#172A43"
                strokeOpacity="0.1"
                strokeDasharray="3 4"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill="#4A5F7A"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="#172A43" fillOpacity="0.08" />}

        {coords.length >= 2 && (
          <polyline
            fill="none"
            stroke="#172A43"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylinePoints}
          />
        )}

        {coords.map((c, idx) => (
          <g key={`${c.label}-${idx}`}>
            <circle cx={c.x} cy={c.y} r="4.5" fill="#FAF7F0" stroke="#172A43" strokeWidth="2.2" />
            <text
              x={c.x}
              y={height - 6}
              textAnchor="middle"
              fontSize="10"
              fill="#4A5F7A"
              fontFamily="JetBrains Mono, monospace"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5F7A] border-t border-[#172A43]/10 pt-2.5">
        <span>Tracked checkpoints: {pointsData.length}</span>
        <span className="font-mono text-[#172A43] tabular-nums">
          Latest: {currentProgress}% · {currentCompletedTasks} tasks done
        </span>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 4. PROGRESS BARS & CIRCULAR GAUGE                                         */
/* ========================================================================= */
export const ProgressBarRow: React.FC<{
  label: string;
  percent: number;
  detail?: string;
}> = ({ label, percent, detail }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[#172A43]">{label}</span>
        <span className="font-mono font-semibold text-[#172A43] tabular-nums">
          {clamped}%{detail ? ` · ${detail}` : ''}
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-[#EAE0CE] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#172A43] transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};

export const CircularReadinessGauge: React.FC<{
  percent: number;
  label?: string;
  size?: number;
}> = ({ percent, label = 'Readiness', size = 148 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 56;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" role="img" aria-label={`${label}: ${clamped}%`}>
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="rgba(245, 239, 227, 0.16)"
          strokeWidth="12"
        />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="#F5EFE3"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-3xl font-bold text-[#F5EFE3] tabular-nums">
          {clamped}%
        </span>
        <span className="text-[11px] text-[#F5EFE3]/75">{label}</span>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 5. PROBABILITY VS IMPACT MATRIX (RISK RADAR)                              */
/* ========================================================================= */
export const ProbabilityImpactMatrix: React.FC<{ risks: RiskItem[] }> = ({ risks }) => {
  const activeRisks = risks.filter((r) => !r.mitigated && r.status === 'Active');

  if (risks.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#4A5F7A]">
        No risk signals logged yet to plot on the Probability × Impact matrix.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[11px] text-[#4A5F7A]">
        <span>Vertical: Probability (5 → 1) · Horizontal: Impact (1 → 5)</span>
        <span className="font-mono text-[#172A43]">{activeRisks.length} active plotted</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {[5, 4, 3, 2, 1].map((prob) =>
          [1, 2, 3, 4, 5].map((imp) => {
            const cellRisks = risks.filter(
              (r) => r.probability === prob && r.impactLevel === imp
            );
            const activeInCell = cellRisks.filter((r) => !r.mitigated && r.status === 'Active');
            const score = prob * imp;
            const bgTone =
              score >= 16
                ? 'bg-[#172A43]/22 border-[#172A43]/30'
                : score >= 9
                  ? 'bg-[#172A43]/12 border-[#172A43]/18'
                  : 'bg-[#F5EFE3] border-[#172A43]/10';
            return (
              <div
                key={`${prob}-${imp}`}
                title={`P${prob} × I${imp} (Score ${score}): ${cellRisks.map((c) => c.title).join(', ') || 'None'}`}
                className={`h-11 rounded-lg border flex flex-col items-center justify-center text-[10px] font-mono ${bgTone}`}
              >
                <span className="text-[#4A5F7A] text-[9px]">{score}</span>
                {cellRisks.length > 0 && (
                  <span className="font-bold text-[#172A43]">
                    {activeInCell.length > 0 ? `${activeInCell.length}A` : `${cellRisks.length}M`}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
      <div className="text-[11px] text-[#4A5F7A]">
        Cell tags show count of Active (A) or Mitigated/Resolved (M) risks per cell score.
      </div>
    </div>
  );
};
