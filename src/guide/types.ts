import type { Language, PageRoute } from '../types/civic';

export interface GuideLink {
  label: string;
  href: string; // Always an internal hash route like "#/services/dao-rupandehi"
  route: PageRoute;
  providerSlug?: string;
  serviceSlug?: string;
  description?: string;
}

export interface GuideChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface GuideApiRequest {
  message: string;
  history?: GuideChatTurn[];
  lang?: Language;
  currentRoute?: PageRoute;
  hasAccountSession?: boolean; // UI context hint only — never trusted for authorization
}

export interface GuideApiSuccessResponse {
  reply: string;
  links: GuideLink[];
  suggestedFollowUps: string[];
  inScope: boolean;
  knowledgeSource: 'supabase+local' | 'local';
}

export type GuideErrorCode =
  | 'ai_unconfigured'
  | 'invalid_request'
  | 'method_not_allowed'
  | 'payload_too_large'
  | 'rate_limited'
  | 'upstream_quota'
  | 'upstream_auth'
  | 'model_unavailable'
  | 'timeout'
  | 'invalid_response'
  | 'endpoint_unavailable'
  | 'upstream_error'
  | 'network_error';

export interface GuideApiErrorResponse {
  error: string;
  code: GuideErrorCode;
  retryAfterSeconds?: number;
}

export interface GuideKnowledgeRoute {
  id: PageRoute;
  href: string;
  title: { en: string; ne: string };
  summary: { en: string; ne: string };
  access: 'public' | 'auth' | 'citizen_or_admin' | 'officer' | 'admin' | 'authenticated';
  keywords: string[];
}

export interface GuideKnowledgeDoc {
  id: string;
  kind:
    | 'route'
    | 'provider'
    | 'service'
    | 'ward'
    | 'emergency'
    | 'workflow'
    | 'update'
    | 'news'
    | 'city_fact'
    | 'budget'
    | 'facility';
  title: string;
  content: string;
  keywords: string[];
  link?: GuideLink;
}

export interface GuideKnowledgeBundle {
  routes: GuideKnowledgeRoute[];
  docs: GuideKnowledgeDoc[];
  allowedLinksByHref: Map<string, GuideLink>;
  localizedLabelsByHref?: Map<string, { en: string; ne: string }>;
  validProviderSlugs: Set<string>;
  validServiceKeys: Set<string>; // `${providerSlug}/${serviceSlug}`
  source: 'supabase+local' | 'local';
}
