import {
  MUNICIPAL_DEPARTMENTS,
  PUBLIC_SERVICES,
  VERIFIED_CITY_FACTS,
} from '../data/phase2Data';
import { getSupabaseClient } from '../lib/supabase';
import type {
  LocalizedText,
  ServiceCategory,
  ServiceItem,
  ServiceProvider,
  ServiceProviderIconKey,
} from '../types/civic';
import type { ManagementResult } from '../types/phase4';
import { mapManagementErrorCode } from '../utils/managementLogic';
import {
  buildFallbackProviders,
  enrichServicesWithSlugs,
} from '../utils/serviceDirectoryLogic';

export interface ServiceDirectoryPayload {
  providers: ServiceProvider[];
  services: ServiceItem[];
  source: 'supabase' | 'local';
}

const VALID_ICON_KEYS = new Set<ServiceProviderIconKey>([
  'landmark',
  'shield',
  'building',
  'compass',
  'heart',
  'leaf',
  'graduation',
  'wrench',
  'briefcase',
  'alert',
]);

const VALID_CATEGORIES = new Set<ServiceCategory>([
  'government_ward',
  'health',
  'education',
  'environment_waste',
  'disaster',
  'agriculture',
  'employment_business',
  'utilities',
]);

export function getLocalDirectoryFallback(): ServiceDirectoryPayload {
  const services = enrichServicesWithSlugs(PUBLIC_SERVICES);
  const providers = buildFallbackProviders(
    MUNICIPAL_DEPARTMENTS,
    services,
    VERIFIED_CITY_FACTS.lastVerified
  );
  return { providers, services, source: 'local' };
}

function mapProviderRow(row: Record<string, unknown>): ServiceProvider {
  const rawIcon = String(row.icon_key ?? 'landmark') as ServiceProviderIconKey;
  const rawCats = Array.isArray(row.categories) ? row.categories : [];
  const categories = rawCats
    .map((c) => String(c) as ServiceCategory)
    .filter((c) => VALID_CATEGORIES.has(c));

  const officeAddrEn = typeof row.office_address_en === 'string' ? row.office_address_en.trim() : '';
  const officeAddrNe = typeof row.office_address_ne === 'string' ? row.office_address_ne.trim() : '';
  const hoursEn = typeof row.opening_hours_en === 'string' ? row.opening_hours_en.trim() : '';
  const hoursNe = typeof row.opening_hours_ne === 'string' ? row.opening_hours_ne.trim() : '';
  const orgEn = typeof row.responsible_org_en === 'string' ? row.responsible_org_en.trim() : '';
  const orgNe = typeof row.responsible_org_ne === 'string' ? row.responsible_org_ne.trim() : '';
  const srcEn = typeof row.source_note_en === 'string' ? row.source_note_en.trim() : '';
  const srcNe = typeof row.source_note_ne === 'string' ? row.source_note_ne.trim() : '';

  return {
    id: String(row.id),
    slug: String(row.slug),
    legacyDepartmentId:
      typeof row.legacy_department_id === 'string' ? row.legacy_department_id : null,
    name: {
      en: String(row.name_en ?? ''),
      ne: String(row.name_ne ?? row.name_en ?? ''),
    },
    responsibleOrg:
      orgEn || orgNe ? { en: orgEn || orgNe, ne: orgNe || orgEn } : null,
    description: {
      en: String(row.description_en ?? ''),
      ne: String(row.description_ne ?? row.description_en ?? ''),
    },
    iconKey: VALID_ICON_KEYS.has(rawIcon) ? rawIcon : 'landmark',
    logoUrl: typeof row.logo_url === 'string' && row.logo_url.trim() ? row.logo_url.trim() : null,
    officeAddress:
      officeAddrEn || officeAddrNe
        ? { en: officeAddrEn || officeAddrNe, ne: officeAddrNe || officeAddrEn }
        : null,
    verifiedPhone:
      typeof row.verified_phone === 'string' && row.verified_phone.trim()
        ? row.verified_phone.trim()
        : null,
    verifiedEmail:
      typeof row.verified_email === 'string' && row.verified_email.trim()
        ? row.verified_email.trim()
        : null,
    openingHours:
      hoursEn || hoursNe ? { en: hoursEn || hoursNe, ne: hoursNe || hoursEn } : null,
    officialUrl:
      typeof row.official_url === 'string' && row.official_url.trim()
        ? row.official_url.trim()
        : null,
    categories,
    isVerified: Boolean(row.is_verified),
    isPublished: Boolean(row.is_published),
    lastVerified:
      typeof row.last_verified === 'string' && row.last_verified.trim()
        ? row.last_verified.trim()
        : null,
    sourceNote: srcEn || srcNe ? { en: srcEn || srcNe, ne: srcNe || srcEn } : null,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 100,
  };
}

