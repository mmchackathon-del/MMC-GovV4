-- Hamro Butwal — Fix 004: Service Providers & Service Offerings Directory
-- Non-destructive, idempotent migration. Preserves all existing tables and rows.
-- Enables public read of published providers/services while restricting writes
-- and unpublished drafts strictly to active Admins (public.is_admin()).

BEGIN;

-- 1. Service Providers table (mapped cleanly to verified civic organizations)
CREATE TABLE IF NOT EXISTS public.service_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 80),
  legacy_department_id text UNIQUE,
  name_en text NOT NULL CHECK (char_length(trim(name_en)) BETWEEN 2 AND 160),
  name_ne text NOT NULL CHECK (char_length(trim(name_ne)) BETWEEN 2 AND 200),
  responsible_org_en text CHECK (responsible_org_en IS NULL OR char_length(trim(responsible_org_en)) <= 160),
  responsible_org_ne text CHECK (responsible_org_ne IS NULL OR char_length(trim(responsible_org_ne)) <= 200),
  description_en text NOT NULL CHECK (char_length(trim(description_en)) BETWEEN 2 AND 1200),
  description_ne text NOT NULL CHECK (char_length(trim(description_ne)) BETWEEN 2 AND 1400),
  icon_key text NOT NULL DEFAULT 'landmark'
    CHECK (icon_key IN ('landmark', 'shield', 'building', 'compass', 'heart', 'leaf', 'graduation', 'wrench', 'briefcase', 'alert')),
  logo_url text CHECK (logo_url IS NULL OR logo_url ~ '^https?://'),
  office_address_en text CHECK (office_address_en IS NULL OR char_length(trim(office_address_en)) <= 300),
  office_address_ne text CHECK (office_address_ne IS NULL OR char_length(trim(office_address_ne)) <= 350),
  verified_phone text CHECK (verified_phone IS NULL OR char_length(trim(verified_phone)) <= 40),
  verified_email text CHECK (verified_email IS NULL OR char_length(trim(verified_email)) <= 120),
  opening_hours_en text CHECK (opening_hours_en IS NULL OR char_length(trim(opening_hours_en)) <= 240),
  opening_hours_ne text CHECK (opening_hours_ne IS NULL OR char_length(trim(opening_hours_ne)) <= 280),
  official_url text CHECK (official_url IS NULL OR official_url ~ '^https?://'),
  categories text[] NOT NULL DEFAULT '{}'::text[],
  is_verified boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  last_verified date,
  source_note_en text CHECK (source_note_en IS NULL OR char_length(trim(source_note_en)) <= 300),
  source_note_ne text CHECK (source_note_ne IS NULL OR char_length(trim(source_note_ne)) <= 350),
  sort_order smallint NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT timezone('UTC', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('UTC', now())
);

DROP TRIGGER IF EXISTS trg_service_providers_updated_at ON public.service_providers;
CREATE TRIGGER trg_service_providers_updated_at
  BEFORE UPDATE ON public.service_providers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_service_providers_published_sort
  ON public.service_providers(is_published, sort_order, name_en);

