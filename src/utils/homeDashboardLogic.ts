import type { CivicIssue, CivicUpdate, IssueCategory, Language } from '../types/civic';
import type {
  ComplaintRecord,
  ComplaintStatus,
  ComplaintSummaryCounts,
  PublicComplaintSummary,
} from '../types/phase3';
import type { AdminDashboardMetrics, OfficerDashboardMetrics } from '../types/phase4';

export type DashboardViewTab = 'overview' | 'feed';
export type DashboardSourceFilter = 'all' | 'citizen' | 'official' | 'infra';
export type DashboardStatusFilter = 'all' | ComplaintStatus;

export interface DashboardSummaryMetrics {
  /** True when numbers come from a connected Supabase DB or session reports; false when completely empty & unconfigured. */
  hasLiveData: boolean;
  totalReports: number | null;
  openIssues: number | null;
  resolvedIssues: number | null;
  resolutionRatePct: number | null;
  /** Computed strictly from resolved complaint timestamps when available; never fabricated. */
  avgResolutionHours: number | null;
  wardsCovered: number;
  awaitingAssignment: number | null;
  pendingVerification: number | null;
  officialNoticesCount: number;
}

export interface DashboardBarDatum {
  key: string;
  count: number;
  pct: number;
}

export interface DashboardWardHotspot {
  ward: number;
  count: number;
  pct: number;
}

export interface UnifiedFeedItem {
  id: string;
  kind: 'complaint' | 'update';
  trackingId: string | null;
  title: string;
  description: string;
  category: IssueCategory | 'notice' | 'public_service' | 'community';
  status: ComplaintStatus | 'notice' | 'active' | 'completed';
  ward: number | null;
  locationLabel: string;
  sourceKind: 'citizen' | 'official' | 'session';
  sourceLabel: string;
  dateIso: string;
  displayDate: string;
  isFeatured?: boolean;
  /** Original payload references for opening existing modals/routes */
  rawUpdate?: CivicUpdate;
  rawIssueId?: string;
  rawComplaintTrackingId?: string;
  canOpenComplaintRoute?: boolean;
}

const INFRA_CATEGORIES: ReadonlySet<string> = new Set([
  'roads',
  'waste',
  'water',
  'drainage',
  'traffic',
  'streetlights',
  'infrastructure',
]);

export const COMPLAINT_STATUS_KEYS: ComplaintStatus[] = [
  'submitted',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
  'rejected',
];

function mapLegacyIssueStatus(status: CivicIssue['status']): ComplaintStatus {
  if (status === 'pending' || status === 'reported') return 'submitted';
  if (status === 'under_review') return 'under_review';
  if (status === 'in_progress') return 'in_progress';
  if (status === 'resolved') return 'resolved';
  return 'submitted';
}

function mapUpdateStatusToUnified(
  status: CivicUpdate['status']
): ComplaintStatus | 'notice' | 'active' | 'completed' {
  if (status === 'notice' || status === 'active' || status === 'completed') return status;
  return mapLegacyIssueStatus(status);
}

/**
 * Safely computes mean resolution duration in hours from complaints that are resolved
 * and have valid created_at and updated_at/verified_at timestamps.
 * Returns null if no resolved timestamp pairs exist.
 */
export function computeAvgResolutionHours(
  complaints: Array<Pick<ComplaintRecord, 'status' | 'created_at' | 'updated_at' | 'verified_at'>>
): number | null {
  let sumHours = 0;
  let validCount = 0;

  for (const item of complaints) {
    if (item.status !== 'resolved') continue;
    const startMs = Date.parse(item.created_at);
    const endIso = item.verified_at || item.updated_at;
    const endMs = Date.parse(endIso);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) continue;
    sumHours += (endMs - startMs) / (1000 * 60 * 60);
    validCount += 1;
  }

  if (validCount === 0) return null;
  return Math.round((sumHours / validCount) * 10) / 10;
}

export function formatResolutionDuration(
  hours: number | null,
  lang: Language
): string {
  if (hours === null || !Number.isFinite(hours)) return '—';
  if (hours < 24) {
    const rounded = Math.max(0.1, Math.round(hours * 10) / 10);
    return lang === 'en' ? `${rounded} h` : `${rounded} घण्टा`;
  }
  const days = Math.round((hours / 24) * 10) / 10;
  return lang === 'en' ? `${days} d` : `${days} दिन`;
}

/**
 * Builds unified dashboard KPI metrics strictly from existing real data sources.
 * Never fabricates numbers when Supabase is unconfigured and no reports exist.
 */