function mapRequiredDocuments(raw: unknown): LocalizedText[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const obj = entry as Record<string, unknown>;
      const en = typeof obj.en === 'string' ? obj.en.trim() : '';
      const ne = typeof obj.ne === 'string' ? obj.ne.trim() : '';
      if (!en && !ne) return null;
      return { en: en || ne, ne: ne || en };
    })
    .filter((item): item is LocalizedText => item !== null);
}

function mapServiceRow(
  row: Record<string, unknown>,
  providerById: Map<string, ServiceProvider>
): ServiceItem {
  const providerId = String(row.provider_id);
  const provider = providerById.get(providerId);
  const rawCat = String(row.category ?? 'government_ward') as ServiceCategory;
  const eligEn = typeof row.eligibility_en === 'string' ? row.eligibility_en.trim() : '';
  const eligNe = typeof row.eligibility_ne === 'string' ? row.eligibility_ne.trim() : '';
  const procTimeEn = typeof row.processing_time_en === 'string' ? row.processing_time_en.trim() : '';
  const procTimeNe = typeof row.processing_time_ne === 'string' ? row.processing_time_ne.trim() : '';
  const feesEn = typeof row.fees_note_en === 'string' ? row.fees_note_en.trim() : '';
  const feesNe = typeof row.fees_note_ne === 'string' ? row.fees_note_ne.trim() : '';
  const deptEn = typeof row.department_label_en === 'string' ? row.department_label_en.trim() : '';
  const deptNe = typeof row.department_label_ne === 'string' ? row.department_label_ne.trim() : '';

  return {
    id: String(row.id),
    slug: String(row.slug),
    providerId,
    providerSlug: provider?.slug,
    title: {
      en: String(row.title_en ?? ''),
      ne: String(row.title_ne ?? row.title_en ?? ''),
    },
    category: VALID_CATEGORIES.has(rawCat) ? rawCat : 'government_ward',
    description: {
      en: String(row.description_en ?? ''),
      ne: String(row.description_ne ?? row.description_en ?? ''),
    },
    departmentId: provider?.legacyDepartmentId ?? providerId,
    departmentName:
      deptEn || deptNe
        ? { en: deptEn || deptNe, ne: deptNe || deptEn }
        : (provider?.name ?? { en: 'Municipal Office', ne: 'नगर कार्यालय' }),
    eligibility: eligEn || eligNe ? { en: eligEn || eligNe, ne: eligNe || eligEn } : undefined,
    requiredDocuments: mapRequiredDocuments(row.required_documents),
    feesNote: {
      en: feesEn,
      ne: feesNe || feesEn,
    },
    processingTime:
      procTimeEn || procTimeNe
        ? { en: procTimeEn || procTimeNe, ne: procTimeNe || procTimeEn }
        : null,
    procedure: {
      en: String(row.procedure_en ?? ''),
      ne: String(row.procedure_ne ?? row.procedure_en ?? ''),
    },
    onlineApplicationSupported: Boolean(row.online_application_supported),
    applicationUrl:
      typeof row.application_url === 'string' && row.application_url.trim()
        ? row.application_url.trim()
        : null,
    officialUrl:
      typeof row.official_url === 'string' && row.official_url.trim()
        ? row.official_url.trim()
        : undefined,
    verifiedContact:
      typeof row.verified_contact === 'string' && row.verified_contact.trim()
        ? row.verified_contact.trim()
        : null,
    mapLocationId:
      typeof row.map_location_id === 'string' && row.map_location_id.trim()
        ? row.map_location_id.trim()
        : undefined,
    isPublished: Boolean(row.is_published),
    isDemonstration: false,
    sortOrder: typeof row.sort_order === 'number' ? row.sort_order : 100,
  };
}

