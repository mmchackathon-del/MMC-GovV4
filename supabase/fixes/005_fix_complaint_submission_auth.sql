-- ============================================================================
-- Hamro Butwal — Fix 005: Complaint Submission Authorization & Table Grants
-- ============================================================================
-- Non-destructive, idempotent SQL fix. Safe to run on existing databases.
-- Requires: Migrations 000001–000004 (or /supabase/complete/hamro_butwal_complete.sql)
--           and Fixes 001–003.
--
-- ROOT CAUSE OF "Your account is not authorized to perform this action" (42501):
--   1. public.complaints.tracking_id was created with:
--        tracking_id text NOT NULL UNIQUE DEFAULT public.generate_tracking_id()
--      Fix 002 revoked EXECUTE on public.generate_tracking_id() from
--      PUBLIC, anon, and authenticated.
--      In PostgreSQL, a column DEFAULT expression executes under the CALLING
--      role (authenticated) BEFORE any BEFORE INSERT trigger fires—even when
--      the function is SECURITY DEFINER. Calling INSERT into public.complaints
--      without tracking_id therefore fails immediately with:
--        ERROR 42501: permission denied for function generate_tracking_id
--      which the frontend mapped to the generic "unauthorized" message.
--
-- SECONDARY AUTHORIZATION & LEAST-PRIVILEGE GAPS ADDRESSED:
--   2. Explicit table-level GRANT/REVOKE statements were missing on complaints,
--      complaint_attachments, complaint_updates, departments,
--      officer_assignments, complaint_assignment_history, and audit_logs
--      (only profiles, views, and Fix 004 tables had explicit grants).
--   3. public.guard_complaint_mutations() on INSERT did not:
--      - distinguish a missing profile row from an inactive account,
--      - normalize/check lower(trim(role)) IN ('citizen', 'admin'),
--      - default NEW.citizen_id := auth.uid() when omitted (NULL),
--      - reset resolution/verification/rejection fields for non-admins.
--   4. Legacy NULL account_status rows (if any) would pass frontend parsing
--      as 'active' while failing Postgres account_status = 'active' checks.
--   5. attachments_insert_authorized did not explicitly verify that the
--      uploading account has account_status = 'active'.
--
-- CORRECTIONS (ALL SECURITY GUARANTEES PRESERVED):
--   - Drop column DEFAULT on public.complaints.tracking_id while keeping
--     public.generate_tracking_id() REVOKED from PUBLIC, anon, authenticated.
--     The SECURITY DEFINER BEFORE INSERT trigger guard_complaint_mutations()
--     always assigns NEW.tracking_id := public.generate_tracking_id() before
--     NOT NULL / UNIQUE checks run.
--   - Keep RLS enabled on all tables. Do NOT open public writes or weaken
--     Officer/Admin boundaries.
--   - Derive/enforce citizen ownership from auth.uid() and active profile role.
--   - Backfill NULL account_status to 'active' only (never modifies 'inactive'
--     or 'pending_approval' rows).
--   - Apply explicit least-privilege table grants/revokes.
--   - Re-affirm complaints_insert_owner, complaints_select_authorized (no anon,
--     no OR is_public = true), and active-account check on
--     attachments_insert_authorized.
-- ============================================================================

BEGIN;

-- 1. Drop caller-executed column DEFAULT on tracking_id.
--    BEFORE INSERT trigger guard_complaint_mutations() (SECURITY DEFINER)
--    assigns NEW.tracking_id before NOT NULL / UNIQUE checks run, so
--    generate_tracking_id() stays non-executable by PUBLIC/anon/authenticated.
ALTER TABLE public.complaints
  ALTER COLUMN tracking_id DROP DEFAULT;

-- 2. Backfill only NULL account_status values (never alters inactive/pending_approval)
UPDATE public.profiles
SET account_status = 'active'
WHERE account_status IS NULL;

