import {
  DEMO_QUICK_ACTIONS,
  EMERGENCY_CONTACTS,
  OFFICIAL_BUTWAL_ESERVICE_URL,
  OFFICIAL_BUTWAL_PORTAL_URL,
  OFFICIAL_DAO_RUPANDEHI_URL,
  OFFICIAL_LUMBINI_OCMCM_URL,
  OFFICIAL_LUMBINI_PPC_URL,
} from '../data/demoData';
import {
  BUDGET_TRANSPARENCY_RECORDS,
  INITIAL_CIVIC_UPDATES,
  MUNICIPAL_DEPARTMENTS,
  NEWS_ARTICLES,
  PUBLIC_FACILITIES,
  PUBLIC_SERVICES,
  VERIFIED_CITY_FACTS,
} from '../data/phase2Data';
import { BUTWAL_WARDS, REFERENCE_LANDMARKS } from '../data/wards';
import type { Language, PageRoute, ServiceItem, ServiceProvider } from '../types/civic';
import { normalizeDevanagariDigits } from './language';
import {
  buildFallbackProviders,
  buildProviderUrl,
  buildServiceUrl,
  enrichServicesWithSlugs,
} from '../utils/serviceDirectoryLogic';
import type {
  GuideKnowledgeBundle,
  GuideKnowledgeDoc,
  GuideKnowledgeRoute,
  GuideLink,
} from './types';

/**
 * Authoritative registry of real routes in src/App.tsx.
 * Do not add invented URLs here.
 */
