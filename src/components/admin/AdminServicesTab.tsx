import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  deleteProviderAdmin,
  deleteServiceAdmin,
  listAllDirectoryAdmin,
  toggleProviderPublishedAdmin,
  toggleServicePublishedAdmin,
  upsertProviderAdmin,
  upsertServiceAdmin,
} from '../../services/serviceDirectoryService';
import type {
  Language,
  ServiceCategory,
  ServiceItem,
  ServiceProvider,
  ServiceProviderIconKey,
} from '../../types/civic';
import type { Phase2Translations } from '../../i18n/phase2Translations';
import type { Phase4Translations } from '../../i18n/phase4Translations';
import type { ServiceDirectoryTranslations } from '../../i18n/serviceDirectoryTranslations';
import {
  slugifyServiceIdentifier,
  validateProviderForm,
  validateServiceOfferingForm,
} from '../../utils/serviceDirectoryLogic';
import { ProviderIcon } from '../services/ProviderIcon';

interface AdminServicesTabProps {
  lang: Language;
  t2: Phase2Translations;
  t4: Phase4Translations;
  tDir: ServiceDirectoryTranslations;
  onDirectoryUpdated?: () => void;
}

const SERVICE_CATS: ServiceCategory[] = [
  'government_ward',
  'health',
  'education',
  'environment_waste',
  'disaster',
  'agriculture',
  'employment_business',
  'utilities',
];

const ICON_KEYS: ServiceProviderIconKey[] = [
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
];

