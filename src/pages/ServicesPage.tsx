import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  List,
  MapPin,
  Phone,
  Search,
  X,
} from 'lucide-react';
import type {
  Language,
  PageRoute,
  ServiceCategory,
  ServiceItem,
  ServiceProvider,
} from '../types/civic';
import type { Phase2Translations } from '../i18n/phase2Translations';
import type { ServiceDirectoryTranslations } from '../i18n/serviceDirectoryTranslations';
import { filterServices } from '../services/civicRepository';
import { sanitizeExternalUrl } from '../utils/civicLogic';
import {
  buildProviderUrl,
  buildServiceUrl,
  filterProviders,
  getServicesForProvider,
} from '../utils/serviceDirectoryLogic';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { ProviderIcon } from '../components/services/ProviderIcon';

interface ServicesPageProps {
  lang: Language;
  t2: Phase2Translations;
  tDir: ServiceDirectoryTranslations;
  providers: ServiceProvider[];
  services: ServiceItem[];
  directorySource: 'supabase' | 'local';
  onNavigate: (route: PageRoute) => void;
  onOpenProvider: (providerSlug: string) => void;
  onOpenService: (providerSlug: string, serviceSlug: string) => void;
}

const SERVICE_CATS: Array<ServiceCategory | 'all'> = [
  'all',
  'government_ward',
  'health',
  'education',
  'environment_waste',
  'disaster',
  'agriculture',
  'employment_business',
  'utilities',
];

type DirectoryViewMode = 'providers' | 'services';

