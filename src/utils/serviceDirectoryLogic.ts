import type {
  Department,
  Language,
  ServiceCategory,
  ServiceItem,
  ServiceProvider,
  ServiceProviderIconKey,
} from '../types/civic';
import { sanitizeExternalUrl } from './civicLogic';

export const DEPARTMENT_SLUG_MAP: Readonly<Record<string, string>> = {
  'dept-executive': 'butwal-municipal-executive',
  'dept-dao-rupandehi': 'dao-rupandehi',
  'dept-lumbini-ocmcm': 'lumbini-ocmcm',
  'dept-lumbini-ppc': 'lumbini-ppc',
};

const DEPARTMENT_ICON_MAP: Readonly<Record<string, ServiceProviderIconKey>> = {
  'dept-executive': 'landmark',
  'dept-dao-rupandehi': 'shield',
  'dept-lumbini-ocmcm': 'building',
  'dept-lumbini-ppc': 'compass',
};

const DEPARTMENT_RESPONSIBLE_ORG: Readonly<Record<string, { en: string; ne: string }>> = {
  'dept-executive': {
    en: 'Butwal Sub-Metropolitan City',
    ne: 'बुटवल उपमहानगरपालिका',
  },
  'dept-dao-rupandehi': {
    en: 'Ministry of Home Affairs, Government of Nepal',
    ne: 'गृह मन्त्रालय, नेपाल सरकार',
  },
  'dept-lumbini-ocmcm': {
    en: 'Government of Lumbini Province',
    ne: 'लुम्बिनी प्रदेश सरकार',
  },
  'dept-lumbini-ppc': {
    en: 'Government of Lumbini Province',
    ne: 'लुम्बिनी प्रदेश सरकार',
  },
};

export const SERVICE_SLUG_MAP: Readonly<Record<string, string>> = {
  'srv-vital-reg': 'civil-registration-vital-records',
  'srv-citizenship-nid': 'citizenship-national-id',
  'srv-epassport': 'epassport-issuance-renewal',
  'srv-business-reg': 'local-business-registration',
  'srv-public-health': 'public-health-emergency-access',
  'srv-education': 'education-scholarship-notices',
  'srv-waste-mgmt': 'solid-waste-drainage-coordination',
  'srv-disaster': 'disaster-response-helplines',
  'srv-agriculture': 'agriculture-livestock-support',
  'srv-water-utilities': 'drinking-water-streetlight-issues',
};