-- 3. Ensure generate_tracking_id() keeps SECURITY DEFINER + extensions search_path
CREATE OR REPLACE FUNCTION public.generate_tracking_id()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_year text := to_char(timezone('UTC', now()), 'YYYY');
  v_seq bigint;
  v_check text;
  v_candidate text;
  v_attempts int := 0;
BEGIN
  LOOP
    v_attempts := v_attempts + 1;
    v_seq := nextval('public.complaint_tracking_seq');
    v_check := upper(encode(gen_random_bytes(1), 'hex'));
    v_candidate := format('HB-%s-%s%s', v_year, lpad(v_seq::text, 5, '0'), v_check);

    IF NOT EXISTS (SELECT 1 FROM public.complaints WHERE tracking_id = v_candidate) THEN
      RETURN v_candidate;
    END IF;

    IF v_attempts >= 20 THEN
      RETURN format('HB-%s-%s', v_year, upper(encode(gen_random_bytes(4), 'hex')));
    END IF;
  END LOOP;
END;
$$;

-- 4. Normalize role comparison in current_user_role() and require active status
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(trim(role))
  FROM public.profiles
  WHERE id = auth.uid()
    AND account_status = 'active';
$$;

-- 5. Harden guard_complaint_mutations() (preserves all Fix 003 UPDATE guards)
CREATE OR REPLACE FUNCTION public.guard_complaint_mutations()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_actor_role text;
  v_actor_status text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      SELECT lower(trim(role)), account_status
        INTO v_actor_role, v_actor_status
      FROM public.profiles
      WHERE id = auth.uid();

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Profile missing: no profile record found for authenticated user';
      END IF;

      IF v_actor_status IS DISTINCT FROM 'active' THEN
        RAISE EXCEPTION 'Unauthorized: account is not active';
      END IF;

      IF v_actor_role NOT IN ('citizen', 'admin') THEN
        RAISE EXCEPTION 'Unauthorized: role cannot submit complaints';
      END IF;

      -- Derive owner from authenticated session if omitted; reject forged citizen_id for non-admins
      IF NEW.citizen_id IS NULL THEN
        NEW.citizen_id := auth.uid();
      ELSIF NEW.citizen_id IS DISTINCT FROM auth.uid() AND v_actor_role <> 'admin' THEN
        RAISE EXCEPTION 'Unauthorized: cannot file complaint on behalf of another user';
      END IF;

      -- Force safe workflow defaults for non-admin submissions
      IF v_actor_role <> 'admin' THEN
        NEW.status := 'submitted';
        NEW.priority := 'normal';
        NEW.assigned_officer_id := NULL;
        NEW.assigned_department_id := NULL;
        NEW.assigned_department_name := NULL;
        NEW.assigned_at := NULL;
        NEW.assigned_by := NULL;
        NEW.assignment_note := NULL;
        NEW.resolution_status := 'none';
        NEW.resolution_summary := NULL;
        NEW.resolution_submitted_at := NULL;
        NEW.resolution_submitted_by := NULL;
        NEW.verified_at := NULL;
        NEW.verified_by := NULL;
        NEW.verification_note := NULL;
        NEW.rejection_reason := NULL;
        NEW.is_public := false;
      END IF;
    END IF;

    -- Always generate tracking_id server-side under SECURITY DEFINER
    NEW.tracking_id := public.generate_tracking_id();
    RETURN NEW;
  END IF;

  -- Immutable identity columns
  IF NEW.tracking_id IS DISTINCT FROM OLD.tracking_id THEN
    RAISE EXCEPTION 'Tracking ID is immutable';
  END IF;
  IF NEW.citizen_id IS DISTINCT FROM OLD.citizen_id THEN
    RAISE EXCEPTION 'Complaint owner is immutable';
  END IF;
  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Submission timestamp is immutable';
  END IF;

  IF auth.uid() IS NOT NULL THEN
    SELECT lower(trim(role)), account_status
      INTO v_actor_role, v_actor_status
    FROM public.profiles
    WHERE id = auth.uid();

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Profile missing: no profile record found for authenticated user';
    END IF;

    IF v_actor_status IS DISTINCT FROM 'active' THEN
      RAISE EXCEPTION 'Unauthorized: account is inactive';
    END IF;

    IF v_actor_role = 'citizen' THEN
      RAISE EXCEPTION 'Unauthorized: citizens cannot modify complaint status or metadata';
    ELSIF v_actor_role = 'officer' THEN
      IF OLD.assigned_officer_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'Unauthorized: officer is not assigned to this complaint';
      END IF;
      IF NEW.assigned_officer_id IS DISTINCT FROM OLD.assigned_officer_id THEN
        RAISE EXCEPTION 'Unauthorized: only admins can reassign complaints';
      END IF;
      IF NEW.status IN ('resolved', 'rejected', 'assigned') AND NEW.status IS DISTINCT FROM OLD.status THEN
        RAISE EXCEPTION 'Unauthorized: officers cannot directly resolve, reject, or reassign complaints';
      END IF;
      IF NEW.resolution_status = 'approved' AND OLD.resolution_status IS DISTINCT FROM 'approved' THEN
        RAISE EXCEPTION 'Unauthorized: only admins can approve final resolutions';
      END IF;
      IF NEW.is_public IS DISTINCT FROM OLD.is_public THEN
        RAISE EXCEPTION 'Unauthorized: only admins can change public visibility';
      END IF;
      IF NEW.title IS DISTINCT FROM OLD.title
         OR NEW.description IS DISTINCT FROM OLD.description
         OR NEW.category IS DISTINCT FROM OLD.category
         OR NEW.ward_number IS DISTINCT FROM OLD.ward_number
         OR NEW.location_description IS DISTINCT FROM OLD.location_description
         OR NEW.latitude IS DISTINCT FROM OLD.latitude
         OR NEW.longitude IS DISTINCT FROM OLD.longitude
         OR NEW.priority IS DISTINCT FROM OLD.priority
         OR NEW.assigned_department_id IS DISTINCT FROM OLD.assigned_department_id
         OR NEW.assigned_department_name IS DISTINCT FROM OLD.assigned_department_name
         OR NEW.assigned_at IS DISTINCT FROM OLD.assigned_at
         OR NEW.assigned_by IS DISTINCT FROM OLD.assigned_by
         OR NEW.assignment_note IS DISTINCT FROM OLD.assignment_note
         OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
         OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
         OR NEW.verification_note IS DISTINCT FROM OLD.verification_note
         OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
      THEN
        RAISE EXCEPTION 'Unauthorized: officers cannot modify complaint details, priority, or administrative fields';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Ensure trigger exists and runs BEFORE INSERT OR UPDATE
