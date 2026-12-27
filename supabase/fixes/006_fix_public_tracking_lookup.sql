-- ============================================================================
-- Hamro Butwal — Fix 006: Secure Public Track ID Lookup RPC & Integrity Audit
-- ============================================================================
-- Non-destructive, idempotent SQL fix. Safe to run on existing databases.
-- Requires: Migrations 000001–000004 (or /supabase/complete/hamro_butwal_complete.sql)
--           and Fixes 001–005.
--
-- ROOT CAUSE OF TRACK ID SEARCH RETURNING "No complaint found":
--   1. The frontend TrackComplaintModal only searched an in-memory session array
--      (local demo reports with BTW-XXXX IDs) and never queried Supabase.
--   2. Fix 003/005 rightly removed anonymous/public direct SELECT access to
--      public.complaints and restricted public.citizen_complaints_view to
--      authenticated owners/officers/admins. public.public_complaints_summary
--      only exposes rows where is_public = true (false by default on submit).
--      Therefore there was no secure server-side path for citizens (or guests
--      after logout / refresh / new device) to look up a persisted complaint
--      by its exact permanent tracking_id (e.g., HB-2026-01001A3).
--
-- FIX OVERVIEW (ALL SECURITY & RLS GUARANTEES PRESERVED):
--   - Keep RLS ENABLED on every table. Do NOT grant anon SELECT on
--     public.complaints, public.complaint_updates, or
--     public.complaint_attachments. Do NOT add OR is_public = true back.
--   - Add a narrowly-scoped, exact-match SECURITY DEFINER RPC:
--       public.track_complaint_by_id(p_tracking_id text) RETURNS jsonb
--     which:
--       * Trims & uppercases the input; rejects blank, malformed, wildcard,
--         and UUID-shaped strings so internal IDs cannot be probed or listed.
--       * Applies a rolling per-bucket rate limit backed by a private,
--         RLS-locked table (stores only a hashed key, never raw IP addresses).
--       * Matches strictly by exact equality on public.complaints.tracking_id
--         (falling back to upper(trim(tracking_id)) for legacy rows).
--       * Returns ONLY non-PII tracking fields and public timeline updates
--         (is_internal = false). Never exposes citizen_id, reporter name/email/
--         phone, internal complaint UUID, officer IDs, internal notes,
--         verification notes, rejection_reason, or private attachment URLs.
--   - Add a guarded case-insensitive unique index on upper(trim(tracking_id))
--     only if zero case-variant/whitespace duplicates exist (never deletes or
--     overwrites any existing record).
--   - Verify/report any legacy rows with NULL, blank, lowercase, whitespace,
--     or duplicate tracking_id values via read-only audit queries.
-- ============================================================================

BEGIN;

-- 1. Private rate-limit bucket table (NO client access; SECURITY DEFINER RPC only)
CREATE TABLE IF NOT EXISTS public.tracking_lookup_rate_limits (
  bucket_key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT timezone('UTC', now()),
  hit_count integer NOT NULL DEFAULT 1
);

ALTER TABLE public.tracking_lookup_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.tracking_lookup_rate_limits FROM PUBLIC, anon, authenticated;

-- 2. Non-destructive integrity checks for existing public.complaints.tracking_id rows
DO $$
DECLARE
  v_missing_count bigint;
  v_dup_count bigint;
  v_legacy_case_count bigint;
BEGIN
  SELECT count(*) INTO v_missing_count
  FROM public.complaints
  WHERE tracking_id IS NULL OR trim(tracking_id) = '';

  IF v_missing_count > 0 THEN
    RAISE NOTICE 'Fix 006 Audit: % complaint row(s) have NULL or blank tracking_id. Inspect with the verification query at the bottom before backfilling.', v_missing_count;
  END IF;

  SELECT count(*) INTO v_dup_count
  FROM (
    SELECT upper(trim(tracking_id))
    FROM public.complaints
    WHERE tracking_id IS NOT NULL AND trim(tracking_id) <> ''
    GROUP BY upper(trim(tracking_id))
    HAVING count(*) > 1
  ) d;

  IF v_dup_count > 0 THEN
    RAISE NOTICE 'Fix 006 Audit: % duplicate normalized tracking_id group(s) detected. Existing rows were NOT altered; resolve manually before creating idx_complaints_tracking_id_norm.', v_dup_count;
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'complaints'
      AND indexname = 'idx_complaints_tracking_id_norm'
  ) THEN
    CREATE UNIQUE INDEX idx_complaints_tracking_id_norm
      ON public.complaints (upper(trim(tracking_id)));
  END IF;

  SELECT count(*) INTO v_legacy_case_count
  FROM public.complaints
  WHERE tracking_id IS NOT NULL
    AND tracking_id <> upper(trim(tracking_id));

  IF v_legacy_case_count > 0 THEN
    RAISE NOTICE 'Fix 006 Audit: % complaint row(s) have lowercase or padded tracking_id. Existing IDs were preserved untouched and remain searchable via normalized exact lookup.', v_legacy_case_count;
  END IF;