-- 2. Individual Service Offerings linked to a Service Provider
CREATE TABLE IF NOT EXISTS public.service_offerings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 80),
  legacy_service_id text UNIQUE,
  category text NOT NULL CHECK (category IN (
    'government_ward',
    'health',
    'education',
    'environment_waste',
    'disaster',
    'agriculture',
    'employment_business',
    'utilities'
  )),
  title_en text NOT NULL CHECK (char_length(trim(title_en)) BETWEEN 2 AND 180),
  title_ne text NOT NULL CHECK (char_length(trim(title_ne)) BETWEEN 2 AND 220),
  description_en text NOT NULL CHECK (char_length(trim(description_en)) BETWEEN 2 AND 1500),
  description_ne text NOT NULL CHECK (char_length(trim(description_ne)) BETWEEN 2 AND 1800),
  department_label_en text CHECK (department_label_en IS NULL OR char_length(trim(department_label_en)) <= 160),
  department_label_ne text CHECK (department_label_ne IS NULL OR char_length(trim(department_label_ne)) <= 200),
  eligibility_en text CHECK (eligibility_en IS NULL OR char_length(trim(eligibility_en)) <= 800),
  eligibility_ne text CHECK (eligibility_ne IS NULL OR char_length(trim(eligibility_ne)) <= 1000),
  -- JSONB array of { "en": "...", "ne": "..." }
  required_documents jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(required_documents) = 'array'),
  fees_note_en text CHECK (fees_note_en IS NULL OR char_length(trim(fees_note_en)) <= 600),
  fees_note_ne text CHECK (fees_note_ne IS NULL OR char_length(trim(fees_note_ne)) <= 700),
  processing_time_en text CHECK (processing_time_en IS NULL OR char_length(trim(processing_time_en)) <= 300),
  processing_time_ne text CHECK (processing_time_ne IS NULL OR char_length(trim(processing_time_ne)) <= 350),
  procedure_en text NOT NULL CHECK (char_length(trim(procedure_en)) BETWEEN 2 AND 1500),
  procedure_ne text NOT NULL CHECK (char_length(trim(procedure_ne)) BETWEEN 2 AND 1800),
  online_application_supported boolean NOT NULL DEFAULT false,
  application_url text CHECK (application_url IS NULL OR application_url ~ '^https?://'),
  official_url text CHECK (official_url IS NULL OR official_url ~ '^https?://'),
  verified_contact text CHECK (verified_contact IS NULL OR char_length(trim(verified_contact)) <= 60),
  map_location_id text CHECK (map_location_id IS NULL OR char_length(trim(map_location_id)) <= 80),
  is_published boolean NOT NULL DEFAULT false,
  sort_order smallint NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT timezone('UTC', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('UTC', now()),
  UNIQUE (provider_id, slug)
);

DROP TRIGGER IF EXISTS trg_service_offerings_updated_at ON public.service_offerings;
CREATE TRIGGER trg_service_offerings_updated_at
  BEFORE UPDATE ON public.service_offerings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_service_offerings_provider_pub
  ON public.service_offerings(provider_id, is_published, sort_order);
CREATE INDEX IF NOT EXISTS idx_service_offerings_category_pub
  ON public.service_offerings(category, is_published);

-- 3. Non-destructively extend audit_logs entity_type check if present
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'audit_logs_entity_type_check'
      AND conrelid = 'public.audit_logs'::regclass
  ) THEN
    ALTER TABLE public.audit_logs DROP CONSTRAINT audit_logs_entity_type_check;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'audit_logs' AND relnamespace = 'public'::regnamespace) THEN
    ALTER TABLE public.audit_logs
      ADD CONSTRAINT audit_logs_entity_type_check
      CHECK (entity_type IN (
        'profile',
        'complaint',
        'officer_assignment',
        'department',
        'service_provider',
        'service_offering'
      ));
  END IF;
END;
$$;

-- 4. Row-Level Security & Least-Privilege Grants
ALTER TABLE public.service_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_offerings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_providers_public_read" ON public.service_providers;
CREATE POLICY "service_providers_public_read"
  ON public.service_providers FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "service_providers_admin_insert" ON public.service_providers;
CREATE POLICY "service_providers_admin_insert"
  ON public.service_providers FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "service_providers_admin_update" ON public.service_providers;
CREATE POLICY "service_providers_admin_update"
  ON public.service_providers FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "service_providers_admin_delete" ON public.service_providers;
CREATE POLICY "service_providers_admin_delete"
  ON public.service_providers FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "service_offerings_public_read" ON public.service_offerings;
CREATE POLICY "service_offerings_public_read"
  ON public.service_offerings FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      is_published = true
      AND EXISTS (
        SELECT 1 FROM public.service_providers sp
        WHERE sp.id = provider_id AND sp.is_published = true
      )
    )
  );

DROP POLICY IF EXISTS "service_offerings_admin_insert" ON public.service_offerings;
CREATE POLICY "service_offerings_admin_insert"
  ON public.service_offerings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "service_offerings_admin_update" ON public.service_offerings;
CREATE POLICY "service_offerings_admin_update"
  ON public.service_offerings FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "service_offerings_admin_delete" ON public.service_offerings;
CREATE POLICY "service_offerings_admin_delete"
  ON public.service_offerings FOR DELETE
  TO authenticated
  USING (public.is_admin());

REVOKE ALL ON public.service_providers FROM PUBLIC;
REVOKE ALL ON public.service_offerings FROM PUBLIC;
GRANT SELECT ON public.service_providers TO anon, authenticated;
GRANT SELECT ON public.service_offerings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_providers TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_offerings TO authenticated;

