import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getCitizenDashboardSummary,
  listCitizenComplaints,
  listPublicApprovedComplaints,
} from '../services/complaintService';
import {
  fetchAdminDashboardMetrics,
  fetchOfficerDashboardMetrics,
  listAdminComplaints,
  listOfficerComplaints,
} from '../services/managementService';
import {
  buildCategoryBreakdown,
  buildStatusBreakdown,
  buildUnifiedFeedItems,
  buildWardHotspots,
  COMPLAINT_STATUS_KEYS,
  computeDashboardSummaryMetrics,
  filterDashboardFeed,
  formatResolutionDuration,
  paginateItems,
  type DashboardSourceFilter,
  type DashboardStatusFilter,
  type DashboardViewTab,
  type UnifiedFeedItem,
} from '../utils/homeDashboardLogic';
import type {
  CivicIssue,
  CivicUpdate,
  IssueCategory,
  Language,
  PageRoute,
} from '../types/civic';
import type {
  ComplaintRecord,
  ComplaintStatus,
  ComplaintSummaryCounts,
  PublicComplaintSummary,
} from '../types/phase3';
import type { AdminDashboardMetrics, OfficerDashboardMetrics } from '../types/phase4';
import type { Translations } from '../i18n/translations';
import { DASHBOARD_TRANSLATIONS } from '../i18n/dashboardTranslations';
import { StatusBadge } from './ui/StatusBadge';

interface CivicIssuesDashboardProps {
  lang: Language;
  t: Translations;
  issues: CivicIssue[];
  updates: CivicUpdate[];
  selectedWard: number | 'all';
  onOpenReport: (prefillTitle?: string) => void;
  onOpenTrack: (id?: string) => void;
  onViewUpdateDetails: (update: CivicUpdate) => void;
  onOpenComplaint: (trackingId: string) => void;
  onNavigate: (route: PageRoute) => void;
}

const FEED_PAGE_SIZE = 6;

const CATEGORY_OPTIONS: IssueCategory[] = [
  'roads',
  'waste',
  'water',
  'drainage',
  'streetlights',
  'traffic',
  'infrastructure',
];

const STATUS_BAR_TONE: Record<ComplaintStatus, string> = {
  submitted: 'bg-[#64748B]',
  under_review: 'bg-[#1D4ED8]',
  assigned: 'bg-[#334155]',
  in_progress: 'bg-[#B45309]',
  resolved: 'bg-[#047857]',
  rejected: 'bg-[#B91C1C]',
};

function mapUnifiedStatusToBadge(
  status: UnifiedFeedItem['status']
): 'pending' | 'reported' | 'under_review' | 'in_progress' | 'resolved' | 'notice' | 'active' | 'completed' {
  if (status === 'submitted') return 'reported';
  if (status === 'assigned') return 'under_review';
  if (status === 'rejected') return 'pending';
  return status;
}

