import type { Language } from '../types/civic';

export interface DashboardTranslations {
  title: string;
  subtitle: string;
  scopeLabels: {
    guest: string;
    citizen: string;
    officer: string;
    admin: string;
  };
  tabs: {
    overview: string;
    feed: string;
  };
  actions: {
    openWorkspace: string;
    viewAllConnect: string;
    reportIssue: string;
    refresh: string;
    viewDetails: string;
    trackId: string;
    resetFilters: string;
    prevPage: string;
    nextPage: string;
  };
  metrics: {
    totalLabel: string;
    totalNoteLive: string;
    totalNotePending: string;
    openLabel: string;
    openNoteLive: string;
    openNotePending: string;
    resolvedLabel: string;
    resolvedRateSuffix: string;
    resolvedNotePending: string;
    avgTimeLabel: string;
    avgTimeNoteLive: string;
    avgTimeNotePending: string;
    wardsLabel: string;
    wardsNote: string;
    awaitingAssignLabel: string;
    pendingVerifyLabel: string;
    officialNoticesLabel: string;
  };
  notices: {
    unconfiguredBanner: string;
    sourceDistinction: string;
    loading: string;
    error: string;
    sessionOnlyNote: string;
  };
  analytics: {
    sectionTitle: string;
    statusBreakdownTitle: string;
    categoryBreakdownTitle: string;
    wardHotspotsTitle: string;
    noAnalyticsTitle: string;
    noAnalyticsDesc: string;
    filterHint: string;
    publishedReferencesTitle: string;
    seeAllInFeed: string;
  };
  workflow: {
    title: string;
  };
  feed: {
    searchPlaceholder: string;
    searchLabel: string;
    categoryLabel: string;
    statusLabel: string;
    allCategories: string;
    allStatuses: string;
    sourceAll: string;
    sourceCitizen: string;
    sourceOfficial: string;
    sourceInfra: string;
    showingRange: (start: number, end: number, total: number) => string;
    emptyTitle: string;
    emptyDesc: string;
    pageIndicator: (page: number, totalPages: number) => string;
  };
  sourceLabels: {
    citizenReport: string;
    sessionReport: string;
    officialNotice: string;
  };
  statusLabels: {
    submitted: string;
    under_review: string;
    assigned: string;
    in_progress: string;
    resolved: string;
    rejected: string;
    notice: string;
    active: string;
    completed: string;
  };
}