-- 5. Seed existing verified providers & services (zero fabricated records)
INSERT INTO public.service_providers (
  slug, legacy_department_id, name_en, name_ne, responsible_org_en, responsible_org_ne,
  description_en, description_ne, icon_key, office_address_en, office_address_ne,
  verified_phone, verified_email, opening_hours_en, opening_hours_ne,
  official_url, categories, is_verified, is_published, last_verified, sort_order
)
VALUES
  (
    'butwal-municipal-executive',
    'dept-executive',
    'Office of the Municipal Executive — Butwal Sub-Metropolitan City',
    'नगर कार्यपालिकाको कार्यालय — बुटवल उपमहानगरपालिका',
    'Butwal Sub-Metropolitan City',
    'बुटवल उपमहानगरपालिका',
    'Central municipal administration, Citizen Charter (नागरिक वडापत्र), official notices, tenders, and public correspondence. IT desk email: ito.butwalmun@gmail.com.',
    'केन्द्रीय नगर प्रशासन, नागरिक वडापत्र, आधिकारिक सूचना, बोलपत्र तथा सार्वजनिक पत्राचार। सूचना प्रविधि इमेल: ito.butwalmun@gmail.com।',
    'landmark',
    'Butwal, Rupandehi, Lumbini Province',
    'बुटवल, रूपन्देही, लुम्बिनी प्रदेश',
    '+977-71-540035',
    'info@butwalmun.gov.np',
    NULL,
    NULL,
    'https://butwalmun.gov.np',
    ARRAY['government_ward', 'employment_business', 'health', 'education', 'environment_waste', 'agriculture', 'utilities'],
    true,
    true,
    '2026-12-26',
    10
  ),
  (
    'dao-rupandehi',
    'dept-dao-rupandehi',
    'District Administration Office, Rupandehi',
    'जिल्ला प्रशासन कार्यालय, रूपन्देही',
    'Ministry of Home Affairs, Government of Nepal',
    'गृह मन्त्रालय, नेपाल सरकार',
    'Citizenship certificates & copies (desk: +977-071-572658), National ID (NID), e-Passport issuance/renewal, NGO registration, law & order, and disaster relief coordination. Toll-free: 1618071521053.',
    'नागरिकता प्रमाणपत्र तथा प्रतिलिपि (+९७७-०७१-५७२६५८), राष्ट्रिय परिचयपत्र, राहदानी, संघ-संस्था दर्ता, शान्ति सुरक्षा तथा विपद समन्वय। टोल-फ्री: १६१८०७१५२१०५३।',
    'shield',
    'Siddharthanagar (Bhairahawa), Rupandehi',
    'सिद्धार्थनगर (भैरहवा), रूपन्देही',
    '+977-071-570159',
    'daorupandehi@gmail.com',
    'Mon–Fri 9:00 AM – 5:00 PM (closed Saturdays & public holidays)',
    'सोम–शुक्र बिहान ९:०० – बेलुका ५:०० (शनिबार र सार्वजनिक बिदा बन्द)',
    'https://daorupandehi.moha.gov.np',
    ARRAY['government_ward', 'disaster'],
    true,
    true,
    '2026-12-26',
    20
  ),
  (
    'lumbini-ocmcm',
    'dept-lumbini-ocmcm',
    'Office of the Chief Minister & Council of Ministers, Lumbini Province',
    'मुख्यमन्त्री तथा मन्त्रिपरिषद्को कार्यालय, लुम्बिनी प्रदेश',
    'Government of Lumbini Province',
    'लुम्बिनी प्रदेश सरकार',
    'Provincial executive office publishing provincial policies, cabinet decisions, and official announcements for Lumbini Province.',
    'लुम्बिनी प्रदेशका नीति, मन्त्रिपरिषद् निर्णय तथा आधिकारिक प्रदेश सूचना प्रकाशित गर्ने निकाय।',
    'building',
    'Lumbini Province (Official Portal)',
    'लुम्बिनी प्रदेश (आधिकारिक पोर्टल)',
    NULL,
    NULL,
    NULL,
    NULL,
    'https://ocmcm.lumbini.gov.np',
    ARRAY[]::text[],
    true,
    true,
    '2026-12-26',
    30
  ),
  (
    'lumbini-ppc',
    'dept-lumbini-ppc',
    'Lumbini Province Planning Commission',
    'प्रदेश योजना आयोग, लुम्बिनी प्रदेश',
    'Government of Lumbini Province',
    'लुम्बिनी प्रदेश सरकार',
    'Official provincial planning body publishing development plans, periodic planning frameworks, and provincial policy documents.',
    'आवधिक विकास योजना, नीति दस्तावेज र प्रदेशस्तरीय योजना समन्वय प्रकाशित गर्ने आधिकारिक निकाय।',
    'compass',
    'Lumbini Province (Official Portal)',
    'लुम्बिनी प्रदेश (आधिकारिक पोर्टल)',
    NULL,
    NULL,
    NULL,
    NULL,
    'https://ppc.lumbini.gov.np',
    ARRAY[]::text[],
    true,
    true,
    '2026-12-26',
    40
  )