export function computeDashboardSummaryMetrics(params: {
  isConfigured: boolean;
  adminMetrics?: AdminDashboardMetrics | null;
  officerMetrics?: OfficerDashboardMetrics | null;
  citizenSummary?: ComplaintSummaryCounts | null;
  publicComplaints?: PublicComplaintSummary[];
  roleComplaints?: ComplaintRecord[];
  sessionIssues: CivicIssue[];
  updates: CivicUpdate[];
  selectedWard: number | 'all';
}): DashboardSummaryMetrics {
  const {
    isConfigured,
    adminMetrics,
    officerMetrics,
    citizenSummary,
    publicComplaints = [],
    roleComplaints = [],
    sessionIssues,
    updates,
    selectedWard,
  } = params;

  const officialNoticesCount = updates.filter((u) => {
    if (selectedWard !== 'all' && u.ward !== null && u.ward !== selectedWard) return false;
    return u.sourceType === 'municipal_announcement' || u.sourceType === 'department_update';
  }).length;

  const baseWards = 19;

  // Priority 1: Admin RPC metrics (citywide real DB aggregates when All Wards selected)
  if (adminMetrics && selectedWard === 'all') {
    const total = adminMetrics.total;
    const open =
      adminMetrics.submitted +
      adminMetrics.under_review +
      adminMetrics.assigned +
      adminMetrics.in_progress;
    const resolved = adminMetrics.resolved;
    return {
      hasLiveData: true,
      totalReports: total,
      openIssues: open,
      resolvedIssues: resolved,
      resolutionRatePct: total > 0 ? Math.round((resolved / total) * 100) : null,
      avgResolutionHours: computeAvgResolutionHours(roleComplaints),
      wardsCovered: baseWards,
      awaitingAssignment: adminMetrics.awaiting_assignment,
      pendingVerification: adminMetrics.pending_verification,
      officialNoticesCount,
    };
  }

  // Priority 2: Officer RPC metrics (scoped to officer when All Wards selected)
  if (officerMetrics && selectedWard === 'all') {
    const total = officerMetrics.total;
    const open = officerMetrics.assigned + officerMetrics.under_review + officerMetrics.in_progress;
    const resolved = officerMetrics.resolved;
    return {
      hasLiveData: true,
      totalReports: total,
      openIssues: open,
      resolvedIssues: resolved,
      resolutionRatePct: total > 0 ? Math.round((resolved / total) * 100) : null,
      avgResolutionHours: computeAvgResolutionHours(roleComplaints),
      wardsCovered: baseWards,
      awaitingAssignment: null,
      pendingVerification: officerMetrics.pending_verification,
      officialNoticesCount,
    };
  }

  // Priority 3: Citizen summary counts (scoped to citizen when All Wards selected)
  if (citizenSummary && selectedWard === 'all') {
    const total = citizenSummary.total;
    const open =
      citizenSummary.submitted +
      citizenSummary.under_review +
      citizenSummary.assigned +
      citizenSummary.in_progress;
    const resolved = citizenSummary.resolved;
    return {
      hasLiveData: true,
      totalReports: total,
      openIssues: open,
      resolvedIssues: resolved,
      resolutionRatePct: total > 0 ? Math.round((resolved / total) * 100) : null,
      avgResolutionHours: computeAvgResolutionHours(roleComplaints),
      wardsCovered: baseWards,
      awaitingAssignment: null,
      pendingVerification: null,
      officialNoticesCount,
    };
  }

  // Priority 4: Filtered/loaded role complaints (e.g. when a specific ward is chosen)
  if (roleComplaints.length > 0 || (isConfigured && (adminMetrics || officerMetrics || citizenSummary))) {
    const scoped =
      selectedWard === 'all'
        ? roleComplaints
        : roleComplaints.filter((c) => c.ward_number === selectedWard);
    const total = scoped.length;
    const open = scoped.filter((c) => c.status !== 'resolved' && c.status !== 'rejected').length;
    const resolved = scoped.filter((c) => c.status === 'resolved').length;
    return {
      hasLiveData: true,
      totalReports: total,
      openIssues: open,
      resolvedIssues: resolved,
      resolutionRatePct: total > 0 ? Math.round((resolved / total) * 100) : null,
      avgResolutionHours: computeAvgResolutionHours(scoped),
      wardsCovered: baseWards,
      awaitingAssignment: null,
      pendingVerification: null,
      officialNoticesCount,
    };
  }

  // Priority 5: Public approved complaints (when Supabase is connected for guests)
  if (isConfigured && publicComplaints.length > 0) {
    const scoped =
      selectedWard === 'all'
        ? publicComplaints
        : publicComplaints.filter((c) => c.ward_number === selectedWard);
    const total = scoped.length;
    const open = scoped.filter((c) => c.status !== 'resolved' && c.status !== 'rejected').length;
    const resolved = scoped.filter((c) => c.status === 'resolved').length;
    return {
      hasLiveData: true,
      totalReports: total,
      openIssues: open,
      resolvedIssues: resolved,
      resolutionRatePct: total > 0 ? Math.round((resolved / total) * 100) : null,
      avgResolutionHours: computeAvgResolutionHours(scoped),
      wardsCovered: baseWards,
      awaitingAssignment: null,
      pendingVerification: null,
      officialNoticesCount,
    };
  }

  // Priority 6: Session-only demo reports (if a guest submitted reports this session)
  const scopedSession =
    selectedWard === 'all'
      ? sessionIssues
      : sessionIssues.filter((i) => i.ward === selectedWard);
  if (scopedSession.length > 0) {
    const total = scopedSession.length;
    const resolved = scopedSession.filter((i) => i.status === 'resolved').length;
    const open = total - resolved;
    return {
      hasLiveData: true,
      totalReports: total,
      openIssues: open,
      resolvedIssues: resolved,
      resolutionRatePct: total > 0 ? Math.round((resolved / total) * 100) : null,
      avgResolutionHours: null,
      wardsCovered: baseWards,
      awaitingAssignment: null,
      pendingVerification: null,
      officialNoticesCount,
    };
  }

  // Honest empty state — zero fabricated stats
  return {
    hasLiveData: false,
    totalReports: null,
    openIssues: null,
    resolvedIssues: null,
    resolutionRatePct: null,
    avgResolutionHours: null,
    wardsCovered: baseWards,
    awaitingAssignment: null,
    pendingVerification: null,
    officialNoticesCount,
  };
}