export const DASHBOARD_TRANSLATIONS: Record<Language, DashboardTranslations> = {
  en: {
    title: 'Civic Dashboard',
    subtitle: '',
    scopeLabels: {
      guest: 'Public view',
      citizen: 'Citizen view',
      officer: 'Officer view',
      admin: 'Admin view',
    },
    tabs: {
      overview: 'Overview',
      feed: 'Issues & Updates',
    },
    actions: {
      openWorkspace: 'Workspace',
      viewAllConnect: 'Civic Connect',
      reportIssue: 'Report Issue',
      refresh: 'Refresh',
      viewDetails: 'Details',
      trackId: 'Track ID',
      resetFilters: 'Reset',
      prevPage: 'Prev',
      nextPage: 'Next',
    },
    metrics: {
      totalLabel: 'Total',
      totalNoteLive: 'Active records',
      totalNotePending: 'Awaiting DB',
      openLabel: 'Open',
      openNoteLive: 'In progress or queued',
      openNotePending: 'Awaiting DB',
      resolvedLabel: 'Resolved',
      resolvedRateSuffix: 'rate',
      resolvedNotePending: 'Awaiting DB',
      avgTimeLabel: 'Avg. time',
      avgTimeNoteLive: 'From resolved logs',
      avgTimeNotePending: 'Pending DB',
      wardsLabel: 'Wards',
      wardsNote: 'Butwal 1–19',
      awaitingAssignLabel: 'Unassigned',
      pendingVerifyLabel: 'To verify',
      officialNoticesLabel: 'References',
    },
    notices: {
      unconfiguredBanner:
        'Connect Supabase to populate live complaint counts and analytics.',
      sourceDistinction:
        'Official references and citizen reports are separated.',
      loading: 'Loading…',
      error: 'Could not load live metrics.',
      sessionOnlyNote: 'Showing session demo reports.',
    },
    analytics: {
      sectionTitle: 'Analytics',
      statusBreakdownTitle: 'Status',
      categoryBreakdownTitle: 'Category',
      wardHotspotsTitle: 'Top Wards',
      noAnalyticsTitle: 'Analytics awaiting database',
      noAnalyticsDesc:
        'Connect Supabase to view status, category, and ward charts.',
      filterHint: 'Click a bar to filter.',
      publishedReferencesTitle: 'Official References',
      seeAllInFeed: 'View all',
    },
    workflow: {
      title: 'How grievance tracking is structured',
    },
    feed: {
      searchPlaceholder: 'Search by Track ID (HB-2026-…), title, landmark, or source…',
      searchLabel: 'Search issues and updates',
      categoryLabel: 'Category',
      statusLabel: 'Status',
      allCategories: 'All categories',
      allStatuses: 'All statuses',
      sourceAll: 'All Sources',
      sourceCitizen: 'Citizen Reports',
      sourceOfficial: 'Official Notices',
      sourceInfra: 'Roads, Waste & Water',
      showingRange: (start, end, total) => `Showing ${start}–${end} of ${total} items`,
      emptyTitle: 'No matching issues or updates',
      emptyDesc: 'Try clearing your search or switching source, ward, or category filters.',
      pageIndicator: (page, totalPages) => `Page ${page} of ${totalPages}`,
    },
    sourceLabels: {
      citizenReport: 'Citizen Report',
      sessionReport: 'Session Demo Report',
      officialNotice: 'Official Reference',
    },
    statusLabels: {
      submitted: 'Submitted',
      under_review: 'Under Review',
      assigned: 'Assigned',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      rejected: 'Rejected',
      notice: 'Notice',
      active: 'Active',
      completed: 'Completed',
    },
  },
  ne: {
    title: 'नागरिक ड्यासबोर्ड',
    subtitle: '',
    scopeLabels: {
      guest: 'सार्वजनिक दृश्य',
      citizen: 'नागरिक दृश्य',
      officer: 'अधिकृत दृश्य',
      admin: 'प्रशासक दृश्य',
    },
    tabs: {
      overview: 'सारांश',
      feed: 'गुनासा र अद्यावधिक',
    },
    actions: {
      openWorkspace: 'कार्यक्षेत्र',
      viewAllConnect: 'सिविक कनेक्ट',
      reportIssue: 'समस्या रिपोर्ट',
      refresh: 'रिफ्रेस',
      viewDetails: 'विवरण',
      trackId: 'आईडी ट्र्याक',
      resetFilters: 'हटाउनुहोस्',
      prevPage: 'अघिल्लो',
      nextPage: 'अर्को',
    },
    metrics: {
      totalLabel: 'कुल',
      totalNoteLive: 'सक्रिय डेटा',
      totalNotePending: 'DB प्रतीक्षारत',
      openLabel: 'खुला',
      openNoteLive: 'प्रक्रियामा',
      openNotePending: 'DB प्रतीक्षारत',
      resolvedLabel: 'समाधान',
      resolvedRateSuffix: 'दर',
      resolvedNotePending: 'DB प्रतीक्षारत',
      avgTimeLabel: 'औसत समय',
      avgTimeNoteLive: 'समाधान समयबाट',
      avgTimeNotePending: 'DB प्रतीक्षारत',
      wardsLabel: 'वडा',
      wardsNote: 'बुटवल १–१९',
      awaitingAssignLabel: 'तोक्न बाँकी',
      pendingVerifyLabel: 'प्रमाणीकरण बाँकी',
      officialNoticesLabel: 'सन्दर्भहरू',
    },
    notices: {
      unconfiguredBanner:
        'लाइभ गुनासो संख्या र विश्लेषणका लागि Supabase जडान गर्नुहोस्।',
      sourceDistinction:
        'आधिकारिक सन्दर्भ र नागरिक रिपोर्ट छुट्याइएको छ।',
      loading: 'लोड हुँदैछ…',
      error: 'लाइभ तथ्याङ्क लोड गर्न सकिएन।',
      sessionOnlyNote: 'यो सत्रका नमुना रिपोर्ट देखाइँदैछ।',
    },
    analytics: {
      sectionTitle: 'विश्लेषण',
      statusBreakdownTitle: 'अवस्था',
      categoryBreakdownTitle: 'वर्ग',
      wardHotspotsTitle: 'प्रमुख वडाहरू',
      noAnalyticsTitle: 'विश्लेषण डेटाबेस प्रतीक्षारत',
      noAnalyticsDesc:
        'Supabase जडान भएपछि अवस्था, वर्ग र वडा चार्ट देखिनेछन्।',
      filterHint: 'फिल्टर गर्न बार थिच्नुहोस्।',
      publishedReferencesTitle: 'आधिकारिक सन्दर्भहरू',
      seeAllInFeed: 'सबै हेर्नुहोस्',
    },
    workflow: {
      title: 'गुनासो ट्र्याकिङ कसरी व्यवस्थित छ',
    },
    feed: {
      searchPlaceholder: 'ट्र्याक आईडी (HB-2026-…), शीर्षक, स्थान वा स्रोत खोज्नुहोस्…',
      searchLabel: 'गुनासा र अद्यावधिक खोज्नुहोस्',
      categoryLabel: 'वर्ग',
      statusLabel: 'अवस्था',
      allCategories: 'सबै वर्ग',
      allStatuses: 'सबै अवस्था',
      sourceAll: 'सबै स्रोत',
      sourceCitizen: 'नागरिक रिपोर्ट',
      sourceOfficial: 'आधिकारिक सूचना',
      sourceInfra: 'सडक, फोहोर र पानी',
      showingRange: (start, end, total) => `${total} मध्ये ${start}–${end} देखाइँदैछ`,
      emptyTitle: 'कुनै मिल्ने गुनासो वा अद्यावधिक भेटिएन',
      emptyDesc: 'खोज शब्द हटाउनुहोस् वा स्रोत, वडा वा वर्ग फिल्टर परिवर्तन गर्नुहोस्।',
      pageIndicator: (page, totalPages) => `पृष्ठ ${page} / ${totalPages}`,
    },
    sourceLabels: {
      citizenReport: 'नागरिक रिपोर्ट',
      sessionReport: 'सत्र नमुना रिपोर्ट',
      officialNotice: 'आधिकारिक सन्दर्भ',
    },
    statusLabels: {
      submitted: 'दर्ता भएको',
      under_review: 'समीक्षामा',
      assigned: 'तोकिएको',
      in_progress: 'कार्य जारी',
      resolved: 'समाधान भयो',
      rejected: 'अस्वीकृत',
      notice: 'सूचना',
      active: 'सक्रिय',
      completed: 'सम्पन्न',
    },
  },
};