ON CONFLICT (slug) DO NOTHING;

-- Seed the 10 verified public services mapped to their existing providers
INSERT INTO public.service_offerings (
  provider_id, slug, legacy_service_id, category,
  title_en, title_ne, description_en, description_ne,
  department_label_en, department_label_ne,
  eligibility_en, eligibility_ne, required_documents,
  fees_note_en, fees_note_ne, processing_time_en, processing_time_ne,
  procedure_en, procedure_ne, online_application_supported, application_url,
  official_url, verified_contact, map_location_id, is_published, sort_order
)
SELECT
  sp.id, v.slug, v.legacy_id, v.category,
  v.title_en, v.title_ne, v.desc_en, v.desc_ne,
  v.dept_en, v.dept_ne,
  v.elig_en, v.elig_ne, v.docs::jsonb,
  v.fees_en, v.fees_ne, NULL, NULL,
  v.proc_en, v.proc_ne, false, NULL,
  v.official_url, v.contact, v.map_id, true, v.sort_order
FROM (VALUES
  (
    'butwal-municipal-executive', 'civil-registration-vital-records', 'srv-vital-reg', 'government_ward',
    'Civil Registration & Vital Records', 'घटना दर्ता तथा नागरिक सिफारिस',
    'Birth, death, marriage, migration, and relationship verification guidance processed through respective Ward Offices (Wards 1–19).',
    'जन्म, मृत्यु, विवाह, बसाइँसराइ तथा नाता प्रमाणित सम्बन्धी वडा कार्यालय (वडा १–१९) बाट प्रदान हुने सेवा जानकारी।',
    'Butwal Ward Offices (Wards 1–19)', 'बुटवल वडा कार्यालयहरू (वडा १–१९)',
    'Residents registered within the relevant ward of Butwal Sub-Metropolitan City.', 'बुटवल उपमहानगरपालिकाको सम्बन्धित वडामा बसोबास गर्ने नागरिकहरू।',
    '[{"en":"Nepali citizenship copy (confirm exact checklist in the official Citizen Charter)","ne":"नागरिकताको प्रतिलिपि (आधिकारिक नागरिक वडापत्रमा यकिन सूची हेर्नुहोस्)"},{"en":"Supporting hospital or family records where applicable","ne":"आवश्यक अनुसार अस्पताल वा पारिवारिक प्रमाण कागजात"}]',
    'Verify current official fee schedule in the municipal Citizen Charter at butwalmun.gov.np or eservice.butwalmun.gov.np.',
    'आधिकारिक शुल्क दरका लागि butwalmun.gov.np वा eservice.butwalmun.gov.np मा रहेको नागरिक वडापत्र हेर्नुहोस्।',
    'Check official checklists online or visit your Ward Office with original documents. Hamro Butwal does not process ward applications.',
    'आधिकारिक सूची अनलाइन हेर्नुहोस् वा सक्कल कागजात सहित वडा कार्यालयमा जानुहोस्। यो पोर्टलबाट आवेदन दर्ता हुँदैन।',
    'https://eservice.butwalmun.gov.np', '+977-71-540035', 'loc-municipal-hq', 10
  ),
  (
    'dao-rupandehi', 'citizenship-national-id', 'srv-citizenship-nid', 'government_ward',
    'Citizenship Certificates & National ID (NID)', 'नागरिकता प्रमाणपत्र तथा राष्ट्रिय परिचयपत्र',
    'Citizenship issuance, copies (प्रतिलिपि), and National Identity Card enrollment through District Administration Office, Rupandehi.',
    'जिल्ला प्रशासन कार्यालय, रूपन्देही मार्फत नागरिकता प्रमाणपत्र, प्रतिलिपि तथा राष्ट्रिय परिचयपत्र (NID) दर्ता सेवा।',
    'District Administration Office, Rupandehi', 'जिल्ला प्रशासन कार्यालय, रूपन्देही',
    NULL, NULL, '[]',
    'Confirm official revenue stamp/fee requirements directly at daorupandehi.moha.gov.np before visiting.',
    'जानुअघि आधिकारिक शुल्क/राजस्व विवरण daorupandehi.moha.gov.np मा पुष्टि गर्नुहोस्।',
    'Visit DAO Rupandehi (Siddharthanagar/Bhairahawa) Mon–Fri 9:00 AM–5:00 PM (closed Saturdays & public holidays). Citizenship records desk: +977-071-572658.',
    'सोम–शुक्र बिहान ९:००–बेलुका ५:०० बजेसम्म जिल्ला प्रशासन कार्यालय रूपन्देही (भैरहवा) मा सम्पर्क गर्नुहोस्। नागरिकता शाखा: +९७७-०७१-५७२६५८।',
    'https://daorupandehi.moha.gov.np', '+977-071-570159', NULL, 10
  ),
  (
    'dao-rupandehi', 'epassport-issuance-renewal', 'srv-epassport', 'government_ward',
    'e-Passport Issuance & Renewal', 'विद्युतीय राहदानी (e-Passport) सेवा',
    'Official e-Passport enrollment and renewal coordination via District Administration Office, Rupandehi.',
    'जिल्ला प्रशासन कार्यालय, रूपन्देही मार्फत विद्युतीय राहदानी आवेदन तथा नवीकरण समन्वय।',
    'District Administration Office, Rupandehi', 'जिल्ला प्रशासन कार्यालय, रूपन्देही',
    NULL, NULL, '[]',
    'Passport fees are set by the Government of Nepal — verify directly on daorupandehi.moha.gov.np.',
    'राहदानी शुल्क नेपाल सरकारद्वारा निर्धारित हुन्छ — daorupandehi.moha.gov.np मा पुष्टि गर्नुहोस्।',
    'Check appointment rules and required original documents directly with DAO Rupandehi (+977-071-570159) before visiting.',
    'जानुअघि आवश्यक सक्कल कागजात र मिति प्रणाली बारे जिल्ला प्रशासन कार्यालय (+९७७-०७१-५७०१५९) मा बुझ्नुहोस्।',
    'https://daorupandehi.moha.gov.np', '+977-071-570159', NULL, 20
  ),
  (
    'butwal-municipal-executive', 'local-business-registration', 'srv-business-reg', 'employment_business',
    'Local Business Registration & Renewal', 'स्थानीय व्यवसाय दर्ता तथा नवीकरण',
    'Guidance for registering, renewing, or updating local shops and enterprises operating inside Butwal Sub-Metropolitan City.',
    'बुटवल उपमहानगरपालिका भित्र सञ्चालित पसल तथा व्यवसाय दर्ता, नवीकरण र अद्यावधिक सम्बन्धी जानकारी।',
    'Butwal Municipal Executive / Ward Desk', 'बुटवल नगर कार्यपालिका / वडा डेस्क',
    NULL, NULL, '[]',
    'Fee rates depend on business category — verify directly with the municipality before payment.',
    'व्यवसायको प्रकार अनुसार शुल्क फरक हुन्छ — भुक्तानी अघि नगरपालिकामा पुष्टि गर्नुहोस्।',
    'Check official requirements on butwalmun.gov.np or visit the municipal office directly. Hamro Butwal does not process payments or registrations.',
    'butwalmun.gov.np मा आधिकारिक विवरण हेर्नुहोस् वा नगर कार्यालयमा सम्पर्क गर्नुहोस्।',
    'https://butwalmun.gov.np', '+977-71-540035', 'loc-municipal-hq', 20
  ),
  (
    'butwal-municipal-executive', 'public-health-emergency-access', 'srv-public-health', 'health',
    'Public Health & Emergency Medical Access', 'जनस्वास्थ्य तथा आपतकालीन स्वास्थ्य सेवा',
    'Access verified national emergency medical numbers (Ambulance 102) and official municipal health notice links.',
    'प्रमाणित राष्ट्रिय आपतकालीन स्वास्थ्य नम्बर (एम्बुलेन्स १०२) तथा नगरपालिकाको स्वास्थ्य सूचना पोर्टल।',
    'Butwal Sub-Metropolitan City / Emergency 102', 'बुटवल उपमहानगरपालिका / आपतकालीन १०२',
    NULL, NULL, '[]',
    'Confirm any program fees directly at authorized government health facilities.',
    'आधिकारिक स्वास्थ्य संस्थामा सिधै शुल्क वा नि:शुल्क सेवा पुष्टि गर्नुहोस्।',
    'For medical emergencies, dial Ambulance 102 immediately. Check butwalmun.gov.np for official public immunization notices.',
    'आपतकालीन स्वास्थ्य सेवाका लागि तुरुन्त एम्बुलेन्स १०२ मा फोन गर्नुहोस्। खोप सूचनाका लागि butwalmun.gov.np हेर्नुहोस्।',
    'https://butwalmun.gov.np', '102', 'loc-health-ref', 30
  ),
  (
    'butwal-municipal-executive', 'education-scholarship-notices', 'srv-education', 'education',
    'Education & Official Scholarship Notices', 'शिक्षा तथा आधिकारिक छात्रवृत्ति सूचना',
    'Direct link to official Butwal Sub-Metropolitan City notices for schools, academic updates, and scholarship deadlines.',
    'विद्यालय, शैक्षिक अद्यावधिक र छात्रवृत्ति सूचनाका लागि बुटवल उपमहानगरपालिकाको आधिकारिक पोर्टल।',
    'Butwal Sub-Metropolitan City (Official Notices)', 'बुटवल उपमहानगरपालिका (आधिकारिक सूचना)',
    NULL, NULL, '[]',
    'Eligibility and fee waivers are published solely in official notices at butwalmun.gov.np.',
    'योग्यता र शुल्क छुट आधिकारिक सूचनामा मात्र प्रकाशित हुन्छ — butwalmun.gov.np हेर्नुहोस्।',
    'Check Information Center (सूचना केन्द्र) on butwalmun.gov.np and submit applications through your school or the municipal office.',
    'butwalmun.gov.np को सूचना केन्द्र हेर्नुहोस् र विद्यालय वा नगर कार्यालयमा आवेदन दिनुहोस्।',
    'https://butwalmun.gov.np', '+977-71-540035', NULL, 40
  ),
  (
    'butwal-municipal-executive', 'solid-waste-drainage-coordination', 'srv-waste-mgmt', 'environment_waste',
    'Solid Waste Pickup & Drainage Coordination', 'फोहोर संकलन तथा ढल निकास समन्वय',
    'How to contact your Ward Office or log a civic complaint about missed waste collection points, dumping spots, or blocked drains.',
    'छुटेको फोहोर संकलन, जथाभावी फोहोर वा बन्द ढल निकास बारे वडा कार्यालयमा समन्वय वा गुनासो दर्ता गर्ने जानकारी।',
    'Respective Ward Office (Wards 1–19)', 'सम्बन्धित वडा कार्यालय (वडा १–१९)',
    NULL, NULL, '[]',
    'Confirm household collection schedules and any official charges directly with your Ward Office.',
    'घरेलु फोहोर संकलन तालिका र आधिकारिक शुल्क सम्बन्धित वडा कार्यालयमा पुष्टि गर्नुहोस्।',
    'Sign in to submit a tracked complaint (when database is connected) or contact Butwal Sub-Metropolitan City directly at +977-71-540035.',
    'ट्र्याक गर्न मिल्ने गुनासो दर्ता गर्न साइन इन गर्नुहोस् वा सिधै +९७७-७१-५४००३५ मा सम्पर्क गर्नुहोस्।',
    'https://butwalmun.gov.np', '+977-71-540035', NULL, 50
  ),
  (
    'dao-rupandehi', 'disaster-response-helplines', 'srv-disaster', 'disaster',
    'Disaster Response & Emergency Helplines', 'विपद व्यवस्थापन तथा आपतकालीन हेल्पलाइन',
    'Verified Government of Nepal emergency shortcodes for flooding, landslides, fire, traffic emergencies, child safety, and women support.',
    'बाढी, पहिरो, आगलागी, ट्राफिक जोखिम, बालबालिका र महिला सहायताका लागि नेपाल सरकारका प्रमाणित आपतकालीन नम्बरहरू।',
    'Emergency Services & DAO Rupandehi', 'आपतकालीन सेवा तथा जिल्ला प्रशासन कार्यालय रूपन्देही',
    NULL, NULL, '[]',
    'Police (100), Fire (101), Ambulance (102), Traffic (103), Child (1098), Hello Sarkar (1111), Women (1145), Disaster (1234).',
    'प्रहरी (१००), दमकल (१०१), एम्बुलेन्स (१०२), ट्राफिक (१०३), बाल (१०९८), हेलो सरकार (११११), महिला (११४५), विपद (१२३४)।',
    'In active flooding, landslide, or fire emergencies, dial the appropriate emergency shortcode immediately. Do not rely on web forms.',
    'बाढी, पहिरो वा आगलागी जस्ता आपतकालमा वेब फारमको सट्टा तुरुन्त फोन गर्नुहोस्।',
    'https://nepal.gov.np', '1234', 'loc-emergency-ref', 30
  ),
  (
    'butwal-municipal-executive', 'agriculture-livestock-support', 'srv-agriculture', 'agriculture',
    'Agriculture & Livestock Support Information', 'कृषि तथा पशुपन्छी सेवा जानकारी',
    'Official municipal portal reference for farmers across Butwal wards seeking verified subsidy or technical extension notices.',
    'प्रमाणित अनुदान तथा कृषि प्राविधिक सूचना खोज्ने किसानका लागि आधिकारिक नगर पोर्टल सन्दर्भ।',
    'Butwal Sub-Metropolitan City', 'बुटवल उपमहानगरपालिका',
    NULL, NULL, '[]',
    'Confirm subsidy terms and eligibility strictly via official municipal announcements at butwalmun.gov.np.',
    'अनुदान र योग्यता आधिकारिक नगर सूचना (butwalmun.gov.np) मार्फत मात्र पुष्टि गर्नुहोस्।',
    'Review official notices published on butwalmun.gov.np or contact your Ward Office directly.',
    'butwalmun.gov.np मा प्रकाशित सूचना हेर्नुहोस् वा वडा कार्यालयमा सम्पर्क गर्नुहोस्।',
    'https://butwalmun.gov.np', '+977-71-540035', NULL, 60
  ),
  (
    'butwal-municipal-executive', 'drinking-water-streetlight-issues', 'srv-water-utilities', 'utilities',
    'Drinking Water & Streetlight Issues', 'खानेपानी तथा सडक बत्ती मर्मत जानकारी',
    'Guidance for documenting roadside pipeline leaks, interrupted supply lines, or non-functional streetlights at intersections.',
    'पाइप चुहावट, खानेपानी अवरोध वा चोकका अँध्यारा सडक बत्ती रिपोर्ट गर्ने जानकारी।',
    'Municipal Office / Utility Provider', 'नगर कार्यालय / सेवा प्रदायक निकाय',
    NULL, NULL, '[]',
    'Utility connection fees vary by provider — confirm directly with the authorized water or electricity office.',
    'नयाँ जडान शुल्क आधिकारिक सेवा प्रदायक कार्यालयमा पुष्टि गर्नुहोस्।',
    'Note the nearest landmark or pole area (do not post private meter numbers publicly) and contact the municipality at +977-71-540035.',
    'नजिकको चोक वा पहिचान लेख्नुहोस् (निजी मिटर नम्बर सार्वजनिक नगर्नुहोस्) र +९७७-७१-५४००३५ मा सम्पर्क गर्नुहोस्।',
    'https://butwalmun.gov.np', '+977-71-540035', NULL, 70
  )
) AS v(
  provider_slug, slug, legacy_id, category,
  title_en, title_ne, desc_en, desc_ne,
  dept_en, dept_ne, elig_en, elig_ne, docs,
  fees_en, fees_ne, proc_en, proc_ne,
  official_url, contact, map_id, sort_order
)
JOIN public.service_providers sp ON sp.slug = v.provider_slug
ON CONFLICT (provider_id, slug) DO NOTHING;

COMMIT;

-- Read-only verification queries (uncomment to run after applying):
-- SELECT slug, name_en, is_published, array_length(categories, 1) AS cat_count FROM public.service_providers ORDER BY sort_order;
-- SELECT sp.slug AS provider, so.slug AS service, so.category, so.is_published
--   FROM public.service_offerings so JOIN public.service_providers sp ON sp.id = so.provider_id
--   ORDER BY sp.sort_order, so.sort_order;
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('service_providers', 'service_offerings');
