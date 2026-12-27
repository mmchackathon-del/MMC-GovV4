import { getSupabaseClient } from '../lib/supabase';
import type {
  ComplaintAttachment,
  ComplaintRecord,
  ComplaintSubmissionInput,
  ComplaintSummaryCounts,
  ComplaintUpdateRecord,
  ComplaintWithDetails,
  PublicComplaintSummary,
  PublicTrackedComplaint,
  PublicTrackedComplaintUpdate,
} from '../types/phase3';
import {
  buildAttachmentStoragePath,
  isValidTrackingIdFormat,
  mapComplaintDbErrorCode,
  normalizeTrackingId,
  summarizeComplaintCounts,
  validateAttachmentFile,
} from '../utils/complaintLogic';

export const ATTACHMENT_BUCKET = 'complaint-attachments';
const SIGNED_URL_EXPIRES_SECONDS = 300; // 5 minutes short-lived URL
const CITIZEN_COMPLAINT_COLUMNS =
  'id, tracking_id, citizen_id, title, description, category, ward_number, location_description, latitude, longitude, status, priority, assigned_department_name, resolution_status, resolution_summary, rejection_reason, created_at, updated_at';

export type ComplaintServiceErrorCode =
  | 'unconfigured'
  | 'session_expired'
  | 'profile_missing'
  | 'account_inactive'
  | 'unauthorized'
  | 'validation'
  | 'rate_limited'
  | 'rpc_missing'
  | 'network'
  | 'not_found'
  | 'upload_failed'
  | 'generic';

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  errorCode?: ComplaintServiceErrorCode;
  partialUploadFailures?: string[];
}

export async function listCitizenComplaints(options?: {
  limit?: number;
  offset?: number;
}): Promise<ServiceResult<{ items: ComplaintRecord[]; totalCount: number }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const limit = Math.min(Math.max(options?.limit ?? 20, 1), 50);
  const offset = Math.max(options?.offset ?? 0, 0);

  const { data, error, count } = await supabase
    .from('citizen_complaints_view')
    .select(CITIZEN_COMPLAINT_COLUMNS, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return { ok: false, errorCode: mapComplaintDbErrorCode(error) };
  }

  const items = ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    ...(row as unknown as ComplaintRecord),
    assigned_officer_id: null,
    is_public: false,
  }));

  return {
    ok: true,
    data: {
      items,
      totalCount: count ?? items.length,
    },
  };
}

export async function getCitizenDashboardSummary(
  _citizenId?: string
): Promise<ServiceResult<ComplaintSummaryCounts>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { ok: false, errorCode: 'session_expired' };
  }

  const { data, error } = await supabase
    .from('complaints')
    .select('status')
    .eq('citizen_id', authData.user.id);

  if (error) {
    return { ok: false, errorCode: mapComplaintDbErrorCode(error) };
  }

  return {
    ok: true,
    data: summarizeComplaintCounts((data ?? []) as Pick<ComplaintRecord, 'status'>[]),
  };
}

export async function getComplaintDetailsByTrackingId(
  trackingId: string
): Promise<ServiceResult<ComplaintWithDetails>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const cleanTracking = normalizeTrackingId(trackingId);
  if (!isValidTrackingIdFormat(cleanTracking)) return { ok: false, errorCode: 'not_found' };

  const { data: complaint, error: cError } = await supabase
    .from('citizen_complaints_view')
    .select(CITIZEN_COMPLAINT_COLUMNS)
    .eq('tracking_id', cleanTracking)
    .maybeSingle();

  if (cError) {
    return { ok: false, errorCode: mapComplaintDbErrorCode(cError) };
  }
  if (!complaint) {
    return { ok: false, errorCode: 'not_found' };
  }

  const record: ComplaintRecord = {
    ...(complaint as unknown as ComplaintRecord),
    assigned_officer_id: null,
    is_public: false,
  };

  const [updatesRes, attachRes] = await Promise.all([
    supabase
      .from('complaint_updates')
      .select('id, complaint_id, updated_by, previous_status, new_status, message, is_internal, action_type, created_at')
      .eq('complaint_id', record.id)
      .eq('is_internal', false)
      .order('created_at', { ascending: true }),
    supabase
      .from('complaint_attachments')
      .select('id, complaint_id, uploaded_by, storage_path, file_type, file_size_bytes, attachment_kind, visible_to_citizen, created_at')
      .eq('complaint_id', record.id)
      .eq('visible_to_citizen', true)
      .order('created_at', { ascending: true }),
  ]);

  if (updatesRes.error) {
    return { ok: false, errorCode: mapComplaintDbErrorCode(updatesRes.error) };
  }
  if (attachRes.error) {
    return { ok: false, errorCode: mapComplaintDbErrorCode(attachRes.error) };
  }

  const rawAttachments = (attachRes.data ?? []) as ComplaintAttachment[];
  const signedAttachments = await Promise.all(
    rawAttachments.map(async (att) => {
      const { data: signedData } = await supabase.storage
        .from(ATTACHMENT_BUCKET)
        .createSignedUrl(att.storage_path, SIGNED_URL_EXPIRES_SECONDS);
      return {
        ...att,
        signedUrl: signedData?.signedUrl ?? null,
      };
    })
  );

  return {
    ok: true,
    data: {
      complaint: record,
      updates: (updatesRes.data ?? []) as ComplaintUpdateRecord[],
      attachments: signedAttachments,
    },
  };
}

