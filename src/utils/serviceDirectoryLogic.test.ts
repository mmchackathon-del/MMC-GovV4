import test from 'node:test';
import assert from 'node:assert/strict';
import { MUNICIPAL_DEPARTMENTS, PUBLIC_SERVICES, VERIFIED_CITY_FACTS } from '../data/phase2Data';
import { canAccessRoute } from './authLogic';
import {
  buildFallbackProviders,
  buildProviderUrl,
  buildServiceUrl,
  enrichServicesWithSlugs,
  filterProviders,
  findProviderBySlug,
  findServiceBySlugs,
  getServicesForProvider,
  parseServiceHash,
  slugifyServiceIdentifier,
  validateProviderForm,
  validateServiceOfferingForm,
} from './serviceDirectoryLogic';

const providers = buildFallbackProviders(
  MUNICIPAL_DEPARTMENTS,
  enrichServicesWithSlugs(PUBLIC_SERVICES),
  VERIFIED_CITY_FACTS.lastVerified
);
const services = enrichServicesWithSlugs(PUBLIC_SERVICES);

test('parseServiceHash handles directory, provider profile, and service detail URLs', () => {
  assert.deepEqual(parseServiceHash('#/services'), { kind: 'directory' });
  assert.deepEqual(parseServiceHash('#/services/'), { kind: 'directory' });
  assert.deepEqual(parseServiceHash('#/services/dao-rupandehi'), {
    kind: 'provider',
    providerSlug: 'dao-rupandehi',
  });
  assert.deepEqual(parseServiceHash('#/services/dao-rupandehi/citizenship-national-id'), {
    kind: 'service',
    providerSlug: 'dao-rupandehi',
    serviceSlug: 'citizenship-national-id',
  });
  assert.deepEqual(parseServiceHash('#/services/DAO-Rupandehi/ePassport-Issuance-Renewal?tab=docs'), {
    kind: 'service',
    providerSlug: 'dao-rupandehi',
    serviceSlug: 'epassport-issuance-renewal',
  });
  assert.equal(parseServiceHash('#/city'), null);
  assert.equal(parseServiceHash('#/home'), null);
});

test('URL builders produce clean round-trippable hashes', () => {
  const pUrl = buildProviderUrl('dao-rupandehi');
  assert.equal(pUrl, '#/services/dao-rupandehi');
  assert.deepEqual(parseServiceHash(pUrl), { kind: 'provider', providerSlug: 'dao-rupandehi' });

  const sUrl = buildServiceUrl('butwal-municipal-executive', 'civil-registration-vital-records');
  assert.equal(sUrl, '#/services/butwal-municipal-executive/civil-registration-vital-records');
  assert.deepEqual(parseServiceHash(sUrl), {
    kind: 'service',
    providerSlug: 'butwal-municipal-executive',
    serviceSlug: 'civil-registration-vital-records',
  });
});

test('All existing verified departments and services map cleanly with zero data loss', () => {
  assert.equal(providers.length, MUNICIPAL_DEPARTMENTS.length);
  assert.equal(services.length, PUBLIC_SERVICES.length);
  for (const s of services) {
    assert.ok(s.slug && s.slug.length >= 2);
    assert.ok(s.providerSlug);
    assert.ok(findProviderBySlug(providers, s.providerSlug!));
    assert.ok(findServiceBySlugs(providers, services, s.providerSlug!, s.slug!));
    // Verify no fake online application flag on existing reference services
    assert.equal(s.onlineApplicationSupported, false);
  }
});

test('Provider lookup handles populated, sparse, and unknown slugs accurately', () => {
  const dao = findProviderBySlug(providers, 'dao-rupandehi');
  assert.ok(dao);
  assert.equal(getServicesForProvider(services, dao!).length, 3);
  assert.ok(dao!.verifiedPhone);
  assert.ok(dao!.openingHours);

  const ocmcm = findProviderBySlug(providers, 'lumbini-ocmcm');
  assert.ok(ocmcm);
  assert.equal(getServicesForProvider(services, ocmcm!).length, 0);
  assert.equal(ocmcm!.verifiedPhone, null);
  assert.equal(ocmcm!.openingHours, null);

  assert.equal(findProviderBySlug(providers, 'non-existent-provider'), null);
  assert.equal(findServiceBySlugs(providers, services, 'dao-rupandehi', 'missing-service'), null);
});

test('filterProviders filters by category and search query across providers and offered services', () => {
  const health = filterProviders(providers, services, 'health', '', 'en');
  assert.equal(health.length, 1);
  assert.equal(health[0].slug, 'butwal-municipal-executive');

  const passport = filterProviders(providers, services, 'all', 'passport', 'en');
  assert.equal(passport.length, 1);
  assert.equal(passport[0].slug, 'dao-rupandehi');

  const none = filterProviders(providers, services, 'education', 'zzzzzz', 'en');
  assert.equal(none.length, 0);
});

test('Provider and service detail routes are public while admin remains protected', () => {
  assert.deepEqual(canAccessRoute('provider-detail', 'guest'), { allowed: true });
  assert.deepEqual(canAccessRoute('service-detail', 'guest'), { allowed: true });
  assert.deepEqual(canAccessRoute('admin', 'guest'), {
    allowed: false,
    reason: 'auth_required',
  });
  assert.deepEqual(canAccessRoute('admin', 'citizen'), {
    allowed: false,
    reason: 'forbidden',
  });
});

test('Admin form validators enforce slugs, URLs, emails, and online application links', () => {
  assert.equal(slugifyServiceIdentifier('Water Supply & Drainage!'), 'water-supply-drainage');

  const badProvider = validateProviderForm({
    slug: 'Bad Slug!',
    nameEn: 'A',
    nameNe: '',
    descriptionEn: 'Valid desc',
    descriptionNe: 'विवरण',
    officialUrl: 'javascript:alert(1)',
    verifiedEmail: 'not-an-email',
  });
  assert.equal(badProvider.slug, 'invalid');
  assert.equal(badProvider.nameEn, 'tooShort');
  assert.equal(badProvider.nameNe, 'required');
  assert.equal(badProvider.officialUrl, 'invalid');
  assert.equal(badProvider.verifiedEmail, 'invalid');

  const badService = validateServiceOfferingForm({
    providerId: '',
    slug: 'valid-slug',
    titleEn: 'Vital Reg',
    titleNe: 'घटना दर्ता',
    descriptionEn: 'Desc',
    descriptionNe: 'विवरण',
    procedureEn: 'Visit office',
    procedureNe: 'कार्यालय जानुहोस्',
    onlineApplicationSupported: true,
    applicationUrl: '',
  });
  assert.equal(badService.providerId, 'required');
  assert.equal(badService.applicationUrl, 'required');
});
