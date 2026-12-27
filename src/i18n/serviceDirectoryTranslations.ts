import type { Language } from '../types/civic';

export interface ServiceDirectoryTranslations {
  directory: {
    browseProvidersTab: string;
    browseServicesTab: string;
    searchPlaceholder: string;
    providersCountSingular: string;
    providersCountPlural: string;
    servicesCountSingular: string;
    servicesCountPlural: string;
    serviceListedSingular: string;
    serviceListedPlural: string;
    noServicesListedShort: string;
    viewProviderProfile: string;
    viewServiceDetails: string;
    verifiedBadge: string;
    emptyProviders: string;
    emptyServices: string;
    resetFilters: string;
    supabaseSyncedNote: string;
    localReferenceNote: string;
    clearSearchLabel: string;
  };
  provider: {
    backToDirectory: string;
    verifiedProviderBadge: string;
    lastVerifiedLabel: string;
    officeInfoHeading: string;
    responsibleOrgLabel: string;
    addressLabel: string;
    phoneLabel: string;
    emailLabel: string;
    hoursLabel: string;
    websiteLabel: string;
    visitOfficialPortal: string;
    notVerifiedAddress: string;
    notVerifiedPhone: string;
    notVerifiedEmail: string;
    notVerifiedHours: string;
    notVerifiedWebsite: string;
    availableServicesHeading: string;
    availableServicesSubtitle: string;
    noServicesEmptyTitle: string;
    noServicesEmptyBody: string;
    openServiceBtn: string;
    categoriesLabel: string;
    reportIssueCta: string;
    exploreMapCta: string;
    notFoundTitle: string;
    notFoundBody: string;
  };
  service: {
    backToProvider: string;
    backToDirectory: string;
    categoryLabel: string;
    responsibleUnitLabel: string;
    providerLabel: string;
    descriptionHeading: string;
    eligibilityHeading: string;
    eligibilityUnverified: string;
    documentsHeading: string;
    documentsEmpty: string;
    instructionsHeading: string;
    feesHeading: string;
    feesUnverified: string;
    processingTimeHeading: string;
    processingTimeUnverified: string;
    applicationAccessHeading: string;
    onlineSupportedTitle: string;
    onlineSupportedBody: string;
    onlineApplyLink: string;
    offlineOnlyTitle: string;
    offlineOnlyBody: string;
    verifiedContactLabel: string;
    visitOfficialSite: string;
    viewOnMap: string;
    viewProviderProfile: string;
    notFoundTitle: string;
    notFoundBody: string;
    guidanceDisclaimer: string;
  };
  admin: {
    navLabel: string;
    heading: string;
    subtitle: string;
    disclaimer: string;
    providersTab: string;
    servicesTab: string;
    addProviderBtn: string;
    editProviderHeading: string;
    addServiceBtn: string;
    editServiceHeading: string;
    publishedLabel: string;
    draftLabel: string;
    publishAction: string;
    unpublishAction: string;
    editAction: string;
    deleteAction: string;
    saveAction: string;
    cancelAction: string;
    confirmDeleteProvider: string;
    confirmDeleteService: string;
    emptyProviders: string;
    emptyServices: string;
    savedMessage: string;
    deletedMessage: string;
    unconfiguredNotice: string;
    fields: {
      slug: string;
      slugHint: string;
      nameEn: string;
      nameNe: string;
      orgEn: string;
      orgNe: string;
      descEn: string;
      descNe: string;
      iconKey: string;
      logoUrl: string;
      addressEn: string;
      addressNe: string;
      phone: string;
      email: string;
      hoursEn: string;
      hoursNe: string;
      officialUrl: string;
      verifiedCheckbox: string;
      publishedCheckbox: string;
      lastVerified: string;
      providerSelect: string;
      categorySelect: string;
      titleEn: string;
      titleNe: string;
      deptLabelEn: string;
      deptLabelNe: string;
      eligibilityEn: string;
      eligibilityNe: string;
      docsHint: string;
      docsEn: string;
      docsNe: string;
      feesEn: string;
      feesNe: string;
      processingEn: string;
      processingNe: string;
      procedureEn: string;
      procedureNe: string;
      onlineSupported: string;
      applicationUrl: string;
    };
  };
  drawerDirectoryLink: string;
}