export function buildStatusBreakdown(params: {
  adminMetrics?: AdminDashboardMetrics | null;
  officerMetrics?: OfficerDashboardMetrics | null;
  citizenSummary?: ComplaintSummaryCounts | null;
  complaints: Array<{ status: ComplaintStatus }>;
  sessionIssues: CivicIssue[];
  selectedWard: number | 'all';
}): DashboardBarDatum[] {
  const counts: Record<ComplaintStatus, number> = {
    submitted: 0,
    under_review: 0,
    assigned: 0,
    in_progress: 0,
    resolved: 0,
    rejected: 0,
  };

  if (params.adminMetrics && params.selectedWard === 'all') {
    counts.submitted = params.adminMetrics.submitted;
    counts.under_review = params.adminMetrics.under_review;
    counts.assigned = params.adminMetrics.assigned;
    counts.in_progress = params.adminMetrics.in_progress;
    counts.resolved = params.adminMetrics.resolved;
    counts.rejected = params.adminMetrics.rejected;
  } else if (params.officerMetrics && params.selectedWard === 'all') {
    counts.assigned = params.officerMetrics.assigned;
    counts.under_review = params.officerMetrics.under_review;
    counts.in_progress = params.officerMetrics.in_progress;
    counts.resolved = params.officerMetrics.resolved;
  } else if (params.citizenSummary && params.selectedWard === 'all') {
    counts.submitted = params.citizenSummary.submitted;
    counts.under_review = params.citizenSummary.under_review;
    counts.assigned = params.citizenSummary.assigned;
    counts.in_progress = params.citizenSummary.in_progress;
    counts.resolved = params.citizenSummary.resolved;
    counts.rejected = params.citizenSummary.rejected;
  } else if (params.complaints.length > 0) {
    for (const c of params.complaints) {
      counts[c.status] += 1;
    }
  } else {
    const scoped =
      params.selectedWard === 'all'
        ? params.sessionIssues
        : params.sessionIssues.filter((i) => i.ward === params.selectedWard);
    for (const issue of scoped) {
      counts[mapLegacyIssueStatus(issue.status)] += 1;
    }
  }

  const total = Object.values(counts).reduce((acc, v) => acc + v, 0);
  if (total === 0) return [];

  return COMPLAINT_STATUS_KEYS.map((key) => ({
    key,
    count: counts[key],
    pct: Math.round((counts[key] / total) * 100),
  }));
}