/**
 * Inserts a new citizen-owned complaint and uploads optional image attachments
 * to the private storage bucket under `<citizenId>/<complaintId>/<uuid>.<ext>`.
 */
export async function createComplaintWithAttachments(
  _citizenId: string,
  input: ComplaintSubmissionInput,
  files: File[]
): Promise<ServiceResult<ComplaintRecord>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  // Always derive ownership from the live authenticated Supabase session
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { ok: false, errorCode: 'session_expired' };
  }
  const authenticatedUserId = authData.user.id;

  // Re-validate attachment constraints client-side before inserting
  for (const file of files) {
    if (validateAttachmentFile(file) !== 'ok') {
      return { ok: false, errorCode: 'validation' };
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('complaints')
    .insert({
      citizen_id: authenticatedUserId,
      title: input.title.trim(),
      category: input.category,
      ward_number: input.ward_number,
      location_description: input.location_description.trim(),
      description: input.description.trim(),
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    })
    .select(CITIZEN_COMPLAINT_COLUMNS)
    .single();

  if (insertError || !inserted) {
    return { ok: false, errorCode: mapComplaintDbErrorCode(insertError) };
  }

  const complaint: ComplaintRecord = {
    ...(inserted as unknown as ComplaintRecord),
    assigned_officer_id: null,
    is_public: false,
  };

  // Never report success unless the database returned a persisted permanent tracking_id
  if (!complaint.tracking_id || !complaint.tracking_id.trim()) {
    return { ok: false, errorCode: 'generic' };
  }
  complaint.tracking_id = normalizeTrackingId(complaint.tracking_id);
  const partialUploadFailures: string[] = [];

  for (const file of files) {
    const storagePath = buildAttachmentStoragePath(authenticatedUserId, complaint.id, file.type);
    const { error: uploadError } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      partialUploadFailures.push(file.name);
      continue;
    }

    const { error: metaError } = await supabase.from('complaint_attachments').insert({
      complaint_id: complaint.id,
      uploaded_by: authenticatedUserId,
      storage_path: storagePath,
      file_type: file.type as 'image/jpeg' | 'image/png' | 'image/webp',
      file_size_bytes: file.size,
    });

    if (metaError) {
      // Remove orphaned object on metadata failure without throwing unhandled rejections
      try {
        await supabase.storage.from(ATTACHMENT_BUCKET).remove([storagePath]);
      } catch {
        // Ignore cleanup failure; caller still receives partialUploadFailures feedback
      }
      partialUploadFailures.push(file.name);
    }
  }

  return {
    ok: true,
    data: complaint,
    partialUploadFailures: partialUploadFailures.length > 0 ? partialUploadFailures : undefined,
  };
}

/**
 * Fetches explicitly public-approved complaint summaries (strips citizen_id & PII).
 * Returns empty cleanly if Supabase is not configured so guest pages stay clean.
 */
export async function listPublicApprovedComplaints(
  limit = 12
): Promise<ServiceResult<PublicComplaintSummary[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const { data, error } = await supabase
    .from('public_complaints_summary')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(safeLimit);

  if (error) {
    return { ok: false, errorCode: mapComplaintDbErrorCode(error) };
  }

  return {
    ok: true,
    data: (data ?? []) as PublicComplaintSummary[],
  };
}

