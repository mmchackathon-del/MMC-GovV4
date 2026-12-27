import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Info,
  MapPin,
  Phone,
  Wallet,
} from 'lucide-react';
import type { Language, PageRoute, ServiceItem, ServiceProvider } from '../types/civic';
import type { Phase2Translations } from '../i18n/phase2Translations';
import type { ServiceDirectoryTranslations } from '../i18n/serviceDirectoryTranslations';
import { sanitizeExternalUrl } from '../utils/civicLogic';
import {
  buildProviderUrl,
  buildServicesUrl,
  findServiceBySlugs,
} from '../utils/serviceDirectoryLogic';
import { DirectoryBreadcrumb } from '../components/services/DirectoryBreadcrumb';
import { ProviderIcon } from '../components/services/ProviderIcon';

interface ServiceDetailPageProps {
  providerSlug: string;
  serviceSlug: string;
  lang: Language;
  t2: Phase2Translations;
  tDir: ServiceDirectoryTranslations;
  providers: ServiceProvider[];
  services: ServiceItem[];
  onNavigate: (route: PageRoute) => void;
  onOpenProvider: (providerSlug: string) => void;
}

export function ServiceDetailPage({
  providerSlug,
  serviceSlug,
  lang,
  t2,
  tDir,
  providers,
  services,
  onNavigate,
  onOpenProvider,
}: ServiceDetailPageProps) {
  const match = findServiceBySlugs(providers, services, providerSlug, serviceSlug);

  if (!match) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <DirectoryBreadcrumb
          items={[
            { label: t2.utility.homeBreadcrumb, href: '#/', onClick: () => onNavigate('home') },
            {
              label: t2.nav.services,
              href: buildServicesUrl(),
              onClick: () => onNavigate('services'),
            },
            { label: serviceSlug },
          ]}
        />
        <div className="bg-white border border-[#DCE2EA] rounded-xl p-8 text-center space-y-4">
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F1E33]">
            {tDir.service.notFoundTitle}
          </h1>
          <p className="text-sm text-[#526071] max-w-md mx-auto">
            {tDir.service.notFoundBody}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            <a
              href={buildProviderUrl(providerSlug)}
              onClick={(e) => {
                e.preventDefault();
                onOpenProvider(providerSlug);
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 text-sm font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{tDir.service.backToProvider}</span>
            </a>
            <a
              href={buildServicesUrl()}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('services');
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg"
            >
              <span>{tDir.service.backToDirectory}</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const { provider, service } = match;
  const safeOfficialUrl = service.officialUrl
    ? sanitizeExternalUrl(service.officialUrl)
    : provider.officialUrl
      ? sanitizeExternalUrl(provider.officialUrl)
      : null;
  const safeApplicationUrl =
    service.onlineApplicationSupported && service.applicationUrl
      ? sanitizeExternalUrl(service.applicationUrl)
      : null;
  const contactPhone = service.verifiedContact ?? provider.verifiedPhone ?? null;
  const docs = service.requiredDocuments ?? [];
  const feesText = service.feesNote?.[lang]?.trim() ?? '';
  const hasProcessingTime = Boolean(service.processingTime?.[lang]?.trim());

  return (
    <div>
      {/* Service Header */}
      <section className="bg-white border-b border-[#DCE2EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
          <DirectoryBreadcrumb
            items={[
              { label: t2.utility.homeBreadcrumb, href: '#/', onClick: () => onNavigate('home') },
              {
                label: t2.nav.services,
                href: buildServicesUrl(),
                onClick: () => onNavigate('services'),
              },
              {
                label: provider.name[lang],
                href: buildProviderUrl(provider.slug),
                onClick: () => onOpenProvider(provider.slug),
              },
              { label: service.title[lang] },
            ]}
          />

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="max-w-3xl space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 font-semibold text-[#0F1E33] bg-[#F1F5F9] border border-[#DCE2EA] rounded">
                  {t2.services.categories[service.category]}
                </span>
                <span className="text-[#526071] font-medium">
                  {tDir.service.responsibleUnitLabel}:{' '}
                  <strong className="text-[#0F1E33] font-semibold">
                    {service.departmentName[lang]}
                  </strong>
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F1E33] tracking-tight leading-tight">
                {service.title[lang]}
              </h1>
              <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
                {service.description[lang]}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={buildProviderUrl(provider.slug)}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenProvider(provider.slug);
                }}
                className="min-h-[42px] px-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33]"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tDir.service.backToProvider}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <p className="text-xs sm:text-sm text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-3 flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
            <span>{tDir.service.guidanceDisclaimer}</span>
          </p>

          {/* Required Documents */}
          <section className="bg-white border border-[#DCE2EA] rounded-xl p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0F1E33] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#0F1E33] shrink-0" aria-hidden="true" />
              <span>{tDir.service.documentsHeading}</span>
            </h2>
            {docs.length === 0 ? (
              <p className="text-sm text-[#64748B] italic leading-relaxed">
                {tDir.service.documentsEmpty}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {docs.map((doc, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-[#334155] leading-relaxed"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#047857] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{doc[lang]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Application / Access Instructions */}
          <section className="bg-white border border-[#DCE2EA] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0F1E33]">
              {tDir.service.instructionsHeading}
            </h2>
            <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
              {service.procedure[lang]}
            </p>

            {/* Explicit Online vs In-Person Guidance (never a fake Apply button) */}
            {safeApplicationUrl ? (
              <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-[#065F46]">
                  {tDir.service.onlineSupportedTitle}
                </h3>
                <p className="text-xs sm:text-sm text-[#047857] leading-relaxed">
                  {tDir.service.onlineSupportedBody}
                </p>
                <a
                  href={safeApplicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg"
                >
                  <span>{tDir.service.onlineApplyLink}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <div className="rounded-lg border border-[#DCE2EA] bg-[#F8FAFC] p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-[#0F1E33]">
                  {tDir.service.offlineOnlyTitle}
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  {tDir.service.offlineOnlyBody}
                </p>
                {provider.openingHours && (
                  <p className="text-xs font-medium text-[#334155] pt-1 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                    <span>{provider.openingHours[lang]}</span>
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Eligibility, Fees, Processing Time */}
          <section className="bg-white border border-[#DCE2EA] rounded-xl p-5 sm:p-6">
            <dl className="divide-y divide-[#EEF2F6]">
              <div className="pb-4">
                <dt className="text-xs font-bold text-[#526071] uppercase tracking-wider">
                  {tDir.service.eligibilityHeading}
                </dt>
                <dd className="mt-1.5 text-sm text-[#334155] leading-relaxed">
                  {service.eligibility ? (
                    service.eligibility[lang]
                  ) : (
                    <span className="text-[#64748B] italic">
                      {tDir.service.eligibilityUnverified}
                    </span>
                  )}
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-xs font-bold text-[#526071] uppercase tracking-wider flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tDir.service.feesHeading}</span>
                </dt>
                <dd className="mt-1.5 text-sm text-[#334155] leading-relaxed">
                  {feesText || (
                    <span className="text-[#64748B] italic">{tDir.service.feesUnverified}</span>
                  )}
                </dd>
              </div>
              <div className="pt-4">
                <dt className="text-xs font-bold text-[#526071] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tDir.service.processingTimeHeading}</span>
                </dt>
                <dd className="mt-1.5 text-sm text-[#334155] leading-relaxed">
                  {hasProcessingTime ? (
                    service.processingTime![lang]
                  ) : (
                    <span className="text-[#64748B] italic">
                      {tDir.service.processingTimeUnverified}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right Sidebar: Provider Summary & Quick Actions */}
        <aside className="space-y-4 min-w-0 lg:sticky lg:top-20 self-start">
          <div className="bg-white border border-[#DCE2EA] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-xs font-bold text-[#526071] uppercase tracking-wider">
              {tDir.service.providerLabel}
            </h2>
            <div className="flex items-start gap-3">
              <ProviderIcon
                iconKey={provider.iconKey}
                logoUrl={provider.logoUrl}
                alt={provider.name[lang]}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0F1E33] leading-snug">
                  {provider.name[lang]}
                </p>
                {provider.responsibleOrg && (
                  <p className="mt-0.5 text-xs text-[#526071] flex items-center gap-1">
                    <Building2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{provider.responsibleOrg[lang]}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#EEF2F6] text-xs">
              {contactPhone && (
                <a
                  href={`tel:${contactPhone}`}
                  className="flex items-center gap-2 font-mono font-semibold text-[#047857] hover:underline py-1"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{contactPhone}</span>
                </a>
              )}
              {provider.officeAddress && (
                <p className="flex items-start gap-2 text-[#475569] py-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#64748B]" aria-hidden="true" />
                  <span>{provider.officeAddress[lang]}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2">
              {safeOfficialUrl && (
                <a
                  href={safeOfficialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] px-4 text-xs font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg inline-flex items-center justify-center gap-1.5"
                >
                  <span>{tDir.service.visitOfficialSite}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}
              <a
                href={buildProviderUrl(provider.slug)}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenProvider(provider.slug);
                }}
                className="w-full min-h-[42px] px-4 text-xs font-semibold text-[#0F1E33] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg inline-flex items-center justify-center gap-1.5"
              >
                <span>{tDir.service.viewProviderProfile}</span>
              </a>
              {service.mapLocationId && (
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="w-full min-h-[42px] px-4 text-xs font-semibold text-[#0F1E33] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tDir.service.viewOnMap}</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