export function buildCategoryBreakdown(params: {
  adminMetrics?: AdminDashboardMetrics | null;
  complaints: Array<{ category: IssueCategory }>;
  sessionIssues: CivicIssue[];
  selectedWard: number | 'all';
}): DashboardBarDatum[] {
  const map = new Map<string, number>();

  if (params.adminMetrics && params.selectedWard === 'all') {
    for (const [k, v] of Object.entries(params.adminMetrics.by_category)) {
      const n = Number(v);
      if (n > 0) map.set(k, n);
    }
  } else if (params.complaints.length > 0) {
    for (const c of params.complaints) {
      map.set(c.category, (map.get(c.category) ?? 0) + 1);
    }
  } else {
    const scoped =
      params.selectedWard === 'all'
        ? params.sessionIssues
        : params.sessionIssues.filter((i) => i.ward === params.selectedWard);
    for (const issue of scoped) {
      map.set(issue.category, (map.get(issue.category) ?? 0) + 1);
    }
  }

  const entries = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((acc, [, v]) => acc + v, 0);
  if (total === 0) return [];

  return entries.map(([key, count]) => ({
    key,
    count,
    pct: Math.round((count / total) * 100),
  }));
}

export function buildWardHotspots(params: {
  adminMetrics?: AdminDashboardMetrics | null;
  complaints: Array<{ ward_number: number }>;
  sessionIssues: CivicIssue[];
  selectedWard: number | 'all';
  limit?: number;
}): DashboardWardHotspot[] {
  const limit = params.limit ?? 6;
  const map = new Map<number, number>();

  if (params.adminMetrics && params.selectedWard === 'all') {
    for (const [w, v] of Object.entries(params.adminMetrics.by_ward)) {
      const ward = Number(w);
      const count = Number(v);
      if (Number.isInteger(ward) && ward >= 1 && ward <= 19 && count > 0) {
        map.set(ward, count);
      }
    }
  } else if (params.complaints.length > 0) {
    for (const c of params.complaints) {
      if (c.ward_number >= 1 && c.ward_number <= 19) {
        map.set(c.ward_number, (map.get(c.ward_number) ?? 0) + 1);
      }
    }
  } else {
    const scoped =
      params.selectedWard === 'all'
        ? params.sessionIssues
        : params.sessionIssues.filter((i) => i.ward === params.selectedWard);
    for (const issue of scoped) {
      if (issue.ward >= 1 && issue.ward <= 19) {
        map.set(issue.ward, (map.get(issue.ward) ?? 0) + 1);
      }
    }
  }

  const entries = Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, limit);
  const maxCount = entries.length > 0 ? entries[0][1] : 0;
  if (maxCount === 0) return [];

  return entries.map(([ward, count]) => ({
    ward,
    count,
    pct: Math.round((count / maxCount) * 100),
  }));
}

function formatShortIsoDate(iso: string, lang: Language): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return iso.slice(0, 10);
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ne-NP', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(parsed));
  } catch {
    return iso.slice(0, 10);
  }
}

/**
 * Merges role-scoped live complaints (or public approved complaints), session issues,
 * and verified official updates into a single normalized feed without duplicating
 * session-mirrored updates.
 */
