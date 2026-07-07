import React, { Component, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppModel, TabType } from '../types';
import * as api from '../services/api';

/**
 * Approval Center — every AI result reviewed like a pull request.
 *
 * Lists workflows across all apps (waiting for approval first), renders a
 * side-by-side diff of current vs suggested content, explains why the AI
 * suggested it, surfaces the validation verdict verbatim, and offers real
 * approve / reject / regenerate actions against the workflow API.
 * No mock data: every value on screen is read from (or written to) the
 * backend, and missing history is shown as "New".
 */

interface ApprovalCenterProps {
  appsList: AppModel[];
  setCurrentTab: (tab: TabType) => void;
}

// Store limits mirrored from the backend validator (workflow_validation.py)
// purely for count display — enforcement stays server-side.
const FIELD_LIMITS: Record<string, number> = {
  title: 30,
  subtitle: 30,
  promo_text: 170,
  short_description: 80,
  description: 4000,
};

const FIELD_LABELS: Record<string, string> = {
  title: 'Title',
  subtitle: 'Subtitle',
  promo_text: 'Promo text',
  short_description: 'Short description',
  description: 'Description',
  keywords: 'Keywords',
  release_notes: 'Release notes',
  changelog: 'Changelog',
  checklist: 'Checklist',
  headline: 'Headline',
  tagline: 'Tagline',
  pitch: 'Pitch',
  alternatives: 'Alternatives',
  captions: 'Captions',
  subheadline: 'Subheadline',
  cta: 'Call to action',
  faq: 'FAQ',
  twitter: 'X / Twitter post',
  linkedin: 'LinkedIn post',
  instagram: 'Instagram post',
  first_comment: 'First comment',
  boilerplate: 'Boilerplate',
  founder_quote: 'Founder quote',
  fact_sheet: 'Fact sheet',
  subject_lines: 'Subject lines',
  body: 'Email body',
};

function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key.replace(/_/g, ' ');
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

const STATUS_TONES: Record<string, string> = {
  waiting_approval: 'bg-amber-100 text-amber-700',
  completed: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-slate-100 text-slate-600',
  failed: 'bg-red-100 text-red-700',
  running: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-slate-100 text-slate-600',
  pending: 'bg-slate-100 text-slate-600',
};

interface BoundaryProps { children: ReactNode }

/** One card crashing never breaks the Approval Center. */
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
        <div className="glass-card rounded-[2rem] border-white/70 p-6 text-center">
          <p className="text-xs font-bold text-slate-500">
            This approval card hit a rendering problem. Other cards are unaffected.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Diff view
// ---------------------------------------------------------------------------

function CharCount({ value, limit }: { value: string; limit?: number }) {
  if (!limit) return <span className="font-mono text-[10px] text-slate-400">{value.length} chars</span>;
  const over = value.length > limit;
  const near = !over && value.length > limit * 0.9;
  return (
    <span
      className={`font-mono text-[10px] font-bold ${over ? 'text-red-600' : near ? 'text-amber-600' : 'text-slate-400'}`}
      aria-label={`${value.length} of ${limit} characters${over ? ', over limit' : ''}`}
    >
      {value.length}/{limit}
    </span>
  );
}