DROP TRIGGER IF EXISTS trg_complaints_guard_mutations ON public.complaints;
CREATE TRIGGER trg_complaints_guard_mutations
  BEFORE INSERT OR UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.guard_complaint_mutations();

-- Ensure lifecycle trigger stays attached (SECURITY DEFINER logs complaint_updates & audit_logs)
DROP TRIGGER IF EXISTS trg_complaints_lifecycle ON public.complaints;
CREATE TRIGGER trg_complaints_lifecycle
  AFTER INSERT OR UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.log_complaint_lifecycle();

-- 6. Re-affirm RLS policies on complaints & complaint_attachments
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "complaints_select_public_approved" ON public.complaints;
DROP POLICY IF EXISTS "complaints_select_authorized" ON public.complaints;
CREATE POLICY "complaints_select_authorized"
  ON public.complaints FOR SELECT
  TO authenticated
  USING (
    citizen_id = auth.uid()
    OR (public.is_officer() AND assigned_officer_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "complaints_insert_owner" ON public.complaints;
CREATE POLICY "complaints_insert_owner"
  ON public.complaints FOR INSERT
  TO authenticated
  WITH CHECK (
    citizen_id = auth.uid()
    AND public.current_user_role() IN ('citizen', 'admin')
  );

DROP POLICY IF EXISTS "attachments_insert_owner_or_admin" ON public.complaint_attachments;
DROP POLICY IF EXISTS "attachments_insert_authorized" ON public.complaint_attachments;
CREATE POLICY "attachments_insert_authorized"
  ON public.complaint_attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.account_status = 'active'
    )
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.complaints c
        WHERE c.id = complaint_id
          AND (
            (c.citizen_id = auth.uid() AND attachment_kind = 'citizen_evidence')
            OR (
              public.is_officer()
              AND c.assigned_officer_id = auth.uid()
              AND attachment_kind = 'resolution_evidence'
              AND visible_to_citizen = false
            )
          )
      )
    )
  );