END;
$$;

-- 3. Narrowly-scoped public tracking RPC (exact match only, non-PII, rate-limited)
CREATE OR REPLACE FUNCTION public.track_complaint_by_id(p_tracking_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now timestamptz := timezone('UTC', now());
  v_headers jsonb := '{}'::jsonb;
  v_raw_client text;
  v_bucket_key text;
  v_limit integer := 30;
  v_hit_count integer;
  v_id text;
  v_complaint record;
  v_updates jsonb;
BEGIN
  -- Derive opaque rate-limit bucket (never stores raw IP addresses)
  BEGIN
    v_headers := COALESCE(NULLIF(current_setting('request.headers', true), ''), '{}')::jsonb;
  EXCEPTION WHEN others THEN
    v_headers := '{}'::jsonb;
  END;

  IF auth.uid() IS NOT NULL THEN
    v_bucket_key := encode(digest('auth:' || auth.uid()::text, 'sha256'), 'hex');
    v_limit := 45;
  ELSE
    v_raw_client := COALESCE(
      NULLIF(trim(split_part(v_headers ->> 'cf-connecting-ip', ',', 1)), ''),
      NULLIF(trim(split_part(v_headers ->> 'x-forwarded-for', ',', 1)), ''),
      NULLIF(trim(v_headers ->> 'x-real-ip'), ''),
      ''
    );
    IF v_raw_client <> '' THEN
      v_bucket_key := encode(digest('ip:' || v_raw_client, 'sha256'), 'hex');
      v_limit := 30;
    ELSE
      -- Shared fallback bucket when proxy headers are absent
      v_bucket_key := 'anon_shared_fallback';
      v_limit := 120;
    END IF;
  END IF;

  -- Upsert rolling 60-second window atomically
  INSERT INTO public.tracking_lookup_rate_limits (bucket_key, window_start, hit_count)
  VALUES (v_bucket_key, v_now, 1)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    window_start = CASE
      WHEN public.tracking_lookup_rate_limits.window_start < (v_now - interval '60 seconds')
        THEN v_now
      ELSE public.tracking_lookup_rate_limits.window_start
    END,
    hit_count = CASE
      WHEN public.tracking_lookup_rate_limits.window_start < (v_now - interval '60 seconds')
        THEN 1
      ELSE public.tracking_lookup_rate_limits.hit_count + 1
    END
  RETURNING hit_count INTO v_hit_count;

  -- Opportunistic lightweight cleanup of expired buckets (~2% of calls)
  IF random() < 0.02 THEN
    DELETE FROM public.tracking_lookup_rate_limits
    WHERE window_start < (v_now - interval '10 minutes');
  END IF;

  IF v_hit_count > v_limit THEN
    RAISE EXCEPTION 'rate_limited: Too many tracking lookups. Please wait a minute and try again.';
  END IF;

  -- Normalize Track ID strictly
  v_id := upper(trim(COALESCE(p_tracking_id, '')));

  -- Reject blank, too short/long, non-alphanumeric-hyphen, and UUID-shaped values
  IF char_length(v_id) < 6 OR char_length(v_id) > 40 THEN
    RETURN NULL;
  END IF;

  IF v_id !~ '^[A-Z0-9-]+$' THEN
    RETURN NULL;
  END IF;

  -- Block probing internal UUID primary keys via tracking lookup
  IF v_id ~ '^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$' THEN
    RETURN NULL;
  END IF;

  -- Primary index-backed exact match
  SELECT
    c.id,
    c.tracking_id,
    c.title,
    c.category,
    c.ward_number,
    c.location_description,
    c.status,
    c.assigned_department_name,
    c.resolution_status,
    CASE WHEN c.resolution_status = 'approved' THEN c.resolution_summary ELSE NULL END AS resolution_summary,
    c.is_public,
    c.created_at,
    c.updated_at
  INTO v_complaint
  FROM public.complaints c
  WHERE c.tracking_id = v_id
  LIMIT 1;

  -- Fallback normalized exact match for any legacy mixed-case or padded tracking_id
  IF NOT FOUND THEN
    SELECT
      c.id,
      c.tracking_id,
      c.title,
      c.category,
      c.ward_number,
      c.location_description,
      c.status,
      c.assigned_department_name,
      c.resolution_status,
      CASE WHEN c.resolution_status = 'approved' THEN c.resolution_summary ELSE NULL END AS resolution_summary,
      c.is_public,
      c.created_at,
      c.updated_at
    INTO v_complaint
    FROM public.complaints c
    WHERE upper(trim(c.tracking_id)) = v_id
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Public-only lifecycle timeline (strictly excludes internal officer/admin notes)
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', u.id,
        'previous_status', u.previous_status,
        'new_status', u.new_status,
        'message', u.message,
        'action_type', COALESCE(u.action_type, 'status_update'),
        'created_at', u.created_at
      )
      ORDER BY u.created_at ASC
    ),
    '[]'::jsonb
  )
  INTO v_updates
  FROM public.complaint_updates u
  WHERE u.complaint_id = v_complaint.id
    AND COALESCE(u.is_internal, false) = false;

  -- Return strictly non-PII payload (omits internal complaint UUID, citizen_id,
  -- officer IDs, emails, phones, attachments, and internal notes)
  RETURN jsonb_build_object(
    'tracking_id', v_complaint.tracking_id,
    'title', v_complaint.title,
    'category', v_complaint.category,
    'ward_number', v_complaint.ward_number,
    'location_description', v_complaint.location_description,
    'status', v_complaint.status,
    'assigned_department_name', v_complaint.assigned_department_name,
    'resolution_status', v_complaint.resolution_status,
    'resolution_summary', v_complaint.resolution_summary,
    'is_public', v_complaint.is_public,
    'created_at', v_complaint.created_at,
    'updated_at', v_complaint.updated_at,
    'updates', v_updates
  );