export const GUIDE_ROUTES: GuideKnowledgeRoute[] = [
  {
    id: 'home',
    href: '#/',
    title: { en: 'Home', ne: 'गृहपृष्ठ' },
    summary: {
      en: 'Main landing page with quick actions, hero search, city status strip, recent verified civic updates, and transparency overview.',
      ne: 'मुख्य पृष्ठ — द्रुत कार्यहरू, खोज, नगर स्थिति, पछिल्ला प्रमाणित सूचना र पारदर्शिता विवरण।',
    },
    access: 'public',
    keywords: ['home', 'start', 'welcome', 'main', 'overview', 'hamro butwal', 'portal', 'गृहपृष्ठ'],
  },
  {
    id: 'city',
    href: '#/city',
    title: { en: 'City & Wards 1–19', ne: 'नगर र वडा १–१९' },
    summary: {
      en: 'Butwal Sub-Metropolitan City profile, verified population/area facts, and directory of Wards 1–19 with verified ward chairpersons.',
      ne: 'बुटवल उपमहानगरपालिकाको परिचय, जनसंख्या/क्षेत्रफल तथ्य र वडा १–१९ को सूची।',
    },
    access: 'public',
    keywords: ['city', 'ward', 'wards', 'chairperson', 'population', 'area', 'butwal', 'tinau', 'वडा', 'नगर'],
  },
  {
    id: 'services',
    href: '#/services',
    title: { en: 'Services Directory', ne: 'सेवा निर्देशिका' },
    summary: {
      en: 'Browse verified municipal and district service providers and individual public services with required documents, fees notes, procedures, and official portal links.',
      ne: 'प्रमाणित नगर तथा जिल्ला सेवा प्रदायकहरू, आवश्यक कागजात, शुल्क नोट, प्रक्रिया र आधिकारिक लिङ्क।',
    },
    access: 'public',
    keywords: ['services', 'directory', 'provider', 'documents', 'fees', 'certificate', 'registration', 'office', 'सेवा'],
  },
  {
    id: 'explore',
    href: '#/explore',
    title: { en: 'Explore Map', ne: 'नक्सा अन्वेषण' },
    summary: {
      en: 'Interactive Leaflet map of Butwal orientation markers (municipal office, Hospital Line, Golpark, Tinau River corridor, emergency helplines) and ward filtering.',
      ne: 'बुटवलका सन्दर्भ चिन्ह र वडा फिल्टर सहितको अन्तरक्रियात्मक नक्सा।',
    },
    access: 'public',
    keywords: ['map', 'explore', 'location', 'landmark', 'golpark', 'milanchowk', 'kalikanagar', 'traffic chowk', 'yogikuti', 'नक्सा'],
  },
  {
    id: 'civic-connect',
    href: '#/civic-connect',
    title: { en: 'Civic Connect', ne: 'सिविक कनेक्ट' },
    summary: {
      en: 'Community hub combining verified civic updates, issue reporting entry points, and complaint tracking shortcuts.',
      ne: 'प्रमाणित नागरिक सूचना, समस्या रिपोर्ट गर्ने विकल्प र गुनासो ट्र्याकिङ केन्द्र।',
    },
    access: 'public',
    keywords: ['civic', 'connect', 'updates', 'report', 'community', 'issues', 'गुनासो', 'सिविक'],
  },
  {
    id: 'news',
    href: '#/news',
    title: { en: 'News & Official Notices', ne: 'समाचार र आधिकारिक सूचना' },
    summary: {
      en: 'Verified official government portal references for municipal notices, tenders, DAO Rupandehi, and Lumbini Province portals. Supports local bookmarks.',
      ne: 'नगर सूचना, बोलपत्र, जिल्ला प्रशासन र लुम्बिनी प्रदेशका प्रमाणित आधिकारिक पोर्टल सन्दर्भ।',
    },
    access: 'public',
    keywords: ['news', 'notices', 'tenders', 'announcement', 'bulletin', 'bookmark', 'सूचना', 'समाचार'],
  },
  {
    id: 'development',
    href: '#/development',
    title: { en: 'Development & Transparency', ne: 'विकास र पारदर्शिता' },
    summary: {
      en: 'Municipal transparency section linking to official annual budgets, ward allocations, procurement/audits, and Lumbini Province planning documents (no fabricated figures).',
      ne: 'वार्षिक बजेट, वडागत विनियोजन, सार्वजनिक खरिद तथा प्रदेश योजना सम्बन्धी आधिकारिक लिङ्कहरू।',
    },
    access: 'public',
    keywords: ['development', 'budget', 'projects', 'transparency', 'procurement', 'audit', 'विकास', 'बजेट'],
  },
  {
    id: 'about',
    href: '#/about',
    title: { en: 'About & Official Contacts', ne: 'परिचय र आधिकारिक सम्पर्क' },
    summary: {
      en: 'Independent platform disclaimer, data sources, privacy/terms/accessibility summaries, and verified official contacts for Butwal, DAO Rupandehi, and Lumbini Province.',
      ne: 'स्वतन्त्र प्लेटफर्म स्पष्टीकरण, डेटा स्रोत, गोपनीयता र प्रमाणित आधिकारिक सम्पर्क विवरण।',
    },
    access: 'public',
    keywords: ['about', 'contact', 'phone', 'email', 'disclaimer', 'privacy', 'accessibility', 'help', 'support', 'सम्पर्क', 'परिचय'],
  },
  {
    id: 'login',
    href: '#/login',
    title: { en: 'Log In', ne: 'लग इन' },
    summary: {
      en: 'Sign in with email and password (or Google OAuth when enabled in Supabase). Requires live Supabase configuration.',
      ne: 'इमेल र पासवर्ड (वा सक्षम भएमा Google) मार्फत लग इन गर्नुहोस्।',
    },
    access: 'auth',
    keywords: ['login', 'log in', 'sign in', 'signin', 'account', 'password', 'google', 'लगइन', 'खाता'],
  },
  {
    id: 'register',
    href: '#/register',
    title: { en: 'Register Account', ne: 'नयाँ खाता दर्ता' },
    summary: {
      en: 'Create a free citizen account (full name, email, 8+ char password). New accounts automatically receive the citizen role.',
      ne: 'नागरिक खाता बनाउनुहोस् (पूरा नाम, इमेल, ८+ अक्षरको पासवर्ड)।',
    },
    access: 'auth',
    keywords: ['register', 'signup', 'sign up', 'create account', 'new account', 'दर्ता', 'खाता'],
  },
  {
    id: 'forgot-password',
    href: '#/forgot-password',
    title: { en: 'Forgot Password', ne: 'पासवर्ड बिर्सनुभयो' },
    summary: {
      en: 'Request a password reset link by entering your registered email address (requires live Supabase Auth).',
      ne: 'दर्ता गरिएको इमेल राखेर पासवर्ड रिसेट लिङ्क मगाउनुहोस्।',
    },
    access: 'auth',
    keywords: ['forgot', 'reset', 'password', 'recover', 'locked out', 'पासवर्ड'],
  },
  {
    id: 'dashboard',
    href: '#/dashboard',
    title: { en: 'Citizen Dashboard', ne: 'नागरिक ड्यासबोर्ड' },
    summary: {
      en: 'Private workspace for signed-in citizens (and admins) to view their own submitted complaints, counts by status, and open complaint timelines.',
      ne: 'साइन इन गरेका नागरिकका लागि आफ्ना गुनासो र तिनको अवस्था हेर्ने निजी ड्यासबोर्ड।',
    },
    access: 'citizen_or_admin',
    keywords: ['dashboard', 'my complaints', 'track', 'status', 'history', 'citizen', 'ड्यासबोर्ड', 'गुनासो'],
  },
  {
    id: 'complaint-new',
    href: '#/complaints/new',
    title: { en: 'Submit Complaint', ne: 'गुनासो दर्ता गर्नुहोस्' },
    summary: {
      en: 'Persistent complaint submission form for signed-in citizens: title (6–160 chars), category, ward (1–19), location description (3–240 chars), description (15–3000 chars), optional Butwal map coordinates, and up to 4 private JPEG/PNG/WebP photos (max 5 MB each).',
      ne: 'साइन इन गरेका नागरिकका लागि स्थायी गुनासो दर्ता फारम (शीर्षक, वर्ग, वडा १–१९, स्थान, विवरण, नक्सा पिन र बढीमा ४ फोटो)।',
    },
    access: 'citizen_or_admin',
    keywords: ['submit', 'complaint', 'report', 'problem', 'issue', 'pothole', 'garbage', 'water', 'streetlight', 'drainage', 'traffic', 'photo', 'दर्ता', 'रिपोर्ट', 'समस्या'],
  },
  {
    id: 'profile',
    href: '#/profile',
    title: { en: 'Profile Settings', ne: 'प्रोफाइल सेटिङ' },
    summary: {
      en: 'Signed-in users (citizen, officer, or admin) can update their full name and optional phone number.',
      ne: 'साइन इन गरेका प्रयोगकर्ताले आफ्नो पूरा नाम र फोन नम्बर अद्यावधिक गर्न सक्छन्।',
    },
    access: 'authenticated',
    keywords: ['profile', 'settings', 'phone', 'name', 'account settings', 'प्रोफाइल'],
  },
];