export function ServicesPage({
  lang,
  t2,
  tDir,
  providers,
  services,
  directorySource,
  onNavigate,
  onOpenProvider,
  onOpenService,
}: ServicesPageProps) {
  const [viewMode, setViewMode] = useState<DirectoryViewMode>('providers');
  const [category, setCategory] = useState<ServiceCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const filteredProviders = useMemo(
    () => filterProviders(providers, services, category, query, lang),
    [providers, services, category, query, lang]
  );

  const filteredServices = useMemo(
    () => filterServices(services, category, query, lang),
    [services, category, query, lang]
  );

  const providerBySlug = useMemo(() => {
    const map = new Map<string, ServiceProvider>();
    for (const p of providers) map.set(p.slug, p);
    return map;
  }, [providers]);

  const resetFilters = () => {
    setCategory('all');
    setQuery('');
  };

  const activeCount =
    viewMode === 'providers' ? filteredProviders.length : filteredServices.length;
  const activeCountLabel =
    viewMode === 'providers'
      ? `${activeCount} ${
          activeCount === 1
            ? tDir.directory.providersCountSingular
            : tDir.directory.providersCountPlural
        }`
      : `${activeCount} ${
          activeCount === 1
            ? tDir.directory.servicesCountSingular
            : tDir.directory.servicesCountPlural
        }`;

  return (
    <div>
      <PageHeaderBanner
        homeLabel={t2.utility.homeBreadcrumb}
        currentLabel={t2.nav.services}
        title={t2.services.title}
        subtitle={t2.services.subtitle}
        onNavigateHome={() => onNavigate('home')}
        actions={
          <div
            role="tablist"
            aria-label={t2.services.title}
            className="inline-flex rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'providers'}
              onClick={() => setViewMode('providers')}
              className={`min-h-[38px] px-3.5 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] ${
                viewMode === 'providers'
                  ? 'bg-white text-[#0F1E33] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F1E33]'
              }`}
            >
              <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tDir.directory.browseProvidersTab}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'services'}
              onClick={() => setViewMode('services')}
              className={`min-h-[38px] px-3.5 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] ${
                viewMode === 'services'
                  ? 'bg-white text-[#0F1E33] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F1E33]'
              }`}
            >
              <List className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tDir.directory.browseServicesTab}</span>
            </button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[#78350F] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-3">
          <p className="leading-relaxed">{t2.services.noOnlineAppNote}</p>
          <span className="text-xs font-medium text-[#92400E] shrink-0 whitespace-nowrap">
            {directorySource === 'supabase'
              ? tDir.directory.supabaseSyncedNote
              : tDir.directory.localReferenceNote}
          </span>
        </div>

        {/* Search & Count */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="w-4 h-4 text-[#526071] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tDir.directory.searchPlaceholder}
              aria-label={tDir.directory.searchPlaceholder}
              className="w-full min-h-[46px] pl-10 pr-10 text-sm bg-white border border-[#CBD5E1] focus:border-[#0F1E33] rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#0F1E33]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={tDir.directory.clearSearchLabel}
                className="w-8 h-8 rounded-md flex items-center justify-center text-[#526071] hover:text-[#0F1E33] hover:bg-[#F1F5F9] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold text-[#526071]">
            <span className="tabular-nums">{activeCountLabel}</span>
            {(category !== 'all' || query.trim()) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#0F1E33] underline underline-offset-4 hover:text-[#192E4D] cursor-pointer"
              >
                {tDir.directory.resetFilters}
              </button>
            )}
          </div>
        </div>

        {/* Category Filters */}
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label={t2.services.allCategories}
        >
          {SERVICE_CATS.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={active}
                className={`min-h-[38px] px-3 text-xs sm:text-[13px] font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] ${
                  active
                    ? 'bg-[#0F1E33] text-white border-[#0F1E33]'
                    : 'bg-white text-[#334155] border-[#DCE2EA] hover:bg-[#F1F5F9]'
                }`}
              >
                {cat === 'all' ? t2.services.allCategories : t2.services.categories[cat]}
              </button>
            );
          })}
        </div>

        {/* Providers View */}
        {viewMode === 'providers' && (
          <>
            {filteredProviders.length === 0 ? (
              <div className="p-10 text-center bg-white border border-dashed border-[#CBD5E1] rounded-xl space-y-3">
                <p className="text-sm text-[#526071]">{tDir.directory.emptyProviders}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[40px] px-4 text-xs font-semibold text-[#0F1E33] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
                >
                  {tDir.directory.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {filteredProviders.map((provider) => {
                  const providerServices = getServicesForProvider(services, provider);
                  const providerHref = buildProviderUrl(provider.slug);
                  const serviceCountText =
                    providerServices.length === 0
                      ? tDir.directory.noServicesListedShort
                      : `${providerServices.length} ${
                          providerServices.length === 1
                            ? tDir.directory.serviceListedSingular
                            : tDir.directory.serviceListedPlural
                        }`;

                  return (
                    <a
                      key={provider.id}
                      href={providerHref}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenProvider(provider.slug);
                      }}
                      className="group bg-white border border-[#DCE2EA] hover:border-[#0F1E33]/50 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33]"
                    >
                      <div className="space-y-3 min-w-0">
                        <div className="flex items-start gap-3.5">
                          <ProviderIcon
                            iconKey={provider.iconKey}
                            logoUrl={provider.logoUrl}
                            alt={provider.name[lang]}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {provider.isVerified && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#047857]">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>{tDir.directory.verifiedBadge}</span>
                                </span>
                              )}
                              <span className="text-[11px] font-medium text-[#64748B]">
                                · {serviceCountText}
                              </span>
                            </div>
                            <h2 className="mt-1 text-base sm:text-lg font-bold text-[#0F1E33] leading-snug group-hover:underline underline-offset-2">
                              {provider.name[lang]}
                            </h2>
                            {provider.responsibleOrg && (
                              <p className="mt-0.5 text-xs font-medium text-[#526071] truncate">
                                {provider.responsibleOrg[lang]}
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="text-sm text-[#475569] leading-relaxed line-clamp-3">
                          {provider.description[lang]}
                        </p>

                        {(provider.officeAddress || provider.verifiedPhone) && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#526071] pt-1">
                            {provider.officeAddress && (
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#64748B]" aria-hidden="true" />
                                <span className="truncate">{provider.officeAddress[lang]}</span>
                              </span>
                            )}
                            {provider.verifiedPhone && (
                              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#047857]">
                                <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{provider.verifiedPhone}</span>
                              </span>
                            )}
                          </div>
                        )}

                        {provider.categories.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {provider.categories.slice(0, 4).map((cat) => (
                              <span
                                key={cat}
                                className="px-2 py-0.5 text-[11px] font-medium text-[#334155] bg-[#F1F5F9] border border-[#E2E8F0] rounded"
                              >
                                {t2.services.categories[cat]}
                              </span>
                            ))}
                            {provider.categories.length > 4 && (
                              <span className="px-2 py-0.5 text-[11px] font-medium text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded">
                                +{provider.categories.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#EEF2F6]">
                        <span className="text-sm font-semibold text-[#0F1E33] inline-flex items-center gap-1.5">
                          <span>{tDir.directory.viewProviderProfile}</span>
                          <ArrowRight
                            className="w-4 h-4 transition-transform group-hover:translate-x-0.5 shrink-0"
                            aria-hidden="true"
                          />
                        </span>
                        {provider.officialUrl && sanitizeExternalUrl(provider.officialUrl) && (
                          <span className="text-[11px] font-mono text-[#64748B] truncate max-w-[190px]">
                            {provider.officialUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                          </span>
                        )}
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* All Individual Services View */}
        {viewMode === 'services' && (
          <>
            {filteredServices.length === 0 ? (
              <div className="p-10 text-center bg-white border border-dashed border-[#CBD5E1] rounded-xl space-y-3">
                <p className="text-sm text-[#526071]">{tDir.directory.emptyServices}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[40px] px-4 text-xs font-semibold text-[#0F1E33] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
                >
                  {tDir.directory.resetFilters}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#DCE2EA] rounded-xl bg-white overflow-hidden">
                {filteredServices.map((srv) => {
                  const providerSlug = srv.providerSlug ?? '';
                  const serviceSlug = srv.slug ?? '';
                  const provider = providerBySlug.get(providerSlug);
                  const safeUrl = srv.officialUrl ? sanitizeExternalUrl(srv.officialUrl) : null;
                  const detailHref =
                    providerSlug && serviceSlug
                      ? buildServiceUrl(providerSlug, serviceSlug)
                      : '#/services';

                  return (
                    <article
                      key={srv.id}
                      className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-xs font-medium text-[#526071] flex flex-wrap items-center gap-x-1.5">
                          <span>{t2.services.categories[srv.category]}</span>
                          <span aria-hidden="true">·</span>
                          {provider ? (
                            <a
                              href={buildProviderUrl(provider.slug)}
                              onClick={(e) => {
                                e.preventDefault();
                                onOpenProvider(provider.slug);
                              }}
                              className="text-[#0F1E33] hover:underline font-semibold"
                            >
                              {provider.name[lang]}
                            </a>
                          ) : (
                            <span>{srv.departmentName[lang]}</span>
                          )}
                        </p>
                        <h2 className="text-lg font-bold text-[#0F1E33]">
                          <a
                            href={detailHref}
                            onClick={(e) => {
                              if (providerSlug && serviceSlug) {
                                e.preventDefault();
                                onOpenService(providerSlug, serviceSlug);
                              }
                            }}
                            className="hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] rounded-sm"
                          >
                            {srv.title[lang]}
                          </a>
                        </h2>
                        <p className="text-sm text-[#526071] max-w-3xl leading-relaxed">
                          {srv.description[lang]}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={detailHref}
                          onClick={(e) => {
                            if (providerSlug && serviceSlug) {
                              e.preventDefault();
                              onOpenService(providerSlug, serviceSlug);
                            }
                          }}
                          className="min-h-[42px] px-4 text-sm font-semibold text-white bg-[#0F1E33] hover:bg-[#192E4D] rounded-lg inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33]"
                        >
                          <span>{tDir.directory.viewServiceDetails}</span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[42px] px-3.5 text-xs font-semibold text-[#0F1E33] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t2.services.visitOfficial}</span>
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