function ValueBlock({ value, tone }: { value: unknown; tone: 'current' | 'suggested' }) {
  const base = tone === 'suggested'
    ? 'bg-emerald-50/70 border-emerald-200/60'
    : 'bg-slate-50/70 border-slate-200/60';
  if (value === null || value === undefined || value === '') {
    return (
      <div className={`rounded-xl border px-3.5 py-2.5 ${base}`}>
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">New</span>
      </div>
    );
  }
  if (Array.isArray(value)) {
    return (
      <div className={`rounded-xl border px-3.5 py-2.5 ${base}`}>
        {typeof value[0] === 'object' ? (
          <ul className="space-y-1">
            {value.slice(0, 8).map((item: any, i: number) => (
              <li key={i} className="text-[11px] font-semibold text-slate-700">
                • {String(item.task ?? item.question ?? JSON.stringify(item)).slice(0, 120)}
                {item.phase ? <span className="font-mono text-[9px] text-slate-400 ml-1.5">{item.phase}</span> : null}
              </li>
            ))}
            {value.length > 8 && <li className="text-[10px] text-slate-400 font-semibold">+{value.length - 8} more</li>}
          </ul>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {value.map((v: any, i: number) => (
              <span key={i} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/80 border border-slate-200/60 text-slate-600">
                {String(v)}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className={`rounded-xl border px-3.5 py-2.5 ${base}`}>
      <p className="text-xs font-semibold text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
        {String(value)}
      </p>
    </div>
  );
}

function DiffField({ name, current, suggested }: { name: string; current: unknown; suggested: unknown }) {
  const limit = FIELD_LIMITS[name];
  return (
    <div className="py-3 border-b border-slate-200/50 last:border-b-0">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{fieldLabel(name)}</p>
        {typeof suggested === 'string' && <CharCount value={suggested} limit={limit} />}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-2 items-start">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">Current</p>
          <ValueBlock value={current} tone="current" />
        </div>
        <span className="material-symbols-outlined text-slate-300 text-[18px] self-center hidden md:block" aria-hidden="true">
          arrow_forward
        </span>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-600/80 mb-1">Suggested</p>
          <ValueBlock value={suggested} tone="suggested" />
        </div>
      </div>
    </div>
  );
}

/** Current values FounderOS genuinely knows. The backend stores only the app
 * name today, so most fields honestly diff against "New". */
function currentValueFor(field: string, app: AppModel | undefined): unknown {
  if (!app) return null;
  if (field === 'title') return app.name;
  return null;
}

// ---------------------------------------------------------------------------
// Approval card
// ---------------------------------------------------------------------------

interface WorkflowListItem extends api.WorkflowInstanceRead {
  appName: string;
  app: AppModel;
}

function ApprovalCard({ item, onDecided, setCurrentTab }: {
  item: WorkflowListItem;
  onDecided: () => void;
  setCurrentTab: (tab: TabType) => void;
}) {
  const [detail, setDetail] = useState<api.WorkflowInstanceFull | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(item.status === 'waiting_approval');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [history, setHistory] = useState<api.WorkflowHistoryEvent[] | null>(null);
  const [logsFor, setLogsFor] = useState<string | null>(null);
  const [logs, setLogs] = useState<api.ExecutionLogRead[] | null>(null);
  const [acting, setActing] = useState<'approve' | 'reject' | 'regenerate' | null>(null);
  const [actError, setActError] = useState<string | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.swrSection(`wfdetail_${item.id}`, () => api.getWorkflowFull(item.id), (cached) => {
      if (!cancelled) setDetail(cached as api.WorkflowInstanceFull);
    })
      .then((d) => { if (!cancelled) setDetail(d); })
      .catch((e) => { if (!cancelled) setDetailError(api.getFriendlyErrorMessage(e)); });
    return () => { cancelled = true; };
  }, [item.id]);

  const pkg = detail?.approval_package ?? null;
  const generated: { execution_type: string; execution_task_id: string; output: Record<string, any> | null }[] =
    (pkg?.generated as any[]) ?? [];
  const validation = (pkg?.validation as any) ?? null;
  const score = (pkg?.score as any) ?? null;
  const decisionBasis = (pkg?.decision_basis as any) ?? detail?.context?.decision ?? null;

  const decide = useCallback(async (action: 'approve' | 'reject') => {
    setActing(action);
    setActError(null);
    try {
      if (action === 'approve') await api.approveWorkflow(item.id, note || undefined);
      else await api.rejectWorkflow(item.id, note || undefined);
      onDecided();
    } catch (e) {
      setActError(api.getFriendlyErrorMessage(e));
      setActing(null);
    }
  }, [item.id, note, onDecided]);

  const regenerate = useCallback(async () => {
    setActing('regenerate');
    setActError(null);
    try {
      await api.rejectWorkflow(item.id, 'Superseded by regeneration');
      await api.createWorkflow(item.app_id, item.workflow_type);
      onDecided();
    } catch (e) {
      setActError(api.getFriendlyErrorMessage(e));
      setActing(null);
    }
  }, [item.id, item.app_id, item.workflow_type, onDecided]);

  const openHistory = useCallback(async () => {
    setHistoryOpen((o) => !o);
    if (!history) {
      try {
        setHistory(await api.getWorkflowHistory(item.id));
      } catch {
        setHistory([]);
      }
    }
  }, [history, item.id]);

  const openLogs = useCallback(async (taskId: string) => {
    if (logsFor === taskId) {
      setLogsFor(null);
      return;
    }
    setLogsFor(taskId);
    setLogs(null);
    try {
      setLogs(await api.getExecutionLogs(taskId));
    } catch {
      setLogs([]);
    }
  }, [logsFor]);

  const isWaiting = item.status === 'waiting_approval';

  return (
    <article className="glass-card rounded-[2rem] border-[1.5px] border-white/70 p-5 md:p-6" aria-label={`${item.workflow_type.replace(/_/g, ' ')} approval`}>
      {/* Summary row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <h3 className="font-headline text-base font-black text-slate-800 capitalize">
            {item.workflow_type.replace(/_/g, ' ')}
          </h3>
          <p className="font-mono text-[10px] text-slate-400 mt-0.5">
            {item.appName} · generated {timeAgo(item.created_at)}
            {generated.length > 0 && ` · ${generated.map((g) => g.execution_type.replace(/generate_|_/g, ' ').trim()).join(', ')}`}
          </p>
        </div>
        {score && (
          <span className="font-mono text-[10px] text-slate-500" title="Deterministic quality score from the workflow's scoring step">
            quality {score.score}%
          </span>
        )}
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${STATUS_TONES[item.status] || 'bg-slate-100 text-slate-600'}`}>
          {item.status.replace(/_/g, ' ')}
        </span>
        <button
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="p-1.5 rounded-lg hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
          aria-label={expanded ? 'Collapse review' : 'Expand review'}
        >
          <span className="material-symbols-outlined text-[20px] text-slate-500">
            {expanded ? 'expand_less' : 'expand_more'}
          </span>
        </button>
      </div>

      {expanded && (
        <div className="mt-5">
          {detailError ? (
            <p className="text-xs font-semibold text-slate-500">{detailError}</p>
          ) : !detail ? (
            <div className="space-y-2.5 animate-pulse" aria-hidden="true">
              {[92, 78, 64].map((w, i) => (
                <div key={i} className="h-3.5 rounded bg-slate-200/70" style={{ width: `${w}%` }}></div>
              ))}
            </div>
          ) : generated.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500">
              {detail.failure_reason
                ? `This workflow did not produce an approval package: ${detail.failure_reason}`
                : 'No approval package on this workflow.'}
            </p>
          ) : (
            <>
              {/* Diff — the centerpiece */}
              {generated.map((g) => (
                <section key={g.execution_task_id} className="mb-5" aria-label={`${g.execution_type.replace(/_/g, ' ')} changes`}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary/70">
                      {g.execution_type.replace(/_/g, ' ')}
                    </p>
                    <button
                      onClick={() => openLogs(g.execution_task_id)}
                      aria-expanded={logsFor === g.execution_task_id}
                      className="text-[10px] font-bold text-slate-400 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary rounded"
                    >
                      {logsFor === g.execution_task_id ? 'Hide execution logs' : 'View execution logs'}
                    </button>
                  </div>

                  {logsFor === g.execution_task_id && (
                    <div className="rounded-xl bg-slate-900/90 p-3.5 mb-3 overflow-x-auto">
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

                  {g.output &&
                    Object.entries(g.output)
                      .filter(([k]) => k !== 'reasoning')
                      .filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(currentValueFor(k, item.app)))
                      .map(([k, v]) => (
                        <React.Fragment key={k}>
                          <DiffField name={k} current={currentValueFor(k, item.app)} suggested={v} />
                        </React.Fragment>
                      ))}

                  {/* Explanation */}
                  {Array.isArray(g.output?.reasoning) && g.output!.reasoning.length > 0 && (
                    <div className="mt-3 p-3.5 rounded-xl bg-primary/5 border border-primary/10">
                      <p className="text-[9px] font-bold uppercase tracking-widest text-primary/70 mb-1.5">Why the AI suggests this</p>
                      {g.output!.reasoning.slice(0, 4).map((r: string, i: number) => (
                        <p key={i} className="text-[11px] font-semibold text-slate-600 leading-snug mb-1">• {r}</p>
                      ))}
                    </div>
                  )}
                </section>
              ))}

              {/* Trigger + provenance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
                <div className="p-3.5 rounded-xl bg-white/50 border border-white/60">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">Triggered by</p>
                  <p className="text-[11px] font-semibold text-slate-600 leading-snug">
                    {decisionBasis?.rationale
                      ? String(decisionBasis.rationale)
                      : 'Started directly by the founder'}
                  </p>
                  <p className="font-mono text-[10px] text-slate-400 mt-1.5">
                    workflow: {item.workflow_type} · v{detail.template_version}
                  </p>
                </div>

                {/* Validation panel — verdicts shown verbatim, failures never hidden */}
                <div className="p-3.5 rounded-xl bg-white/50 border border-white/60">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Validation</p>
                  {validation ? (
                    <>
                      {(validation.reports as any[]).map((r, i) => (
                        <div key={i} className="flex items-start gap-1.5 mb-1">
                          <span className={`material-symbols-outlined text-[14px] ${r.valid ? 'text-emerald-500' : 'text-red-500'}`} aria-hidden="true">
                            {r.valid ? 'check_circle' : 'error'}
                          </span>
                          <div className="text-[11px] font-semibold text-slate-600 leading-snug">
                            {r.execution_type.replace(/_/g, ' ')}: {r.valid ? 'schema, required fields, limits, duplicates — all passed' : r.issues.join('; ')}
                          </div>
                        </div>
                      ))}
                      <p className="font-mono text-[10px] text-slate-400 mt-1">
                        {validation.checked} checked · {validation.invalid} invalid
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] font-semibold text-slate-500">No validation report on this workflow.</p>
                  )}
                </div>
              </div>

              {/* Disclaimer straight from the backend package */}
              {pkg?.disclaimer && (
                <p className="text-[10px] font-semibold text-slate-400 leading-relaxed mb-4">
                  {String(pkg.disclaimer)}
                </p>
              )}

              {/* Actions */}
              {isWaiting ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional decision note…"
                    aria-label="Decision note"
                    className="glass-input rounded-xl px-3.5 py-2 text-xs font-semibold w-full sm:w-56 placeholder-slate-400"
                  />
                  <button
                    onClick={() => decide('approve')}
                    disabled={acting !== null}
                    className="liquid-button px-5 py-2 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-sm">check</span>
                    {acting === 'approve' ? 'Approving…' : 'Approve'}
                  </button>
                  <button
                    onClick={() => decide('reject')}
                    disabled={acting !== null}
                    className="px-5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
                  >
                    {acting === 'reject' ? 'Rejecting…' : 'Reject'}
                  </button>
                  <button
                    onClick={regenerate}
                    disabled={acting !== null}
                    title="Rejects this package and runs the same workflow again"
                    className="px-5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-primary transition-colors flex items-center gap-1.5"
                  >
                    <span className={`material-symbols-outlined text-sm ${acting === 'regenerate' ? 'animate-spin' : ''}`}>
                      {acting === 'regenerate' ? 'progress_activity' : 'refresh'}
                    </span>
                    {acting === 'regenerate' ? 'Regenerating…' : 'Regenerate'}
                  </button>
                  <button
                    onClick={() => setStepsOpen((o) => !o)}
                    aria-expanded={stepsOpen}
                    className="px-5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
                  >
                    {stepsOpen ? 'Hide workflow' : 'View workflow'}
                  </button>
                  <button
                    onClick={openHistory}
                    aria-expanded={historyOpen}
                    className="px-5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
                  >
                    {historyOpen ? 'Hide history' : 'View history'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-[11px] font-bold text-slate-500">
                    Decision: <span className="capitalize">{item.status.replace(/_/g, ' ')}</span>
                    {detail.decision_note ? ` — "${detail.decision_note}"` : ''}
                  </p>
                  <button
                    onClick={openHistory}
                    aria-expanded={historyOpen}
                    className="text-[11px] font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary rounded"
                  >
                    {historyOpen ? 'Hide history' : 'View history'}
                  </button>
                </div>
              )}

              {actError && (
                <p className="text-[11px] font-bold text-red-500 mt-3" role="status">{actError}</p>
              )}

              {/* Workflow step viewer */}
              {stepsOpen && (
                <ol className="mt-4 pt-4 border-t border-slate-200/50 space-y-1.5" aria-label="Workflow steps">
                  {detail.steps.map((s) => (
                    <li key={s.id} className="flex items-center gap-2.5 text-xs">
                      <span
                        className={`material-symbols-outlined text-[15px] shrink-0 ${
                          s.status === 'succeeded' ? 'text-emerald-500'
                          : s.status === 'skipped' ? 'text-slate-300'
                          : s.status === 'failed' ? 'text-red-500'
                          : s.status === 'waiting' ? 'text-amber-500' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      >
                        {s.status === 'succeeded' ? 'check_circle' : s.status === 'skipped' ? 'remove_circle_outline'
                          : s.status === 'failed' ? 'error' : s.status === 'waiting' ? 'hourglass_top' : 'radio_button_unchecked'}
                      </span>
                      <span className={`font-semibold ${s.status === 'skipped' ? 'text-slate-400 line-through' : 'text-slate-600'}`}>
                        {(s.name.includes(':') ? s.name.split(':').pop()! : s.name).replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 ml-auto">{s.status}</span>
                    </li>
                  ))}
                </ol>
              )}

              {/* Execution history: generation → validation → package → decision */}
              {historyOpen && (
                <div className="mt-4 pt-4 border-t border-slate-200/50">
                  {history === null ? (
                    <p className="font-mono text-[10px] text-slate-400">loading history…</p>
                  ) : history.length === 0 ? (
                    <p className="text-[11px] font-semibold text-slate-500">No history recorded.</p>
                  ) : (
                    <ol className="space-y-1" aria-label="Workflow history">
                      {history.map((h) => (
                        <li key={h.id} className="flex items-baseline gap-2.5">
                          <span className="font-mono text-[10px] text-slate-400 shrink-0 w-14">{timeAgo(h.created_at)}</span>
                          <span className="text-[11px] font-bold text-slate-600">{h.event.replace(/_/g, ' ')}</span>
                          {h.detail?.step ? (
                            <span className="font-mono text-[10px] text-slate-400 truncate">{String(h.detail.step)}</span>
                          ) : h.detail?.note ? (
                            <span className="text-[10px] text-slate-400 truncate">"{String(h.detail.note)}"</span>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

export default function ApprovalCenter({ appsList, setCurrentTab }: ApprovalCenterProps) {
  const reduced = useReducedMotion();
  const [items, setItems] = useState<WorkflowListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [statusFilter, setStatusFilter] = useState<string>('waiting_approval');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [appFilter, setAppFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    Promise.allSettled(
      appsList.map(async (app) => {
        const rows = await api.listWorkflows(app.id, 50);
        return rows.map((w) => ({ ...w, appName: app.name, app }));
      })
    ).then((settled) => {
      if (cancelled) return;
      const ok = settled.filter((s): s is PromiseFulfilledResult<WorkflowListItem[]> => s.status === 'fulfilled');
      if (ok.length === 0 && settled.length > 0) {
        setLoadError(api.getFriendlyErrorMessage((settled[0] as PromiseRejectedResult).reason));
        setItems([]);
        return;
      }
      const all = ok.flatMap((s) => s.value);
      all.sort((a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime());
      setItems(all);
    });
    return () => { cancelled = true; };
  }, [appsList, reloadKey]);

  const workflowTypes = useMemo(() => [...new Set((items ?? []).map((i) => i.workflow_type))].sort(), [items]);

  const filtered = useMemo(() => {
    return (items ?? []).filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (typeFilter !== 'all' && i.workflow_type !== typeFilter) return false;
      if (appFilter !== 'all' && i.app_id !== appFilter) return false;
      if (search && !`${i.workflow_type} ${i.appName} ${i.status}`.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [items, statusFilter, typeFilter, appFilter, search]);

  // Group by app, order groups by their newest workflow.
  const groups = useMemo(() => {
    const byApp = new Map<string, WorkflowListItem[]>();
    for (const i of filtered) {
      const list = byApp.get(i.appName) ?? [];
      list.push(i);
      byApp.set(i.appName, list);
    }
    return [...byApp.entries()];
  }, [filtered]);

  const waitingCount = (items ?? []).filter((i) => i.status === 'waiting_approval').length;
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
            <h1 className="font-headline text-2xl font-black text-slate-800 tracking-tight">Approval Center</h1>
            <p className="text-xs font-semibold text-slate-500 mt-1">
              Review every AI-generated change like a pull request — nothing ships without you.
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-bold text-slate-800 leading-none">{items === null ? '…' : waitingCount}</p>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">waiting for you</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2.5 mt-5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workflows…"
            aria-label="Search workflows"
            className="glass-input rounded-xl px-3.5 py-2 text-xs font-semibold w-full sm:w-52 placeholder-slate-400"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className={selectCls}>
            <option value="waiting_approval">Waiting approval</option>
            <option value="all">All statuses</option>
            <option value="completed">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="failed">Failed</option>
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by workflow type" className={selectCls}>
            <option value="all">All workflows</option>
            {workflowTypes.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <select value={appFilter} onChange={(e) => setAppFilter(e.target.value)} aria-label="Filter by app" className={selectCls}>
            <option value="all">All apps</option>
            {appsList.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      </motion.header>

      {items === null ? (
        <div className="space-y-4" aria-label="Loading approvals">
          {[0, 1].map((i) => (
            <div key={i} className="glass-card rounded-[2rem] border-white/70 h-36 animate-pulse bg-white/50"></div>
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
      ) : groups.length === 0 ? (
        <motion.div {...anim} className="glass-card rounded-[2rem] border-white/70 p-10 text-center">
          <span className="material-symbols-outlined text-[36px] text-primary/40">fact_check</span>
          <p className="text-sm font-bold text-slate-700 mt-3">
            {statusFilter === 'waiting_approval' ? 'Nothing waiting for approval' : 'No workflows match these filters'}
          </p>
          <p className="text-xs font-semibold text-slate-500 mt-1.5 max-w-md mx-auto">
            {statusFilter === 'waiting_approval'
              ? 'When a workflow finishes generating and validating content, its review lands here.'
              : 'Loosen a filter to see more.'}
          </p>
          {statusFilter === 'waiting_approval' && (items?.length ?? 0) > 0 && (
            <button
              onClick={() => setStatusFilter('all')}
              className="mt-4 px-5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
            >
              Show all {items!.length} workflows
            </button>
          )}
        </motion.div>
      ) : (
        groups.map(([appName, rows]) => (
          <section key={appName} aria-label={`Approvals for ${appName}`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-2.5 px-1">{appName}</p>
            <div className="space-y-4">
              {rows.map((item) => (
                <React.Fragment key={item.id}>
                  <CardBoundary>
                    <ApprovalCard item={item} onDecided={() => setReloadKey((k) => k + 1)} setCurrentTab={setCurrentTab} />
                  </CardBoundary>
                </React.Fragment>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
