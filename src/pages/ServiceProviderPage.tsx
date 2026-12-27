import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import type { Language, PageRoute, ServiceItem, ServiceProvider } from '../types/civic';
import type { Phase2Translations } from '../i18n/phase2Translations';
import type { ServiceDirectoryTranslations } from '../i18n/serviceDirectoryTranslations';
import { sanitizeExternalUrl } from '../utils/civicLogic';
import {
  buildServicesUrl,
  buildServiceUrl,
  findProviderBySlug,
  getServicesForProvider,
} from '../utils/serviceDirectoryLogic';
import { DirectoryBreadcrumb } from '../components/services/DirectoryBreadcrumb';
import { ProviderIcon } from '../components/services/ProviderIcon';

interface ServiceProviderPageProps {
  providerSlug: string;
  lang: Language;
  t2: Phase2Translations;
  tDir: ServiceDirectoryTranslations;
  providers: ServiceProvider[];
  services: ServiceItem[];
  onNavigate: (route: PageRoute) => void;
  onOpenService: (providerSlug: string, serviceSlug: string) => void;
  onOpenReport: () => void;
}

export function ServiceProviderPage({
  providerSlug,
  lang,
  t2,
  tDir,
  providers,
  services,
  onNavigate,
  onOpenService,
  onOpenReport,
}: ServiceProviderPageProps) {
  const provider = findProviderBySlug(providers, providerSlug);

  if (!provider) {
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
            { label: providerSlug },
          ]}
        />
        <div className="bg-white border border-[#DCE2EA] rounded-xl p-8 text-center space-y-4">
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F1E33]">
            {tDir.provider.notFoundTitle}
          </h1>
          <p className="text-sm text-[#526071] max-w-md mx-auto">
            {tDir.provider.notFoundBody}
          </p>
          <a
            href={buildServicesUrl()}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('services');
            }}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{tDir.provider.backToDirectory}</span>
          </a>
        </div>
      </div>
    );
  }

  const offeredServices = getServicesForProvider(services, provider);
  const safeWebsiteUrl = provider.officialUrl ? sanitizeExternalUrl(provider.officialUrl) : null;
  const hasMapLink = offeredServices.some((s) => Boolean(s.mapLocationId));

  return (
    <div>
      {/* Provider Header */}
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
              { label: provider.name[lang] },
            ]}
          />

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0 max-w-3xl">
              <ProviderIcon
                iconKey={provider.iconKey}
                logoUrl={provider.logoUrl}
                alt={provider.name[lang]}
                size="lg"
              />
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  {provider.isVerified && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{tDir.provider.verifiedProviderBadge}</span>
                    </span>
                  )}
                  {provider.lastVerified && (
                    <span className="text-[#64748B] font-medium">
                      {tDir.provider.lastVerifiedLabel}: {provider.lastVerified}
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F1E33] tracking-tight leading-tight">
                  {provider.name[lang]}
                </h1>
                {provider.responsibleOrg && (
                  <p className="text-sm font-medium text-[#526071] inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                    <span>{provider.responsibleOrg[lang]}</span>
                  </p>
                )}
                <p className="text-sm sm:text-base text-[#334155] leading-relaxed pt-1">
                  {provider.description[lang]}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {safeWebsiteUrl && (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33]"
                >
                  <span>{tDir.provider.visitOfficialPortal}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              )}
              <a
                href={buildServicesUrl()}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('services');
                }}
                className="min-h-[44px] px-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33]"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tDir.provider.backToDirectory}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Left: Available Services */}
        <section
          aria-labelledby="provider-services-heading"
          className="lg:col-span-2 space-y-4 min-w-0"
        >
          <div>
            <h2
              id="provider-services-heading"
              className="text-xl sm:text-2xl font-bold text-[#0F1E33]"
            >
              {tDir.provider.availableServicesHeading}
            </h2>
            <p className="mt-1 text-sm text-[#526071]">
              {tDir.provider.availableServicesSubtitle}
            </p>
          </div>

          {offeredServices.length === 0 ? (
            <div className="bg-white border border-dashed border-[#CBD5E1] rounded-xl p-8 space-y-3">
              <h3 className="text-base font-bold text-[#0F1E33]">
                {tDir.provider.noServicesEmptyTitle}
              </h3>
              <p className="text-sm text-[#526071] leading-relaxed max-w-xl">
                {tDir.provider.noServicesEmptyBody}
              </p>
              {safeWebsiteUrl && (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 text-xs font-semibold text-[#0F1E33] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg"
                >
                  <span>{tDir.provider.visitOfficialPortal}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border border-[#DCE2EA] rounded-xl bg-white overflow-hidden">
              {offeredServices.map((srv) => {
                const srvSlug = srv.slug ?? '';
                const srvHref = srvSlug
                  ? buildServiceUrl(provider.slug, srvSlug)
                  : buildServicesUrl();
                return (
                  <article
                    key={srv.id}
                    className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-semibold text-[#526071]">
                        {t2.services.categories[srv.category]}
                      </p>
                      <h3 className="text-base sm:text-lg font-bold text-[#0F1E33]">
                        <a
                          href={srvHref}
                          onClick={(e) => {
                            if (srvSlug) {
                              e.preventDefault();
                              onOpenService(provider.slug, srvSlug);
                            }
                          }}
                          className="hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] rounded-sm"
                        >
                          {srv.title[lang]}
                        </a>
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        {srv.description[lang]}
                      </p>
                    </div>
                    <a
                      href={srvHref}
                      onClick={(e) => {
                        if (srvSlug) {
                          e.preventDefault();
                          onOpenService(provider.slug, srvSlug);
                        }
                      }}
                      className="min-h-[42px] px-4 text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg inline-flex items-center justify-center gap-1.5 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33]"
                    >
                      <span>{tDir.provider.openServiceBtn}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                  </article>
                );
              })}
            </div>
          )}

          {provider.categories.length > 0 && (
            <div className="pt-2">
              <h3 className="text-xs font-bold text-[#526071] uppercase tracking-wider mb-2">
                {tDir.provider.categoriesLabel}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {provider.categories.map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 text-xs font-semibold text-[#334155] bg-white border border-[#DCE2EA] rounded-md"
                  >
                    {t2.services.categories[cat]}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Verified Office & Contact Metadata */}
        <aside className="space-y-4 min-w-0 lg:sticky lg:top-20 self-start">
          <div className="bg-white border border-[#DCE2EA] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F1E33]">
              {tDir.provider.officeInfoHeading}
            </h2>

            <dl className="space-y-4 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#526071]">
                    {tDir.provider.addressLabel}
                  </dt>
                  <dd className="mt-0.5 text-[#0F172A] leading-relaxed">
                    {provider.officeAddress ? (
                      provider.officeAddress[lang]
                    ) : (
                      <span className="text-xs text-[#64748B] italic">
                        {tDir.provider.notVerifiedAddress}
                      </span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#526071]">
                    {tDir.provider.phoneLabel}
                  </dt>
                  <dd className="mt-0.5">
                    {provider.verifiedPhone ? (
                      <a
                        href={`tel:${provider.verifiedPhone}`}
                        className="font-mono font-semibold text-[#047857] hover:underline"
                      >
                        {provider.verifiedPhone}
                      </a>
                    ) : (
                      <span className="text-xs text-[#64748B] italic">
                        {tDir.provider.notVerifiedPhone}
                      </span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#526071]">
                    {tDir.provider.emailLabel}
                  </dt>
                  <dd className="mt-0.5 break-all">
                    {provider.verifiedEmail ? (
                      <a
                        href={`mailto:${provider.verifiedEmail}`}
                        className="font-mono text-xs font-semibold text-[#0F1E33] hover:underline"
                      >
                        {provider.verifiedEmail}
                      </a>
                    ) : (
                      <span className="text-xs text-[#64748B] italic">
                        {tDir.provider.notVerifiedEmail}
                      </span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#526071]">
                    {tDir.provider.hoursLabel}
                  </dt>
                  <dd className="mt-0.5 text-[#0F172A] leading-relaxed">
                    {provider.openingHours ? (
                      provider.openingHours[lang]
                    ) : (
                      <span className="text-xs text-[#64748B] italic">
                        {tDir.provider.notVerifiedHours}
                      </span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Globe className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-semibold text-[#526071]">
                    {tDir.provider.websiteLabel}
                  </dt>
                  <dd className="mt-0.5 break-all">
                    {safeWebsiteUrl ? (
                      <a
                        href={safeWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F1E33] hover:underline"
                      >
                        <span>{safeWebsiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#64748B] italic">
                        {tDir.provider.notVerifiedWebsite}
                      </span>
                    )}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="bg-[#F8FAFC] border border-[#DCE2EA] rounded-xl p-4 flex flex-col gap-2">
            {hasMapLink && (
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="w-full min-h-[42px] px-4 text-xs font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tDir.provider.exploreMapCta}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenReport}
              className="w-full min-h-[42px] px-4 text-xs font-semibold text-[#0F1E33] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{tDir.provider.reportIssueCta}</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