/**
 * Fetches published service providers and offerings from Supabase when configured.
 * Gracefully falls back to verified local reference data if Supabase is unconfigured
 * or Fix 004 tables have not been applied yet.
 */
export async function fetchPublishedServiceDirectory(): Promise<ServiceDirectoryPayload> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return getLocalDirectoryFallback();
  }

  try {
    const [pRes, sRes] = await Promise.all([
      supabase
        .from('service_providers')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('name_en', { ascending: true }),
      supabase
        .from('service_offerings')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('title_en', { ascending: true }),
    ]);

    if (pRes.error || sRes.error || !pRes.data || pRes.data.length === 0) {
      return getLocalDirectoryFallback();
    }

    const providers = (pRes.data as Array<Record<string, unknown>>).map(mapProviderRow);
    const providerById = new Map(providers.map((p) => [p.id, p]));
    const services = (sRes.data ?? [])
      .map((row) => mapServiceRow(row as Record<string, unknown>, providerById))
      .filter((s) => Boolean(s.providerSlug));

    return { providers, services, source: 'supabase' };
  } catch {
    return getLocalDirectoryFallback();
  }
}

// ============================================================
// Admin CRUD (enforced by Supabase RLS: public.is_admin())
// ============================================================

export async function listAllDirectoryAdmin(): Promise<
  ManagementResult<{ providers: ServiceProvider[]; services: ServiceItem[] }>
> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const [pRes, sRes] = await Promise.all([
    supabase
      .from('service_providers')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name_en', { ascending: true }),
    supabase
      .from('service_offerings')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('title_en', { ascending: true }),
  ]);

  if (pRes.error) return { ok: false, errorCode: mapManagementErrorCode(pRes.error) };
  if (sRes.error) return { ok: false, errorCode: mapManagementErrorCode(sRes.error) };

  const providers = ((pRes.data ?? []) as Array<Record<string, unknown>>).map(mapProviderRow);
  const providerById = new Map(providers.map((p) => [p.id, p]));
  const services = ((sRes.data ?? []) as Array<Record<string, unknown>>).map((row) =>
    mapServiceRow(row, providerById)
  );

  return { ok: true, data: { providers, services } };
}

export interface UpsertProviderInput {
  id?: string;
  slug: string;
  nameEn: string;
  nameNe: string;
  responsibleOrgEn?: string;
  responsibleOrgNe?: string;
  descriptionEn: string;
  descriptionNe: string;
  iconKey: ServiceProviderIconKey;
  logoUrl?: string;
  officeAddressEn?: string;
  officeAddressNe?: string;
  verifiedPhone?: string;
  verifiedEmail?: string;
  openingHoursEn?: string;
  openingHoursNe?: string;
  officialUrl?: string;
  categories: ServiceCategory[];
  isVerified: boolean;
  isPublished: boolean;
  lastVerified?: string;
}

export async function upsertProviderAdmin(
  input: UpsertProviderInput
): Promise<ManagementResult<ServiceProvider>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const payload = {
    slug: input.slug.trim().toLowerCase(),
    name_en: input.nameEn.trim(),
    name_ne: input.nameNe.trim(),
    responsible_org_en: input.responsibleOrgEn?.trim() || null,
    responsible_org_ne: input.responsibleOrgNe?.trim() || null,
    description_en: input.descriptionEn.trim(),
    description_ne: input.descriptionNe.trim(),
    icon_key: input.iconKey,
    logo_url: input.logoUrl?.trim() || null,
    office_address_en: input.officeAddressEn?.trim() || null,
    office_address_ne: input.officeAddressNe?.trim() || null,
    verified_phone: input.verifiedPhone?.trim() || null,
    verified_email: input.verifiedEmail?.trim() || null,
    opening_hours_en: input.openingHoursEn?.trim() || null,
    opening_hours_ne: input.openingHoursNe?.trim() || null,
    official_url: input.officialUrl?.trim() || null,
    categories: input.categories,
    is_verified: input.isVerified,
    is_published: input.isPublished,
    last_verified: input.lastVerified?.trim() || null,
  };

  const query = input.id
    ? supabase.from('service_providers').update(payload).eq('id', input.id)
    : supabase.from('service_providers').insert(payload);

  const { data, error } = await query.select('*').single();
  if (error || !data) return { ok: false, errorCode: mapManagementErrorCode(error) };
  return { ok: true, data: mapProviderRow(data as Record<string, unknown>) };
}