export function CivicIssuesDashboard({
  lang,
  t,
  issues,
  updates,
  selectedWard,
  onOpenReport,
  onOpenTrack,
  onViewUpdateDetails,
  onOpenComplaint,
  onNavigate,
}: CivicIssuesDashboardProps) {
  const { role, profile, isConfigured } = useAuth();
  const td = DASHBOARD_TRANSLATIONS[lang];

  const [activeTab, setActiveTab] = useState<DashboardViewTab>('overview');
  const [sourceFilter, setSourceFilter] = useState<DashboardSourceFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<DashboardStatusFilter>('all');
  const [wardOverride, setWardOverride] = useState<number | 'all' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // Live Supabase state (never mocked)
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [adminMetrics, setAdminMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [officerMetrics, setOfficerMetrics] = useState<OfficerDashboardMetrics | null>(null);
  const [citizenSummary, setCitizenSummary] = useState<ComplaintSummaryCounts | null>(null);
  const [roleComplaints, setRoleComplaints] = useState<ComplaintRecord[]>([]);
  const [publicComplaints, setPublicComplaints] = useState<PublicComplaintSummary[]>([]);

  const effectiveWard = wardOverride ?? selectedWard;

  // Reset ward override whenever global ward selector changes
  useEffect(() => {
    setWardOverride(null);
    setPage(1);
  }, [selectedWard]);

  const loadDashboardData = useCallback(async () => {
    if (!isConfigured) {
      setLoading(false);
      setLoadError(false);
      setAdminMetrics(null);
      setOfficerMetrics(null);
      setCitizenSummary(null);
      setRoleComplaints([]);
      setPublicComplaints([]);
      return;
    }

    setLoading(true);
    setLoadError(false);

    try {
      if (role === 'admin' && profile) {
        const [mRes, listRes] = await Promise.all([
          fetchAdminDashboardMetrics(),
          listAdminComplaints({
            filters: {
              search: '',
              status: 'all',
              ward: 'all',
              category: 'all',
              officerId: 'all',
              dateFrom: '',
              dateTo: '',
            },
            limit: 50,
            offset: 0,
          }),
        ]);
        if (!mRes.ok && !listRes.ok) {
          setLoadError(true);
        } else {
          setAdminMetrics(mRes.ok ? mRes.data ?? null : null);
          setRoleComplaints(listRes.ok ? listRes.data?.items ?? [] : []);
          setOfficerMetrics(null);
          setCitizenSummary(null);
          setPublicComplaints([]);
        }
      } else if (role === 'officer' && profile) {
        const [mRes, listRes] = await Promise.all([
          fetchOfficerDashboardMetrics(),
          listOfficerComplaints({
            officerId: profile.id,
            scope: 'all',
            filters: { search: '', status: 'all', ward: 'all', category: 'all' },
            limit: 50,
            offset: 0,
          }),
        ]);
        if (!mRes.ok && !listRes.ok) {
          setLoadError(true);
        } else {
          setOfficerMetrics(mRes.ok ? mRes.data ?? null : null);
          setRoleComplaints(listRes.ok ? listRes.data?.items ?? [] : []);
          setAdminMetrics(null);
          setCitizenSummary(null);
          setPublicComplaints([]);
        }
      } else if (role === 'citizen' && profile) {
        const [sRes, listRes] = await Promise.all([
          getCitizenDashboardSummary(profile.id),
          listCitizenComplaints({ limit: 50, offset: 0 }),
        ]);
        if (!sRes.ok && !listRes.ok) {
          setLoadError(true);
        } else {
          setCitizenSummary(sRes.ok ? sRes.data ?? null : null);
          setRoleComplaints(listRes.ok ? listRes.data?.items ?? [] : []);
          setAdminMetrics(null);
          setOfficerMetrics(null);
          setPublicComplaints([]);
        }
      } else {
        const pubRes = await listPublicApprovedComplaints(30);
        if (!pubRes.ok) {
          if (pubRes.errorCode !== 'unconfigured') setLoadError(true);
          setPublicComplaints([]);
        } else {
          setPublicComplaints(pubRes.data ?? []);
        }
        setAdminMetrics(null);
        setOfficerMetrics(null);
        setCitizenSummary(null);
        setRoleComplaints([]);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [isConfigured, role, profile]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const summary = useMemo(
    () =>
      computeDashboardSummaryMetrics({
        isConfigured,
        adminMetrics,
        officerMetrics,
        citizenSummary,
        publicComplaints,
        roleComplaints,
        sessionIssues: issues,
        updates,
        selectedWard: effectiveWard,
      }),
    [
      isConfigured,
      adminMetrics,
      officerMetrics,
      citizenSummary,
      publicComplaints,
      roleComplaints,
      issues,
      updates,
      effectiveWard,
    ]
  );

  const combinedComplaintsForCharts = useMemo(() => {
    if (roleComplaints.length > 0) return roleComplaints;
    return publicComplaints;
  }, [roleComplaints, publicComplaints]);

  const statusBreakdown = useMemo(
    () =>
      buildStatusBreakdown({
        adminMetrics,
        officerMetrics,
        citizenSummary,
        complaints: combinedComplaintsForCharts,
        sessionIssues: issues,
        selectedWard: effectiveWard,
      }),
    [adminMetrics, officerMetrics, citizenSummary, combinedComplaintsForCharts, issues, effectiveWard]
  );

  const categoryBreakdown = useMemo(
    () =>
      buildCategoryBreakdown({
        adminMetrics,
        complaints: combinedComplaintsForCharts,
        sessionIssues: issues,
        selectedWard: effectiveWard,
      }),
    [adminMetrics, combinedComplaintsForCharts, issues, effectiveWard]
  );

  const wardHotspots = useMemo(
    () =>
      buildWardHotspots({
        adminMetrics,
        complaints: combinedComplaintsForCharts,
        sessionIssues: issues,
        selectedWard: effectiveWard,
        limit: 6,
      }),
    [adminMetrics, combinedComplaintsForCharts, issues, effectiveWard]
  );

  const allFeedItems = useMemo(
    () =>
      buildUnifiedFeedItems({
        lang,
        roleComplaints,
        publicComplaints,
        sessionIssues: issues,
        updates,
        canOpenComplaintRoute: role === 'citizen' || role === 'officer' || role === 'admin',
        sourceLabels: td.sourceLabels,
      }),
    [lang, roleComplaints, publicComplaints, issues, updates, role, td.sourceLabels]
  );

  const filteredFeed = useMemo(
    () =>
      filterDashboardFeed(allFeedItems, {
        source: sourceFilter,
        category: categoryFilter,
        status: statusFilter,
        ward: effectiveWard,
        query: searchQuery,
      }),
    [allFeedItems, sourceFilter, categoryFilter, statusFilter, effectiveWard, searchQuery]
  );

  const paginated = useMemo(
    () => paginateItems(filteredFeed, page, FEED_PAGE_SIZE),
    [filteredFeed, page]
  );

  const publishedRefs = useMemo(() => {
    const scoped = updates.filter((u) => {
      if (effectiveWard !== 'all' && u.ward !== null && u.ward !== effectiveWard) return false;
      return true;
    });
    const featured = scoped.find((u) => u.isFeatured) ?? null;
    const rest = scoped.filter((u) => u.id !== featured?.id).slice(0, featured ? 3 : 4);
    return featured ? [featured, ...rest] : rest;
  }, [updates, effectiveWard]);

  const workspaceRoute: PageRoute | null =
    role === 'admin'
      ? 'admin'
      : role === 'officer'
        ? 'officer'
        : role === 'citizen'
          ? 'dashboard'
          : null;

  const hasActiveFilters =
    sourceFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    wardOverride !== null ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSourceFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setWardOverride(null);
    setSearchQuery('');
    setPage(1);
  };

  const applyAnalyticsFilter = (next: {
    status?: DashboardStatusFilter;
    category?: IssueCategory | 'all';
    ward?: number | 'all';
  }) => {
    setSourceFilter('citizen');
    if (next.status !== undefined) setStatusFilter(next.status);
    if (next.category !== undefined) setCategoryFilter(next.category);
    if (next.ward !== undefined) setWardOverride(next.ward);
    setPage(1);
    setActiveTab('feed');
  };

  const getCategoryLabel = (cat: UnifiedFeedItem['category']) => {
    if (cat === 'notice') return lang === 'en' ? 'Notice' : 'सूचना';
    if (cat === 'public_service') return lang === 'en' ? 'Public Service' : 'सार्वजनिक सेवा';
    if (cat === 'community') return lang === 'en' ? 'Community' : 'समुदाय';
    return t.categories[cat];
  };

  const openFeedItem = (item: UnifiedFeedItem) => {
    if (item.kind === 'update' && item.rawUpdate) {
      onViewUpdateDetails(item.rawUpdate);
      return;
    }
    if (item.canOpenComplaintRoute && item.rawComplaintTrackingId && role === 'citizen') {
      onOpenComplaint(item.rawComplaintTrackingId);
      return;
    }
    if (item.rawComplaintTrackingId) {
      onOpenTrack(item.rawComplaintTrackingId);
      return;
    }
    if (item.rawIssueId) {
      onOpenTrack(item.rawIssueId);
    }
  };

  const rangeStart = paginated.totalItems === 0 ? 0 : (paginated.page - 1) * paginated.pageSize + 1;
  const rangeEnd = Math.min(paginated.page * paginated.pageSize, paginated.totalItems);

  const avgTimeFormatted = formatResolutionDuration(summary.avgResolutionHours, lang);
  const usingSessionOnly = !isConfigured && issues.length > 0;

  return (
    <section
      id="civic-dashboard"
      aria-labelledby="civic-dashboard-heading"
      className="scroll-mt-20 bg-white border-y border-[#DCE2EA] py-8 sm:py-10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Dashboard Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#526071]">{td.scopeLabels[role]}</p>
            <h2
              id="civic-dashboard-heading"
              className="mt-0.5 text-xl sm:text-2xl font-bold text-[#0F1E33] tracking-tight"
            >
              {td.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isConfigured && (
              <button
                type="button"
                onClick={() => void loadDashboardData()}
                disabled={loading}
                className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#334155] bg-white hover:bg-[#F1F5F9] border border-[#DCE2EA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{td.actions.refresh}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('civic-connect')}
              className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F1E33] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#DCE2EA] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{td.actions.viewAllConnect}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            {workspaceRoute && (
              <button
                type="button"
                onClick={() => onNavigate(workspaceRoute)}
                className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{td.actions.openWorkspace}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Honest data availability notice */}
        {(!isConfigured || loadError) && (
          <p
            role={loadError ? 'alert' : undefined}
            className="mt-5 text-xs sm:text-sm text-[#334155] bg-[#F8FAFC] border border-[#DCE2EA] rounded-lg px-4 py-2.5"
          >
            {loadError
              ? td.notices.error
              : usingSessionOnly
                ? td.notices.sessionOnlyNote
                : td.notices.unconfiguredBanner}
          </p>
        )}

        {/* Consolidated Summary Metrics */}
        <div
          className="mt-5 border border-[#DCE2EA] rounded-xl bg-white overflow-hidden"
          aria-busy={loading}
        >
          <div className="grid grid-cols-2 lg:grid-cols-4">
            <div className="p-4 sm:p-5 border-b lg:border-b-0 border-r border-[#DCE2EA]">
              <p className="text-xs font-medium text-[#526071]">{td.metrics.totalLabel}</p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#0F1E33] tabular-nums tracking-tight">
                {summary.totalReports !== null ? summary.totalReports : '—'}
              </p>
            </div>

            <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#DCE2EA]">
              <p className="text-xs font-medium text-[#526071]">{td.metrics.openLabel}</p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#0F1E33] tabular-nums tracking-tight">
                {summary.openIssues !== null ? summary.openIssues : '—'}
              </p>
            </div>

            <div className="p-4 sm:p-5 border-r border-[#DCE2EA]">
              <p className="text-xs font-medium text-[#526071]">{td.metrics.resolvedLabel}</p>
              <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F1E33] tabular-nums tracking-tight">
                  {summary.resolvedIssues !== null ? summary.resolvedIssues : '—'}
                </p>
                {summary.resolutionRatePct !== null && (
                  <span className="text-xs font-semibold text-[#047857] tabular-nums">
                    {summary.resolutionRatePct}%
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-[#526071]">{td.metrics.wardsLabel}</p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#0F1E33] tabular-nums tracking-tight">
                {summary.wardsCovered} / 19
              </p>
            </div>
          </div>

          {/* Compact response metadata bar */}
          <div className="px-4 sm:px-5 py-2.5 bg-[#F8FAFC] border-t border-[#DCE2EA] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#334155]">
            <span>
              <span className="text-[#526071]">{td.metrics.avgTimeLabel}: </span>
              <span className="font-mono font-semibold text-[#0F1E33] tabular-nums">
                {avgTimeFormatted}
              </span>
            </span>

            <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">
              ·
            </span>

            <span>
              <span className="text-[#526071]">{td.metrics.officialNoticesLabel}: </span>
              <span className="font-mono font-semibold text-[#0F1E33] tabular-nums">
                {summary.officialNoticesCount}
              </span>
            </span>

            {summary.awaitingAssignment !== null && (
              <>
                <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">
                  ·
                </span>
                <span>
                  <span className="text-[#526071]">{td.metrics.awaitingAssignLabel}: </span>
                  <span className="font-mono font-semibold text-[#0F1E33] tabular-nums">
                    {summary.awaitingAssignment}
                  </span>
                </span>
              </>
            )}

            {summary.pendingVerification !== null && (
              <>
                <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1]">
                  ·
                </span>
                <span>
                  <span className="text-[#526071]">{td.metrics.pendingVerifyLabel}: </span>
                  <span className="font-mono font-semibold text-[#0F1E33] tabular-nums">
                    {summary.pendingVerification}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* View Tabs */}
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCE2EA] pb-3">
          <div
            role="tablist"
            aria-label={td.title}
            className="inline-flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              id="dashboard-tab-overview"
              aria-selected={activeTab === 'overview'}
              aria-controls="dashboard-panel-overview"
              onClick={() => setActiveTab('overview')}
              className={`min-h-[40px] sm:min-h-[36px] px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-white text-[#0F1E33] shadow-sm'
                  : 'text-[#526071] hover:text-[#0F1E33]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{td.tabs.overview}</span>
            </button>
            <button
              type="button"
              role="tab"
              id="dashboard-tab-feed"
              aria-selected={activeTab === 'feed'}
              aria-controls="dashboard-panel-feed"
              onClick={() => setActiveTab('feed')}
              className={`min-h-[40px] sm:min-h-[36px] px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'feed'
                  ? 'bg-white text-[#0F1E33] shadow-sm'
                  : 'text-[#526071] hover:text-[#0F1E33]'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{td.tabs.feed}</span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                ({filteredFeed.length})
              </span>
            </button>
          </div>

          <p className="text-xs text-[#526071]">{td.notices.sourceDistinction}</p>
        </div>

        {/* Loading indicator */}
        {loading && (
          <div className="py-6 flex items-center gap-2 text-sm text-[#526071]" role="status">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F1E33]" aria-hidden="true" />
            <span>{td.notices.loading}</span>
          </div>
        )}

        {/* TAB 1: Overview & Analytics */}
        {activeTab === 'overview' && (
          <div
            role="tabpanel"
            id="dashboard-panel-overview"
            aria-labelledby="dashboard-tab-overview"
            className="mt-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Civic Analytics & Hotspots */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#0F1E33]">{td.analytics.sectionTitle}</h3>
                  {summary.hasLiveData && statusBreakdown.length > 0 && (
                    <p className="text-xs text-[#526071]">{td.analytics.filterHint}</p>
                  )}
                </div>

                {!summary.hasLiveData || statusBreakdown.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 sm:p-8">
                    <p className="text-sm font-semibold text-[#0F1E33]">
                      {td.analytics.noAnalyticsTitle}
                    </p>
                    <p className="mt-1.5 text-sm text-[#526071] leading-relaxed max-w-xl">
                      {td.analytics.noAnalyticsDesc}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenReport()}
                        className="min-h-[40px] px-4 inline-flex items-center justify-center text-xs sm:text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {td.actions.reportIssue}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenTrack()}
                        className="min-h-[40px] px-4 inline-flex items-center justify-center text-xs sm:text-sm font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {td.actions.trackId}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* By Status */}
                    <div className="border-b border-[#E2E8F0] pb-6">
                      <h4 className="text-sm font-semibold text-[#0F1E33] mb-3">
                        {td.analytics.statusBreakdownTitle}
                      </h4>
                      <div className="space-y-2.5">
                        {statusBreakdown.map((row) => {
                          const key = row.key as ComplaintStatus;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => applyAnalyticsFilter({ status: key })}
                              className="w-full text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] rounded"
                            >
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-medium text-[#334155] group-hover:text-[#0F1E33]">
                                  {td.statusLabels[key]}
                                </span>
                                <span className="font-mono font-semibold text-[#0F1E33] tabular-nums">
                                  {row.count} ({row.pct}%)
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#EEF2F6] overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${STATUS_BAR_TONE[key]}`}
                                  style={{ width: `${row.pct}%` }}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* By Category & Ward Hotspots side by side */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-sm font-semibold text-[#0F1E33] mb-3">
                          {td.analytics.categoryBreakdownTitle}
                        </h4>
                        <div className="space-y-2.5">
                          {categoryBreakdown.map((row) => {
                            const cat = row.key as IssueCategory;
                            const label = cat in t.categories ? t.categories[cat] : row.key;
                            return (
                              <button
                                key={row.key}
                                type="button"
                                onClick={() => applyAnalyticsFilter({ category: cat })}
                                className="w-full text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] rounded"
                              >
                                <div className="flex items-center justify-between text-xs mb-1">
                                  <span className="font-medium text-[#334155] group-hover:text-[#0F1E33] truncate pr-2">
                                    {label}
                                  </span>
                                  <span className="font-mono font-semibold text-[#0F1E33] tabular-nums shrink-0">
                                    {row.count}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-[#EEF2F6] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#0F1E33]"
                                    style={{ width: `${row.pct}%` }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-[#0F1E33] mb-3">
                          {td.analytics.wardHotspotsTitle}
                        </h4>
                        <div className="space-y-2.5">
                          {wardHotspots.map((spot) => (
                            <button
                              key={spot.ward}
                              type="button"
                              onClick={() => applyAnalyticsFilter({ ward: spot.ward })}
                              className="w-full text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] rounded"
                            >
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-medium text-[#334155] group-hover:text-[#0F1E33]">
                                  {t.map.wardLabel} {spot.ward}
                                </span>
                                <span className="font-mono font-semibold text-[#0F1E33] tabular-nums">
                                  {spot.count}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#EEF2F6] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#334155]"
                                  style={{ width: `${spot.pct}%` }}
                                />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Published Official References (consolidated from Recent Civic Updates) */}
              <div className="lg:col-span-5">
                <div className="flex items-baseline justify-between gap-2 mb-3">
                  <h3 className="text-lg font-bold text-[#0F1E33]">
                    {td.analytics.publishedReferencesTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSourceFilter('all');
                      setActiveTab('feed');
                    }}
                    className="text-xs font-semibold text-[#0F1E33] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {td.analytics.seeAllInFeed}
                  </button>
                </div>

                {publishedRefs.length === 0 ? (
                  <p className="text-sm text-[#526071] border border-dashed border-[#CBD5E1] rounded-xl p-5 bg-[#F8FAFC]">
                    {td.feed.emptyTitle}
                  </p>
                ) : (
                  <div className="border border-[#DCE2EA] rounded-xl divide-y divide-[#E2E8F0] bg-white overflow-hidden">
                    {publishedRefs.map((upd) => (
                      <article
                        key={upd.id}
                        className="p-4 hover:bg-[#F8FAFC] transition-colors flex flex-col gap-2"
                      >
                        <p className="text-xs text-[#526071]">
                          <span className="font-semibold text-[#047857]">
                            {upd.sourceLabel[lang]}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{upd.displayDate[lang]}</span>
                        </p>
                        <h4 className="text-sm font-bold text-[#0F1E33] leading-snug">
                          {upd.title[lang]}
                        </h4>
                        <p className="text-xs text-[#526071] line-clamp-2 leading-relaxed">
                          {upd.shortDescription[lang]}
                        </p>
                        <div className="pt-1 flex items-center justify-between gap-2">
                          <StatusBadge
                            status={upd.status}
                            label={
                              upd.status === 'pending' || upd.status === 'reported'
                                ? td.statusLabels.submitted
                                : td.statusLabels[upd.status]
                            }
                            compact
                          />
                          <button
                            type="button"
                            onClick={() => onViewUpdateDetails(upd)}
                            className="text-xs font-semibold text-[#0F1E33] hover:underline whitespace-nowrap cursor-pointer"
                          >
                            {td.actions.viewDetails}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Collapsible 3-step grievance tracking workflow */}
            <details className="mt-8 border-t border-[#DCE2EA] pt-4 group">
              <summary className="text-sm font-semibold text-[#0F1E33] cursor-pointer list-none inline-flex items-center gap-1.5 hover:underline underline-offset-4">
                <span>{td.workflow.title}</span>
                <ChevronRight
                  className="w-4 h-4 text-[#526071] transition-transform group-open:rotate-90"
                  aria-hidden="true"
                />
              </summary>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-5">
                {t.transparency.steps.map((step) => (
                  <div key={step.number}>
                    <span className="font-mono text-xs font-semibold text-[#526071] tabular-nums">
                      {step.number}
                    </span>
                    <h4 className="mt-0.5 text-sm font-bold text-[#0F1E33]">{step.title}</h4>
                    <p className="mt-1 text-xs text-[#526071] leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>
            </details>
          </div>
        )}

        {/* TAB 2: Issues & Updates Feed */}
        {activeTab === 'feed' && (
          <div
            role="tabpanel"
            id="dashboard-panel-feed"
            aria-labelledby="dashboard-tab-feed"
            className="mt-6 space-y-5"
          >
            {/* Source Filter Segmented Bar */}
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg"
              role="group"
              aria-label={td.feed.sourceAll}
            >
              {(
                [
                  { key: 'all', label: td.feed.sourceAll },
                  { key: 'citizen', label: td.feed.sourceCitizen },
                  { key: 'official', label: td.feed.sourceOfficial },
                  { key: 'infra', label: td.feed.sourceInfra },
                ] as const
              ).map((item) => {
                const active = sourceFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSourceFilter(item.key);
                      setPage(1);
                    }}
                    className={`min-h-[36px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#0F1E33] shadow-xs'
                        : 'text-[#526071] hover:text-[#0F1E33]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Compact Single-Row Search & Filters */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-6">
                <label htmlFor="dashboard-feed-search" className="sr-only">
                  {td.feed.searchLabel}
                </label>
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="dashboard-feed-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder={td.feed.searchPlaceholder}
                    className="w-full min-h-[42px] pl-9 pr-3 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E33]/20 focus:border-[#0F1E33]"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="dashboard-feed-category" className="sr-only">
                  {td.feed.categoryLabel}
                </label>
                <select
                  id="dashboard-feed-category"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value as IssueCategory | 'all');
                    setPage(1);
                  }}
                  className="w-full min-h-[42px] px-3 pr-8 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E33]/20 focus:border-[#0F1E33]"
                >
                  <option value="all">{td.feed.allCategories}</option>
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {t.categories[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="dashboard-feed-status" className="sr-only">
                  {td.feed.statusLabel}
                </label>
                <select
                  id="dashboard-feed-status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as DashboardStatusFilter);
                    setPage(1);
                  }}
                  className="w-full min-h-[42px] px-3 pr-8 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F1E33]/20 focus:border-[#0F1E33]"
                >
                  <option value="all">{td.feed.allStatuses}</option>
                  {COMPLAINT_STATUS_KEYS.map((st) => (
                    <option key={st} value={st}>
                      {td.statusLabels[st]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Filter Meta & Reset */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526071]">
              <p className="tabular-nums">
                {td.feed.showingRange(rangeStart, rangeEnd, paginated.totalItems)}
                {effectiveWard !== 'all' && ` · ${t.map.wardLabel} ${effectiveWard}`}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-semibold text-[#0F1E33] hover:underline cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{td.actions.resetFilters}</span>
                </button>
              )}
            </div>

            {/* Feed Rows */}
            {paginated.items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center">
                <p className="text-sm font-semibold text-[#0F1E33]">{td.feed.emptyTitle}</p>
                <p className="mt-1 text-xs sm:text-sm text-[#526071]">{td.feed.emptyDesc}</p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 min-h-[40px] px-4 text-xs sm:text-sm font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg cursor-pointer"
                  >
                    {td.actions.resetFilters}
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#DCE2EA] rounded-xl bg-white overflow-hidden">
                {paginated.items.map((item) => (
                  <article
                    key={item.id}
                    className="p-4 sm:p-5 hover:bg-[#F8FAFC] transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#526071] flex flex-wrap items-center gap-x-2 gap-y-1">
                        {item.trackingId && (
                          <>
                            <span className="font-mono font-semibold text-[#0F1E33] tabular-nums">
                              {item.trackingId}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span
                          className={`font-semibold ${
                            item.sourceKind === 'official' ? 'text-[#047857]' : 'text-[#B45309]'
                          }`}
                        >
                          {item.sourceLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getCategoryLabel(item.category)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.displayDate}</span>
                      </p>

                      <h3 className="mt-1.5 text-base font-bold text-[#0F1E33] leading-snug">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-sm text-[#526071] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#334155]">
                        {(item.ward !== null || item.locationLabel) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                            <span>
                              {item.ward !== null ? `${t.map.wardLabel} ${item.ward}` : ''}
                              {item.ward !== null && item.locationLabel ? ' · ' : ''}
                              {item.locationLabel}
                            </span>
                          </span>
                        )}
                        <StatusBadge
                          status={mapUnifiedStatusToBadge(item.status)}
                          label={td.statusLabels[item.status]}
                          compact
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openFeedItem(item)}
                      className="min-h-[40px] px-3.5 text-xs font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg whitespace-nowrap shrink-0 self-start cursor-pointer"
                    >
                      {item.kind === 'complaint' && !item.canOpenComplaintRoute
                        ? td.actions.trackId
                        : td.actions.viewDetails}
                    </button>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination */}
            {paginated.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={paginated.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#DCE2EA] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>{td.actions.prevPage}</span>
                </button>

                <span className="text-xs font-medium text-[#526071] tabular-nums">
                  {td.feed.pageIndicator(paginated.page, paginated.totalPages)}
                </span>

                <button
                  type="button"
                  disabled={paginated.page >= paginated.totalPages}
                  onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                  className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#DCE2EA] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>{td.actions.nextPage}</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