/**
 * Looks up a persisted complaint strictly by its exact public tracking_id
 * (never internal UUID) via the rate-limited SECURITY DEFINER RPC
 * `public.track_complaint_by_id`.
 *
 * If Fix 006 has not yet been applied in Supabase, safely falls back to the
 * caller's authorized `citizen_complaints_view` or `public_complaints_summary`
 * exact-match query without weakening RLS or exposing private fields.
 */
export async function trackComplaintByTrackingId(
  rawTrackingId: string
): Promise<ServiceResult<PublicTrackedComplaint>> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, errorCode: 'unconfigured' };

  const cleanTracking = normalizeTrackingId(rawTrackingId);
  if (!isValidTrackingIdFormat(cleanTracking)) {
    return { ok: false, errorCode: 'not_found' };
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc('track_complaint_by_id', {
    p_tracking_id: cleanTracking,
  });

  if (!rpcError) {
    if (!rpcData) {
      return { ok: false, errorCode: 'not_found' };
    }
    const payload = rpcData as Partial<PublicTrackedComplaint>;
    if (!payload.tracking_id) {
      return { ok: false, errorCode: 'not_found' };
    }
    return {
      ok: true,
      data: {
        tracking_id: payload.tracking_id,
        title: payload.title ?? '',
        category: payload.category ?? 'infrastructure',
        ward_number: Number(payload.ward_number ?? 0),
        location_description: payload.location_description ?? '',
        status: payload.status ?? 'submitted',
        assigned_department_name: payload.assigned_department_name ?? null,
        resolution_status: payload.resolution_status ?? 'none',
        resolution_summary:
          payload.resolution_status === 'approved' ? (payload.resolution_summary ?? null) : null,
        is_public: Boolean(payload.is_public),
        created_at: payload.created_at ?? '',
        updated_at: payload.updated_at ?? payload.created_at ?? '',
        updates: Array.isArray(payload.updates)
          ? (payload.updates as PublicTrackedComplaintUpdate[])
          : [],
      },
    };
  }

  const mappedCode = mapComplaintDbErrorCode(rpcError);
  if (mappedCode !== 'rpc_missing') {
    return { ok: false, errorCode: mappedCode };
  }

  // Fallback path when Fix 006 RPC is not yet deployed in Supabase
  const { data: authData } = await supabase.auth.getUser();
  if (authData?.user) {
    const ownRes = await getComplaintDetailsByTrackingId(cleanTracking);
    if (ownRes.ok && ownRes.data) {
      const { complaint, updates } = ownRes.data;
      return {
        ok: true,
        data: {
          tracking_id: complaint.tracking_id,
          title: complaint.title,
          category: complaint.category,
          ward_number: complaint.ward_number,
          location_description: complaint.location_description,
          status: complaint.status,
          assigned_department_name: complaint.assigned_department_name ?? null,
          resolution_status: complaint.resolution_status ?? 'none',
          resolution_summary:
            complaint.resolution_status === 'approved'
              ? (complaint.resolution_summary ?? null)
              : null,
          is_public: Boolean(complaint.is_public),
          created_at: complaint.created_at,
          updated_at: complaint.updated_at,
          updates: updates.map((u) => ({
            id: u.id,
            previous_status: u.previous_status,
            new_status: u.new_status,
            message: u.message,
            action_type: u.action_type ?? 'status_update',
            created_at: u.created_at,
          })),
        },
      };
    }
  }

  const { data: pubRow, error: pubError } = await supabase
    .from('public_complaints_summary')
    .select('tracking_id, title, category, ward_number, location_description, status, created_at, updated_at')
    .eq('tracking_id', cleanTracking)
    .maybeSingle();

  if (!pubError && pubRow) {
    const summary = pubRow as PublicComplaintSummary;
    return {
      ok: true,
      data: {
        tracking_id: summary.tracking_id,
        title: summary.title,
        category: summary.category,
        ward_number: summary.ward_number,
        location_description: summary.location_description,
        status: summary.status,
        created_at: summary.created_at,
        updated_at: summary.updated_at,
        is_public: true,
        updates: [],
      },
    };
  }

  return { ok: false, errorCode: 'rpc_missing' };
}