export function slugifyServiceIdentifier(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function buildServicesUrl(): string {
  return '#/services';
}

export function buildProviderUrl(providerSlug: string): string {
  return `#/services/${encodeURIComponent(providerSlug.trim().toLowerCase())}`;
}

export function buildServiceUrl(providerSlug: string, serviceSlug: string): string {
  return `#/services/${encodeURIComponent(providerSlug.trim().toLowerCase())}/${encodeURIComponent(
    serviceSlug.trim().toLowerCase()
  )}`;
}

export type ParsedServiceHash =
  | { kind: 'directory' }
  | { kind: 'provider'; providerSlug: string }
  | { kind: 'service'; providerSlug: string; serviceSlug: string };

/**
 * Parses `#/services`, `#/services/:providerSlug`, or `#/services/:providerSlug/:serviceSlug`.
 * Returns null if the hash path is not under `/services`.
 */
export function parseServiceHash(rawPath: string): ParsedServiceHash | null {
  const cleaned = rawPath.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');
  const lower = cleaned.toLowerCase();
  if (lower === 'services') {
    return { kind: 'directory' };
  }
  if (!lower.startsWith('services/')) {
    return null;
  }

  const segments = cleaned
    .slice('services/'.length)
    .split('/')
    .map((seg) => {
      try {
        return decodeURIComponent(seg).trim().toLowerCase();
      } catch {
        return seg.trim().toLowerCase();
      }
    })
    .filter(Boolean);

  if (segments.length === 0) return { kind: 'directory' };
  if (segments.length === 1) return { kind: 'provider', providerSlug: segments[0] };
  return { kind: 'service', providerSlug: segments[0], serviceSlug: segments[1] };
}

/**
 * Derives verified fallback ServiceProvider records directly from the existing
 * static `MUNICIPAL_DEPARTMENTS` and `PUBLIC_SERVICES` records without inventing data.
 */
export function buildFallbackProviders(
  departments: Department[],
  services: ServiceItem[],
  lastVerified: string
): ServiceProvider[] {
  return departments.map((dept, idx) => {
    const slug = DEPARTMENT_SLUG_MAP[dept.id] ?? slugifyServiceIdentifier(dept.id);
    const matchedCategories = Array.from(
      new Set(services.filter((s) => s.departmentId === dept.id).map((s) => s.category))
    );
    return {
      id: dept.id,
      slug,
      legacyDepartmentId: dept.id,
      name: dept.name,
      responsibleOrg: DEPARTMENT_RESPONSIBLE_ORG[dept.id] ?? dept.name,
      description: dept.description,
      iconKey: DEPARTMENT_ICON_MAP[dept.id] ?? 'landmark',
      logoUrl: null,
      officeAddress: dept.locationNote,
      verifiedPhone: dept.verifiedPhone ?? null,
      verifiedEmail: dept.verifiedEmail ?? null,
      openingHours: dept.officeHours ?? null,
      officialUrl: dept.officialUrl ?? null,
      categories: matchedCategories,
      isVerified: dept.isVerified,
      isPublished: true,
      lastVerified,
      sourceNote: null,
      sortOrder: (idx + 1) * 10,
    };
  });
}

/**
 * Enriches static `ServiceItem` records with stable URL slugs and provider slugs
 * while keeping every original field untouched.
 */
export function enrichServicesWithSlugs(services: ServiceItem[]): ServiceItem[] {
  return services.map((srv, idx) => ({
    ...srv,
    slug: srv.slug ?? SERVICE_SLUG_MAP[srv.id] ?? slugifyServiceIdentifier(srv.title.en || srv.id),
    providerId: srv.providerId ?? srv.departmentId,
    providerSlug:
      srv.providerSlug ??
      DEPARTMENT_SLUG_MAP[srv.departmentId] ??
      slugifyServiceIdentifier(srv.departmentId),
    onlineApplicationSupported: srv.onlineApplicationSupported ?? false,
    isPublished: srv.isPublished ?? true,
    sortOrder: srv.sortOrder ?? (idx + 1) * 10,
  }));
}

export function getServicesForProvider(
  services: ServiceItem[],
  provider: Pick<ServiceProvider, 'id' | 'slug' | 'legacyDepartmentId'>
): ServiceItem[] {
  return services.filter(
    (s) =>
      s.providerSlug === provider.slug ||
      s.providerId === provider.id ||
      (provider.legacyDepartmentId && s.departmentId === provider.legacyDepartmentId)
  );
}

export function findProviderBySlug(
  providers: ServiceProvider[],
  slug: string
): ServiceProvider | null {
  const target = slug.trim().toLowerCase();
  if (!target) return null;
  return providers.find((p) => p.slug.toLowerCase() === target) ?? null;
}

export function findServiceBySlugs(
  providers: ServiceProvider[],
  services: ServiceItem[],
  providerSlug: string,
  serviceSlug: string
): { provider: ServiceProvider; service: ServiceItem } | null {
  const provider = findProviderBySlug(providers, providerSlug);
  if (!provider) return null;
  const targetService = serviceSlug.trim().toLowerCase();
  if (!targetService) return null;
  const offered = getServicesForProvider(services, provider);
  const service = offered.find((s) => (s.slug ?? '').toLowerCase() === targetService) ?? null;
  if (!service) return null;
  return { provider, service };
}

/**
 * Filters providers by service category and search query across provider name,
 * description, responsible org, office address, and offered service titles.
 */
export function filterProviders(
  providers: ServiceProvider[],
  services: ServiceItem[],
  category: ServiceCategory | 'all',
  query: string,
  lang: Language
): ServiceProvider[] {
  const q = query.trim().toLowerCase();
  return providers.filter((provider) => {
    const providerServices = getServicesForProvider(services, provider);
    const matchesCategory =
      category === 'all' ||
      provider.categories.includes(category) ||
      providerServices.some((s) => s.category === category);
    if (!matchesCategory) return false;
    if (!q) return true;

    const haystack = [
      provider.name[lang],
      provider.name.en,
      provider.description[lang],
      provider.description.en,
      provider.responsibleOrg?.[lang] ?? '',
      provider.responsibleOrg?.en ?? '',
      provider.officeAddress?.[lang] ?? '',
      provider.officeAddress?.en ?? '',
      ...providerServices.flatMap((s) => [s.title[lang], s.title.en]),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

export interface ProviderFormInput {
  slug: string;
  nameEn: string;
  nameNe: string;
  descriptionEn: string;
  descriptionNe: string;
  officialUrl?: string;
  logoUrl?: string;
  verifiedEmail?: string;
}

export function validateProviderForm(
  input: ProviderFormInput
): Partial<Record<keyof ProviderFormInput, 'required' | 'invalid' | 'tooShort'>> {
  const errors: Partial<Record<keyof ProviderFormInput, 'required' | 'invalid' | 'tooShort'>> = {};
  const slug = input.slug.trim().toLowerCase();
  if (!slug) errors.slug = 'required';
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 2) errors.slug = 'invalid';

  if (input.nameEn.trim().length < 2) errors.nameEn = input.nameEn.trim() ? 'tooShort' : 'required';
  if (input.nameNe.trim().length < 2) errors.nameNe = input.nameNe.trim() ? 'tooShort' : 'required';
  if (input.descriptionEn.trim().length < 2) {
    errors.descriptionEn = input.descriptionEn.trim() ? 'tooShort' : 'required';
  }
  if (input.descriptionNe.trim().length < 2) {
    errors.descriptionNe = input.descriptionNe.trim() ? 'tooShort' : 'required';
  }
  if (input.officialUrl?.trim() && !sanitizeExternalUrl(input.officialUrl.trim())) {
    errors.officialUrl = 'invalid';
  }
  if (input.logoUrl?.trim() && !sanitizeExternalUrl(input.logoUrl.trim())) {
    errors.logoUrl = 'invalid';
  }
  if (input.verifiedEmail?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.verifiedEmail.trim())) {
    errors.verifiedEmail = 'invalid';
  }
  return errors;
}

export interface ServiceOfferingFormInput {
  providerId: string;
  slug: string;
  titleEn: string;
  titleNe: string;
  descriptionEn: string;
  descriptionNe: string;
  procedureEn: string;
  procedureNe: string;
  officialUrl?: string;
  onlineApplicationSupported?: boolean;
  applicationUrl?: string;
}

export function validateServiceOfferingForm(
  input: ServiceOfferingFormInput
): Partial<Record<keyof ServiceOfferingFormInput, 'required' | 'invalid' | 'tooShort'>> {
  const errors: Partial<Record<keyof ServiceOfferingFormInput, 'required' | 'invalid' | 'tooShort'>> = {};
  if (!input.providerId.trim()) errors.providerId = 'required';

  const slug = input.slug.trim().toLowerCase();
  if (!slug) errors.slug = 'required';
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 2) errors.slug = 'invalid';

  if (input.titleEn.trim().length < 2) errors.titleEn = input.titleEn.trim() ? 'tooShort' : 'required';
  if (input.titleNe.trim().length < 2) errors.titleNe = input.titleNe.trim() ? 'tooShort' : 'required';
  if (input.descriptionEn.trim().length < 2) {
    errors.descriptionEn = input.descriptionEn.trim() ? 'tooShort' : 'required';
  }
  if (input.descriptionNe.trim().length < 2) {
    errors.descriptionNe = input.descriptionNe.trim() ? 'tooShort' : 'required';
  }
  if (input.procedureEn.trim().length < 2) {
    errors.procedureEn = input.procedureEn.trim() ? 'tooShort' : 'required';
  }
  if (input.procedureNe.trim().length < 2) {
    errors.procedureNe = input.procedureNe.trim() ? 'tooShort' : 'required';
  }
  if (input.officialUrl?.trim() && !sanitizeExternalUrl(input.officialUrl.trim())) {
    errors.officialUrl = 'invalid';
  }
  if (input.onlineApplicationSupported) {
    if (!input.applicationUrl?.trim()) {
      errors.applicationUrl = 'required';
    } else if (!sanitizeExternalUrl(input.applicationUrl.trim())) {
      errors.applicationUrl = 'invalid';
    }
  } else if (input.applicationUrl?.trim() && !sanitizeExternalUrl(input.applicationUrl.trim())) {
    errors.applicationUrl = 'invalid';
  }
  return errors;
}