END;
$$;

-- 4. Explicit least-privilege execute grants for public tracking RPC only
REVOKE ALL ON FUNCTION public.track_complaint_by_id(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_complaint_by_id(text) TO anon, authenticated;

-- Re-affirm public.complaints stays locked down (no anon direct SELECT)
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.complaints FROM PUBLIC, anon;

COMMIT;

-- ============================================================================
-- READ-ONLY VERIFICATION & EXISTING RECORDS AUDIT QUERIES
-- (Uncomment and run in Supabase SQL Editor after applying Fix 006)
-- ============================================================================
-- 1. Check for missing / blank tracking IDs (expect 0 rows):
-- SELECT id, tracking_id, created_at FROM public.complaints
-- WHERE tracking_id IS NULL OR trim(tracking_id) = '';
--
-- 2. Check for case-variant or whitespace duplicates (expect 0 rows):
-- SELECT upper(trim(tracking_id)) AS normalized_id, count(*) AS cnt, array_agg(tracking_id) AS raw_ids
-- FROM public.complaints
-- GROUP BY upper(trim(tracking_id))
-- HAVING count(*) > 1;
--
-- 3. Check for lowercase or padded legacy tracking IDs:
-- SELECT id, tracking_id FROM public.complaints
-- WHERE tracking_id <> upper(trim(tracking_id));
--
-- 4. Test RPC with a real persisted tracking_id (replace with an actual ID):
-- SELECT public.track_complaint_by_id('  hb-2026-01001a3  ');
--
-- 5. Confirm UUID probing returns NULL:
-- SELECT public.track_complaint_by_id('00000000-0000-0000-0000-000000000000');
--
-- 6. Confirm public.complaints still has ZERO anon policies:
-- SELECT policyname, cmd, roles FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'complaints' AND 'anon' = ANY(roles);
--
-- 7. Safe non-destructive backfill snippet ONLY IF query #1 reports blank rows
--    (run manually after review; never touches valid tracking IDs):
-- -- UPDATE public.complaints
-- -- SET tracking_id = public.generate_tracking_id()
-- -- WHERE tracking_id IS NULL OR trim(tracking_id) = '';