export function buildUnifiedFeedItems(params: {
  lang: Language;
  roleComplaints: ComplaintRecord[];
  publicComplaints: PublicComplaintSummary[];
  sessionIssues: CivicIssue[];
  updates: CivicUpdate[];
  canOpenComplaintRoute: boolean;
  sourceLabels: {
    citizenReport: string;
    sessionReport: string;
    officialNotice: string;
  };
}): UnifiedFeedItem[] {
  const items: UnifiedFeedItem[] = [];
  const seenIssueIds = new Set<string>();

  for (const c of params.roleComplaints) {
    seenIssueIds.add(c.tracking_id.toUpperCase());
    items.push({
      id: `complaint-${c.id}`,
      kind: 'complaint',
      trackingId: c.tracking_id,
      title: c.title,
      description: c.description,
      category: c.category,
      status: c.status,
      ward: c.ward_number,
      locationLabel: c.location_description,
      sourceKind: 'citizen',
      sourceLabel: c.assigned_department_name?.trim()
        ? `${params.sourceLabels.citizenReport} · ${c.assigned_department_name}`
        : params.sourceLabels.citizenReport,
      dateIso: c.created_at,
      displayDate: formatShortIsoDate(c.created_at, params.lang),
      rawComplaintTrackingId: c.tracking_id,
      canOpenComplaintRoute: params.canOpenComplaintRoute,
    });
  }

  for (const pc of params.publicComplaints) {
    if (seenIssueIds.has(pc.tracking_id.toUpperCase())) continue;
    seenIssueIds.add(pc.tracking_id.toUpperCase());
    items.push({
      id: `public-${pc.tracking_id}`,
      kind: 'complaint',
      trackingId: pc.tracking_id,
      title: pc.title,
      description: pc.location_description,
      category: pc.category,
      status: pc.status,
      ward: pc.ward_number,
      locationLabel: pc.location_description,
      sourceKind: 'citizen',
      sourceLabel: params.sourceLabels.citizenReport,
      dateIso: pc.created_at,
      displayDate: formatShortIsoDate(pc.created_at, params.lang),
      rawComplaintTrackingId: pc.tracking_id,
      canOpenComplaintRoute: false,
    });
  }

  for (const issue of params.sessionIssues) {
    if (seenIssueIds.has(issue.id.toUpperCase())) continue;
    seenIssueIds.add(issue.id.toUpperCase());
    items.push({
      id: `session-${issue.id}`,
      kind: 'complaint',
      trackingId: issue.id,
      title: issue.title[params.lang],
      description: issue.description[params.lang],
      category: issue.category,
      status: mapLegacyIssueStatus(issue.status),
      ward: issue.ward,
      locationLabel: issue.landmark[params.lang],
      sourceKind: 'session',
      sourceLabel: params.sourceLabels.sessionReport,
      dateIso: new Date().toISOString(),
      displayDate: issue.reportedAt[params.lang],
      rawIssueId: issue.id,
      canOpenComplaintRoute: false,
    });
  }

  for (const u of params.updates) {
    if (u.relatedIssueId && seenIssueIds.has(u.relatedIssueId.toUpperCase())) {
      continue;
    }
    const isCitizen = u.sourceType === 'citizen_report';
    items.push({
      id: `update-${u.id}`,
      kind: 'update',
      trackingId: u.relatedIssueId ?? null,
      title: u.title[params.lang],
      description: u.shortDescription[params.lang],
      category: u.category,
      status: mapUpdateStatusToUnified(u.status),
      ward: u.ward,
      locationLabel: u.location?.[params.lang] ?? '',
      sourceKind: isCitizen ? 'citizen' : 'official',
      sourceLabel: u.sourceLabel[params.lang] || params.sourceLabels.officialNotice,
      dateIso: u.dateIso,
      displayDate: u.displayDate[params.lang],
      isFeatured: u.isFeatured,
      rawUpdate: u,
      rawIssueId: u.relatedIssueId,
    });
  }

  return items;
}

export function filterDashboardFeed(
  items: UnifiedFeedItem[],
  options: {
    source: DashboardSourceFilter;
    category: IssueCategory | 'all';
    status: DashboardStatusFilter;
    ward: number | 'all';
    query: string;
  }
): UnifiedFeedItem[] {
  const q = options.query.trim().toLowerCase();

  return items.filter((item) => {
    if (options.ward !== 'all' && item.ward !== null && item.ward !== options.ward) {
      return false;
    }

    if (options.source === 'citizen') {
      if (item.sourceKind !== 'citizen' && item.sourceKind !== 'session') return false;
    } else if (options.source === 'official') {
      if (item.sourceKind !== 'official') return false;
    } else if (options.source === 'infra') {
      if (!INFRA_CATEGORIES.has(item.category)) return false;
    }

    if (options.category !== 'all' && item.category !== options.category) {
      return false;
    }

    if (options.status !== 'all' && item.status !== options.status) {
      return false;
    }

    if (q) {
      const hay = [
        item.title,
        item.description,
        item.locationLabel,
        item.sourceLabel,
        item.trackingId ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize: number
): PaginatedResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage)), totalPages);
  const start = (page - 1) * safePageSize;
  return {
    items: items.slice(start, start + safePageSize),
    page,
    pageSize: safePageSize,
    totalItems,
    totalPages,
  };
}

/**
 * Extracts an `issueId` query parameter from either `window.location.search`
 * or the query section of `window.location.hash` (e.g. `#/?issueId=BTW-1042`).
 */
export function parseIssueIdFromUrl(search: string, hash: string): string | null {
  try {
    if (search) {
      const sParams = new URLSearchParams(search);
      const fromSearch = sParams.get('issueId')?.trim();
      if (fromSearch) return fromSearch.toUpperCase();
    }
    const qIndex = hash.indexOf('?');
    if (qIndex >= 0) {
      const hParams = new URLSearchParams(hash.slice(qIndex + 1));
      const fromHash = hParams.get('issueId')?.trim();
      if (fromHash) return fromHash.toUpperCase();
    }
  } catch {
    return null;
  }
  return null;
}
