import React from "react";
import { cn } from "@/lib/utils";
import { Play } from "lucide-react";

export function CreativeContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("container mx-auto px-4 sm:px-6 lg:px-8", className)}>
      {children}
    </div>
  );
}

export function CreativeCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--cm-border)] bg-[var(--cm-surface)] p-6 shadow-[var(--cm-shadow-card)] transition-colors",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CreativeSectionHeading({
  badge,
  title,
  subtitle,
  className,
}: {
  badge?: string;
  title: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)}>
      {badge && (
        <span className="inline-flex items-center rounded-md border border-[var(--cm-border)] bg-[var(--cm-bg-secondary)] px-2.5 py-1 text-xs font-mono text-[var(--cm-accent-cyan)]">
          {badge}
        </span>
      )}
      <h2 className="cm-heading text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-[var(--cm-text)]">
        {title}
      </h2>
      {subtitle && (
        <p className="max-w-2xl text-sm sm:text-base text-[var(--cm-text-secondary)] leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function CreativeBackground() {
  return null;
}

const WAVE_HEIGHTS = [35, 65, 90, 50, 80, 100, 60, 85, 45, 75, 55, 40];

export function CreativeWaveform({
  className,
  bars = 12,
}: {
  className?: string;
  bars?: number;
}) {
  const slice = WAVE_HEIGHTS.slice(0, Math.min(bars, WAVE_HEIGHTS.length));

  return (
    <div
      aria-hidden="true"
      className={cn("flex items-end gap-1 h-7", className)}
    >
      {slice.map((height, idx) => (
        <span
          key={idx}
          className="w-1 rounded-sm bg-[var(--cm-accent-cyan)]/75"
          style={{
            height: `${height}%`,
          }}
        />
      ))}
    </div>
  );
}

export function CreativeTimeline({
  title,
  status,
  className,
}: {
  title: string;
  status: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-2xl border border-[var(--cm-border)] bg-[#0b0d14] text-[#eef0f5] p-5 space-y-3.5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs font-mono">
        <span className="inline-flex items-center gap-2 text-[#22d3ee] truncate">
          <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
          <span className="truncate">{title}</span>
        </span>
        <span className="shrink-0 rounded-md border border-[#22d3ee]/30 bg-[#22d3ee]/10 px-2 py-0.5 text-[11px] font-mono text-[#22d3ee]">
          {status}
        </span>
      </div>

      {/* Ruler ticks */}
      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#7a8296] border-b border-white/10 pb-1.5">
        <span>00:00</span>
        <span>00:10</span>
        <span>00:20</span>
        <span>00:30</span>
        <span>00:40</span>
      </div>

      {/* Video & Audio Tracks */}
      <div className="space-y-2 relative">
        <div className="flex items-center gap-2">
          <span className="w-6 text-[10px] font-mono text-[#7a8296]">V2</span>
          <div className="h-4 w-1/4 rounded bg-[#1a1e28] border border-white/10" />
          <div className="h-4 w-2/5 rounded bg-[#22d3ee]/20 border border-[#22d3ee]/40" />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-6 text-[10px] font-mono text-[#7a8296]">V1</span>
          <div className="h-5 w-1/3 rounded bg-[#22d3ee]/30 border border-[#22d3ee]/50" />
          <div className="h-5 w-1/2 rounded bg-[#1a1e28] border border-white/15" />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-6 text-[10px] font-mono text-[#7a8296]">A1</span>
          <div className="h-4 flex-1 rounded bg-[#1a1e28] border border-white/10 flex items-center px-2">
            <CreativeWaveform className="h-2.5 w-full justify-between" bars={12} />
          </div>
        </div>
      </div>
    </div>
  );
}