-- 7. Explicit least-privilege table & view grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON TABLE public.complaints FROM PUBLIC, anon;
REVOKE TRUNCATE ON TABLE public.complaints FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.complaints TO authenticated;

REVOKE ALL ON TABLE public.complaint_attachments FROM PUBLIC, anon;
REVOKE UPDATE, TRUNCATE ON TABLE public.complaint_attachments FROM authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.complaint_attachments TO authenticated;

REVOKE ALL ON TABLE public.complaint_updates FROM PUBLIC, anon;
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.complaint_updates FROM authenticated;
GRANT SELECT, INSERT ON TABLE public.complaint_updates TO authenticated;

REVOKE ALL ON TABLE public.departments FROM PUBLIC, anon;
REVOKE TRUNCATE ON TABLE public.departments FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.departments TO authenticated;

REVOKE ALL ON TABLE public.officer_assignments FROM PUBLIC, anon;
REVOKE TRUNCATE ON TABLE public.officer_assignments FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.officer_assignments TO authenticated;

REVOKE ALL ON TABLE public.complaint_assignment_history FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.complaint_assignment_history FROM authenticated;
GRANT SELECT ON TABLE public.complaint_assignment_history TO authenticated;

REVOKE ALL ON TABLE public.audit_logs FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM authenticated;
GRANT SELECT ON TABLE public.audit_logs TO authenticated;

-- Keep stripped public summary view readable by anon & authenticated, citizen view by authenticated only
GRANT SELECT ON public.public_complaints_summary TO anon, authenticated;
REVOKE ALL ON TABLE public.citizen_complaints_view FROM PUBLIC, anon;
GRANT SELECT ON public.citizen_complaints_view TO authenticated;

-- 8. Keep internal trigger & ID generator functions non-executable by clients
REVOKE EXECUTE ON FUNCTION public.generate_tracking_id() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_complaint_mutations() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_profile_updates() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_complaint_lifecycle() FROM PUBLIC, anon, authenticated;

-- Ensure RLS helper functions stay executable by authenticated only
REVOKE EXECUTE ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

COMMIT;

-- ============================================================================
-- VERIFICATION QUERIES (Uncomment and run in SQL Editor after applying)
-- ============================================================================
-- 1. Confirm tracking_id has NO caller-executed column DEFAULT:
-- SELECT column_name, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'complaints' AND column_name = 'tracking_id';
--
-- 2. Confirm trigger functions remain revoked from PUBLIC/anon/authenticated (expect 0 rows):
-- SELECT routine_name, grantee, privilege_type
-- FROM information_schema.routine_privileges
-- WHERE routine_schema = 'public'
--   AND grantee IN ('PUBLIC', 'anon', 'authenticated')
--   AND routine_name IN (
--     'generate_tracking_id',
--     'guard_complaint_mutations',
--     'guard_profile_updates',
--     'log_complaint_lifecycle'
--   );
--
-- 3. Confirm authenticated table grants on public.complaints:
-- SELECT grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public' AND table_name = 'complaints'
-- ORDER BY grantee, privilege_type;
--
-- 4. Confirm active complaints policies (no anon, no is_public = true):
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'complaints'
-- ORDER BY policyname;
--
-- 5. Confirm zero profiles have NULL account_status:
-- SELECT count(*) AS null_status_profiles
-- FROM public.profiles
-- WHERE account_status IS NULL;
