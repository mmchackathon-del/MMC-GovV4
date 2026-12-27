import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCategoryBreakdown,
  buildStatusBreakdown,
  buildUnifiedFeedItems,
  buildWardHotspots,
  computeAvgResolutionHours,
  computeDashboardSummaryMetrics,
  filterDashboardFeed,
  formatResolutionDuration,
  paginateItems,
  parseIssueIdFromUrl,
} from './homeDashboardLogic';
import type { CivicIssue, CivicUpdate } from '../types/civic';
import type { ComplaintRecord } from '../types/phase3';
import type { AdminDashboardMetrics } from '../types/phase4';

const sampleUpdates: CivicUpdate[] = [
  {
    id: 'upd-1',
    title: { en: 'Official Portal Notice', ne: 'आधिकारिक पोर्टल सूचना' },
    shortDescription: { en: 'Municipal notices', ne: 'नगर सूचनाहरू' },
    fullDescription: { en: 'Full text', ne: 'पूरा विवरण' },
    category: 'notice',
    ward: null,
    location: { en: 'Citywide', ne: 'नगरव्यापी' },
    dateIso: '2026-12-26',
    displayDate: { en: 'Dec 26, 2026', ne: 'पुष ११, २०८३' },
    status: 'active',
    sourceType: 'municipal_announcement',
    sourceLabel: { en: 'Official Portal', ne: 'आधिकारिक पोर्टल' },
    departmentOrIssuer: { en: 'BSMC', ne: 'बुटवल उपमहानगर' },
    isFeatured: true,
    isDemonstration: false,
  },
  {
    id: 'upd-2',
    title: { en: 'Drainage Repair Notice', ne: 'ढल मर्मत सूचना' },
    shortDescription: { en: 'Ward 4 drainage work', ne: 'वडा ४ ढल मर्मत' },
    fullDescription: { en: 'Full drainage text', ne: 'पूरा ढल विवरण' },
    category: 'drainage',
    ward: 4,
    location: { en: 'Traffic Chowk', ne: 'ट्राफिक चोक' },
    dateIso: '2026-12-25',
    displayDate: { en: 'Dec 25, 2026', ne: 'पुष १०, २०८३' },
    status: 'in_progress',
    sourceType: 'department_update',
    sourceLabel: { en: 'Department Update', ne: 'विभाग अद्यावधिक' },
    departmentOrIssuer: { en: 'Infrastructure Unit', ne: 'पूर्वाधार इकाई' },
    isDemonstration: false,
  },
];

const sampleSessionIssue: CivicIssue = {
  id: 'BTW-1042',
  title: { en: 'Pothole near Milanchowk', ne: 'मिलनचोक नजिक खाल्डो' },
  description: { en: 'Deep pothole slowing traffic.', ne: 'गहिरो खाल्डोले ट्राफिक अवरोध।' },
  category: 'roads',
  ward: 8,
  landmark: { en: 'Milanchowk', ne: 'मिलनचोक' },
  approximateCoordinates: [27.69, 83.46],
  isApproximateLocation: true,
  status: 'reported',
  reportedAt: { en: 'Just now', ne: 'भर्खरै' },
  updatedAt: { en: 'Just now', ne: 'भर्खरै' },
  latestUpdate: { en: 'Logged in session', ne: 'सत्रमा दर्ता' },
  timeline: [],
  isDemoSample: true,
  isUserSubmittedInSession: true,
};

const sampleComplaint: ComplaintRecord = {
  id: 'c-1',
  tracking_id: 'BTW-2001',
  citizen_id: 'u-1',
  title: 'Broken streetlight near bus park',
  description: 'Streetlight pole not working at night.',
  category: 'streetlights',
  ward_number: 6,
  location_description: 'Bus Park East Gate',
  latitude: 27.7,
  longitude: 83.46,
  status: 'resolved',
  priority: 'normal',
  assigned_officer_id: 'o-1',
  is_public: true,
  created_at: '2026-12-20T08:00:00Z',
  updated_at: '2026-12-22T08:00:00Z',
  verified_at: '2026-12-22T08:00:00Z',
};

test('returns honest null metrics when unconfigured and no session reports exist', () => {
  const m = computeDashboardSummaryMetrics({
    isConfigured: false,
    sessionIssues: [],
    updates: sampleUpdates,
    selectedWard: 'all',
  });
  assert.equal(m.hasLiveData, false);
  assert.equal(m.totalReports, null);
  assert.equal(m.openIssues, null);
  assert.equal(m.resolvedIssues, null);
  assert.equal(m.resolutionRatePct, null);
  assert.equal(m.avgResolutionHours, null);
  assert.equal(m.wardsCovered, 19);
  assert.equal(m.officialNoticesCount, 2);
});