export async function toggleProviderPublishedAdmin(
  id: string,
  isPublished: boolean
): Promise<ManagementResult<void>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const { error } = await supabase
    .from('service_providers')
    .update({ is_published: isPublished })
    .eq('id', id);

  if (error) return { ok: false, errorCode: mapManagementErrorCode(error) };
  return { ok: true };
}

export async function deleteProviderAdmin(id: string): Promise<ManagementResult<void>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const { error } = await supabase.from('service_providers').delete().eq('id', id);
  if (error) return { ok: false, errorCode: mapManagementErrorCode(error) };
  return { ok: true };
}

export interface UpsertServiceInput {
  id?: string;
  providerId: string;
  slug: string;
  category: ServiceCategory;
  titleEn: string;
  titleNe: string;
  descriptionEn: string;
  descriptionNe: string;
  departmentLabelEn?: string;
  departmentLabelNe?: string;
  eligibilityEn?: string;
  eligibilityNe?: string;
  requiredDocuments: LocalizedText[];
  feesNoteEn?: string;
  feesNoteNe?: string;
  processingTimeEn?: string;
  processingTimeNe?: string;
  procedureEn: string;
  procedureNe: string;
  onlineApplicationSupported: boolean;
  applicationUrl?: string;
  officialUrl?: string;
  verifiedContact?: string;
  isPublished: boolean;
}

export async function upsertServiceAdmin(
  input: UpsertServiceInput
): Promise<ManagementResult<void>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const payload = {
    provider_id: input.providerId,
    slug: input.slug.trim().toLowerCase(),
    category: input.category,
    title_en: input.titleEn.trim(),
    title_ne: input.titleNe.trim(),
    description_en: input.descriptionEn.trim(),
    description_ne: input.descriptionNe.trim(),
    department_label_en: input.departmentLabelEn?.trim() || null,
    department_label_ne: input.departmentLabelNe?.trim() || null,
    eligibility_en: input.eligibilityEn?.trim() || null,
    eligibility_ne: input.eligibilityNe?.trim() || null,
    required_documents: input.requiredDocuments.filter((d) => d.en.trim() || d.ne.trim()),
    fees_note_en: input.feesNoteEn?.trim() || null,
    fees_note_ne: input.feesNoteNe?.trim() || null,
    processing_time_en: input.processingTimeEn?.trim() || null,
    processing_time_ne: input.processingTimeNe?.trim() || null,
    procedure_en: input.procedureEn.trim(),
    procedure_ne: input.procedureNe.trim(),
    online_application_supported: input.onlineApplicationSupported,
    application_url:
      input.onlineApplicationSupported && input.applicationUrl?.trim()
        ? input.applicationUrl.trim()
        : null,
    official_url: input.officialUrl?.trim() || null,
    verified_contact: input.verifiedContact?.trim() || null,
    is_published: input.isPublished,
  };

  const query = input.id
    ? supabase.from('service_offerings').update(payload).eq('id', input.id)
    : supabase.from('service_offerings').insert(payload);

  const { error } = await query;
  if (error) return { ok: false, errorCode: mapManagementErrorCode(error) };
  return { ok: true };
}

export async function toggleServicePublishedAdmin(
  id: string,
  isPublished: boolean
): Promise<ManagementResult<void>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const { error } = await supabase
    .from('service_offerings')
    .update({ is_published: isPublished })
    .eq('id', id);

  if (error) return { ok: false, errorCode: mapManagementErrorCode(error) };
  return { ok: true };
}

export async function deleteServiceAdmin(id: string): Promise<ManagementResult<void>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const { error } = await supabase.from('service_offerings').delete().eq('id', id);
  if (error) return { ok: false, errorCode: mapManagementErrorCode(error) };
  return { ok: true };
}
