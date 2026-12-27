import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAttachmentStoragePath,
  isDatabaseTrackingId,
  isLikelySessionDemoId,
  isValidTrackingIdFormat,
  mapComplaintDbErrorCode,
  MAX_ATTACHMENT_BYTES,
  normalizeTrackingId,
  summarizeComplaintCounts,
  validateAttachmentFile,
  validateComplaintSubmission,
} from './complaintLogic';

test('validateComplaintSubmission enforces required fields, ward 1-19, and Butwal coordinate bounds', () => {
  const empty = validateComplaintSubmission({
    title: '',
    category: 'roads',
    ward_number: 25,
    location_description: '',
    description: 'short',
  });
  assert.equal(empty.title, 'required');
  assert.equal(empty.ward_number, 'invalid');
  assert.equal(empty.location_description, 'required');
  assert.equal(empty.description, 'tooShort');

  const badCoords = validateComplaintSubmission({
    title: 'Broken drainage cover near market',
    category: 'drainage',
    ward_number: 4,
    location_description: 'Near Traffic Chowk',
    description: 'Open drain cover creating hazard for pedestrians and bikes.',
    latitude: 27.7,
    longitude: null,
  });
  assert.equal(badCoords.coordinates, 'invalid');

  const outOfBounds = validateComplaintSubmission({
    title: 'Broken drainage cover near market',
    category: 'drainage',
    ward_number: 4,
    location_description: 'Near Traffic Chowk',
    description: 'Open drain cover creating hazard for pedestrians and bikes.',
    latitude: 28.5,
    longitude: 85.3,
  });
  assert.equal(outOfBounds.coordinates, 'invalid');

  const valid = validateComplaintSubmission({
    title: 'Broken drainage cover near market',
    category: 'drainage',
    ward_number: 4,
    location_description: 'Near Traffic Chowk',
    description: 'Open drain cover creating hazard for pedestrians and bikes.',
    latitude: 27.7006,
    longitude: 83.4484,
  });
  assert.deepEqual(valid, {});
});

test('validateAttachmentFile enforces MIME allowlist and 5 MB limit', () => {
  assert.equal(validateAttachmentFile({ type: 'image/jpeg', size: 1024 }), 'ok');
  assert.equal(validateAttachmentFile({ type: 'image/png', size: MAX_ATTACHMENT_BYTES }), 'ok');
  assert.equal(validateAttachmentFile({ type: 'image/webp', size: 0 }), 'empty');
  assert.equal(validateAttachmentFile({ type: 'application/pdf', size: 1024 }), 'invalidType');
  assert.equal(validateAttachmentFile({ type: 'image/svg+xml', size: 1024 }), 'invalidType');
  assert.equal(
    validateAttachmentFile({ type: 'image/jpeg', size: MAX_ATTACHMENT_BYTES + 1 }),
    'tooLarge'
  );
});

test('buildAttachmentStoragePath enforces citizen/complaint/uuid folder isolation', () => {
  const path = buildAttachmentStoragePath('user-123', 'comp-456', 'image/webp', 'file-789');
  assert.equal(path, 'user-123/comp-456/file-789.webp');

  const sanitized = buildAttachmentStoragePath('../evil', 'comp/456', 'image/png', 'id-1');
  assert.equal(sanitized, 'evil/comp456/id-1.png');
});

test('summarizeComplaintCounts aggregates all 6 lifecycle statuses accurately', () => {
  const counts = summarizeComplaintCounts([
    { status: 'submitted' },
    { status: 'submitted' },
    { status: 'under_review' },
    { status: 'assigned' },
    { status: 'in_progress' },
    { status: 'resolved' },
    { status: 'rejected' },
  ]);
  assert.deepEqual(counts, {
    total: 7,
    submitted: 2,
    under_review: 1,
    assigned: 1,
    in_progress: 1,
    resolved: 1,
    rejected: 1,
  });
});

test('mapComplaintDbErrorCode distinguishes auth, session, profile, inactive, validation, and network errors', () => {
  assert.equal(
    mapComplaintDbErrorCode({
      code: '42501',
      message: 'permission denied for function generate_tracking_id',
    }),
    'unauthorized'
  );
  assert.equal(
    mapComplaintDbErrorCode({ message: 'new row violates row-level security policy' }),
    'unauthorized'
  );
  assert.equal(mapComplaintDbErrorCode({ code: 'PGRST301', message: 'JWT expired' }), 'session_expired');
  assert.equal(mapComplaintDbErrorCode({ message: 'Auth session missing!' }), 'session_expired');
  assert.equal(
    mapComplaintDbErrorCode({ message: 'Profile missing: no profile record found for authenticated user' }),
    'profile_missing'
  );
  assert.equal(mapComplaintDbErrorCode({ code: '23503', message: 'foreign key violation' }), 'profile_missing');
  assert.equal(
    mapComplaintDbErrorCode({ message: 'Unauthorized: account is not active' }),
    'account_inactive'
  );
  assert.equal(mapComplaintDbErrorCode({ code: '23514', message: 'check constraint failed' }), 'validation');
  assert.equal(mapComplaintDbErrorCode({ code: 'PGRST116', message: 'Row not found' }), 'not_found');
  assert.equal(mapComplaintDbErrorCode({ message: 'Storage bucket upload failed' }), 'upload_failed');
  assert.equal(mapComplaintDbErrorCode({ message: 'Failed to fetch' }), 'network');
  assert.equal(
    mapComplaintDbErrorCode({ message: 'rate_limited: Too many tracking lookups.' }),
    'rate_limited'
  );
  assert.equal(
    mapComplaintDbErrorCode({
      code: 'PGRST202',
      message: 'Could not find the function public.track_complaint_by_id',
    }),
    'rpc_missing'
  );
  assert.equal(
    mapComplaintDbErrorCode({
      code: '42883',
      message: 'function track_complaint_by_id(text) does not exist',
    }),
    'rpc_missing'
  );
  assert.equal(mapComplaintDbErrorCode({ message: 'Unexpected error' }), 'generic');
  assert.equal(mapComplaintDbErrorCode(null), 'generic');
});

test('Track ID helpers normalize whitespace/case, accept real HB IDs, and reject UUIDs or wildcards', () => {
  assert.equal(normalizeTrackingId('  hb-2026-01001a3  '), 'HB-2026-01001A3');
  assert.equal(normalizeTrackingId('\tbtw-1042\n'), 'BTW-1042');

  assert.equal(isValidTrackingIdFormat('HB-2026-01001A3'), true);
  assert.equal(isValidTrackingIdFormat('  hb-2026-01001a3  '), true);
  assert.equal(isValidTrackingIdFormat('BTW-1042'), true);

  assert.equal(isValidTrackingIdFormat(''), false);
  assert.equal(isValidTrackingIdFormat('   '), false);
  assert.equal(isValidTrackingIdFormat('HB-1'), false);
  assert.equal(isValidTrackingIdFormat('HB-2026-%'), false);
  assert.equal(isValidTrackingIdFormat('HB-2026_01001'), false);
  assert.equal(isValidTrackingIdFormat('HB-2026-01001 OR 1=1'), false);
  // Internal UUID primary keys must be rejected
  assert.equal(isValidTrackingIdFormat('123e4567-e89b-12d3-a456-426614174000'), false);

  assert.equal(isDatabaseTrackingId('hb-2026-01001a3'), true);
  assert.equal(isDatabaseTrackingId('BTW-1042'), false);
  assert.equal(isLikelySessionDemoId(' btw-1042 '), true);
  assert.equal(isLikelySessionDemoId('HB-2026-01001A3'), false);
});