export function AdminServicesTab({
  lang,
  t2,
  t4,
  tDir,
  onDirectoryUpdated,
}: AdminServicesTabProps) {
  const [subTab, setSubTab] = useState<'providers' | 'services'>('providers');
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Provider form
  const [editingProviderId, setEditingProviderId] = useState<string | null>(null);
  const [pSlug, setPSlug] = useState('');
  const [pNameEn, setPNameEn] = useState('');
  const [pNameNe, setPNameNe] = useState('');
  const [pOrgEn, setPOrgEn] = useState('');
  const [pOrgNe, setPOrgNe] = useState('');
  const [pDescEn, setPDescEn] = useState('');
  const [pDescNe, setPDescNe] = useState('');
  const [pIcon, setPIcon] = useState<ServiceProviderIconKey>('landmark');
  const [pLogoUrl, setPLogoUrl] = useState('');
  const [pAddrEn, setPAddrEn] = useState('');
  const [pAddrNe, setPAddrNe] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pHoursEn, setPHoursEn] = useState('');
  const [pHoursNe, setPHoursNe] = useState('');
  const [pWebsite, setPWebsite] = useState('');
  const [pCategories, setPCategories] = useState<ServiceCategory[]>([]);
  const [pVerified, setPVerified] = useState(true);
  const [pPublished, setPPublished] = useState(true);
  const [pLastVerified, setPLastVerified] = useState('');

  // Service form
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [sProviderId, setSProviderId] = useState('');
  const [sSlug, setSSlug] = useState('');
  const [sCategory, setSCategory] = useState<ServiceCategory>('government_ward');
  const [sTitleEn, setSTitleEn] = useState('');
  const [sTitleNe, setSTitleNe] = useState('');
  const [sDescEn, setSDescEn] = useState('');
  const [sDescNe, setSDescNe] = useState('');
  const [sDeptEn, setSDeptEn] = useState('');
  const [sDeptNe, setSDeptNe] = useState('');
  const [sEligEn, setSEligEn] = useState('');
  const [sEligNe, setSEligNe] = useState('');
  const [sDocsEn, setSDocsEn] = useState('');
  const [sDocsNe, setSDocsNe] = useState('');
  const [sFeesEn, setSFeesEn] = useState('');
  const [sFeesNe, setSFeesNe] = useState('');
  const [sProcTimeEn, setSProcTimeEn] = useState('');
  const [sProcTimeNe, setSProcTimeNe] = useState('');
  const [sProcedureEn, setSProcedureEn] = useState('');
  const [sProcedureNe, setSProcedureNe] = useState('');
  const [sOnline, setSOnline] = useState(false);
  const [sAppUrl, setSAppUrl] = useState('');
  const [sOfficialUrl, setSOfficialUrl] = useState('');
  const [sContact, setSContact] = useState('');
  const [sPublished, setSPublished] = useState(true);

  const loadData = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setLoading(true);
    const res = await listAllDirectoryAdmin();
    if (!res.ok) {
      setFeedback({ type: 'err', text: t4.errors[res.errorCode ?? 'generic'] });
    } else if (res.data) {
      setProviders(res.data.providers);
      setServices(res.data.services);
      if (!sProviderId && res.data.providers.length > 0) {
        setSProviderId(res.data.providers[0].id);
      }
    }
    setLoading(false);
  }, [sProviderId, t4.errors]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetProviderForm = () => {
    setEditingProviderId(null);
    setPSlug('');
    setPNameEn('');
    setPNameNe('');
    setPOrgEn('');
    setPOrgNe('');
    setPDescEn('');
    setPDescNe('');
    setPIcon('landmark');
    setPLogoUrl('');
    setPAddrEn('');
    setPAddrNe('');
    setPPhone('');
    setPEmail('');
    setPHoursEn('');
    setPHoursNe('');
    setPWebsite('');
    setPCategories([]);
    setPVerified(true);
    setPPublished(true);
    setPLastVerified('');
  };

  const startEditProvider = (p: ServiceProvider) => {
    setEditingProviderId(p.id);
    setPSlug(p.slug);
    setPNameEn(p.name.en);
    setPNameNe(p.name.ne);
    setPOrgEn(p.responsibleOrg?.en ?? '');
    setPOrgNe(p.responsibleOrg?.ne ?? '');
    setPDescEn(p.description.en);
    setPDescNe(p.description.ne);
    setPIcon(p.iconKey);
    setPLogoUrl(p.logoUrl ?? '');
    setPAddrEn(p.officeAddress?.en ?? '');
    setPAddrNe(p.officeAddress?.ne ?? '');
    setPPhone(p.verifiedPhone ?? '');
    setPEmail(p.verifiedEmail ?? '');
    setPHoursEn(p.openingHours?.en ?? '');
    setPHoursNe(p.openingHours?.ne ?? '');
    setPWebsite(p.officialUrl ?? '');
    setPCategories(p.categories);
    setPVerified(p.isVerified);
    setPPublished(p.isPublished);
    setPLastVerified(p.lastVerified ?? '');
    setSubTab('providers');
    setFeedback(null);
  };

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setSProviderId(providers[0]?.id ?? '');
    setSSlug('');
    setSCategory('government_ward');
    setSTitleEn('');
    setSTitleNe('');
    setSDescEn('');
    setSDescNe('');
    setSDeptEn('');
    setSDeptNe('');
    setSEligEn('');
    setSEligNe('');
    setSDocsEn('');
    setSDocsNe('');
    setSFeesEn('');
    setSFeesNe('');
    setSProcTimeEn('');
    setSProcTimeNe('');
    setSProcedureEn('');
    setSProcedureNe('');
    setSOnline(false);
    setSAppUrl('');
    setSOfficialUrl('');
    setSContact('');
    setSPublished(true);
  };

  const startEditService = (s: ServiceItem) => {
    setEditingServiceId(s.id);
    setSProviderId(s.providerId ?? providers[0]?.id ?? '');
    setSSlug(s.slug ?? '');
    setSCategory(s.category);
    setSTitleEn(s.title.en);
    setSTitleNe(s.title.ne);
    setSDescEn(s.description.en);
    setSDescNe(s.description.ne);
    setSDeptEn(s.departmentName.en);
    setSDeptNe(s.departmentName.ne);
    setSEligEn(s.eligibility?.en ?? '');
    setSEligNe(s.eligibility?.ne ?? '');
    setSDocsEn((s.requiredDocuments ?? []).map((d) => d.en).join('\n'));
    setSDocsNe((s.requiredDocuments ?? []).map((d) => d.ne).join('\n'));
    setSFeesEn(s.feesNote.en);
    setSFeesNe(s.feesNote.ne);
    setSProcTimeEn(s.processingTime?.en ?? '');
    setSProcTimeNe(s.processingTime?.ne ?? '');
    setSProcedureEn(s.procedure.en);
    setSProcedureNe(s.procedure.ne);
    setSOnline(Boolean(s.onlineApplicationSupported));
    setSAppUrl(s.applicationUrl ?? '');
    setSOfficialUrl(s.officialUrl ?? '');
    setSContact(s.verifiedContact ?? '');
    setSPublished(s.isPublished !== false);
    setSubTab('services');
    setFeedback(null);
  };

  const handleSaveProvider = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFeedback(null);

    const slugValue = pSlug.trim() || slugifyServiceIdentifier(pNameEn);
    const errs = validateProviderForm({
      slug: slugValue,
      nameEn: pNameEn,
      nameNe: pNameNe,
      descriptionEn: pDescEn,
      descriptionNe: pDescNe,
      officialUrl: pWebsite,
      logoUrl: pLogoUrl,
      verifiedEmail: pEmail,
    });
    if (Object.keys(errs).length > 0) {
      setFeedback({ type: 'err', text: t4.errors.validation });
      return;
    }

    setSaving(true);
    try {
      const res = await upsertProviderAdmin({
        id: editingProviderId ?? undefined,
        slug: slugValue,
        nameEn: pNameEn,
        nameNe: pNameNe,
        responsibleOrgEn: pOrgEn,
        responsibleOrgNe: pOrgNe,
        descriptionEn: pDescEn,
        descriptionNe: pDescNe,
        iconKey: pIcon,
        logoUrl: pLogoUrl,
        officeAddressEn: pAddrEn,
        officeAddressNe: pAddrNe,
        verifiedPhone: pPhone,
        verifiedEmail: pEmail,
        openingHoursEn: pHoursEn,
        openingHoursNe: pHoursNe,
        officialUrl: pWebsite,
        categories: pCategories,
        isVerified: pVerified,
        isPublished: pPublished,
        lastVerified: pLastVerified,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: t4.errors[res.errorCode ?? 'generic'] });
        return;
      }
      resetProviderForm();
      setFeedback({ type: 'ok', text: tDir.admin.savedMessage });
      await loadData();
      onDirectoryUpdated?.();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFeedback(null);

    const slugValue = sSlug.trim() || slugifyServiceIdentifier(sTitleEn);
    const errs = validateServiceOfferingForm({
      providerId: sProviderId,
      slug: slugValue,
      titleEn: sTitleEn,
      titleNe: sTitleNe,
      descriptionEn: sDescEn,
      descriptionNe: sDescNe,
      procedureEn: sProcedureEn,
      procedureNe: sProcedureNe,
      officialUrl: sOfficialUrl,
      onlineApplicationSupported: sOnline,
      applicationUrl: sAppUrl,
    });
    if (Object.keys(errs).length > 0) {
      setFeedback({ type: 'err', text: t4.errors.validation });
      return;
    }

    const docsEnLines = sDocsEn.split('\n').map((l) => l.trim()).filter(Boolean);
    const docsNeLines = sDocsNe.split('\n').map((l) => l.trim()).filter(Boolean);
    const docCount = Math.max(docsEnLines.length, docsNeLines.length);
    const requiredDocuments = Array.from({ length: docCount }, (_, i) => ({
      en: docsEnLines[i] ?? docsNeLines[i] ?? '',
      ne: docsNeLines[i] ?? docsEnLines[i] ?? '',
    }));

    setSaving(true);
    try {
      const res = await upsertServiceAdmin({
        id: editingServiceId ?? undefined,
        providerId: sProviderId,
        slug: slugValue,
        category: sCategory,
        titleEn: sTitleEn,
        titleNe: sTitleNe,
        descriptionEn: sDescEn,
        descriptionNe: sDescNe,
        departmentLabelEn: sDeptEn,
        departmentLabelNe: sDeptNe,
        eligibilityEn: sEligEn,
        eligibilityNe: sEligNe,
        requiredDocuments,
        feesNoteEn: sFeesEn,
        feesNoteNe: sFeesNe,
        processingTimeEn: sProcTimeEn,
        processingTimeNe: sProcTimeNe,
        procedureEn: sProcedureEn,
        procedureNe: sProcedureNe,
        onlineApplicationSupported: sOnline,
        applicationUrl: sAppUrl,
        officialUrl: sOfficialUrl,
        verifiedContact: sContact,
        isPublished: sPublished,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: t4.errors[res.errorCode ?? 'generic'] });
        return;
      }
      resetServiceForm();
      setFeedback({ type: 'ok', text: tDir.admin.savedMessage });
      await loadData();
      onDirectoryUpdated?.();
    } finally {
      setSaving(false);
    }
  };

  const toggleCategory = (cat: ServiceCategory) => {
    setPCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const fields = tDir.admin.fields;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#0F1E33]">{tDir.admin.heading}</h2>
        <p className="text-sm text-[#526071]">{tDir.admin.subtitle}</p>
        <p className="mt-2 text-xs text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
          {isSupabaseConfigured ? tDir.admin.disclaimer : tDir.admin.unconfiguredNotice}
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-lg border p-3 text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] p-1">
        <button
          type="button"
          onClick={() => setSubTab('providers')}
          className={`min-h-[38px] px-4 rounded-md text-xs font-semibold cursor-pointer ${
            subTab === 'providers' ? 'bg-white text-[#0F1E33] shadow-xs' : 'text-[#475569]'
          }`}
        >
          {tDir.admin.providersTab} ({providers.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('services')}
          className={`min-h-[38px] px-4 rounded-md text-xs font-semibold cursor-pointer ${
            subTab === 'services' ? 'bg-white text-[#0F1E33] shadow-xs' : 'text-[#475569]'
          }`}
        >
          {tDir.admin.servicesTab} ({services.length})
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#526071]">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>{t4.common.loading}</span>
        </div>
      )}

      {subTab === 'providers' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveProvider}
            className="bg-white border border-[#DCE2EA] rounded-xl p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-[#0F1E33]">
              {editingProviderId ? tDir.admin.editProviderHeading : tDir.admin.addProviderBtn}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="sp-slug" className="block font-semibold text-[#334155] mb-1">
                  {fields.slug}
                </label>
                <input
                  id="sp-slug"
                  type="text"
                  value={pSlug}
                  onChange={(e) => setPSlug(e.target.value)}
                  placeholder="dao-rupandehi"
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
                <p className="mt-0.5 text-[11px] text-[#64748B]">{fields.slugHint}</p>
              </div>
              <div>
                <label htmlFor="sp-icon" className="block font-semibold text-[#334155] mb-1">
                  {fields.iconKey}
                </label>
                <select
                  id="sp-icon"
                  value={pIcon}
                  onChange={(e) => setPIcon(e.target.value as ServiceProviderIconKey)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] bg-white"
                >
                  {ICON_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sp-name-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.nameEn}
                </label>
                <input
                  id="sp-name-en"
                  type="text"
                  required
                  value={pNameEn}
                  onChange={(e) => setPNameEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="sp-name-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.nameNe}
                </label>
                <input
                  id="sp-name-ne"
                  type="text"
                  required
                  value={pNameNe}
                  onChange={(e) => setPNameNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="sp-org-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.orgEn}
                </label>
                <input
                  id="sp-org-en"
                  type="text"
                  value={pOrgEn}
                  onChange={(e) => setPOrgEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="sp-org-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.orgNe}
                </label>
                <input
                  id="sp-org-ne"
                  type="text"
                  value={pOrgNe}
                  onChange={(e) => setPOrgNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sp-desc-en" className="block font-semibold text-[#334155] mb-1">
                    {fields.descEn}
                  </label>
                  <textarea
                    id="sp-desc-en"
                    rows={2}
                    required
                    value={pDescEn}
                    onChange={(e) => setPDescEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                  />
                </div>
                <div>
                  <label htmlFor="sp-desc-ne" className="block font-semibold text-[#334155] mb-1">
                    {fields.descNe}
                  </label>
                  <textarea
                    id="sp-desc-ne"
                    rows={2}
                    required
                    value={pDescNe}
                    onChange={(e) => setPDescNe(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="sp-addr-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.addressEn}
                </label>
                <input
                  id="sp-addr-en"
                  type="text"
                  value={pAddrEn}
                  onChange={(e) => setPAddrEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="sp-addr-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.addressNe}
                </label>
                <input
                  id="sp-addr-ne"
                  type="text"
                  value={pAddrNe}
                  onChange={(e) => setPAddrNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="sp-phone" className="block font-semibold text-[#334155] mb-1">
                  {fields.phone}
                </label>
                <input
                  id="sp-phone"
                  type="text"
                  value={pPhone}
                  onChange={(e) => setPPhone(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
              </div>
              <div>
                <label htmlFor="sp-email" className="block font-semibold text-[#334155] mb-1">
                  {fields.email}
                </label>
                <input
                  id="sp-email"
                  type="email"
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
              </div>
              <div>
                <label htmlFor="sp-hours-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.hoursEn}
                </label>
                <input
                  id="sp-hours-en"
                  type="text"
                  value={pHoursEn}
                  onChange={(e) => setPHoursEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="sp-hours-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.hoursNe}
                </label>
                <input
                  id="sp-hours-ne"
                  type="text"
                  value={pHoursNe}
                  onChange={(e) => setPHoursNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="sp-url" className="block font-semibold text-[#334155] mb-1">
                  {fields.officialUrl}
                </label>
                <input
                  id="sp-url"
                  type="url"
                  value={pWebsite}
                  onChange={(e) => setPWebsite(e.target.value)}
                  placeholder="https://"
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
              </div>
              <div>
                <label htmlFor="sp-logo" className="block font-semibold text-[#334155] mb-1">
                  {fields.logoUrl}
                </label>
                <input
                  id="sp-logo"
                  type="url"
                  value={pLogoUrl}
                  onChange={(e) => setPLogoUrl(e.target.value)}
                  placeholder="https://"
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
              </div>
              <div>
                <label htmlFor="sp-last-verified" className="block font-semibold text-[#334155] mb-1">
                  {fields.lastVerified}
                </label>
                <input
                  id="sp-last-verified"
                  type="date"
                  value={pLastVerified}
                  onChange={(e) => setPLastVerified(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#334155]">{fields.categorySelect}</p>
              <div className="flex flex-wrap gap-1.5">
                {SERVICE_CATS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    aria-pressed={pCategories.includes(cat)}
                    className={`min-h-[32px] px-2.5 text-[11px] font-semibold rounded border cursor-pointer ${
                      pCategories.includes(cat)
                        ? 'bg-[#0F1E33] text-white border-[#0F1E33]'
                        : 'bg-white text-[#475569] border-[#CBD5E1]'
                    }`}
                  >
                    {t2.services.categories[cat]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pVerified}
                  onChange={(e) => setPVerified(e.target.checked)}
                />
                <span>{fields.verifiedCheckbox}</span>
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pPublished}
                  onChange={(e) => setPPublished(e.target.checked)}
                />
                <span>{fields.publishedCheckbox}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving || !isSupabaseConfigured}
                className="min-h-[42px] px-4 text-xs font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{tDir.admin.saveAction}</span>
              </button>
              {editingProviderId && (
                <button
                  type="button"
                  onClick={resetProviderForm}
                  className="min-h-[42px] px-4 text-xs font-semibold text-[#334155] border border-[#CBD5E1] rounded-lg cursor-pointer"
                >
                  {tDir.admin.cancelAction}
                </button>
              )}
            </div>
          </form>

          {providers.length === 0 ? (
            <div className="bg-white border border-[#DCE2EA] rounded-xl p-8 text-center text-sm text-[#526071]">
              {tDir.admin.emptyProviders}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {providers.map((p) => (
                <article
                  key={p.id}
                  className="bg-white border border-[#DCE2EA] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <ProviderIcon iconKey={p.iconKey} logoUrl={p.logoUrl} size="sm" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#0F1E33] leading-snug">
                          {p.name[lang]}
                        </h4>
                        <p className="text-[11px] font-mono text-[#64748B] truncate">{p.slug}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded border shrink-0 ${
                        p.isPublished
                          ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                          : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {p.isPublished ? tDir.admin.publishedLabel : tDir.admin.draftLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EEF2F6]">
                    <button
                      type="button"
                      onClick={() => startEditProvider(p)}
                      className="min-h-[34px] px-3 text-xs font-semibold text-[#0F1E33] border border-[#CBD5E1] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tDir.admin.editAction}</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        const res = await toggleProviderPublishedAdmin(p.id, !p.isPublished);
                        setSaving(false);
                        if (!res.ok) setFeedback({ type: 'err', text: t4.errors[res.errorCode ?? 'generic'] });
                        else {
                          await loadData();
                          onDirectoryUpdated?.();
                        }
                      }}
                      className="min-h-[34px] px-3 text-xs font-semibold text-[#334155] border border-[#CBD5E1] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      {p.isPublished ? (
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {p.isPublished ? tDir.admin.unpublishAction : tDir.admin.publishAction}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        const res = await deleteProviderAdmin(p.id);
                        setSaving(false);
                        if (!res.ok) setFeedback({ type: 'err', text: t4.errors[res.errorCode ?? 'generic'] });
                        else {
                          setFeedback({ type: 'ok', text: tDir.admin.deletedMessage });
                          await loadData();
                          onDirectoryUpdated?.();
                        }
                      }}
                      className="min-h-[34px] px-3 text-xs font-semibold text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tDir.admin.deleteAction}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'services' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveService}
            className="bg-white border border-[#DCE2EA] rounded-xl p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-[#0F1E33]">
              {editingServiceId ? tDir.admin.editServiceHeading : tDir.admin.addServiceBtn}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="so-provider" className="block font-semibold text-[#334155] mb-1">
                  {fields.providerSelect}
                </label>
                <select
                  id="so-provider"
                  value={sProviderId}
                  onChange={(e) => setSProviderId(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] bg-white"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name[lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="so-cat" className="block font-semibold text-[#334155] mb-1">
                  {fields.categorySelect}
                </label>
                <select
                  id="so-cat"
                  value={sCategory}
                  onChange={(e) => setSCategory(e.target.value as ServiceCategory)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] bg-white"
                >
                  {SERVICE_CATS.map((cat) => (
                    <option key={cat} value={cat}>
                      {t2.services.categories[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="so-slug" className="block font-semibold text-[#334155] mb-1">
                  {fields.slug}
                </label>
                <input
                  id="so-slug"
                  type="text"
                  value={sSlug}
                  onChange={(e) => setSSlug(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
              </div>
              <div>
                <label htmlFor="so-contact" className="block font-semibold text-[#334155] mb-1">
                  {fields.phone}
                </label>
                <input
                  id="so-contact"
                  type="text"
                  value={sContact}
                  onChange={(e) => setSContact(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
              </div>
              <div>
                <label htmlFor="so-title-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.titleEn}
                </label>
                <input
                  id="so-title-en"
                  type="text"
                  required
                  value={sTitleEn}
                  onChange={(e) => setSTitleEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-title-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.titleNe}
                </label>
                <input
                  id="so-title-ne"
                  type="text"
                  required
                  value={sTitleNe}
                  onChange={(e) => setSTitleNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-desc-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.descEn}
                </label>
                <textarea
                  id="so-desc-en"
                  rows={2}
                  required
                  value={sDescEn}
                  onChange={(e) => setSDescEn(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-desc-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.descNe}
                </label>
                <textarea
                  id="so-desc-ne"
                  rows={2}
                  required
                  value={sDescNe}
                  onChange={(e) => setSDescNe(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-dept-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.deptLabelEn}
                </label>
                <input
                  id="so-dept-en"
                  type="text"
                  value={sDeptEn}
                  onChange={(e) => setSDeptEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-dept-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.deptLabelNe}
                </label>
                <input
                  id="so-dept-ne"
                  type="text"
                  value={sDeptNe}
                  onChange={(e) => setSDeptNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-elig-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.eligibilityEn}
                </label>
                <input
                  id="so-elig-en"
                  type="text"
                  value={sEligEn}
                  onChange={(e) => setSEligEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-elig-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.eligibilityNe}
                </label>
                <input
                  id="so-elig-ne"
                  type="text"
                  value={sEligNe}
                  onChange={(e) => setSEligNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-docs-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.docsEn}
                </label>
                <textarea
                  id="so-docs-en"
                  rows={2}
                  value={sDocsEn}
                  onChange={(e) => setSDocsEn(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-docs-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.docsNe}
                </label>
                <textarea
                  id="so-docs-ne"
                  rows={2}
                  value={sDocsNe}
                  onChange={(e) => setSDocsNe(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-fees-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.feesEn}
                </label>
                <input
                  id="so-fees-en"
                  type="text"
                  value={sFeesEn}
                  onChange={(e) => setSFeesEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-fees-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.feesNe}
                </label>
                <input
                  id="so-fees-ne"
                  type="text"
                  value={sFeesNe}
                  onChange={(e) => setSFeesNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-ptime-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.processingEn}
                </label>
                <input
                  id="so-ptime-en"
                  type="text"
                  value={sProcTimeEn}
                  onChange={(e) => setSProcTimeEn(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-ptime-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.processingNe}
                </label>
                <input
                  id="so-ptime-ne"
                  type="text"
                  value={sProcTimeNe}
                  onChange={(e) => setSProcTimeNe(e.target.value)}
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-proc-en" className="block font-semibold text-[#334155] mb-1">
                  {fields.procedureEn}
                </label>
                <textarea
                  id="so-proc-en"
                  rows={2}
                  required
                  value={sProcedureEn}
                  onChange={(e) => setSProcedureEn(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-proc-ne" className="block font-semibold text-[#334155] mb-1">
                  {fields.procedureNe}
                </label>
                <textarea
                  id="so-proc-ne"
                  rows={2}
                  required
                  value={sProcedureNe}
                  onChange={(e) => setSProcedureNe(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD5E1]"
                />
              </div>
              <div>
                <label htmlFor="so-url" className="block font-semibold text-[#334155] mb-1">
                  {fields.officialUrl}
                </label>
                <input
                  id="so-url"
                  type="url"
                  value={sOfficialUrl}
                  onChange={(e) => setSOfficialUrl(e.target.value)}
                  placeholder="https://"
                  className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                />
              </div>
              {sOnline && (
                <div>
                  <label htmlFor="so-app-url" className="block font-semibold text-[#334155] mb-1">
                    {fields.applicationUrl}
                  </label>
                  <input
                    id="so-app-url"
                    type="url"
                    required
                    value={sAppUrl}
                    onChange={(e) => setSAppUrl(e.target.value)}
                    placeholder="https://"
                    className="w-full min-h-[40px] px-3 text-sm rounded-lg border border-[#CBD5E1] font-mono"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sOnline}
                  onChange={(e) => setSOnline(e.target.checked)}
                />
                <span>{fields.onlineSupported}</span>
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sPublished}
                  onChange={(e) => setSPublished(e.target.checked)}
                />
                <span>{fields.publishedCheckbox}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving || !isSupabaseConfigured || providers.length === 0}
                className="min-h-[42px] px-4 text-xs font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{tDir.admin.saveAction}</span>
              </button>
              {editingServiceId && (
                <button
                  type="button"
                  onClick={resetServiceForm}
                  className="min-h-[42px] px-4 text-xs font-semibold text-[#334155] border border-[#CBD5E1] rounded-lg cursor-pointer"
                >
                  {tDir.admin.cancelAction}
                </button>
              )}
            </div>
          </form>

          {services.length === 0 ? (
            <div className="bg-white border border-[#DCE2EA] rounded-xl p-8 text-center text-sm text-[#526071]">
              {tDir.admin.emptyServices}
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border border-[#DCE2EA] rounded-xl bg-white overflow-hidden">
              {services.map((s) => (
                <article
                  key={s.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#64748B]">
                      {t2.services.categories[s.category]} · {s.providerSlug}
                    </p>
                    <h4 className="text-sm font-bold text-[#0F1E33]">{s.title[lang]}</h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${
                        s.isPublished !== false
                          ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                          : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {s.isPublished !== false ? tDir.admin.publishedLabel : tDir.admin.draftLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditService(s)}
                      className="min-h-[34px] px-3 text-xs font-semibold text-[#0F1E33] border border-[#CBD5E1] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tDir.admin.editAction}</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        const res = await toggleServicePublishedAdmin(
                          s.id,
                          !(s.isPublished !== false)
                        );
                        setSaving(false);
                        if (!res.ok) setFeedback({ type: 'err', text: t4.errors[res.errorCode ?? 'generic'] });
                        else {
                          await loadData();
                          onDirectoryUpdated?.();
                        }
                      }}
                      className="min-h-[34px] px-3 text-xs font-semibold text-[#334155] border border-[#CBD5E1] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      {s.isPublished !== false ? (
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {s.isPublished !== false
                          ? tDir.admin.unpublishAction
                          : tDir.admin.publishAction}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        const res = await deleteServiceAdmin(s.id);
                        setSaving(false);
                        if (!res.ok) setFeedback({ type: 'err', text: t4.errors[res.errorCode ?? 'generic'] });
                        else {
                          setFeedback({ type: 'ok', text: tDir.admin.deletedMessage });
                          await loadData();
                          onDirectoryUpdated?.();
                        }
                      }}
                      className="min-h-[34px] px-3 text-xs font-semibold text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tDir.admin.deleteAction}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