const INTERNAL_PROTECTED_NOTE_DOCS: GuideKnowledgeDoc[] = [
  {
    id: 'wf-roles-overview',
    kind: 'workflow',
    title: 'Account Roles & Permissions on Hamro Butwal',
    content:
      'Hamro Butwal has four access levels: (1) Guest (no account needed) can browse all public pages, Wards 1–19, services directory, notices, map, and emergency numbers. (2) Citizen (self-registered at #/register) can submit persistent complaints at #/complaints/new, view their own complaints and timelines at #/dashboard, and edit their profile at #/profile. (3) Officer accounts are assigned by municipal admins (never self-assigned) to handle complaints within their assigned wards/departments in a private workspace. (4) Admin accounts manage verification, assignments, directory records, and audit logs. Private citizen records, complaints, and admin tools are strictly protected by Supabase Row Level Security (RLS) and are never accessible through this chat guide.',
    keywords: ['role', 'roles', 'permission', 'guest', 'citizen', 'officer', 'admin', 'access', 'rls', 'security', 'privacy', 'account'],
    link: {
      label: 'Log In',
      href: '#/login',
      route: 'login',
      description: 'Sign in to access your account workspace.',
    },
  },
  {
    id: 'wf-how-it-works',
    kind: 'workflow',
    title: 'How Hamro Butwal Works',
    content:
      'Hamro Butwal is an independent civic problem-solving platform for residents of Butwal Sub-Metropolitan City (Wards 1–19) — it is NOT the official municipal website (the official portal is https://butwalmun.gov.np). Visitors can browse verified ward info, municipal/district services, official notice portal links, emergency shortcodes, and the map in English or Nepali (use the language toggle button in the top header). There is also a global Search icon in the top header to search services, providers, notices, and wards. Live accounts and persistent complaint tracking require Supabase database configuration; without it, public browsing works normally and the Report Issue modal offers a session-only demo preview that is not sent to the municipality.',
    keywords: ['how', 'work', 'works', 'hamro butwal', 'independent', 'language', 'nepali', 'english', 'search', 'feature', 'features', 'guide', 'portal'],
    link: {
      label: 'About & Official Contacts',
      href: '#/about',
      route: 'about',
      description: 'Independent platform overview, data sources, and official contacts.',
    },
  },
  {
    id: 'wf-submit-complaint',
    kind: 'workflow',
    title: 'How to Submit a Complaint or Report a Civic Problem',
    content:
      'Step-by-step instructions to report a civic issue (roads, waste, drainage, water, streetlights, traffic, or infrastructure):\n' +
      '1. Log in (#/login) or create a citizen account (#/register). Guests cannot save persistent complaints.\n' +
      '2. Open the Submit Complaint page (#/complaints/new) — or click "Report Issue" in the top bar/hero to jump straight there.\n' +
      '3. Enter the required details: Title (6–160 characters), Category (roads, waste, drainage, water, streetlights, traffic, or infrastructure), Ward (1–19), Location/Landmark (3–240 characters), and Description (15–3000 characters).\n' +
      '4. Optionally pick a map pin within Butwal bounds (lat 27.55–27.85, lng 83.30–83.60) and attach up to 4 private photos (JPEG, PNG, or WebP, max 5 MB each).\n' +
      '5. Submit to receive a unique tracking ID (BTW-XXXX format). You can view progress anytime in your Citizen Dashboard (#/dashboard).\n' +
      'Important: Persistent submissions require Supabase to be configured. If Supabase is not configured, clicking "Report Issue" offers a session-only demo form whose records stay only in browser memory and are NOT sent to the municipality. For urgent emergencies (fire, flood, accident, medical), do NOT use the web form — call 100/101/102/103/1234 immediately.',
    keywords: ['report', 'submit', 'complaint', 'problem', 'issue', 'how to report', 'pothole', 'garbage', 'drainage', 'water', 'streetlight', 'traffic', 'photo', 'btw', 'गुनासो', 'रिपोर्ट'],
    link: {
      label: 'Submit Complaint',
      href: '#/complaints/new',
      route: 'complaint-new',
      description: 'Open the citizen complaint submission form (sign-in required).',
    },
  },
  {
    id: 'wf-track-complaint',
    kind: 'workflow',
    title: 'How to Track a Complaint',
    content:
      'Complaint status workflow follows 6 stages: submitted → under_review → assigned → in_progress → resolved (or rejected).\n' +
      '• Signed-in citizens: Open your Citizen Dashboard (#/dashboard) to see all your persistent complaints, status counts, and click any complaint to inspect its full timeline (#/complaints/<BTW-ID>).\n' +
      '• Tracking ID modal: Click "Track My Complaint ID" on the Home page or Footer to look up a BTW-XXXX ID from the current browser session demo.\n' +
      '• Privacy notice: This chat guide cannot look up private complaints, personal records, or another citizen\'s complaint. Every citizen can only see their own records when signed in.',
    keywords: ['track', 'tracking', 'status', 'where is my complaint', 'btw', 'timeline', 'resolved', 'in progress', 'pending', 'ट्र्याक'],
    link: {
      label: 'Citizen Dashboard',
      href: '#/dashboard',
      route: 'dashboard',
      description: 'Sign in to view your submitted complaints and status timelines.',
    },
  },
  {
    id: 'wf-account-auth',
    kind: 'workflow',
    title: 'Registration, Login, Password Reset & Profile Settings',
    content:
      '• Register (#/register): Enter your full name, email, and a password (at least 8 characters), then confirm your password. New accounts receive the citizen role automatically.\n' +
      '• Log in (#/login): Sign in with email and password (or Google OAuth if enabled on the Supabase project).\n' +
      '• Forgot password (#/forgot-password): Enter your registered email to request a password reset link, which opens the Reset Password screen.\n' +
      '• Profile settings (#/profile): Signed-in users can update their full name and optional phone number.\n' +
      'Note: If sign-in is temporarily unavailable, all public portal pages continue to work normally.',
    keywords: ['login', 'log in', 'sign in', 'register', 'sign up', 'account', 'forgot password', 'reset password', 'profile', 'google', 'oauth', 'लगइन', 'दर्ता', 'पासवर्ड'],
    link: {
      label: 'Log In',
      href: '#/login',
      route: 'login',
      description: 'Open the sign-in page.',
    },
  },
  {
    id: 'wf-find-ward',
    kind: 'workflow',
    title: 'How to Find Your Ward Information (Wards 1–19)',
    content:
      'Go to City & Wards (#/city) to browse all 19 wards of Butwal Sub-Metropolitan City, including approximate area hints and verified ward chairpersons (note: chairpersons for Wards 15, 17, 18, and 19 are intentionally left blank until confirmed from official municipal sources). You can also use the Ward selector in the top status strip to filter updates and the Explore Map (#/explore).',
    keywords: ['find ward', 'ward office', 'ward number', 'chairperson', 'my ward', 'wards 1-19', 'वडा'],
    link: {
      label: 'City & Wards 1–19',
      href: '#/city',
      route: 'city',
      description: 'Browse all 19 wards and verified details.',
    },
  },
  {
    id: 'wf-troubleshooting',
    kind: 'workflow',
    title: 'Website Troubleshooting & Common Issues',
    content:
      '• Login/Register button disabled or "database not configured" banner: Public browsing works without a backend, but accounts and persistent complaints require the site administrator to configure Supabase credentials.\n' +
      '• Complaint photo won\'t upload: Only JPEG, PNG, or WebP images up to 5 MB each (maximum 4 photos per complaint) are accepted.\n' +
      '• Map pin rejected: Optional coordinates must be within Butwal bounds (latitude 27.55–27.85, longitude 83.30–83.60).\n' +
      '• Cannot access a dashboard page: Dashboards require signing in with an authorized account role.\n' +
      '• Switch language: Use the नेपाली / EN toggle in the top header bar.',
    keywords: ['error', 'troubleshoot', 'not working', 'disabled', 'cannot login', 'upload failed', 'bug', 'help', 'issue with website', 'fix'],
    link: {
      label: 'About & Official Contacts',
      href: '#/about',
      route: 'about',
      description: 'View platform info and official municipal contact options.',
    },
  },
];