test('computes real metrics from admin RPC payload without fabricating missing avg time', () => {
  const adminMetrics: AdminDashboardMetrics = {
    total: 10,
    submitted: 2,
    under_review: 1,
    assigned: 2,
    in_progress: 1,
    resolved: 3,
    rejected: 1,
    awaiting_assignment: 3,
    pending_verification: 1,
    by_category: { roads: 6, water: 4 },
    by_ward: { '4': 5, '8': 3, '1': 2 },
  };
  const m = computeDashboardSummaryMetrics({
    isConfigured: true,
    adminMetrics,
    roleComplaints: [sampleComplaint],
    sessionIssues: [],
    updates: sampleUpdates,
    selectedWard: 'all',
  });
  assert.equal(m.hasLiveData, true);
  assert.equal(m.totalReports, 10);
  assert.equal(m.openIssues, 6);
  assert.equal(m.resolvedIssues, 3);
  assert.equal(m.resolutionRatePct, 30);
  assert.equal(m.avgResolutionHours, 48);
  assert.equal(m.awaitingAssignment, 3);
  assert.equal(m.pendingVerification, 1);
});

test('computes resolution duration formatting accurately in English and Nepali', () => {
  assert.equal(formatResolutionDuration(null, 'en'), '—');
  assert.equal(formatResolutionDuration(12.5, 'en'), '12.5 h');
  assert.equal(formatResolutionDuration(48, 'en'), '2 d');
  assert.equal(formatResolutionDuration(48, 'ne'), '2 दिन');
  assert.equal(computeAvgResolutionHours([sampleComplaint]), 48);
});

test('builds status, category, and ward hotspot breakdowns accurately', () => {
  const adminMetrics: AdminDashboardMetrics = {
    total: 5,
    submitted: 1,
    under_review: 1,
    assigned: 1,
    in_progress: 1,
    resolved: 1,
    rejected: 0,
    awaiting_assignment: 2,
    pending_verification: 0,
    by_category: { roads: 3, waste: 2 },
    by_ward: { '11': 3, '4': 2 },
  };
  const statuses = buildStatusBreakdown({
    adminMetrics,
    complaints: [],
    sessionIssues: [],
    selectedWard: 'all',
  });
  assert.equal(statuses.reduce((s, b) => s + b.count, 0), 5);

  const cats = buildCategoryBreakdown({
    adminMetrics,
    complaints: [],
    sessionIssues: [],
    selectedWard: 'all',
  });
  assert.equal(cats[0].key, 'roads');
  assert.equal(cats[0].pct, 60);

  const hotspots = buildWardHotspots({
    adminMetrics,
    complaints: [],
    sessionIssues: [],
    selectedWard: 'all',
    limit: 5,
  });
  assert.equal(hotspots[0].ward, 11);
  assert.equal(hotspots[0].pct, 100);
  assert.equal(hotspots[1].ward, 4);
  assert.equal(hotspots[1].pct, 67);
});

test('deduplicates mirrored updates when building unified feed and filters/paginates properly', () => {
  const mirrored: CivicUpdate = {
    ...sampleUpdates[0],
    id: 'UPD-BTW-1042',
    relatedIssueId: 'BTW-1042',
    sourceType: 'citizen_report',
    ward: 8,
    category: 'roads',
  };
  const items = buildUnifiedFeedItems({
    lang: 'en',
    roleComplaints: [sampleComplaint],
    publicComplaints: [],
    sessionIssues: [sampleSessionIssue],
    updates: [...sampleUpdates, mirrored],
    canOpenComplaintRoute: true,
    sourceLabels: {
      citizenReport: 'Citizen Report',
      sessionReport: 'Session Demo Report',
      officialNotice: 'Official Reference',
    },
  });
  // sampleComplaint (1) + sampleSessionIssue (1) + sampleUpdates (2); mirrored deduplicated
  assert.equal(items.length, 4);

  const infraOnly = filterDashboardFeed(items, {
    source: 'infra',
    category: 'all',
    status: 'all',
    ward: 'all',
    query: '',
  });
  assert.equal(infraOnly.length, 3);

  const ward8 = filterDashboardFeed(items, {
    source: 'all',
    category: 'all',
    status: 'all',
    ward: 8,
    query: 'milanchowk',
  });
  assert.equal(ward8.length, 1);
  assert.equal(ward8[0].trackingId, 'BTW-1042');

  const paged = paginateItems(items, 2, 3);
  assert.equal(paged.totalPages, 2);
  assert.equal(paged.items.length, 1);
  assert.equal(paged.page, 2);
});

test('parses issueId safely from search or hash URL', () => {
  assert.equal(parseIssueIdFromUrl('?issueId=btw-1042', '#/'), 'BTW-1042');
  assert.equal(parseIssueIdFromUrl('', '#/?issueId=btw-2001'), 'BTW-2001');
  assert.equal(parseIssueIdFromUrl('', '#/services'), null);
});