export const SERVICE_DIRECTORY_TRANSLATIONS: Record<Language, ServiceDirectoryTranslations> = {
  en: {
    directory: {
      browseProvidersTab: 'Service Providers',
      browseServicesTab: 'All Services',
      searchPlaceholder: 'Search providers, services, or topics (e.g., citizenship, waste, passport)...',
      providersCountSingular: 'provider',
      providersCountPlural: 'providers',
      servicesCountSingular: 'service',
      servicesCountPlural: 'services',
      serviceListedSingular: 'service listed',
      serviceListedPlural: 'services listed',
      noServicesListedShort: 'Official portal reference',
      viewProviderProfile: 'View Provider Profile',
      viewServiceDetails: 'View Service Details',
      verifiedBadge: 'Verified Reference',
      emptyProviders: 'No service providers match your current search or category filter.',
      emptyServices: 'No public services match your current search or category filter.',
      resetFilters: 'Reset filters',
      supabaseSyncedNote: 'Directory synced with live database (published entries only).',
      localReferenceNote: 'Reference directory (verified public records).',
      clearSearchLabel: 'Clear search',
    },
    provider: {
      backToDirectory: 'Back to Services Directory',
      verifiedProviderBadge: 'Verified Official Reference',
      lastVerifiedLabel: 'Last verified',
      officeInfoHeading: 'Office & Contact Information',
      responsibleOrgLabel: 'Responsible Organization',
      addressLabel: 'Office Address',
      phoneLabel: 'Verified Phone',
      emailLabel: 'Verified Email',
      hoursLabel: 'Opening Hours',
      websiteLabel: 'Official Website',
      visitOfficialPortal: 'Visit Official Website',
      notVerifiedAddress: 'Exact street address not yet verified — confirm on the official portal.',
      notVerifiedPhone: 'No verified public phone number listed yet.',
      notVerifiedEmail: 'No verified public email listed yet.',
      notVerifiedHours: 'Opening hours not yet verified — confirm with the office directly.',
      notVerifiedWebsite: 'No official website link listed.',
      availableServicesHeading: 'Available Services',
      availableServicesSubtitle: 'Select an individual service to view required documents, fees guidance, and step-by-step instructions.',
      noServicesEmptyTitle: 'No individual services listed yet',
      noServicesEmptyBody: 'No verified step-by-step service procedures have been added for this provider yet. Please consult their official website for current announcements and services.',
      openServiceBtn: 'View Instructions',
      categoriesLabel: 'Service Categories',
      reportIssueCta: 'Report a Civic Issue',
      exploreMapCta: 'Open Explore Map',
      notFoundTitle: 'Service provider not found',
      notFoundBody: 'This provider profile does not exist or is not currently published.',
    },
    service: {
      backToProvider: 'Back to Provider Profile',
      backToDirectory: 'Services Directory',
      categoryLabel: 'Category',
      responsibleUnitLabel: 'Responsible Desk / Unit',
      providerLabel: 'Service Provider',
      descriptionHeading: 'Service Overview',
      eligibilityHeading: 'Eligibility',
      eligibilityUnverified: 'Eligibility rules are not separately recorded here — confirm directly with the responsible office or official portal.',
      documentsHeading: 'Required Documents',
      documentsEmpty: 'No verified document checklist is recorded here yet. Confirm required originals directly with the responsible office or Citizen Charter before visiting.',
      instructionsHeading: 'How to Access This Service',
      feesHeading: 'Official Fees',
      feesUnverified: 'Confirm current official fees directly with the responsible office or official portal.',
      processingTimeHeading: 'Processing Time',
      processingTimeUnverified: 'Processing timeline not yet verified — confirm directly at the responsible office.',
      applicationAccessHeading: 'How to Apply',
      onlineSupportedTitle: 'Official online portal available',
      onlineSupportedBody: 'Hamro Butwal does not collect applications directly. Continue to the official external portal to apply.',
      onlineApplyLink: 'Open Official Application Portal',
      offlineOnlyTitle: 'Visit or contact the responsible office',
      offlineOnlyBody: 'Online application is not supported on Hamro Butwal for this service. Please follow the instructions above and verify details with the office before visiting.',
      verifiedContactLabel: 'Verified Contact',
      visitOfficialSite: 'Visit Official Website',
      viewOnMap: 'View on Explore Map',
      viewProviderProfile: 'View Full Provider Profile',
      notFoundTitle: 'Service not found',
      notFoundBody: 'This service could not be found under the selected provider or is not currently published.',
      guidanceDisclaimer: 'Guidance reference only — verify current fees, required documents, and schedules directly with the official authority.',
    },
    admin: {
      navLabel: 'Services Directory',
      heading: 'Service Providers & Offerings',
      subtitle: 'Manage published municipal service providers, verified contact info, and individual service instructions.',
      disclaimer: 'Only publish verified information. Public visitors can only view records marked Published.',
      providersTab: 'Providers',
      servicesTab: 'Services',
      addProviderBtn: 'Add Provider',
      editProviderHeading: 'Edit Service Provider',
      addServiceBtn: 'Add Service',
      editServiceHeading: 'Edit Service Offering',
      publishedLabel: 'Published',
      draftLabel: 'Draft',
      publishAction: 'Publish',
      unpublishAction: 'Unpublish',
      editAction: 'Edit',
      deleteAction: 'Delete',
      saveAction: 'Save Record',
      cancelAction: 'Cancel',
      confirmDeleteProvider: 'Delete this provider and all services linked to it?',
      confirmDeleteService: 'Delete this service offering?',
      emptyProviders: 'No service providers found in the database yet. Apply Fix 004 or create one above.',
      emptyServices: 'No service offerings found in the database yet.',
      savedMessage: 'Saved successfully.',
      deletedMessage: 'Deleted successfully.',
      unconfiguredNotice: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY and run Fix 004 to manage the live directory.',
      fields: {
        slug: 'URL Slug',
        slugHint: 'Lowercase letters, numbers, and hyphens only (e.g., dao-rupandehi).',
        nameEn: 'Provider Name (English)',
        nameNe: 'Provider Name (Nepali)',
        orgEn: 'Responsible Organization (English)',
        orgNe: 'Responsible Organization (Nepali)',
        descEn: 'Description (English)',
        descNe: 'Description (Nepali)',
        iconKey: 'Representative Icon',
        logoUrl: 'Logo URL (optional https://)',
        addressEn: 'Office Address (English, optional)',
        addressNe: 'Office Address (Nepali, optional)',
        phone: 'Verified Phone (optional)',
        email: 'Verified Email (optional)',
        hoursEn: 'Opening Hours (English, optional)',
        hoursNe: 'Opening Hours (Nepali, optional)',
        officialUrl: 'Official Website URL (optional https://)',
        verifiedCheckbox: 'Verified official reference',
        publishedCheckbox: 'Published (visible to public)',
        lastVerified: 'Last Verified Date (YYYY-MM-DD)',
        providerSelect: 'Service Provider',
        categorySelect: 'Service Category',
        titleEn: 'Service Title (English)',
        titleNe: 'Service Title (Nepali)',
        deptLabelEn: 'Responsible Desk / Unit (English, optional)',
        deptLabelNe: 'Responsible Desk / Unit (Nepali, optional)',
        eligibilityEn: 'Eligibility (English, optional)',
        eligibilityNe: 'Eligibility (Nepali, optional)',
        docsHint: 'One document requirement per line. Leave blank if unverified.',
        docsEn: 'Required Documents (English, one per line)',
        docsNe: 'Required Documents (Nepali, one per line)',
        feesEn: 'Official Fees Guidance (English, optional)',
        feesNe: 'Official Fees Guidance (Nepali, optional)',
        processingEn: 'Processing Time (English, optional)',
        processingNe: 'Processing Time (Nepali, optional)',
        procedureEn: 'Application / Access Instructions (English)',
        procedureNe: 'Application / Access Instructions (Nepali)',
        onlineSupported: 'Official external online application supported',
        applicationUrl: 'Official Application URL (required if online supported)',
      },
    },
    drawerDirectoryLink: 'Browse Full Services Directory',
  },
  ne: {
    directory: {
      browseProvidersTab: 'सेवा प्रदायक निकाय',
      browseServicesTab: 'सबै सेवाहरू',
      searchPlaceholder: 'निकाय, सेवा वा विषय खोज्नुहोस् (जस्तै: नागरिकता, फोहोर, राहदानी)...',
      providersCountSingular: 'निकाय',
      providersCountPlural: 'निकायहरू',
      servicesCountSingular: 'सेवा',
      servicesCountPlural: 'सेवाहरू',
      serviceListedSingular: 'सेवा सूचीबद्ध',
      serviceListedPlural: 'सेवाहरू सूचीबद्ध',
      noServicesListedShort: 'आधिकारिक पोर्टल सन्दर्भ',
      viewProviderProfile: 'प्रदायक प्रोफाइल हेर्नुहोस्',
      viewServiceDetails: 'सेवा विवरण हेर्नुहोस्',
      verifiedBadge: 'प्रमाणित सन्दर्भ',
      emptyProviders: 'तपाईंको खोज वा श्रेणीसँग मिल्ने कुनै सेवा प्रदायक फेला परेन।',
      emptyServices: 'तपाईंको खोज वा श्रेणीसँग मिल्ने कुनै सेवा फेला परेन।',
      resetFilters: 'फिल्टर हटाउनुहोस्',
      supabaseSyncedNote: 'प्रत्यक्ष डेटाबेससँग जडित निर्देशिका (प्रकाशित विवरण मात्र)।',
      localReferenceNote: 'सन्दर्भ निर्देशिका (प्रमाणित सार्वजनिक अभिलेख)।',
      clearSearchLabel: 'खोज हटाउनुहोस्',
    },
    provider: {
      backToDirectory: 'सेवा निर्देशिकामा फर्कनुहोस्',
      verifiedProviderBadge: 'प्रमाणित आधिकारिक सन्दर्भ',
      lastVerifiedLabel: 'अन्तिम प्रमाणीकरण',
      officeInfoHeading: 'कार्यालय र सम्पर्क विवरण',
      responsibleOrgLabel: 'जिम्मेवार संस्था',
      addressLabel: 'कार्यालय ठेगाना',
      phoneLabel: 'प्रमाणित फोन',
      emailLabel: 'प्रमाणित इमेल',
      hoursLabel: 'कार्यालय समय',
      websiteLabel: 'आधिकारिक वेबसाइट',
      visitOfficialPortal: 'आधिकारिक वेबसाइट खोल्नुहोस्',
      notVerifiedAddress: 'सटीक ठेगाना हाल प्रमाणित छैन — आधिकारिक पोर्टलमा पुष्टि गर्नुहोस्।',
      notVerifiedPhone: 'हाल कुनै प्रमाणित सार्वजनिक फोन नम्बर सूचीबद्ध छैन।',
      notVerifiedEmail: 'हाल कुनै प्रमाणित सार्वजनिक इमेल सूचीबद्ध छैन।',
      notVerifiedHours: 'कार्यालय समय हाल प्रमाणित छैन — सिधै कार्यालयमा पुष्टि गर्नुहोस्।',
      notVerifiedWebsite: 'कुनै आधिकारिक वेबसाइट लिङ्क उपलब्ध छैन।',
      availableServicesHeading: 'उपलब्ध सेवाहरू',
      availableServicesSubtitle: 'आवश्यक कागजात, शुल्क मार्गदर्शन र सेवा लिने प्रक्रिया हेर्न कुनै सेवा छान्नुहोस्।',
      noServicesEmptyTitle: 'हाल व्यक्तिगत सेवा प्रक्रिया सूचीबद्ध छैन',
      noServicesEmptyBody: 'यस निकायका लागि विस्तृत सेवा प्रक्रिया हाल थपिएको छैन। अद्यावधिक सूचना र सेवाका लागि कृपया आधिकारिक वेबसाइट हेर्नुहोस्।',
      openServiceBtn: 'प्रक्रिया हेर्नुहोस्',
      categoriesLabel: 'सेवा श्रेणीहरू',
      reportIssueCta: 'नागरिक समस्या रिपोर्ट गर्नुहोस्',
      exploreMapCta: 'नक्सा खोल्नुहोस्',
      notFoundTitle: 'सेवा प्रदायक फेला परेन',
      notFoundBody: 'यो प्रदायक प्रोफाइल अवस्थित छैन वा हाल प्रकाशित गरिएको छैन।',
    },
    service: {
      backToProvider: 'प्रदायक प्रोफाइलमा फर्कनुहोस्',
      backToDirectory: 'सेवा निर्देशिका',
      categoryLabel: 'श्रेणी',
      responsibleUnitLabel: 'जिम्मेवार शाखा / डेस्क',
      providerLabel: 'सेवा प्रदायक निकाय',
      descriptionHeading: 'सेवा परिचय',
      eligibilityHeading: 'योग्यता',
      eligibilityUnverified: 'योग्यताको विवरण यहाँ अलग रूपमा राखिएको छैन — सम्बन्धित कार्यालय वा आधिकारिक पोर्टलमा पुष्टि गर्नुहोस्।',
      documentsHeading: 'आवश्यक कागजात',
      documentsEmpty: 'प्रमाणित कागजात सूची यहाँ राखिएको छैन। जानुअघि आधिकारिक नागरिक वडापत्र वा सम्बन्धित कार्यालयमा पुष्टि गर्नुहोस्।',
      instructionsHeading: 'सेवा लिने प्रक्रिया',
      feesHeading: 'आधिकारिक शुल्क',
      feesUnverified: 'आधिकारिक शुल्क सिधै सम्बन्धित कार्यालय वा पोर्टलमा पुष्टि गर्नुहोस्।',
      processingTimeHeading: 'लाग्ने समय',
      processingTimeUnverified: 'लाग्ने समय हाल प्रमाणित छैन — सम्बन्धित कार्यालयमा पुष्टि गर्नुहोस्।',
      applicationAccessHeading: 'आवेदन कसरी गर्ने',
      onlineSupportedTitle: 'आधिकारिक अनलाइन पोर्टल उपलब्ध',
      onlineSupportedBody: 'हाम्रो बुटवलले सिधै आवेदन लिँदैन। आवेदनका लागि आधिकारिक बाह्य पोर्टलमा जानुहोस्।',
      onlineApplyLink: 'आधिकारिक आवेदन पोर्टल खोल्नुहोस्',
      offlineOnlyTitle: 'सम्बन्धित कार्यालयमा सम्पर्क वा भ्रमण गर्नुहोस्',
      offlineOnlyBody: 'यो सेवाको लागि हाम्रो बुटवलमा अनलाइन आवेदन उपलब्ध छैन। कृपया माथिको निर्देशन अनुसार कार्यालयमा सम्पर्क गर्नुहोस्।',
      verifiedContactLabel: 'प्रमाणित सम्पर्क',
      visitOfficialSite: 'आधिकारिक वेबसाइट खोल्नुहोस्',
      viewOnMap: 'नक्सामा हेर्नुहोस्',
      viewProviderProfile: 'प्रदायकको पूर्ण प्रोफाइल हेर्नुहोस्',
      notFoundTitle: 'सेवा फेला परेन',
      notFoundBody: 'छानिएको प्रदायक अन्तर्गत यो सेवा फेला परेन वा हाल प्रकाशित छैन।',
      guidanceDisclaimer: 'मार्गदर्शन सन्दर्भ मात्र — हालको शुल्क, कागजात र समय आधिकारिक निकायसँग पुष्टि गर्नुहोस्।',
    },
    admin: {
      navLabel: 'सेवा निर्देशिका',
      heading: 'सेवा प्रदायक र सेवाहरू',
      subtitle: 'प्रकाशित नगर सेवा प्रदायक, प्रमाणित सम्पर्क विवरण र सेवा निर्देशनहरू व्यवस्थापन गर्नुहोस्।',
      disclaimer: 'प्रमाणित जानकारी मात्र प्रकाशित गर्नुहोस्। सर्वसाधारणले प्रकाशित (Published) अभिलेख मात्र देख्न सक्छन्।',
      providersTab: 'प्रदायकहरू',
      servicesTab: 'सेवाहरू',
      addProviderBtn: 'प्रदायक थप्नुहोस्',
      editProviderHeading: 'प्रदायक सम्पादन गर्नुहोस्',
      addServiceBtn: 'सेवा थप्नुहोस्',
      editServiceHeading: 'सेवा सम्पादन गर्नुहोस्',
      publishedLabel: 'प्रकाशित',
      draftLabel: 'मस्यौदा',
      publishAction: 'प्रकाशित गर्नुहोस्',
      unpublishAction: 'अप्रकाशित गर्नुहोस्',
      editAction: 'सम्पादन',
      deleteAction: 'हटाउनुहोस्',
      saveAction: 'सुरक्षित गर्नुहोस्',
      cancelAction: 'रद्द गर्नुहोस्',
      confirmDeleteProvider: 'यो प्रदायक र यससँग जोडिएका सबै सेवा हटाउने?',
      confirmDeleteService: 'यो सेवा हटाउने?',
      emptyProviders: 'डेटाबेसमा हाल कुनै सेवा प्रदायक छैन। Fix 004 लागू गर्नुहोस् वा माथिबाट थप्नुहोस्।',
      emptyServices: 'डेटाबेसमा हाल कुनै सेवा छैन।',
      savedMessage: 'सफलतापूर्वक सुरक्षित गरियो।',
      deletedMessage: 'सफलतापूर्वक हटाइयो।',
      unconfiguredNotice: 'Supabase सेटअप गरिएको छैन। प्रत्यक्ष निर्देशिका व्यवस्थापनका लागि VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY र Fix 004 प्रयोग गर्नुहोस्।',
      fields: {
        slug: 'URL स्लग',
        slugHint: 'साना अंग्रेजी अक्षर, अंक र हाइफन मात्र (जस्तै: dao-rupandehi)।',
        nameEn: 'प्रदायक नाम (अंग्रेजी)',
        nameNe: 'प्रदायक नाम (नेपाली)',
        orgEn: 'जिम्मेवार संस्था (अंग्रेजी)',
        orgNe: 'जिम्मेवार संस्था (नेपाली)',
        descEn: 'विवरण (अंग्रेजी)',
        descNe: 'विवरण (नेपाली)',
        iconKey: 'प्रतिनिधि आइकन',
        logoUrl: 'लोगो URL (ऐच्छिक https://)',
        addressEn: 'कार्यालय ठेगाना (अंग्रेजी, ऐच्छिक)',
        addressNe: 'कार्यालय ठेगाना (नेपाली, ऐच्छिक)',
        phone: 'प्रमाणित फोन (ऐच्छिक)',
        email: 'प्रमाणित इमेल (ऐच्छिक)',
        hoursEn: 'कार्यालय समय (अंग्रेजी, ऐच्छिक)',
        hoursNe: 'कार्यालय समय (नेपाली, ऐच्छिक)',
        officialUrl: 'आधिकारिक वेबसाइट URL (ऐच्छिक https://)',
        verifiedCheckbox: 'प्रमाणित आधिकारिक सन्दर्भ',
        publishedCheckbox: 'प्रकाशित (सार्वजनिक रूपमा देखिने)',
        lastVerified: 'अन्तिम प्रमाणीकरण मिति (YYYY-MM-DD)',
        providerSelect: 'सेवा प्रदायक',
        categorySelect: 'सेवा श्रेणी',
        titleEn: 'सेवा शीर्षक (अंग्रेजी)',
        titleNe: 'सेवा शीर्षक (नेपाली)',
        deptLabelEn: 'जिम्मेवार शाखा / डेस्क (अंग्रेजी, ऐच्छिक)',
        deptLabelNe: 'जिम्मेवार शाखा / डेस्क (नेपाली, ऐच्छिक)',
        eligibilityEn: 'योग्यता (अंग्रेजी, ऐच्छिक)',
        eligibilityNe: 'योग्यता (नेपाली, ऐच्छिक)',
        docsHint: 'प्रत्येक लाइनमा एक कागजात लेख्नुहोस्। अप्रमाणित भए खाली छोड्नुहोस्।',
        docsEn: 'आवश्यक कागजात (अंग्रेजी, प्रति लाइन एक)',
        docsNe: 'आवश्यक कागजात (नेपाली, प्रति लाइन एक)',
        feesEn: 'आधिकारिक शुल्क मार्गदर्शन (अंग्रेजी, ऐच्छिक)',
        feesNe: 'आधिकारिक शुल्क मार्गदर्शन (नेपाली, ऐच्छिक)',
        processingEn: 'लाग्ने समय (अंग्रेजी, ऐच्छिक)',
        processingNe: 'लाग्ने समय (नेपाली, ऐच्छिक)',
        procedureEn: 'आवेदन / सेवा लिने प्रक्रिया (अंग्रेजी)',
        procedureNe: 'आवेदन / सेवा लिने प्रक्रिया (नेपाली)',
        onlineSupported: 'आधिकारिक बाह्य अनलाइन आवेदन उपलब्ध छ',
        applicationUrl: 'आधिकारिक आवेदन URL (अनलाइन उपलब्ध भए अनिवार्य)',
      },
    },
    drawerDirectoryLink: 'पूर्ण सेवा निर्देशिका हेर्नुहोस्',
  },
};
