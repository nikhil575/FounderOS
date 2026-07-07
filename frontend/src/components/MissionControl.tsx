import React, { Component, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppModel, CompetitorItem, TabType } from '../types';
import * as api from '../services/api';

/**
 * Mission Control — the command center FounderOS lands on.
 *
 * Every number on this screen comes from a live backend API; sections fetch
 * independently, render skeletons while loading, fail independently with a
 * retry, and show directive empty states when an endpoint has no data yet.
 */

interface MissionControlProps {
  selectedApp: AppModel;
  userName: string;
  setCurrentTab: (tab: TabType) => void;
  competitors: CompetitorItem[];
  competitorsLoading: boolean;
  competitorsError: string | null;
  focusOn?: 'brief' | null;
  onFocusHandled?: () => void;
}

// ---------------------------------------------------------------------------
// Data plumbing
// ---------------------------------------------------------------------------

interface SectionState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  stale: boolean; // true while showing cached data during revalidation
}

function useSection<T>(key: string, appId: string, fetcher: (appId: string) => Promise<T>): SectionState<T> & { retry: () => void } {
  const [state, setState] = useState<SectionState<T>>({ data: null, error: null, loading: true, stale: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    api
      .swrSection<T>(`${key}_${appId}`, () => fetcher(appId), (cached) => {
        if (!cancelled) setState({ data: cached, error: null, loading: false, stale: true });
      })
      .then((fresh) => {
        if (!cancelled) setState({ data: fresh, error: null, loading: false, stale: false });
      })
      .catch((err) => {
        if (!cancelled)
          setState((s) => ({
            data: s.data, // keep stale data on screen if we have it
            error: api.getFriendlyErrorMessage(err),
            loading: false,
            stale: s.stale,
          }));
      });
    return () => {
      cancelled = true;
    };
  }, [key, appId, attempt]);

  return { ...state, retry: () => setAttempt((a) => a + 1) };
}

interface SectionBoundaryProps {
  children: ReactNode;
  label: string;
}

/** A section render crash never takes down the dashboard. */
class SectionBoundary extends Component<SectionBoundaryProps, { failed: boolean }> {
  // The project has no @types/react package, so the ambient Component type
  // exposes untyped members; declare them explicitly for the compiler.
  declare props: SectionBoundaryProps;
  declare state: { failed: boolean };

  constructor(props: SectionBoundaryProps) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <div className="glass-card rounded-[2rem] border-white/70 p-6 text-center">
          <span className="material-symbols-outlined text-[28px] text-slate-400">bolt</span>
          <p className="text-xs font-bold text-slate-500 mt-2">
            {this.props.label} hit a rendering problem. The rest of Mission Control is unaffected.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-3">{children}</p>
  );
}

function SkeletonLines({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 animate-pulse" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-3.5 rounded bg-slate-200/70" style={{ width: `${88 - i * 14}%` }}></div>
      ))}
    </div>
  );
}

function CardError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="text-center py-4">
      <p className="text-xs font-semibold text-slate-500 mb-3">{message}</p>
      <button
        onClick={onRetry}
        className="px-4 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
      >
        Try again
      </button>
    </div>
  );
}

function EmptyState({ icon, title, hint, action, onAction }: {
  icon: string; title: string; hint: string; action?: string; onAction?: () => void;
}) {
  return (
    <div className="text-center py-5">
      <span className="material-symbols-outlined text-[30px] text-primary/40">{icon}</span>
      <p className="text-sm font-bold text-slate-700 mt-2">{title}</p>
      <p className="text-xs font-semibold text-slate-500 mt-1 max-w-sm mx-auto">{hint}</p>
      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-4 liquid-button px-5 py-2 rounded-xl text-white font-bold text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {action}
        </button>
      )}
    </div>
  );
}

function timeAgo(iso: string | null): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const STATUS_TONES: Record<string, string> = {
  Healthy: 'bg-emerald-100 text-emerald-700',
  'Needs Attention': 'bg-amber-100 text-amber-700',
  Critical: 'bg-red-100 text-red-700',
};

// ---------------------------------------------------------------------------
// Section 1 — Mission header (+ the OS status line signature)
// ---------------------------------------------------------------------------

