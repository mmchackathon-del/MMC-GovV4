import type { Language } from '../../types/civic';

export interface GuideStrings {
  title: string;
  subtitle: string;
  launcherLabel: string;
  launcherOpenAria: string;
  minimizedHint: string;
  minimizeAria: string;
  closeAria: string;
  resetAria: string;
  resetLabel: string;
  welcomeMessage: string;
  suggestedHeading: string;
  suggestedQuestions: string[];
  inputLabel: string;
  inputPlaceholder: string;
  sendAria: string;
  typingLabel: string;
  goToPage: string;
  retryBtn: string;
  outOfScopeBadge: string;
  disclaimerNote: string;
  charLimitHint: string;
  userLabel: string;
  assistantLabel: string;
  followUpHeading: string;
  authBadgeSignedIn: string;
  authBadgeGuest: string;
  networkError: string;
  endpointUnavailable: string;
  invalidResponseError: string;
  timeoutError: string;
  serverError: string;
  rateLimitedPrefix: string;
  quickActions: {
    openReportModal: string;
    openTrackModal: string;
  };
}

export const GUIDE_STRINGS: Record<Language, GuideStrings> = {
  en: {
    title: 'Hamro Butwal Guide',
    subtitle: 'Portal guide',
    launcherLabel: 'Guide',
    launcherOpenAria: 'Open Hamro Butwal Guide assistant',
    minimizedHint: 'Resume Hamro Butwal Guide',
    minimizeAria: 'Minimize guide window',
    closeAria: 'Close Hamro Butwal Guide',
    resetAria: 'Start a new conversation',
    resetLabel: 'New chat',
    welcomeMessage:
      'Namaste! Ask me about services, wards, notices, or reporting and tracking issues.',
    suggestedHeading: 'Quick prompts',
    suggestedQuestions: [
      'Find municipal services',
      'How do I report an issue?',
      'Track my complaint',
      'Find ward info',
    ],
    inputLabel: 'Ask Hamro Butwal Guide',
    inputPlaceholder: 'Ask a question…',
    sendAria: 'Send message',
    typingLabel: 'Preparing answer…',
    goToPage: 'Open',
    retryBtn: 'Retry',
    outOfScopeBadge: 'Outside portal scope',
    disclaimerNote: 'Do not share passwords or private IDs.',
    charLimitHint: 'Max 600 chars',
    userLabel: 'You',
    assistantLabel: 'Hamro Butwal Guide',
    followUpHeading: 'Follow-ups',
    authBadgeSignedIn: 'Signed in · Private data protected',
    authBadgeGuest: 'Guest · Public guidance',
    networkError:
      'Unable to reach the guide service right now. Please check your connection and try again.',
    endpointUnavailable:
      'The guide API endpoint is not available on this deployment. Please ask the site administrator to verify the /api/guide serverless function deployment.',
    invalidResponseError:
      'The guide service returned an unexpected response. Please try again in a moment.',
    timeoutError:
      'The guide service took too long to respond. Please try a shorter question or try again.',
    serverError:
      'The guide service encountered a temporary server error. Please try again in a moment.',
    rateLimitedPrefix: 'Please wait a moment before sending another question.',
    quickActions: {
      openReportModal: 'Report Issue',
      openTrackModal: 'Track ID',
    },
  },
  ne: {
    title: 'हाम्रो बुटवल गाइड',
    subtitle: 'पोर्टल गाइड',
    launcherLabel: 'गाइड',
    launcherOpenAria: 'हाम्रो बुटवल गाइड खोल्नुहोस्',
    minimizedHint: 'हाम्रो बुटवल गाइड फेरि खोल्नुहोस्',
    minimizeAria: 'गाइड सानो बनाउनुहोस्',
    closeAria: 'हाम्रो बुटवल गाइड बन्द गर्नुहोस्',
    resetAria: 'नयाँ कुराकानी सुरु गर्नुहोस्',
    resetLabel: 'नयाँ च्याट',
    welcomeMessage:
      'नमस्ते! सेवा, वडा, सूचना वा गुनासो रिपोर्ट र ट्र्याक बारे सोध्नुहोस्।',
    suggestedHeading: 'छिटो प्रश्नहरू',
    suggestedQuestions: [
      'नगर सेवाहरू खोज्नुहोस्',
      'समस्या कसरी रिपोर्ट गर्ने?',
      'गुनासो ट्र्याक गर्नुहोस्',
      'वडाको जानकारी खोज्नुहोस्',
    ],
    inputLabel: 'हाम्रो बुटवल गाइडलाई सोध्नुहोस्',
    inputPlaceholder: 'प्रश्न लेख्नुहोस्…',
    sendAria: 'सन्देश पठाउनुहोस्',
    typingLabel: 'जवाफ तयार हुँदैछ…',
    goToPage: 'खोल्नुहोस्',
    retryBtn: 'फेरि प्रयास',
    outOfScopeBadge: 'पोर्टल क्षेत्र बाहिर',
    disclaimerNote: 'पासवर्ड वा निजी विवरण नपठाउनुहोस्।',
    charLimitHint: 'बढीमा ६०० अक्षर',
    userLabel: 'तपाईं',
    assistantLabel: 'हाम्रो बुटवल गाइड',
    followUpHeading: 'थप प्रश्नहरू',
    authBadgeSignedIn: 'साइन इन · निजी विवरण सुरक्षित',
    authBadgeGuest: 'अतिथि · सार्वजनिक मार्गदर्शन',
    networkError:
      'अहिले गाइड सेवामा जडान हुन सकेन। कृपया इन्टरनेट जाँच गरी फेरि प्रयास गर्नुहोस्।',
    endpointUnavailable:
      'यो डिप्लोयमेन्टमा गाइड API एन्डपोइन्ट उपलब्ध छैन। कृपया प्रशासकलाई /api/guide डिप्लोयमेन्ट जाँच गर्न भन्नुहोस्।',
    invalidResponseError:
      'गाइड सेवाबाट अमान्य जवाफ प्राप्त भयो। कृपया केही क्षणपछि फेरि प्रयास गर्नुहोस्।',
    timeoutError:
      'गाइड सेवाबाट जवाफ आउन धेरै समय लाग्यो। कृपया छोटो प्रश्न सोध्नुहोस् वा फेरि प्रयास गर्नुहोस्।',
    serverError:
      'गाइड सेवामा अस्थायी सर्भर त्रुटि आयो। कृपया केही क्षणपछि फेरि प्रयास गर्नुहोस्।',
    rateLimitedPrefix: 'कृपया अर्को प्रश्न पठाउनुअघि केही क्षण पर्खनुहोस्।',
    quickActions: {
      openReportModal: 'समस्या रिपोर्ट',
      openTrackModal: 'आईडी ट्र्याक',
    },
  },
};