export function buildKnowledgeBundle(options?: {
  providers?: ServiceProvider[];
  services?: ServiceItem[];
  source?: 'supabase+local' | 'local';
}): GuideKnowledgeBundle {
  const services = options?.services
    ? enrichServicesWithSlugs(options.services)
    : enrichServicesWithSlugs(PUBLIC_SERVICES);
  const providers = options?.providers
    ? options.providers
    : buildFallbackProviders(MUNICIPAL_DEPARTMENTS, services, VERIFIED_CITY_FACTS.lastVerified);
  const source = options?.source ?? 'local';

  const allowedLinksByHref = new Map<string, GuideLink>();
  const localizedLabelsByHref = new Map<string, { en: string; ne: string }>();
  const validProviderSlugs = new Set<string>();
  const validServiceKeys = new Set<string>();
  const docs: GuideKnowledgeDoc[] = [];

  // 1. Routes
  for (const r of GUIDE_ROUTES) {
    const link: GuideLink = {
      label: r.title.en,
      href: r.href,
      route: r.id,
      description: r.summary.en,
    };
    allowedLinksByHref.set(r.href, link);
    localizedLabelsByHref.set(r.href, { en: r.title.en, ne: r.title.ne });
    docs.push({
      id: `route-${r.id}`,
      kind: 'route',
      title: `Page: ${r.title.en} (${r.href})`,
      content: `${r.summary.en} Access level: ${r.access}. Nepali title: ${r.title.ne}.`,
      keywords: r.keywords,
      link,
    });
  }

  // 2. Workflows & platform guides
  docs.push(...INTERNAL_PROTECTED_NOTE_DOCS);

  // 3. Service Providers
  const providerBySlug = new Map<string, ServiceProvider>();
  for (const p of providers) {
    if (!p.isPublished) continue;
    const slug = p.slug.trim().toLowerCase();
    validProviderSlugs.add(slug);
    providerBySlug.set(slug, p);
    const href = buildProviderUrl(slug);
    const link: GuideLink = {
      label: p.name.en,
      href,
      route: 'provider-detail',
      providerSlug: slug,
      description: p.officeAddress?.en ?? p.description.en.slice(0, 120),
    };
    allowedLinksByHref.set(href, link);
    localizedLabelsByHref.set(href, { en: p.name.en, ne: p.name.ne || p.name.en });

    const parts = [
      p.description.en,
      p.responsibleOrg ? `Responsible organization: ${p.responsibleOrg.en}.` : '',
      p.officeAddress ? `Address: ${p.officeAddress.en}.` : '',
      p.verifiedPhone ? `Phone: ${p.verifiedPhone}.` : '',
      p.verifiedEmail ? `Email: ${p.verifiedEmail}.` : '',
      p.openingHours ? `Hours: ${p.openingHours.en}.` : '',
      p.officialUrl ? `Official website: ${p.officialUrl}.` : '',
      p.lastVerified ? `Last verified: ${p.lastVerified}.` : '',
    ].filter(Boolean);

    docs.push({
      id: `provider-${slug}`,
      kind: 'provider',
      title: `Service Provider: ${p.name.en} (${href})`,
      content: `${parts.join(' ')} Nepali name: ${p.name.ne}.`,
      keywords: [
        slug.replace(/-/g, ' '),
        p.name.en.toLowerCase(),
        p.name.ne,
        ...p.categories.map((c) => c.replace(/_/g, ' ')),
        'provider',
        'office',
        'department',
      ],
      link,
    });
  }

  // 4. Published Service Offerings
  for (const s of services) {
    if (s.isPublished === false) continue;
    const providerSlug = (s.providerSlug ?? '').trim().toLowerCase();
    const serviceSlug = (s.slug ?? '').trim().toLowerCase();
    if (!providerSlug || !serviceSlug || !validProviderSlugs.has(providerSlug)) continue;

    validServiceKeys.add(`${providerSlug}/${serviceSlug}`);
    const href = buildServiceUrl(providerSlug, serviceSlug);
    const provider = providerBySlug.get(providerSlug);
    const link: GuideLink = {
      label: s.title.en,
      href,
      route: 'service-detail',
      providerSlug,
      serviceSlug,
      description: provider ? `${provider.name.en}` : s.departmentName.en,
    };
    allowedLinksByHref.set(href, link);
    localizedLabelsByHref.set(href, { en: s.title.en, ne: s.title.ne || s.title.en });

    const reqDocs =
      s.requiredDocuments && s.requiredDocuments.length > 0
        ? `Required documents: ${s.requiredDocuments.map((d) => d.en).join('; ')}.`
        : 'Required documents: Confirm exact checklist on the official portal or at the office.';

    const extraKeywords: string[] = [
      s.title.en.toLowerCase(),
      s.title.ne,
      s.category.replace(/_/g, ' '),
      s.departmentName.en.toLowerCase(),
      serviceSlug.replace(/-/g, ' '),
      providerSlug.replace(/-/g, ' '),
    ];
    // Add helpful everyday synonyms from actual descriptions
    if (s.id === 'srv-vital-reg' || serviceSlug.includes('vital') || serviceSlug.includes('civil')) {
      extraKeywords.push('birth', 'birth certificate', 'birth registration', 'death', 'marriage', 'migration', 'relationship', 'जन्म', 'विवाह', 'मृत्यु', 'बसाइँसराइ', 'घटना दर्ता');
    }
    if (s.id === 'srv-citizenship-nid' || serviceSlug.includes('citizenship')) {
      extraKeywords.push('citizenship', 'nid', 'national id', 'नागरिकता', 'परिचयपत्र', 'dao');
    }
    if (s.id === 'srv-epassport' || serviceSlug.includes('passport')) {
      extraKeywords.push('passport', 'e-passport', 'राहदानी');
    }
    if (s.id === 'srv-business-reg' || serviceSlug.includes('business')) {
      extraKeywords.push('business', 'shop', 'enterprise', 'license', 'renewal', 'व्यवसाय', 'दर्ता');
    }
    if (s.id === 'srv-waste-mgmt' || serviceSlug.includes('waste')) {
      extraKeywords.push('garbage', 'waste', 'trash', 'drain', 'drainage', 'फोहोर', 'ढल');
    }
    if (s.id === 'srv-water-utilities' || serviceSlug.includes('water')) {
      extraKeywords.push('water', 'pipe', 'leak', 'streetlight', 'light', 'dark', 'खानेपानी', 'बत्ती');
    }
    if (s.id === 'srv-education' || serviceSlug.includes('education')) {
      extraKeywords.push('school', 'scholarship', 'education', 'शिक्षा', 'छात्रवृत्ति');
    }
    if (s.id === 'srv-public-health' || serviceSlug.includes('health')) {
      extraKeywords.push('health', 'hospital', 'ambulance', 'immunization', 'स्वास्थ्य', 'खोप');
    }
    if (s.id === 'srv-agriculture' || serviceSlug.includes('agriculture')) {
      extraKeywords.push('agriculture', 'farmer', 'livestock', 'subsidy', 'कृषि', 'किसान');
    }
    if (s.id === 'srv-disaster' || serviceSlug.includes('disaster')) {
      extraKeywords.push('disaster', 'flood', 'landslide', 'fire', 'emergency', 'विपद', 'बाढी', 'पहिरो');
    }

    docs.push({
      id: `service-${providerSlug}-${serviceSlug}`,
      kind: 'service',
      title: `Service: ${s.title.en} (at ${href})`,
      content: [
        s.description.en,
        `Provider profile: ${provider?.name.en ?? s.departmentName.en} (${buildProviderUrl(providerSlug)}).`,
        `Service detail page: ${href}.`,
        s.eligibility ? `Eligibility: ${s.eligibility.en}` : '',
        reqDocs,
        `Fees note: ${s.feesNote.en}`,
        s.processingTime ? `Processing time: ${s.processingTime.en}` : '',
        `Procedure: ${s.procedure.en}`,
        s.onlineApplicationSupported && s.applicationUrl
          ? `Online application link: ${s.applicationUrl}.`
          : 'Online application through Hamro Butwal is not supported; check the official portal or visit the office.',
        s.officialUrl ? `Official URL: ${s.officialUrl}.` : '',
        s.verifiedContact ? `Verified contact: ${s.verifiedContact}.` : '',
      ]
        .filter(Boolean)
        .join(' '),
      keywords: extraKeywords,
      link,
    });
  }

  // 5. Wards 1–19
  const cityLink = allowedLinksByHref.get('#/city');
  for (const w of BUTWAL_WARDS) {
    const chairInfo = w.chairperson
      ? `Verified chairperson: ${w.chairperson}.`
      : 'Chairperson name: Not yet verified from official municipal sources (do NOT guess or invent).';
    docs.push({
      id: `ward-${w.number}`,
      kind: 'ward',
      title: `Butwal Ward ${w.number} (${w.label.ne})`,
      content: `Area hint: ${w.areaHint.en} (${w.areaHint.ne}). ${chairInfo} View the full directory on #/city.`,
      keywords: [
        `ward ${w.number}`,
        `ward-${w.number}`,
        `वडा ${w.number}`,
        w.label.ne,
        w.areaHint.en.toLowerCase(),
        w.chairperson?.toLowerCase() ?? '',
        'ward',
        'chairperson',
      ].filter(Boolean),
      link: cityLink,
    });
  }

  // 6. Verified City Facts & Landmarks
  docs.push({
    id: 'city-facts',
    kind: 'city_fact',
    title: 'Verified Facts About Butwal Sub-Metropolitan City',
    content: [
      `Official name: ${VERIFIED_CITY_FACTS.officialName.en} (${VERIFIED_CITY_FACTS.officialName.ne}).`,
      `Location: ${VERIFIED_CITY_FACTS.provinceDistrict.en}.`,
      `Office: ${VERIFIED_CITY_FACTS.officeAddress.en}. Phone: ${VERIFIED_CITY_FACTS.phone}. Email: ${VERIFIED_CITY_FACTS.email}. IT Email: ${VERIFIED_CITY_FACTS.itoEmail}.`,
      `Population: ${VERIFIED_CITY_FACTS.population.en}. Area: ${VERIFIED_CITY_FACTS.area.en}. Elevation: ${VERIFIED_CITY_FACTS.elevation.en}. Wards: ${VERIFIED_CITY_FACTS.wardsCount}.`,
      `Upgraded to Sub-Metropolitan City: ${VERIFIED_CITY_FACTS.upgradedDate.en}. Historical name: ${VERIFIED_CITY_FACTS.historicalName.en}. Major river: ${VERIFIED_CITY_FACTS.majorRiver.en}.`,
      `Boundaries: East ${VERIFIED_CITY_FACTS.boundaries.east.en}, West ${VERIFIED_CITY_FACTS.boundaries.west.en}, North ${VERIFIED_CITY_FACTS.boundaries.north.en}, South ${VERIFIED_CITY_FACTS.boundaries.south.en}.`,
      `Official portals: ${OFFICIAL_BUTWAL_PORTAL_URL}, ${OFFICIAL_BUTWAL_ESERVICE_URL}, ${OFFICIAL_DAO_RUPANDEHI_URL}, ${OFFICIAL_LUMBINI_OCMCM_URL}, ${OFFICIAL_LUMBINI_PPC_URL}.`,
      `Reference landmarks: ${REFERENCE_LANDMARKS.map((l) => `${l.name.en} (${l.wardHint})`).join(', ')}.`,
      `Last verified: ${VERIFIED_CITY_FACTS.lastVerified}.`,
    ].join(' '),
    keywords: ['butwal', 'population', 'area', 'boundary', 'boundaries', 'tinau', 'contact', 'phone', 'email', 'office', 'history', 'khasyauli', 'batauli', 'landmarks', 'golpark', 'traffic chowk', 'milanchowk', 'kalikanagar', 'yogikuti'],
    link: allowedLinksByHref.get('#/about'),
  });

  // 7. Emergency contacts
  docs.push({
    id: 'emergency-contacts',
    kind: 'emergency',
    title: 'Verified Nepal & Butwal Emergency Shortcodes',
    content: `${EMERGENCY_CONTACTS.map((c) => `${c.label.en} (${c.label.ne}): ${c.number}`).join(' | ')}. In urgent danger, fire, flooding, landslide, traffic emergency, or medical emergency, call immediately instead of using web forms. Hamro Butwal has NO live highway or disaster feed.`,
    keywords: ['emergency', 'police', 'fire', 'ambulance', 'traffic', 'siddhababa', 'child helpline', 'hello sarkar', 'women helpline', 'disaster', '100', '101', '102', '103', '1098', '1111', '1145', '1234', 'आपतकालीन', 'प्रहरी', 'दमकल', 'एम्बुलेन्स'],
    link: allowedLinksByHref.get('#/about'),
  });

  // 8. Quick Actions summary
  docs.push({
    id: 'quick-actions',
    kind: 'workflow',
    title: 'Home Page Resident Quick Actions',
    content: DEMO_QUICK_ACTIONS.map((a) => `${a.title.en}: ${a.summary.en}`).join(' | '),
    keywords: ['quick action', 'quick actions', 'siddhababa', 'transit', 'bus', 'lumbini', 'shortcuts'],
    link: allowedLinksByHref.get('#/'),
  });

  // 9. Published Civic Updates
  const civicConnectLink = allowedLinksByHref.get('#/civic-connect');
  for (const u of INITIAL_CIVIC_UPDATES) {
    docs.push({
      id: `update-${u.id}`,
      kind: 'update',
      title: `Update: ${u.title.en}`,
      content: `${u.shortDescription.en} ${u.fullDescription.en}`,
      keywords: ['update', 'notice', 'updates', u.category, u.title.en.toLowerCase()],
      link: civicConnectLink,
    });
  }

  // 10. Official News & Notices Directory
  const newsLink = allowedLinksByHref.get('#/news');
  for (const n of NEWS_ARTICLES) {
    docs.push({
      id: `news-${n.id}`,
      kind: 'news',
      title: `Official Notice Portal: ${n.title.en}`,
      content: `${n.summary.en} ${n.body.map((b) => b.en).join(' ')}`,
      keywords: ['news', 'notice', 'notices', 'tender', 'procurement', 'municipal notice', 'portal', n.category, n.title.en.toLowerCase()],
      link: newsLink,
    });
  }

  // 11. Budget & Transparency
  const devLink = allowedLinksByHref.get('#/development');
  docs.push({
    id: 'budget-transparency',
    kind: 'budget',
    title: 'Budget & Development Transparency (#/development)',
    content: `Official budget and development planning records link directly to government portals: ${BUDGET_TRANSPARENCY_RECORDS.map((b) => `${b.title.en} (${b.officialPortalUrl})`).join(' | ')}`,
    keywords: ['budget', 'money', 'spending', 'expenditure', 'procurement', 'tender', 'audit', 'development', 'project', 'projects', 'बजेट', 'विकास'],
    link: devLink,
  });

  // 12. Facilities & Map orientation
  const exploreLink = allowedLinksByHref.get('#/explore');
  docs.push({
    id: 'facilities-map',
    kind: 'facility',
    title: 'Public Facilities & Approximate Map Locations (#/explore)',
    content: `All map markers are labeled approximate pending official GIS data. Orientation markers: ${PUBLIC_FACILITIES.map((f) => `${f.name.en} (${f.areaLabel.en}): ${f.description.en}`).join(' | ')}`,
    keywords: ['map', 'pin', 'location', 'hospital line', 'golpark', 'tinau', 'office location', 'where is', 'नक्सा'],
    link: exploreLink,
  });

  return {
    routes: GUIDE_ROUTES,
    docs,
    allowedLinksByHref,
    localizedLabelsByHref,
    validProviderSlugs,
    validServiceKeys,
    source,
  };
}

