import React, { Component, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppModel } from '../types';
import * as api from '../services/api';

/**
 * Execution Center — an operational console over every AI execution task:
 * GitHub Actions' run list, Linear's density, Apple-grade polish.
 *
 * Flat, filterable/searchable list of execution tasks across every tracked
 * app. Every field on screen comes from the execution engine's real schema —
 * no mock data, no fabricated progress. Active tasks (pending/queued/running)
 * poll for live updates; terminal tasks never poll again.
 */

interface ExecutionCenterProps {
  appsList: AppModel[];
}

const POLL_MS = 4000;
const ACTIVE_STATUSES = new Set(['pending', 'queued', 'running']);

// Backend has no literal "waiting" status; the closest real state is
// "pending" (created, not yet eligible for the queue) — see
// execution.py::ExecutionStatus. Labeled "Waiting" per the requested vocabulary.
const STATUS_META: Record<string, { label: string; dot: string; chip: string }> = {
  pending: { label: 'Waiting', dot: 'bg-slate-300', chip: 'bg-slate-100 text-slate-600' },
  queued: { label: 'Queued', dot: 'bg-amber-400', chip: 'bg-amber-100 text-amber-700' },
  running: { label: 'Running', dot: 'bg-blue-500', chip: 'bg-blue-100 text-blue-700' },
  succeeded: { label: 'Succeeded', dot: 'bg-emerald-500', chip: 'bg-emerald-100 text-emerald-700' },
  failed: { label: 'Failed', dot: 'bg-red-500', chip: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Cancelled', dot: 'bg-slate-300', chip: 'bg-slate-100 text-slate-600' },
};

function humanize(slug: string): string {
  return slug.replace(/^generate_/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function timeAgo(iso: string | null): string {
  if (!iso) return '—';
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function formatDuration(ms: number | null): string {
  if (ms === null || ms === undefined) return '—';
  if (ms < 1000) return `${ms}ms`;
  const secs = ms / 1000;
  if (secs < 60) return `${secs.toFixed(1)}s`;
  return `${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s`;
}

interface BoundaryProps { children: ReactNode }

/** One card crashing never breaks the console. */
class CardBoundary extends Component<BoundaryProps, { failed: boolean }> {
  declare props: BoundaryProps;
  declare state: { failed: boolean };
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  render(): ReactNode {
    if (this.state.failed) {
      return (
        <div className="glass-card rounded-2xl border-white/70 p-4 text-center">
          <p className="text-xs font-bold text-slate-500">
            This execution card hit a rendering problem. Other rows are unaffected.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Generic value rendering (input/output summaries) — single-value, not a diff.
// ---------------------------------------------------------------------------

function RenderValue({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">empty</span>;
  }
  if (Array.isArray(value)) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {value.slice(0, 12).map((v, i) => (
          <span key={i} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/80 border border-slate-200/60 text-slate-600">
            {typeof v === 'object' ? JSON.stringify(v).slice(0, 60) : String(v)}
          </span>
        ))}
        {value.length > 12 && <span className="text-[10px] text-slate-400 font-semibold">+{value.length - 12} more</span>}
      </div>
    );
  }
  if (typeof value === 'object') {
    return (
      <div className="space-y-1">
        {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
          <p key={k} className="text-[11px] font-semibold text-slate-600 leading-snug">
            <span className="text-slate-400">{k.replace(/_/g, ' ')}: </span>
            {typeof v === 'object' ? JSON.stringify(v).slice(0, 160) : String(v)}
          </p>
        ))}
      </div>
    );
  }
  return <p className="text-xs font-semibold text-slate-700 leading-relaxed whitespace-pre-wrap break-words">{String(value)}</p>;
}

// ---------------------------------------------------------------------------
// One execution row
// ---------------------------------------------------------------------------

interface ExecutionListItem extends api.ExecutionTaskDetail {
  appName: string;
}

function estimateCompletion(item: ExecutionListItem, allItems: ExecutionListItem[]): string | null {
  if (item.status !== 'running' || !item.started_at) return null;
  const history = allItems
    .filter((i) => i.execution_type === item.execution_type && i.status === 'succeeded' && i.duration_ms)
    .map((i) => i.duration_ms as number)
    .sort((a, b) => a - b);
  if (history.length === 0) return null;
  const median = history[Math.floor(history.length / 2)];
  const eta = new Date(new Date(item.started_at).getTime() + median);
  return eta.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function ExecutionRow({
  item,
  allItems,
  workflowLabel,
}: {
  item: ExecutionListItem;
  allItems: ExecutionListItem[];
  workflowLabel: string | null;
}) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [logs, setLogs] = useState<api.ExecutionLogRead[] | null>(null);

  const meta = STATUS_META[item.status] ?? STATUS_META.pending;
  const latest = item.results.length > 0 ? item.results[item.results.length - 1] : null;
  const eta = useMemo(() => estimateCompletion(item, allItems), [item, allItems]);

  const openLogs = useCallback(async () => {
    setLogsOpen((o) => !o);
    if (!logs) {
      try {
        setLogs(await api.getExecutionLogs(item.id));
      } catch {
        setLogs([]);
      }
    }
  }, [logs, item.id]);

  const usageEntries = Object.entries((item.metadata?.usage as Record<string, any>) ?? {});

  // Validation is never a stored report for standalone executions — the
  // engine validates *before* ever marking a result succeeded, so success
  // itself implies the gate passed; failure text is verbatim from the engine.
  const validationNode = (() => {
    if (item.status === 'succeeded') {
      return (
        <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">check_circle</span>
          Passed the engine's schema/limits/duplicates validation gate before this output was stored.
        </p>
      );
    }
    if (item.status === 'failed' && item.failure_reason) {
      return (
        <p className="text-[11px] font-semibold text-red-600 flex items-start gap-1.5">
          <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">error</span>
          <span>{item.failure_reason}</span>
        </p>
      );
    }
    return <p className="text-[11px] font-semibold text-slate-500">No result yet — nothing to validate.</p>;
  })();

  return (
    <article
      className="glass-card rounded-2xl border-[1.5px] border-white/70 p-4 md:p-5"
      aria-label={`${humanize(item.execution_type)} execution, ${meta.label}`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex-1 min-w-[220px]">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-headline text-sm font-black text-slate-800">{humanize(item.execution_type)}</h3>
            <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">{item.execution_type}</span>
            {workflowLabel && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary/80">
                {workflowLabel.replace(/_/g, ' ')}
              </span>
            )}
          </div>
          <p className="font-mono text-[10px] text-slate-400 mt-1">
            {item.appName} · created {timeAgo(item.created_at)}
            {item.started_at && ` · started ${timeAgo(item.started_at)}`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`w-2 h-2 rounded-full ${meta.dot} ${item.status === 'running' && !reduced ? 'animate-pulse' : ''}`} aria-hidden="true"></span>
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${meta.chip}`}>{meta.label}</span>
        </div>

        <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500 shrink-0">
          <span title="Engine">{latest ? latest.engine : '—'}</span>
          {latest?.model_used && <span className="font-mono text-slate-400">{latest.model_used}</span>}
          <span title="Duration">{formatDuration(item.duration_ms)}</span>
          <span title="Retry count">retry {item.retry_count}/{item.max_retries}</span>
          {eta && <span title="Estimated completion, from historical median duration">ETA {eta}</span>}
        </div>

        {item.status === 'running' && !reduced && (
          <div className="w-full h-1 rounded-full bg-blue-100 overflow-hidden" role="img" aria-label="Execution in progress">
            <div className="h-full w-1/3 bg-blue-500 rounded-full animate-pulse"></div>
          </div>
        )}

        <button
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse execution details' : 'Expand execution details'}
          className="p-1.5 rounded-lg hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[20px] text-slate-500">
            {expanded ? 'expand_less' : 'expand_more'}
          </span>
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-slate-200/50 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white/50 border border-white/60">
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Input summary</p>
              <RenderValue
                value={Object.fromEntries(
                  Object.entries(item.input_context ?? {}).filter(([k]) => k !== 'intelligence')
                )}
              />
              {item.input_context?.intelligence && (
                <p className="text-[10px] text-slate-400 mt-1.5 font-semibold">
                  + workspace intelligence context ({String(item.input_context.intelligence).length.toLocaleString()} chars, omitted for brevity)
                </p>
              )}
            </div>
            <div className="p-3.5 rounded-xl bg-white/50 border border-white/60">
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Generated output summary</p>
              {latest?.output ? <RenderValue value={latest.output} /> : <p className="text-[11px] font-semibold text-slate-500">No output yet.</p>}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/50 border border-white/60">
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Validation result</p>
            {validationNode}
          </div>

          <div>
            <button
              onClick={openLogs}
              aria-expanded={logsOpen}
              className="text-[10px] font-bold text-slate-400 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary rounded"
            >
              {logsOpen ? 'Hide execution logs' : 'View execution logs'}
            </button>
            {logsOpen && (
              <div className="rounded-xl bg-slate-900/90 p-3.5 mt-2 overflow-x-auto">
                {logs === null ? (
                  <p className="font-mono text-[10px] text-slate-400">loading logs…</p>
                ) : logs.length === 0 ? (
                  <p className="font-mono text-[10px] text-slate-400">no logs recorded</p>
                ) : (
                  logs.map((l) => (
                    <p key={l.id} className="font-mono text-[10px] text-slate-300 whitespace-nowrap">
                      <span className="text-slate-500">{l.created_at?.slice(11, 19)}</span>{' '}
                      <span className={l.level === 'error' ? 'text-red-400' : 'text-emerald-400'}>{l.event}</span>{' '}
                      {JSON.stringify(l.detail)}
                    </p>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/90">
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Raw response (developer)</p>
            {latest?.raw_output ? (
              <pre className="font-mono text-[10px] text-slate-300 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">{latest.raw_output}</pre>
            ) : (
              <p className="font-mono text-[10px] text-slate-500">
                No raw response captured (stub engine, or this attempt returned none).
              </p>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-white/50 border border-white/60">
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Usage statistics</p>
            {usageEntries.length === 0 ? (
              <p className="text-[11px] font-semibold text-slate-500">No usage metadata (stub engine doesn't report token/cost usage).</p>
            ) : (
              <div className="space-y-1.5">
                {usageEntries.map(([attempt, u]: [string, any]) => (
                  <p key={attempt} className="text-[11px] font-semibold text-slate-600">
                    attempt {attempt}: {u.model ?? '—'} · {u.prompt_tokens ?? '—'} in / {u.completion_tokens ?? '—'} out tokens
                    {u.estimated_cost_usd != null && ` · ~$${u.estimated_cost_usd}`}
                    {u.latency_ms != null && ` · ${formatDuration(u.latency_ms)}`}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Retry history</p>
            {item.results.length === 0 ? (
              <p className="text-[11px] font-semibold text-slate-500">No attempts recorded yet.</p>
            ) : (
              <ol className="space-y-1" aria-label="Retry history">
                {item.results.map((r) => (
                  <li key={r.attempt} className="flex items-baseline gap-2.5 text-[11px]">
                    <span className="font-mono text-slate-400 w-16 shrink-0">attempt {r.attempt}</span>
                    <span className={`font-bold ${r.succeeded ? 'text-emerald-600' : 'text-red-600'}`}>
                      {r.succeeded ? 'succeeded' : 'failed'}
                    </span>
                    <span className="text-slate-500">{r.engine}{r.model_used ? ` · ${r.model_used}` : ''}</span>
                    <span className="font-mono text-slate-400">{formatDuration(r.duration_ms)}</span>
                    <span className="font-mono text-slate-400 ml-auto shrink-0">{timeAgo(r.created_at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

export default function ExecutionCenter({ appsList }: ExecutionCenterProps) {
  const reduced = useReducedMotion();
  const [items, setItems] = useState<ExecutionListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [workflowLabels, setWorkflowLabels] = useState<Record<string, string>>({});
  const [executionTypes, setExecutionTypes] = useState<string[]>([]);

  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [appFilter, setAppFilter] = useState('all');
  const [workflowFilter, setWorkflowFilter] = useState('all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [search, setSearch] = useState('');

  const itemsRef = useRef<ExecutionListItem[] | null>(null);
  itemsRef.current = items;
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Registry of real execution types, for the filter dropdown.
  useEffect(() => {
    api.listExecutionTypes()
      .then((types) => setExecutionTypes(types.map((t) => t.execution_type).sort()))
      .catch(() => setExecutionTypes([]));
  }, []);

  // Full fetch: list per app -> full detail per task -> workflow labels.
  const loadAll = useCallback(async () => {
    const settled = await Promise.allSettled(
      appsList.map(async (app) => {
        const rows = await api.listExecutions(app.id, 200);
        return rows.map((r) => ({ ...r, appName: app.name }));
      })
    );
    const ok = settled.filter((s): s is PromiseFulfilledResult<(api.ExecutionTaskRead & { appName: string })[]> => s.status === 'fulfilled');
    if (ok.length === 0 && settled.length > 0) {
      throw (settled[0] as PromiseRejectedResult).reason;
    }
    const flat = ok.flatMap((s) => s.value);

    const detailed = await Promise.allSettled(flat.map((row) => api.getExecutionTask(row.id)));
    const merged: ExecutionListItem[] = flat.map((row, i) => {
      const d = detailed[i];
      return d.status === 'fulfilled' ? { ...d.value, appName: row.appName } : { ...row, appName: row.appName, results: [] };
    });

    const instanceIds = [...new Set(
      merged
        .map((m) => m.metadata?.workflow_instance_id)
        .filter((id): id is string => typeof id === 'string')
    )];
    const labelPairs = await Promise.allSettled(instanceIds.map((id) => api.getWorkflow(id)));
    const labels: Record<string, string> = {};
    instanceIds.forEach((id, i) => {
      const r = labelPairs[i];
      if (r.status === 'fulfilled') labels[id] = r.value.workflow_type;
    });

    return { merged, labels };
  }, [appsList]);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    loadAll()
      .then(({ merged, labels }) => {
        if (cancelled) return;
        setItems(merged);
        setWorkflowLabels((prev) => ({ ...prev, ...labels }));
      })
      .catch((e) => {
        if (cancelled) return;
        setLoadError(api.getFriendlyErrorMessage(e));
        setItems([]);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAll, reloadKey]);

  // Poll only active tasks; stop entirely once none remain. Recursive
  // setTimeout (not setInterval) so a slow request never overlaps the next.
  useEffect(() => {
    function scheduleNext() {
      const current = itemsRef.current;
      if (!current) return;
      const activeIds = current.filter((i) => ACTIVE_STATUSES.has(i.status)).map((i) => i.id);
      if (activeIds.length === 0) return;

      pollTimer.current = setTimeout(async () => {
        const refreshed = await Promise.allSettled(activeIds.map((id) => api.getExecutionTask(id)));
        setItems((prev) => {
          if (!prev) return prev;
          const byId = new Map<string, ExecutionListItem>(prev.map((i) => [i.id, i]));
          refreshed.forEach((r, i) => {
            if (r.status === 'fulfilled') {
              const existing = byId.get(activeIds[i]);
              byId.set(activeIds[i], { ...r.value, appName: existing?.appName ?? '' });
            }
          });
          return prev.map((i) => byId.get(i.id) ?? i);
        });
        scheduleNext();
      }, POLL_MS);
    }
    scheduleNext();
    return () => {
      if (pollTimer.current) clearTimeout(pollTimer.current);
    };
  }, [items === null]); // re-arm once the first load lands; internal recursion handles the rest

  const filtered = useMemo(() => {
    let list = (items ?? []).filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (typeFilter !== 'all' && i.execution_type !== typeFilter) return false;
      if (appFilter !== 'all' && i.app_id !== appFilter) return false;
      const wfId = i.metadata?.workflow_instance_id as string | undefined;
      if (workflowFilter === 'none' && wfId) return false;
      if (workflowFilter !== 'all' && workflowFilter !== 'none' && workflowLabels[wfId ?? ''] !== workflowFilter) return false;
      if (search) {
        const wfLabel = wfId ? workflowLabels[wfId] ?? '' : '';
        const haystack = `${humanize(i.execution_type)} ${i.execution_type} ${wfLabel} ${i.appName}`.toLowerCase();
        if (!haystack.includes(search.toLowerCase())) return false;
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      const at = new Date(a.created_at ?? 0).getTime();
      const bt = new Date(b.created_at ?? 0).getTime();
      return sort === 'newest' ? bt - at : at - bt;
    });
    return list;
  }, [items, statusFilter, typeFilter, appFilter, workflowFilter, search, sort, workflowLabels]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const i of items ?? []) c[i.status] = (c[i.status] ?? 0) + 1;
    return c;
  }, [items]);

  const workflowOptions = useMemo(
    () => [...new Set(Object.values(workflowLabels))].sort(),
    [workflowLabels]
  );

  const anim = reduced ? {} : {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const },
  };
  const selectCls = 'glass-input rounded-xl px-3 py-2 text-xs font-bold text-slate-600 focus-visible:outline-2 focus-visible:outline-primary';

  return (
    <div className="space-y-5">
      <motion.header {...anim} className="glass-card rounded-[2rem] border-[1.5px] border-white/70 p-6 md:p-7">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[220px]">
            <h1 className="font-headline text-2xl font-black text-slate-800 tracking-tight">Execution Center</h1>
            <p className="text-xs font-semibold text-slate-500 mt-1">
              Every AI execution task, live — queued, running, and complete.
            </p>
          </div>
          <div className="flex gap-4">
            {(['queued', 'running', 'succeeded', 'failed'] as const).map((s) => (
              <div key={s} className="text-center">
                <p className="font-mono text-xl font-bold text-slate-800 leading-none">{items === null ? '…' : counts[s] ?? 0}</p>
                <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">{STATUS_META[s].label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 mt-5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search executions…"
            aria-label="Search executions"
            className="glass-input rounded-xl px-3.5 py-2 text-xs font-semibold w-full sm:w-52 placeholder-slate-400"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className={selectCls}>
            <option value="all">All statuses</option>
            <option value="pending">Waiting</option>
            <option value="queued">Queued</option>
            <option value="running">Running</option>
            <option value="succeeded">Succeeded</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by execution type" className={selectCls}>
            <option value="all">All execution types</option>
            {executionTypes.map((t) => (
              <option key={t} value={t}>{humanize(t)}</option>
            ))}
          </select>
          <select value={appFilter} onChange={(e) => setAppFilter(e.target.value)} aria-label="Filter by app" className={selectCls}>
            <option value="all">All apps</option>
            {appsList.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <select value={workflowFilter} onChange={(e) => setWorkflowFilter(e.target.value)} aria-label="Filter by workflow" className={selectCls}>
            <option value="all">All workflows</option>
            <option value="none">No workflow</option>
            {workflowOptions.map((w) => (
              <option key={w} value={w}>{w.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')} aria-label="Sort order" className={selectCls}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </motion.header>

      {items === null ? (
        <div className="space-y-3" aria-label="Loading executions">
          {[0, 1, 2].map((i) => (
            <div key={i} className="glass-card rounded-2xl border-white/70 h-24 animate-pulse bg-white/50"></div>
          ))}
        </div>
      ) : loadError ? (
        <div className="glass-card rounded-[2rem] border-white/70 p-8 text-center">
          <p className="text-xs font-semibold text-slate-500 mb-3">{loadError}</p>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="px-4 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary"
          >
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <motion.div {...anim} className="glass-card rounded-[2rem] border-white/70 p-10 text-center">
          <span className="material-symbols-outlined text-[36px] text-primary/40">terminal</span>
          <p className="text-sm font-bold text-slate-700 mt-3">
            {(items?.length ?? 0) === 0 ? 'No executions yet' : 'No executions match these filters'}
          </p>
          <p className="text-xs font-semibold text-slate-500 mt-1.5 max-w-md mx-auto">
            {(items?.length ?? 0) === 0
              ? 'Executions appear here the moment any AI task is queued for one of your apps.'
              : 'Loosen a filter to see more.'}
          </p>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const wfId = item.metadata?.workflow_instance_id as string | undefined;
            return (
              <React.Fragment key={item.id}>
                <CardBoundary>
                  <ExecutionRow item={item} allItems={items} workflowLabel={wfId ? workflowLabels[wfId] ?? null : null} />
                </CardBoundary>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
