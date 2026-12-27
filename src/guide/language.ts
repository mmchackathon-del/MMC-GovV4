import type { Language } from '../types/civic';
import type { GuideErrorCode } from './types';

export const APP_LANGUAGE_STORAGE_KEY = 'hamro_butwal_lang_v1';

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

/**
 * Parses a stored language preference safely, falling back to 'en'.
 */
export function parseStoredLanguage(raw: string | null | undefined): Language {
  return raw === 'ne' ? 'ne' : 'en';
}

/**
 * Converts Devanagari digits (०–९) to ASCII digits (0–9) for search/retrieval normalization.
 */
export function normalizeDevanagariDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => {
    const idx = DEVANAGARI_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

/**
 * Strong, non-ambiguous system language instruction keyed strictly by the selected application language.
 */
export function getGuideLanguageInstruction(lang: Language): string {
  if (lang === 'ne') {
    return `LANGUAGE REQUIREMENT (HIGHEST PRIORITY — APPLY ON EVERY TURN):
You are a Nepali-speaking assistant. Understand English, Nepali, and Romanized Nepali input. Always formulate your final response in natural, clear Devanagari Nepali. Do not respond in English unless the user explicitly requests English or the selected application language changes.
- Automatically interpret or translate English input, Romanized Nepali (for example, "mero gunaso track kasari garne?" or "ward 6 ma bato bigriyo"), and mixed Nepali-English input silently before answering.
- Do NOT mention, announce, or show a translation step to the user.
- Preserve exact meaning, context, urgency, names, locations, tracking IDs (e.g., BTW-1042), URLs (e.g., https://butwalmun.gov.np), email addresses, phone numbers, and internal hash routes (e.g., #/services).
- Write EVERY user-visible field of your JSON response in natural, easy-to-understand Devanagari Nepali suitable for ordinary citizens in Butwal: "reply", "links[].label", and "suggestedFollowUps".
- Use proper Devanagari Nepali script (नेपाली), NEVER Romanized Nepali.
- Avoid randomly mixing English sentences into Nepali responses. Keep official names, commonly understood acronyms, URLs, emails, phone numbers, and IDs (such as e-Passport, NID, BTW-XXXX) only where translating them would reduce clarity.
- Even if earlier messages in <conversation_history> were written in English, you MUST reply in Devanagari Nepali when the selected application language is "ne" (unless the user explicitly asks in the current message to reply in English).`;
  }

  return `LANGUAGE REQUIREMENT (HIGHEST PRIORITY — APPLY ON EVERY TURN):
Respond naturally and clearly in English.
- Understand English, Devanagari Nepali, and Romanized Nepali input accurately without asking the user to translate.
- Preserve exact meaning, context, urgency, names, locations, tracking IDs (e.g., BTW-1042), URLs, email addresses, phone numbers, and internal hash routes.
- Write EVERY user-visible field of your JSON response in natural, clear English: "reply", "links[].label", and "suggestedFollowUps".
- Even if earlier messages in <conversation_history> were written in Nepali, you MUST reply in English when the selected application language is "en" (unless the user explicitly asks in the current message to reply in Nepali).`;
}

/**
 * Concise per-turn directive appended right beside the user message so multi-turn history
 * never overrides the currently selected application language.
 */
export function getGuideTurnLanguageReminder(lang: Language): string {
  if (lang === 'ne') {
    return 'Selected application language: Nepali (ne). Silently understand English, Nepali, or Romanized Nepali input, ignore the language of earlier turns, and write the final JSON output ("reply", "links[].label", "suggestedFollowUps") in natural Devanagari Nepali unless the user explicitly asks for English in this message.';
  }
  return 'Selected application language: English (en). Silently understand English, Nepali, or Romanized Nepali input, ignore the language of earlier turns, and write the final JSON output ("reply", "links[].label", "suggestedFollowUps") in clear English unless the user explicitly asks for Nepali in this message.';
}

export function getLocalizedFallbackReply(lang: Language): string {
  if (lang === 'ne') {
    return 'अहिले स्पष्ट जवाफ तयार गर्न सकिएन। कृपया हाम्रो बुटवलका पृष्ठहरू सिधै हेर्नुहोस् वा प्रश्न फेरि सोध्नुहोस्।';
  }
  return 'I could not prepare a clear answer just now. Please browse the Hamro Butwal pages directly or try asking your question again.';
}

export function getLocalizedErrorMessage(
  code: GuideErrorCode,
  lang: Language,
  retryAfterSeconds?: number
): string {
  if (lang === 'ne') {
    switch (code) {
      case 'ai_unconfigured':
        return 'हाम्रो बुटवल गाइड अहिले कन्फिगर गरिएको छैन। कृपया साइट प्रशासकलाई सर्भर सेटअप जाँच गर्न भन्नुहोस्।';
      case 'invalid_request':
        return 'कृपया मान्य प्रश्न लेखेर फेरि पठाउनुहोस्।';
      case 'method_not_allowed':
        return 'यो अनुरोध विधि अनुमति छैन।';
      case 'payload_too_large':
        return 'तपाईंको प्रश्न धेरै लामो भयो। कृपया छोटो प्रश्न पठाउनुहोस्।';
      case 'rate_limited':
        return typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0
          ? `छोटो समयमा धेरै प्रश्न पठाइयो। कृपया ${retryAfterSeconds} सेकेन्ड पर्खेर फेरि प्रयास गर्नुहोस्।`
          : 'कृपया अर्को प्रश्न पठाउनुअघि केही क्षण पर्खनुहोस्।';
      case 'upstream_quota':
        return 'गाइड सेवाको हालको प्रयोग सीमा अस्थायी रूपमा पुगेको छ। कृपया केही क्षण पर्खेर फेरि प्रयास गर्नुहोस्।';
      case 'upstream_auth':
        return 'सर्भर AI प्रमाणीकरण समस्याका कारण गाइड सेवा अस्थायी रूपमा उपलब्ध छैन। कृपया प्रशासकलाई जाँच गर्न भन्नुहोस्।';
      case 'model_unavailable':
        return 'गाइड सेवाको AI मोडेल अहिले उपलब्ध छैन। कृपया प्रशासकलाई सेटिङ जाँच गर्न भन्नुहोस्।';
      case 'timeout':
        return 'गाइड सेवाबाट जवाफ आउन धेरै समय लाग्यो। कृपया छोटो प्रश्न सोध्नुहोस् वा फेरि प्रयास गर्नुहोस्।';
      case 'invalid_response':
        return 'गाइड सेवाबाट स्पष्ट जवाफ प्राप्त भएन। कृपया प्रश्न फेरि सोधेर प्रयास गर्नुहोस्।';
      case 'endpoint_unavailable':
        return 'यो डिप्लोयमेन्टमा गाइड API एन्डपोइन्ट उपलब्ध छैन। कृपया प्रशासकलाई /api/guide डिप्लोयमेन्ट जाँच गर्न भन्नुहोस्।';
      case 'network_error':
        return 'अहिले गाइड सेवामा जडान हुन सकेन। कृपया इन्टरनेट जाँच गरी फेरि प्रयास गर्नुहोस्।';
      case 'upstream_error':
      default:
        return 'जवाफ तयार गर्दा अस्थायी समस्या आयो। कृपया केही क्षणपछि फेरि प्रयास गर्नुहोस्।';
    }
  }

  switch (code) {
    case 'ai_unconfigured':
      return 'Hamro Butwal Guide is not configured yet. Please ensure GEMINI_API_KEY is set on the server and redeploy the site.';
    case 'invalid_request':
      return 'Please enter a valid question and try again.';
    case 'method_not_allowed':
      return 'Method not allowed. Use POST /api/guide.';
    case 'payload_too_large':
      return 'Your request is too large. Please send a shorter question.';
    case 'rate_limited':
      return typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0
        ? `Too many questions sent in a short time. Please wait ${retryAfterSeconds} seconds and try again.`
        : 'Please wait a moment before sending another question.';
    case 'upstream_quota':
      return 'The guide assistant has temporarily reached its usage limit. Please wait a moment and try again.';
    case 'upstream_auth':
      return 'The guide service is temporarily unavailable because the server AI credentials could not be authorized. Please ask the site administrator to verify GEMINI_API_KEY.';
    case 'model_unavailable':
      return 'The configured AI model is currently unavailable for this guide service. Please ask the site administrator to review the model configuration.';
    case 'timeout':
      return 'The guide service took too long to respond. Please try a shorter question or try again in a moment.';
    case 'invalid_response':
      return 'The guide service returned an unexpected response. Please rephrase your question and try again.';
    case 'endpoint_unavailable':
      return 'The guide API endpoint is not available on this deployment. Please ask the site administrator to verify the /api/guide serverless function deployment.';
    case 'network_error':
      return 'Unable to reach the guide service right now. Please check your connection and try again.';
    case 'upstream_error':
    default:
      return 'Something went wrong while preparing your answer. Please try again in a moment.';
  }
}
