import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { trackComplaintByTrackingId } from '../services/complaintService';
import type { CivicIssue, Language } from '../types/civic';
import type { PublicTrackedComplaint } from '../types/phase3';
import type { Translations } from '../i18n/translations';
import type { Phase3Translations } from '../i18n/phase3Translations';
import { findComplaintById } from '../utils/civicLogic';
import {
  isLikelySessionDemoId,
  normalizeTrackingId,
} from '../utils/complaintLogic';
import { ComplaintStatusBadge } from './auth/ComplaintStatusBadge';
import { ModalShell } from './ui/ModalShell';
import { StatusBadge } from './ui/StatusBadge';

interface TrackComplaintModalProps {
  isOpen: boolean;
  lang: Language;
  t: Translations;
  t3: Phase3Translations;
  issues: CivicIssue[];
  initialComplaintId?: string;
  onClose: () => void;
  onOpenComplaint?: (trackingId: string) => void;
}

type LookupErrorKind = 'not_found' | 'rate_limited' | 'rpc_missing' | 'network';

export function TrackComplaintModal({
  isOpen,
  lang,
  t,
  t3,
  issues,
  initialComplaintId = '',
  onClose,
  onOpenComplaint,
}: TrackComplaintModalProps) {
  const { status: authStatus } = useAuth();
  const [inputId, setInputId] = useState(initialComplaintId);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [dbRecord, setDbRecord] = useState<PublicTrackedComplaint | null>(null);
  const [sessionRecord, setSessionRecord] = useState<CivicIssue | null>(null);
  const [errorKind, setErrorKind] = useState<LookupErrorKind | null>(null);

  const requestIdRef = useRef(0);
  const lastLookupRef = useRef<{ id: string; ts: number }>({ id: '', ts: 0 });
  const issuesRef = useRef(issues);
  issuesRef.current = issues;

  const sessionIssues = issues.filter((item) => item.isUserSubmittedInSession);

  const formatDateTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === 'ne' ? 'ne-NP' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const runLookup = useCallback(async (raw: string, force = false) => {
    const cleaned = normalizeTrackingId(raw);
    setInputId(raw);

    if (!cleaned) {
      setDbRecord(null);
      setSessionRecord(null);
      setErrorKind('not_found');
      setHasSearched(true);
      setLoading(false);
      return;
    }

    // Light client-side burst guard for identical repeated submissions
    const now = Date.now();
    if (
      !force &&
      lastLookupRef.current.id === cleaned &&
      now - lastLookupRef.current.ts < 600
    ) {
      return;
    }
    lastLookupRef.current = { id: cleaned, ts: now };

    const reqId = ++requestIdRef.current;
    setHasSearched(true);
    setErrorKind(null);
    setDbRecord(null);
    setSessionRecord(null);

    if (isSupabaseConfigured) {
      setLoading(true);
      try {
        const res = await trackComplaintByTrackingId(cleaned);
        if (requestIdRef.current !== reqId) return;

        if (res.ok && res.data) {
          setDbRecord(res.data);
          setInputId(res.data.tracking_id);
          return;
        }

        // Only check session-only preview array for BTW-XXXX local demo reports
        if (
          (res.errorCode === 'not_found' || res.errorCode === 'rpc_missing') &&
          isLikelySessionDemoId(cleaned)
        ) {
          const demoHit = findComplaintById(issuesRef.current, cleaned);
          if (demoHit) {
            setSessionRecord(demoHit);
            return;
          }
        }

        if (res.errorCode === 'rate_limited') {
          setErrorKind('rate_limited');
        } else if (res.errorCode === 'rpc_missing') {
          setErrorKind('rpc_missing');
        } else if (res.errorCode === 'network') {
          setErrorKind('network');
        } else {
          setErrorKind('not_found');
        }
      } catch {
        if (requestIdRef.current !== reqId) return;
        setErrorKind('network');
      } finally {
        if (requestIdRef.current === reqId) {
          setLoading(false);
        }
      }
      return;
    }

    // Offline / unconfigured mode: only check session-submitted local reports
    const demoHit = findComplaintById(issuesRef.current, cleaned);
    if (demoHit) {
      setSessionRecord(demoHit);
    } else {
      setErrorKind('not_found');
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (initialComplaintId.trim()) {
      void runLookup(initialComplaintId, true);
    } else {
      requestIdRef.current += 1;
      setInputId('');
      setDbRecord(null);
      setSessionRecord(null);
      setErrorKind(null);
      setLoading(false);
      setHasSearched(false);
    }
  }, [isOpen, initialComplaintId, runLookup]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;
    void runLookup(inputId);
  };

  const errorMessage =
    errorKind === 'rate_limited'
      ? t.trackModal.rateLimitedError
      : errorKind === 'rpc_missing'
        ? t.trackModal.rpcMissingError
        : errorKind === 'network'
          ? t.trackModal.networkError
          : t.trackModal.invalidError;

  const isSignedIn = authStatus === 'authenticated';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={t.trackModal.title}
      subtitle={t.trackModal.subtitle}
      closeLabel={t.trackModal.closeBtn}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1">
            <label htmlFor="track-complaint-input" className="sr-only">
              {t.trackModal.inputLabel}
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-[#526071] absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="track-complaint-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={inputId}
                onChange={(e) => setInputId(e.target.value)}
                placeholder={t.trackModal.inputPlaceholder}
                className="w-full min-h-[48px] pl-10 pr-4 font-mono text-sm uppercase bg-[#F8FAFC] focus:bg-white border border-[#CBD5E1] focus:border-[#0F1E33] rounded-lg text-[#0F172A] placeholder:font-sans placeholder:normal-case placeholder:text-[#64748B] outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] px-5 text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{t.trackModal.lookupBtn}</span>
          </button>
        </form>

        {/* Session-only demo IDs (clearly separate from Supabase database IDs) */}
        {sessionIssues.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#526071] font-medium">{t.trackModal.sessionIdsLabel}</span>
            {sessionIssues.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void runLookup(item.id, true)}
                className="font-mono font-semibold text-[#B45309] bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#FDE68A] rounded px-2.5 py-1.5 min-h-[34px] cursor-pointer"
              >
                {item.id}
              </button>
            ))}
          </div>
        )}

        {/* Result Area */}
        {loading ? (
          <div
            role="status"
            className="rounded-xl border border-[#DCE2EA] bg-[#F8FAFC] p-8 text-center"
          >
            <Loader2 className="w-6 h-6 animate-spin text-[#0F1E33] mx-auto" aria-hidden="true" />
            <p className="mt-2.5 text-sm text-[#526071]">{t.trackModal.loadingText}</p>
          </div>
        ) : !hasSearched ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-sm text-[#526071]">
            {t.trackModal.emptyPrompt}
          </div>
        ) : dbRecord ? (
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3.5 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
              <span>{t.trackModal.liveRecordBadge}</span>
            </p>

            <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-bold text-[#334155] tabular-nums">
                    {dbRecord.tracking_id}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-[#0F1E33] leading-snug">
                    {dbRecord.title}
                  </h3>
                </div>
                <ComplaintStatusBadge
                  status={dbRecord.status}
                  label={t3.statuses[dbRecord.status]}
                />
              </div>

              <details className="mt-3 pt-3 border-t border-[#EEF2F6] group">
                <summary className="text-xs font-semibold text-[#526071] hover:text-[#0F1E33] cursor-pointer list-none inline-flex items-center gap-1">
                  <span>{lang === 'ne' ? 'थप विवरण' : 'Complaint details'}</span>
                  <span aria-hidden="true" className="text-[10px] transition-transform group-open:rotate-90">▶</span>
                </summary>
                <dl className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <dt className="text-[#526071]">{t.trackModal.categoryField}</dt>
                    <dd className="font-semibold text-[#0F1E33] mt-0.5">
                      {t.categories[dbRecord.category]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#526071]">{t.trackModal.wardField}</dt>
                    <dd className="font-semibold text-[#0F1E33] mt-0.5 tabular-nums">
                      {t.map.wardLabel} {dbRecord.ward_number}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#526071]">{t.trackModal.submittedField}</dt>
                    <dd className="font-semibold text-[#0F1E33] mt-0.5">
                      {formatDateTime(dbRecord.created_at)} · {dbRecord.location_description}
                    </dd>
                  </div>
                </dl>

                {dbRecord.assigned_department_name && (
                  <div className="mt-3 rounded-lg bg-[#F1F5F9] border border-[#DCE2EA] px-3 py-2 text-xs text-[#0F1E33]">
                    <span className="font-semibold">{t.trackModal.departmentField}: </span>
                    <span>{dbRecord.assigned_department_name}</span>
                  </div>
                )}
              </details>

              {dbRecord.resolution_status === 'approved' && dbRecord.resolution_summary && (
                <div className="mt-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
                  <h4 className="text-xs font-bold text-[#065F46] uppercase tracking-wider">
                    {t.trackModal.resolutionSummaryTitle}
                  </h4>
                  <p className="mt-1 text-sm text-[#064E3B] leading-relaxed whitespace-pre-line">
                    {dbRecord.resolution_summary}
                  </p>
                </div>
              )}

              {dbRecord.updates.length > 0 && (
                <div className="mt-4 pt-3.5 border-t border-[#EEF2F6]">
                  <h4 className="text-xs font-bold text-[#0F1E33] uppercase tracking-wider">
                    {t.trackModal.latestUpdateTitle}
                  </h4>
                  <p className="mt-1 text-sm text-[#334155] leading-relaxed">
                    {dbRecord.updates[dbRecord.updates.length - 1].message}
                  </p>
                </div>
              )}
            </div>

            {/* Public Lifecycle Timeline */}
            <div className="rounded-xl border border-[#DCE2EA] bg-[#F8FAFC] p-5">
              <h4 className="text-sm font-bold text-[#0F1E33] mb-4">
                {t.trackModal.timelineTitle}
              </h4>
              {dbRecord.updates.length === 0 ? (
                <p className="text-sm text-[#526071]">{t.trackModal.emptyTimeline}</p>
              ) : (
                <ol className="space-y-4">
                  {dbRecord.updates.map((step, index) => {
                    const isLast = index === dbRecord.updates.length - 1;
                    const dotColor =
                      step.new_status === 'resolved'
                        ? 'bg-[#047857]'
                        : step.new_status === 'rejected'
                          ? 'bg-[#B91C1C]'
                          : step.new_status === 'in_progress'
                            ? 'bg-[#B45309]'
                            : 'bg-[#1D4ED8]';
                    return (
                      <li key={step.id} className="relative pl-6">
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[7px] top-4 bottom-[-16px] w-px bg-[#CBD5E1]"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${dotColor}`}
                        />
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="font-bold text-[#0F1E33]">
                            {t3.statuses[step.new_status]}
                          </span>
                          <span className="text-[#64748B]">·</span>
                          <span className="text-[#526071] tabular-nums">
                            {formatDateTime(step.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#334155] leading-relaxed">
                          {step.message}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {isSignedIn && onOpenComplaint && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenComplaint(dbRecord.tracking_id);
                  }}
                  className="min-h-[42px] px-4 text-xs font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{t.trackModal.viewFullDetailsBtn}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <p className="text-xs text-[#526071]">{t.trackModal.privacyNote}</p>
          </div>
        ) : sessionRecord ? (
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3.5 py-2">
              {t.trackModal.demoRecordBadge}
            </p>

            <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-bold text-[#334155] tabular-nums">
                    {sessionRecord.id}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-[#0F1E33] leading-snug">
                    {sessionRecord.title[lang]}
                  </h3>
                </div>
                <StatusBadge
                  status={sessionRecord.status}
                  label={t.statusLabels[sessionRecord.status]}
                />
              </div>

              <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3.5 border-t border-[#EEF2F6] text-xs">
                <div>
                  <dt className="text-[#526071]">{t.trackModal.categoryField}</dt>
                  <dd className="font-semibold text-[#0F1E33] mt-0.5">
                    {t.categories[sessionRecord.category]}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#526071]">{t.trackModal.wardField}</dt>
                  <dd className="font-semibold text-[#0F1E33] mt-0.5 tabular-nums">
                    {t.map.wardLabel} {sessionRecord.ward}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#526071]">{t.trackModal.submittedField}</dt>
                  <dd className="font-semibold text-[#0F1E33] mt-0.5">
                    {sessionRecord.reportedAt[lang]} · {sessionRecord.landmark[lang]}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 pt-3.5 border-t border-[#EEF2F6]">
                <h4 className="text-xs font-bold text-[#0F1E33] uppercase tracking-wider">
                  {t.trackModal.latestUpdateTitle}
                </h4>
                <p className="mt-1 text-sm text-[#334155] leading-relaxed">
                  {sessionRecord.latestUpdate[lang]}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#DCE2EA] bg-[#F8FAFC] p-5">
              <h4 className="text-sm font-bold text-[#0F1E33] mb-4">
                {t.trackModal.timelineTitle}
              </h4>
              <ol className="space-y-4">
                {sessionRecord.timeline.map((step, index) => {
                  const isLast = index === sessionRecord.timeline.length - 1;
                  const dotColor =
                    step.status === 'resolved'
                      ? 'bg-[#047857]'
                      : step.status === 'in_progress'
                        ? 'bg-[#B45309]'
                        : 'bg-[#B91C1C]';
                  return (
                    <li key={step.id} className="relative pl-6">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="absolute left-[7px] top-4 bottom-[-16px] w-px bg-[#CBD5E1]"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm ${dotColor}`}
                      />
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-bold text-[#0F1E33]">
                          {t.statusLabels[step.status]}
                        </span>
                        <span className="text-[#64748B]">·</span>
                        <span className="font-medium text-[#334155]">{step.department[lang]}</span>
                        <span className="text-[#64748B]">·</span>
                        <span className="text-[#526071]">{step.date[lang]}</span>
                      </div>
                      <p className="mt-1 text-sm text-[#334155] leading-relaxed">
                        {step.note[lang]}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>

            <p className="text-xs text-[#526071]">{t.trackModal.privacyNote}</p>
          </div>
        ) : (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 flex items-start gap-3 text-sm text-[#991B1B]"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#B91C1C]" aria-hidden="true" />
            <p className="font-medium leading-relaxed">{errorMessage}</p>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