const STOP_WORDS = new Set([
  'the', 'is', 'a', 'an', 'of', 'to', 'in', 'on', 'for', 'and', 'or', 'at', 'by',
  'i', 'me', 'my', 'we', 'can', 'do', 'does', 'how', 'what', 'where', 'when', 'who',
  'find', 'get', 'tell', 'about', 'please', 'help', 'with', 'from', 'this', 'that',
  'there', 'are', 'be', 'will', 'would', 'should', 'have', 'has', 'need', 'want',
]);

function tokenize(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

/**
 * Retrieves the most relevant verified knowledge docs for a given user message.
 * Always keeps context compact, deterministic, and grounded in actual site data.
 */
export function retrieveRelevantKnowledge(
  query: string,
  bundle: GuideKnowledgeBundle,
  options?: { currentRoute?: PageRoute; maxDocs?: number }
): GuideKnowledgeDoc[] {
  const maxDocs = options?.maxDocs ?? 10;
  const qNormalized = normalizeDevanagariDigits(query).toLowerCase();
  const tokens = tokenize(qNormalized);

  // Detect explicit ward number mentions in English, Romanized Nepali, or Devanagari (e.g. "ward 6", "wada 6", "वडा ६", "वडा 6")
  const wardMatch =
    qNormalized.match(/(?:ward|wada|वडा)\s*[-#:]?\s*(\d{1,2})/i) ??
    qNormalized.match(/(\d{1,2})\s*(?:no\.?|number|नम्बर)?\s*(?:ward|wada|वडा)/i);
  const mentionedWard = wardMatch ? Number.parseInt(wardMatch[1], 10) : null;

  const scored = bundle.docs.map((doc) => {
    let score = 0;
    const titleLower = doc.title.toLowerCase();
    const contentLower = doc.content.toLowerCase();

    if (mentionedWard !== null && doc.id === `ward-${mentionedWard}`) {
      score += 40;
    }

    // Phrase match against keywords
    for (const kw of doc.keywords) {
      const kwLower = kw.toLowerCase();
      if (!kwLower) continue;
      if (qNormalized.includes(kwLower)) {
        score += kwLower.includes(' ') ? 14 : 7;
      } else {
        for (const tok of tokens) {
          if (kwLower.includes(tok) && tok.length >= 3) {
            score += 3;
          }
        }
      }
    }

    // Token matches in title/content
    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 5;
      if (contentLower.includes(tok)) score += 1.5;
    }

    // Helpful multilingual intent boosts (English, Devanagari Nepali, and Romanized Nepali)
    if (
      /birth|death|marriage|migration|vital|janma|bibaha|mrityu|basaisarai|sifaris|जन्म|विवाह|मृत्यु|बसाइँसराइ|सिफारिस|घटना\s*दर्ता/.test(
        qNormalized
      )
    ) {
      if (doc.id.includes('vital') || doc.id.includes('civil') || doc.id === 'provider-butwal-municipal-executive') {
        score += 18;
      }
    }
    if (/citizenship|nagarikta|nid|passport|pasport|rahadani|नागरिकता|परिचयपत्र|राहदानी/.test(qNormalized)) {
      if (doc.id.includes('citizenship') || doc.id.includes('passport') || doc.id === 'provider-dao-rupandehi') {
        score += 18;
      }
    }
    if (
      /complaint|report|pothole|garbage|broken|leak|gunaso|samasya|fohor|bato|sadak|pani|batti|dhal|गुनासो|रिपोर्ट|समस्या|फोहोर|सडक|बाटो|खानेपानी|बत्ती|ढल/.test(
        qNormalized
      )
    ) {
      if (doc.id === 'wf-submit-complaint' || doc.id === 'route-complaint-new') score += 14;
      if (doc.id === 'wf-track-complaint') score += 6;
    }
    if (/track|status|btw|herne|khojne|ट्र्याक|स्थिति/.test(qNormalized)) {
      if (doc.id === 'wf-track-complaint' || doc.id === 'route-dashboard') score += 16;
    }
    if (/login|log in|sign in|register|signup|account|password|darta|khata|लगइन|दर्ता|खाता|पासवर्ड/.test(qNormalized)) {
      if (doc.id === 'wf-account-auth' || doc.id === 'wf-roles-overview') score += 14;
    }
    if (/notice|news|tender|suchana|samachar|bolpatra|सूचना|समाचार|बोलपत्र/.test(qNormalized)) {
      if (doc.kind === 'news' || doc.id === 'route-news') score += 10;
    }
    if (/service|sewa|सेवा/.test(qNormalized) && doc.kind === 'service') {
      score += 4;
    }
    if (/ward|wada|adhyaksha|chairperson|वडा|अध्यक्ष/.test(qNormalized)) {
      if (doc.id === 'wf-find-ward' || doc.id === 'route-city') score += 10;
    }
    if (/how does|what is hamro butwal|about|overview|features|kasto|ke ho|के हो|बारे/.test(qNormalized)) {
      if (doc.id === 'wf-how-it-works' || doc.id === 'city-facts') score += 14;
    }
    if (
      /emergency|police|fire|ambulance|traffic|disaster|prahari|damkal|aapatkalin|vipad|100|101|102|103|1234|आपतकालीन|प्रहरी|दमकल|एम्बुलेन्स|ट्राफिक|विपद/.test(
        qNormalized
      )
    ) {
      if (doc.id === 'emergency-contacts') score += 18;
    }
    if (/map|naksa|location|sthan|नक्सा|स्थान/.test(qNormalized)) {
      if (doc.id === 'facilities-map' || doc.id === 'route-explore') score += 14;
    }
    if (options?.currentRoute && doc.id === `route-${options.currentRoute}`) {
      score += 2;
    }

    return { doc, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const picked = scored.filter((item) => item.score > 0).slice(0, maxDocs).map((item) => item.doc);

  // Always include core orientation docs if nothing scored strongly
  if (picked.length < 3) {
    const defaults = ['wf-how-it-works', 'wf-submit-complaint', 'route-services', 'emergency-contacts'];
    for (const id of defaults) {
      if (picked.some((d) => d.id === id)) continue;
      const found = bundle.docs.find((d) => d.id === id);
      if (found) picked.push(found);
      if (picked.length >= 6) break;
    }
  }

  return picked;
}

/**
 * Formats the complete list of valid internal routes for the model prompt.
 * When lang === 'ne', uses Nepali route titles where available so link labels match UI language.
 */
export function formatAllowedRoutesList(
  bundle: GuideKnowledgeBundle,
  lang: Language = 'en'
): string {
  const lines: string[] = [];
  for (const link of bundle.allowedLinksByHref.values()) {
    const localized = bundle.localizedLabelsByHref?.get(link.href);
    const resolvedLabel =
      lang === 'ne'
        ? (localized?.ne || getSuggestedLabelForLang(link.route, 'ne') || link.label)
        : (localized?.en || link.label);
    lines.push(`- ${link.href} | "${resolvedLabel}"`);
  }
  return lines.join('\n');
}

/**
 * Strictly validates model-returned links against the real internal route/provider/service allowlist.
 * Drops any invented URL, external URL, javascript:/data: URI, or non-existent slug.
 */
export function validateGuideLinks(
  rawLinks: unknown,
  bundle: GuideKnowledgeBundle
): GuideLink[] {
  if (!Array.isArray(rawLinks)) return [];
  const seen = new Set<string>();
  const validated: GuideLink[] = [];

  for (const entry of rawLinks) {
    if (validated.length >= 4) break;
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const rawHref = typeof obj.href === 'string' ? obj.href.trim() : '';
    if (!rawHref.startsWith('#/')) continue;

    // Never allow javascript:, data:, or protocol-relative paths
    const lower = rawHref.toLowerCase();
    if (lower.includes('javascript:') || lower.includes('data:') || lower.startsWith('//')) {
      continue;
    }

    // Strip query fragments and normalize trailing slash (except root '#/')
    const withoutQuery = rawHref.split('?')[0];
    const normalizedHref =
      withoutQuery === '#/' ? '#/' : withoutQuery.replace(/\/+$/, '').toLowerCase();

    // Never expose admin or officer panels as direct navigation links from the guide
    if (normalizedHref === '#/admin' || normalizedHref === '#/officer') {
      continue;
    }

    const canonical = bundle.allowedLinksByHref.get(normalizedHref);
    if (!canonical) continue;
    if (seen.has(canonical.href)) continue;

    seen.add(canonical.href);
    const customLabel = typeof obj.label === 'string' ? obj.label.trim().slice(0, 64) : '';
    validated.push({
      ...canonical,
      label: customLabel || canonical.label,
    });
  }

  return validated;
}

export function getSuggestedLabelForLang(route: PageRoute, lang: Language): string {
  const found = GUIDE_ROUTES.find((r) => r.id === route);
  return found ? found.title[lang] : route;
}