function HealthDial({ score }: { score: number }) {
  const reduced = useReducedMotion();
  const r = 34;
  const c = 2 * Math.PI * r;
  const filled = c * (score / 100);
  return (
    <div className="relative w-[92px] h-[92px]" role="img" aria-label={`Health score ${score} out of 100`}>
      <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(68,65,204,0.12)" strokeWidth="7" />
        <motion.circle
          cx="42" cy="42" r={r} fill="none" stroke="#4441cc" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: reduced ? c - filled : c }}
          animate={{ strokeDashoffset: c - filled }}
          transition={{ duration: reduced ? 0 : 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-xl font-bold text-slate-800 leading-none">{score}</span>
        <span className="text-[8px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">health</span>
      </div>
    </div>
  );
}

const TREND_META: Record<string, { icon: string; cls: string; label: string }> = {
  improving: { icon: 'trending_up', cls: 'text-emerald-600', label: 'Improving' },
  declining: { icon: 'trending_down', cls: 'text-red-500', label: 'Declining' },
  stable: { icon: 'trending_flat', cls: 'text-slate-500', label: 'Stable' },
  insufficient_data: { icon: 'query_stats', cls: 'text-slate-400', label: 'Gathering data' },
};

function MissionHeader({ app, userName, workspace, history, brief, queueDepth, waitingApprovals, setCurrentTab }: {
  app: AppModel;
  userName: string;
  workspace: SectionState<api.WorkspaceResponse> & { retry: () => void };
  history: SectionState<api.GrowthHistoryResponse> & { retry: () => void };
  brief: SectionState<api.DailyBriefResponse> & { retry: () => void };
  queueDepth: number | null;
  waitingApprovals: number | null;
  setCurrentTab: (tab: TabType) => void;
}) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const score = workspace.data?.growth_score?.overall_score ?? null;
  const trend = history.data?.trend ? TREND_META[history.data.trend] : null;
  const focus = brief.data?.recommended_focus || brief.data?.executive_summary?.do_first || null;
  const impact = brief.data?.estimated_growth || null;
  const briefFresh = brief.data ? (brief.data.cached ? 'cached' : 'fresh') : '…';

  return (
    <header className="glass-card rounded-[2rem] border-[1.5px] border-white/70 p-6 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center gap-6">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-500">{greeting},</p>
          <h1 className="font-headline text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-tight">
            {userName}
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-1.5 truncate">
            Commanding <span className="text-primary font-bold">{app.name}</span>
            {trend && (
              <span className={`inline-flex items-center gap-1 ml-3 font-bold ${trend.cls}`}>
                <span className="material-symbols-outlined text-[14px]">{trend.icon}</span>
                {trend.label}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-6">
          {workspace.loading && score === null ? (
            <div className="w-[92px] h-[92px] rounded-full bg-slate-200/60 animate-pulse" aria-hidden="true"></div>
          ) : score !== null ? (
            <HealthDial score={score} />
          ) : (
            <button
              onClick={() => setCurrentTab('launch')}
              className="w-[92px] h-[92px] rounded-full border-2 border-dashed border-primary/30 flex flex-col items-center justify-center text-primary/70 hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">rocket_launch</span>
              <span className="text-[8px] font-bold uppercase tracking-wider mt-0.5">first audit</span>
            </button>
          )}

          <div className="space-y-2 min-w-[180px] max-w-[240px]">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Today's focus</p>
              {brief.loading && !brief.data ? (
                <div className="h-3.5 w-40 rounded bg-slate-200/70 animate-pulse mt-1" aria-hidden="true"></div>
              ) : (
                <p className="text-xs font-bold text-slate-700 leading-snug line-clamp-2">
                  {focus || 'Run a launch analysis to set today’s focus'}
                </p>
              )}
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Estimated impact</p>
              <p className="text-xs font-bold text-primary">{impact || '—'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Signature: the OS status line — live telemetry in monospace */}
      <div className="mt-5 pt-4 border-t border-slate-200/60 font-mono text-[10px] text-slate-500 flex flex-wrap items-center gap-x-5 gap-y-1" aria-label="System status">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" aria-hidden="true"></span>
          founderos: online
        </span>
        <span>queue: {queueDepth === null ? '…' : queueDepth}</span>
        <span>approvals_waiting: {waitingApprovals === null ? '…' : waitingApprovals}</span>
        <span>brief: {briefFresh}</span>
        <span>analyses_7d: {brief.data ? brief.data.recent_activity.analyses_last_7_days : '…'}</span>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Section 2 — Today's AI brief
// ---------------------------------------------------------------------------

function AiBriefCard({ brief, setCurrentTab }: {
  brief: SectionState<api.DailyBriefResponse> & { retry: () => void };
  setCurrentTab: (tab: TabType) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const b = brief.data;

  return (
    <div className="glass-card rounded-[2rem] border-white/70 p-6 md:p-7 h-full">
      <div className="flex items-start justify-between gap-3">
        <Eyebrow>Today's AI brief</Eyebrow>
        {b && (
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${STATUS_TONES[b.status] || 'bg-slate-100 text-slate-600'}`}>
            {b.status}
          </span>
        )}
      </div>

      {brief.loading && !b ? (
        <SkeletonLines rows={5} />
      ) : brief.error && !b ? (
        <CardError message={brief.error} onRetry={brief.retry} />
      ) : !b ? (
        <EmptyState icon="article" title="No brief yet" hint="Your first launch analysis generates a daily brief automatically." action="Run launch analysis" onAction={() => setCurrentTab('launch')} />
      ) : (
        <>
          <h3 className="font-headline text-lg font-black text-slate-800 leading-snug">{b.headline}</h3>
          <p className="text-xs font-semibold text-slate-600 mt-2 leading-relaxed">{b.executive_summary.what_happened}</p>

          {b.highest_priority && (
            <div className="mt-4 p-3.5 rounded-xl bg-primary/5 border border-primary/10">
              <p className="text-[9px] font-bold uppercase tracking-widest text-primary/70">Top priority</p>
              <p className="text-xs font-bold text-slate-700 mt-1">
                {String(b.highest_priority.title ?? b.highest_priority.reason ?? b.highest_priority.category ?? 'See full brief')}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Quick wins</p>
              {b.quick_wins.length === 0 ? (
                <p className="text-[11px] font-semibold text-slate-400">None flagged today</p>
              ) : (
                b.quick_wins.slice(0, 2).map((w, i) => (
                  <p key={i} className="text-[11px] font-semibold text-slate-600 leading-snug mb-1">
                    • {String(w.title ?? w.action ?? w.reason ?? JSON.stringify(w))}
                  </p>
                ))
              )}
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Watchlist</p>
              {b.watchlist.length === 0 ? (
                <p className="text-[11px] font-semibold text-slate-400">Nothing to watch</p>
              ) : (
                b.watchlist.slice(0, 2).map((w, i) => (
                  <p key={i} className="text-[11px] font-semibold text-slate-600 leading-snug mb-1">
                    • {String(w.title ?? w.item ?? w.reason ?? JSON.stringify(w))}
                  </p>
                ))
              )}
            </div>
          </div>

          <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-200/50">
            <p className="text-[11px] font-bold text-slate-500">
              Estimated growth: <span className="text-primary">{b.estimated_growth || '—'}</span>
            </p>
            <button
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="text-[11px] font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary rounded"
            >
              {expanded ? 'Collapse brief' : 'Read full brief'}
            </button>
          </div>

          {expanded && (
            <div className="mt-4 space-y-3 text-xs font-semibold text-slate-600 leading-relaxed">
              {([
                ['What changed', b.executive_summary.what_changed],
                ['Do first', b.executive_summary.do_first],
                ['Why it matters', b.executive_summary.why_it_matters],
                ['If ignored', b.executive_summary.if_ignored],
              ] as const).map(([label, text]) => (
                <div key={label}>
                  <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
                  <p className="mt-0.5">{text}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section 3 — Primary action
// ---------------------------------------------------------------------------

function PrimaryActionCard({ appId, workspace, candidates, onGenerated, scrollToWorkflows, setCurrentTab }: {
  appId: string;
  workspace: SectionState<api.WorkspaceResponse> & { retry: () => void };
  candidates: SectionState<api.ExecutionCandidate[]> & { retry: () => void };
  onGenerated: () => void;
  scrollToWorkflows: () => void;
  setCurrentTab: (tab: TabType) => void;
}) {
  const [genState, setGenState] = useState<'idle' | 'working' | 'done' | 'failed'>('idle');
  const [genDetail, setGenDetail] = useState<string>('');

  const PRIORITY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  const action = useMemo(() => {
    const tasks = workspace.data?.open_tasks ?? [];
    return [...tasks].sort(
      (a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9)
    )[0] ?? null;
  }, [workspace.data]);

  const generate = useCallback(async () => {
    setGenState('working');
    setGenDetail('');
    try {
      const type = candidates.data?.[0]?.execution_type ?? 'generate_metadata';
      const task = await api.createExecution(appId, type);
      const ran = await api.runExecution(task.id);
      if (ran.status === 'succeeded') {
        setGenState('done');
        setGenDetail(`${type.replace(/_/g, ' ')} generated and validated — see the execution queue below.`);
      } else {
        setGenState('failed');
        setGenDetail(ran.failure_reason || 'Generation failed');
      }
      onGenerated();
    } catch (err) {
      setGenState('failed');
      setGenDetail(api.getFriendlyErrorMessage(err));
    }
  }, [appId, candidates.data, onGenerated]);

  return (
    <div className="glass-card rounded-[2rem] border-[1.5px] border-white/70 p-6 md:p-8 relative overflow-hidden">
      <div className="absolute top-[-40px] right-[-40px] w-[220px] h-[220px] rounded-full bg-primary/6 blur-[50px] pointer-events-none" aria-hidden="true"></div>
      <Eyebrow>Primary action</Eyebrow>

      {workspace.loading && !workspace.data ? (
        <SkeletonLines rows={4} />
      ) : workspace.error && !workspace.data ? (
        <CardError message={workspace.error} onRetry={workspace.retry} />
      ) : !action ? (
        <EmptyState
          icon="task_alt"
          title="No open recommendations"
          hint="Run a launch analysis and the AI will surface the highest-impact action here."
          action="Run launch analysis"
          onAction={() => setCurrentTab('launch')}
        />
      ) : (
        <div className="relative z-10">
          <h3 className="font-headline text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-snug max-w-2xl">
            {action.title}
          </h3>
          {(action.ai_reasoning || action.description) && (
            <p className="text-xs font-semibold text-slate-600 mt-2.5 leading-relaxed max-w-2xl">
              {action.ai_reasoning || action.description}
            </p>
          )}
          <div className="flex flex-wrap gap-2.5 mt-4">
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary uppercase tracking-wide">
              {action.priority} priority
            </span>
            {action.estimated_impact && (
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                Impact: {action.estimated_impact}
              </span>
            )}
            {action.effort && (
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                Effort: {action.effort}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              onClick={generate}
              disabled={genState === 'working'}
              className="liquid-button px-6 py-2.5 rounded-xl text-white font-bold text-xs flex items-center gap-2 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {genState === 'working' ? (
                <>
                  <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                  Gemini is generating…
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-sm">auto_awesome</span>
                  Generate
                </>
              )}
            </button>
            <button
              onClick={scrollToWorkflows}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
            >
              View workflow
            </button>
          </div>

          {genState === 'done' && (
            <p className="text-[11px] font-bold text-emerald-600 mt-3.5 flex items-center gap-1.5" role="status">
              <span className="material-symbols-outlined text-sm">check_circle</span>
              {genDetail}
            </p>
          )}
          {genState === 'failed' && (
            <p className="text-[11px] font-bold text-red-500 mt-3.5 flex items-center gap-1.5" role="status">
              <span className="material-symbols-outlined text-sm">error</span>
              {genDetail}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section 4 — Execution queue
// ---------------------------------------------------------------------------

const EXEC_STATUS_META: Record<string, { label: string; dot: string }> = {
  queued: { label: 'Queued', dot: 'bg-amber-400' },
  running: { label: 'Running', dot: 'bg-blue-500 animate-pulse' },
  succeeded: { label: 'Completed', dot: 'bg-emerald-500' },
  failed: { label: 'Failed', dot: 'bg-red-500' },
  pending: { label: 'Pending', dot: 'bg-slate-300' },
  cancelled: { label: 'Cancelled', dot: 'bg-slate-300' },
};

function ExecutionQueueCard({ executions, waitingApprovals, setCurrentTab }: {
  executions: SectionState<api.ExecutionTaskRead[]> & { retry: () => void };
  waitingApprovals: number | null;
  setCurrentTab: (tab: TabType) => void;
}) {
  const tasks = executions.data ?? [];
  const counts = useMemo(() => {
    const c = { queued: 0, running: 0, succeeded: 0, failed: 0 };
    for (const t of tasks) if (t.status in c) (c as any)[t.status] += 1;
    return c;
  }, [tasks]);
  const total = tasks.length || 1;

  return (
    <div className="glass-card rounded-[2rem] border-white/70 p-6 h-full">
      <Eyebrow>Execution queue</Eyebrow>
      {executions.loading && !executions.data ? (
        <SkeletonLines rows={4} />
      ) : executions.error && !executions.data ? (
        <CardError message={executions.error} onRetry={executions.retry} />
      ) : tasks.length === 0 ? (
        <EmptyState icon="stacks" title="Queue is clear" hint="Generated content tasks appear here with live progress. Use Generate above to run your first one." />
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2 mb-5">
            {([
              ['Queued', counts.queued],
              ['Running', counts.running],
              ['Approval', waitingApprovals ?? 0],
              ['Done', counts.succeeded],
            ] as const).map(([label, n]) => (
              <div key={label} className="text-center p-2.5 rounded-xl bg-white/50 border border-white/60">
                <p className="font-mono text-lg font-bold text-slate-800 leading-none">{n}</p>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Composition bar: share of tasks by state */}
          <div className="h-1.5 rounded-full overflow-hidden flex mb-5" role="img"
               aria-label={`${counts.succeeded} completed, ${counts.running} running, ${counts.queued} queued, ${counts.failed} failed`}>
            <div className="bg-emerald-400" style={{ width: `${(counts.succeeded / total) * 100}%` }}></div>
            <div className="bg-blue-400" style={{ width: `${(counts.running / total) * 100}%` }}></div>
            <div className="bg-amber-300" style={{ width: `${(counts.queued / total) * 100}%` }}></div>
            <div className="bg-red-300" style={{ width: `${(counts.failed / total) * 100}%` }}></div>
            <div className="bg-slate-200 flex-1"></div>
          </div>

          <ul className="space-y-2.5">
            {tasks.slice(0, 4).map((t) => {
              const meta = EXEC_STATUS_META[t.status] ?? EXEC_STATUS_META.pending;
              return (
                <li key={t.id} className="flex items-center gap-2.5 text-xs">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`} aria-hidden="true"></span>
                  <span className="font-bold text-slate-700 truncate flex-1">
                    {t.execution_type.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 shrink-0">{meta.label}</span>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">{timeAgo(t.created_at)}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section 5 — Workflow progress
// ---------------------------------------------------------------------------

const WF_STATUS_TONES: Record<string, string> = {
  waiting_approval: 'bg-amber-100 text-amber-700',
  running: 'bg-blue-100 text-blue-700',
  completed: 'bg-emerald-100 text-emerald-700',
  failed: 'bg-red-100 text-red-700',
  rejected: 'bg-slate-100 text-slate-600',
  cancelled: 'bg-slate-100 text-slate-600',
  pending: 'bg-slate-100 text-slate-600',
};

function WorkflowProgressCard({ workflow }: {
  workflow: SectionState<api.WorkflowInstanceDetail | null> & { retry: () => void };
}) {
  const wf = workflow.data;
  const steps = wf?.steps ?? [];
  const done = steps.filter((s) => s.status === 'succeeded' || s.status === 'skipped').length;
  const current = steps.find((s) => ['running', 'waiting', 'pending', 'failed'].includes(s.status));

  return (
    <div className="glass-card rounded-[2rem] border-white/70 p-6 h-full">
      <div className="flex items-start justify-between gap-3">
        <Eyebrow>Workflow progress</Eyebrow>
        {wf && (
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${WF_STATUS_TONES[wf.status] || 'bg-slate-100 text-slate-600'}`}>
            {wf.status.replace(/_/g, ' ')}
          </span>
        )}
      </div>

      {workflow.loading && wf === null ? (
        <SkeletonLines rows={5} />
      ) : workflow.error && !wf ? (
        <CardError message={workflow.error} onRetry={workflow.retry} />
      ) : !wf ? (
        <EmptyState icon="account_tree" title="No workflows yet" hint="Workflows chain AI generations with validation and your approval. The first one you start appears here." />
      ) : (
        <>
          <h3 className="font-headline text-base font-black text-slate-800 capitalize">
            {wf.workflow_type.replace(/_/g, ' ')}
          </h3>
          <p className="font-mono text-[10px] text-slate-400 mt-0.5">
            {done}/{steps.length} steps · started {timeAgo(wf.started_at)}
          </p>

          <ol className="mt-4 space-y-1.5" aria-label="Workflow steps">
            {steps.map((s) => {
              const isDone = s.status === 'succeeded';
              const isSkipped = s.status === 'skipped';
              const isCurrent = current?.id === s.id;
              return (
                <li key={s.id} className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`material-symbols-outlined text-[15px] shrink-0 ${
                      isDone ? 'text-emerald-500' : isSkipped ? 'text-slate-300'
                      : s.status === 'failed' ? 'text-red-500'
                      : s.status === 'waiting' ? 'text-amber-500'
                      : isCurrent ? 'text-blue-500' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  >
                    {isDone ? 'check_circle' : isSkipped ? 'remove_circle_outline'
                      : s.status === 'failed' ? 'error' : s.status === 'waiting' ? 'hourglass_top'
                      : 'radio_button_unchecked'}
                  </span>
                  <span className={`font-semibold truncate ${isCurrent ? 'text-slate-800 font-bold' : isSkipped ? 'text-slate-400 line-through' : 'text-slate-600'}`}>
                    {(s.name.includes(':') ? s.name.split(':').pop()! : s.name).replace(/_/g, ' ')}
                  </span>
                  <span className="sr-only">{s.status}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section 6 — Competitor activity
// ---------------------------------------------------------------------------

function CompetitorActivityCard({ competitors, loading, error, setCurrentTab }: {
  competitors: CompetitorItem[];
  loading: boolean;
  error: string | null;
  setCurrentTab: (tab: TabType) => void;
}) {
  return (
    <div className="glass-card rounded-[2rem] border-white/70 p-6 h-full">
      <Eyebrow>Competitor activity</Eyebrow>
      {loading && competitors.length === 0 ? (
        <SkeletonLines rows={3} />
      ) : error && competitors.length === 0 ? (
        <p className="text-xs font-semibold text-slate-500">{error}</p>
      ) : competitors.length === 0 ? (
        <EmptyState icon="radar" title="No competitors tracked" hint="Track a rival app to see its store changes surface here." action="Add a competitor" onAction={() => setCurrentTab('competitors')} />
      ) : (
        <>
          <ul className="space-y-3">
            {competitors.slice(0, 3).map((c) => (
              <li key={c.id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[16px] text-slate-500">{c.iconSymbol || 'apps'}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-700 truncate">{c.name}</p>
                  <p className="font-mono text-[10px] text-slate-400">tracked · updated {c.latestSnapshotDate}</p>
                </div>
              </li>
            ))}
          </ul>
          <button
            onClick={() => setCurrentTab('competitors')}
            className="mt-4 w-full py-2 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
          >
            Compare in Competitor Intelligence
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section 7 — Recent AI discoveries (Growth Engine memory)
// ---------------------------------------------------------------------------

function DiscoveriesCard({ workspace, setCurrentTab }: {
  workspace: SectionState<api.WorkspaceResponse> & { retry: () => void };
  setCurrentTab: (tab: TabType) => void;
}) {
  const memory = workspace.data?.memory ?? null;
  const discoveries = useMemo(() => {
    if (!memory) return [];
    const rows: { kind: string; icon: string; tone: string; text: string }[] = [];
    for (const t of memory.opportunities.slice(0, 2)) rows.push({ kind: 'Opportunity', icon: 'lightbulb', tone: 'text-emerald-600 bg-emerald-50', text: t });
    for (const t of memory.strengths.slice(0, 1)) rows.push({ kind: 'Strength', icon: 'verified', tone: 'text-primary bg-primary/5', text: t });
    for (const t of memory.risks.slice(0, 1)) rows.push({ kind: 'Risk', icon: 'warning', tone: 'text-amber-600 bg-amber-50', text: t });
    return rows.slice(0, 4);
  }, [memory]);

  return (
    <div className="glass-card rounded-[2rem] border-white/70 p-6 h-full">
      <div className="flex items-start justify-between gap-3">
        <Eyebrow>Recent AI discoveries</Eyebrow>
        {memory && (
          <span className="font-mono text-[10px] text-slate-400" title="Growth Engine memory confidence">
            confidence {(memory.confidence_score * 100).toFixed(0)}%
          </span>
        )}
      </div>

      {workspace.loading && !workspace.data ? (
        <SkeletonLines rows={4} />
      ) : !memory || discoveries.length === 0 ? (
        <EmptyState icon="psychology" title="The AI hasn't learned this app yet" hint="Each analysis teaches the Growth Engine about your app. Discoveries land here." action="Run launch analysis" onAction={() => setCurrentTab('launch')} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {discoveries.map((d, i) => (
              <div key={i} className={`p-3.5 rounded-xl border border-white/60 ${d.tone.split(' ')[1]}`}>
                <p className={`text-[9px] font-bold uppercase tracking-widest flex items-center gap-1 ${d.tone.split(' ')[0]}`}>
                  <span className="material-symbols-outlined text-[13px]">{d.icon}</span>
                  {d.kind}
                </p>
                <p className="text-[11px] font-semibold text-slate-700 mt-1.5 leading-snug">{d.text}</p>
              </div>
            ))}
          </div>
          <p className="font-mono text-[10px] text-slate-400 mt-3.5">
            memory updated {timeAgo(memory.last_updated)}
          </p>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section 8 — Timeline preview
// ---------------------------------------------------------------------------

interface TimelineEvent {
  at: string;
  icon: string;
  text: string;
  mono: string;
}

function TimelineCard({ executions, workflows, history }: {
  executions: SectionState<api.ExecutionTaskRead[]> & { retry: () => void };
  workflows: SectionState<api.WorkflowInstanceRead[]> & { retry: () => void };
  history: SectionState<api.GrowthHistoryResponse> & { retry: () => void };
}) {
  const [expanded, setExpanded] = useState(false);

  const events = useMemo<TimelineEvent[]>(() => {
    const rows: TimelineEvent[] = [];
    for (const t of executions.data ?? []) {
      if (t.created_at)
        rows.push({
          at: t.created_at, icon: 'bolt',
          text: `${t.execution_type.replace(/_/g, ' ')} ${t.status}`,
          mono: 'execution',
        });
    }
    for (const w of workflows.data ?? []) {
      if (w.created_at)
        rows.push({
          at: w.created_at, icon: 'account_tree',
          text: `${w.workflow_type.replace(/_/g, ' ')} workflow ${w.status.replace(/_/g, ' ')}`,
          mono: 'workflow',
        });
    }
    for (const s of history.data?.scores ?? []) {
      if (s.recorded_at)
        rows.push({
          at: s.recorded_at, icon: 'monitoring',
          text: `Growth score recorded: ${s.overall_score}`,
          mono: 'score',
        });
    }
    return rows.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }, [executions.data, workflows.data, history.data]);

  const anyLoading = (executions.loading && !executions.data) || (workflows.loading && !workflows.data);
  const visible = expanded ? events.slice(0, 20) : events.slice(0, 5);

  return (
    <div className="glass-card rounded-[2rem] border-white/70 p-6">
      <Eyebrow>Timeline</Eyebrow>
      {anyLoading && events.length === 0 ? (
        <SkeletonLines rows={4} />
      ) : events.length === 0 ? (
        <EmptyState icon="timeline" title="Nothing here yet" hint="Analyses, generations, workflows and score changes will build your app's timeline." />
      ) : (
        <>
          <ol className="space-y-0" aria-label="Recent activity">
            {visible.map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex items-start gap-3 relative pb-3.5 last:pb-0">
                {i < visible.length - 1 && (
                  <span className="absolute left-[11px] top-6 bottom-0 w-px bg-slate-200/80" aria-hidden="true"></span>
                )}
                <span className="w-[23px] h-[23px] rounded-full bg-white/70 border border-slate-200/80 flex items-center justify-center shrink-0 z-10">
                  <span className="material-symbols-outlined text-[12px] text-slate-500">{e.icon}</span>
                </span>
                <div className="flex-1 min-w-0 flex items-baseline justify-between gap-3">
                  <p className="text-xs font-semibold text-slate-700 truncate">{e.text}</p>
                  <p className="font-mono text-[10px] text-slate-400 shrink-0">
                    {e.mono} · {timeAgo(e.at)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          {events.length > 5 && (
            <button
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="mt-4 w-full py-2 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
            >
              {expanded ? 'Show fewer events' : `View full timeline (${events.length} events)`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The dashboard
// ---------------------------------------------------------------------------

export default function MissionControl({
  selectedApp, userName, setCurrentTab, competitors, competitorsLoading, competitorsError,
  focusOn, onFocusHandled,
}: MissionControlProps) {
  const reduced = useReducedMotion();
  const appId = selectedApp.id;
  const workflowsRef = useRef<HTMLDivElement>(null);
  const briefRef = useRef<HTMLDivElement>(null);

  // Entry point from the Overview hero's "View Today's AI Brief" CTA — scroll
  // once on mount, then hand control back so a later plain sidebar click
  // doesn't inherit a stale scroll request.
  useEffect(() => {
    if (focusOn === 'brief') {
      briefRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      onFocusHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const workspace = useSection('workspace', appId, api.getWorkspace);
  const brief = useSection('brief', appId, api.getDailyBrief);
  const growthHistory = useSection('history', appId, api.getGrowthHistory);
  const executions = useSection('executions', appId, (id) => api.listExecutions(id));
  const workflows = useSection('workflows', appId, (id) => api.listWorkflows(id));
  const candidates = useSection('candidates', appId, api.getExecutionCandidates);

  // Latest workflow's full step detail, once the list is known.
  const latestWorkflowId = workflows.data?.[0]?.id ?? null;
  const workflowDetail = useSection<api.WorkflowInstanceDetail | null>(
    `wf_${latestWorkflowId ?? 'none'}`,
    appId,
    async () => (latestWorkflowId ? api.getWorkflow(latestWorkflowId) : null)
  );

  const queueDepth = executions.data
    ? executions.data.filter((t) => t.status === 'queued' || t.status === 'running').length
    : null;
  const waitingApprovals = workflows.data
    ? workflows.data.filter((w) => w.status === 'waiting_approval').length
    : null;

  const sectionAnim = (index: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="space-y-5">
      <motion.div {...sectionAnim(0)}>
        <SectionBoundary label="Mission header">
          <MissionHeader
            app={selectedApp}
            userName={userName}
            workspace={workspace}
            history={growthHistory}
            brief={brief}
            queueDepth={queueDepth}
            waitingApprovals={waitingApprovals}
            setCurrentTab={setCurrentTab}
          />
        </SectionBoundary>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.div className="lg:col-span-8" {...sectionAnim(1)} ref={briefRef}>
          <SectionBoundary label="AI brief">
            <AiBriefCard brief={brief} setCurrentTab={setCurrentTab} />
          </SectionBoundary>
        </motion.div>
        <motion.div className="lg:col-span-4" {...sectionAnim(2)}>
          <SectionBoundary label="Discoveries">
            <DiscoveriesCard workspace={workspace} setCurrentTab={setCurrentTab} />
          </SectionBoundary>
        </motion.div>
      </div>

      <motion.div {...sectionAnim(3)}>
        <SectionBoundary label="Primary action">
          <PrimaryActionCard
            appId={appId}
            workspace={workspace}
            candidates={candidates}
            onGenerated={() => {
              executions.retry();
            }}
            scrollToWorkflows={() => workflowsRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })}
            setCurrentTab={setCurrentTab}
          />
        </SectionBoundary>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.div className="lg:col-span-6" {...sectionAnim(4)}>
          <SectionBoundary label="Execution queue">
            <ExecutionQueueCard executions={executions} waitingApprovals={waitingApprovals} setCurrentTab={setCurrentTab} />
          </SectionBoundary>
        </motion.div>
        <motion.div className="lg:col-span-6" {...sectionAnim(5)} ref={workflowsRef}>
          <SectionBoundary label="Workflow progress">
            <WorkflowProgressCard workflow={workflowDetail} />
          </SectionBoundary>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.div className="lg:col-span-4" {...sectionAnim(6)}>
          <SectionBoundary label="Competitor activity">
            <CompetitorActivityCard
              competitors={competitors}
              loading={competitorsLoading}
              error={competitorsError}
              setCurrentTab={setCurrentTab}
            />
          </SectionBoundary>
        </motion.div>
        <motion.div className="lg:col-span-8" {...sectionAnim(7)}>
          <SectionBoundary label="Timeline">
            <TimelineCard executions={executions} workflows={workflows} history={growthHistory} />
          </SectionBoundary>
        </motion.div>
      </div>
    </div>
  );
}
