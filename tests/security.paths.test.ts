import {
  isPathOwnedByUser,
  isSafeStorageSegment,
  isStorageUserId,
  scanImageDeletion,
} from '@/supabase/functions/_shared/paths';
import { usageAllowsRequest } from '@/supabase/functions/_shared/usageDecision';

const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('storage paths', () => {
  it('accepts a photo inside the caller folder', () => {
    expect(isStorageUserId(USER)).toBe(true);
    expect(isPathOwnedByUser(`${USER}/1700000000_scan.jpg`, USER)).toBe(true);
    expect(scanImageDeletion(`${USER}/1700000000_scan.jpg`, USER)).toEqual({
      action: 'delete',
      path: `${USER}/1700000000_scan.jpg`,
    });
  });

  it('refuses a path that points at another person or walks upward', () => {
    expect(scanImageDeletion(`${OTHER}/secret.jpg`, USER)).toEqual({ action: 'refuse' });
    expect(scanImageDeletion(`${USER}/../${OTHER}/secret.jpg`, USER)).toEqual({ action: 'refuse' });
    expect(scanImageDeletion(`${USER}//secret.jpg`, USER)).toEqual({ action: 'refuse' });
    expect(isSafeStorageSegment('..')).toBe(false);
    expect(isSafeStorageSegment('.')).toBe(false);
    expect(isStorageUserId('')).toBe(false);
    expect(isStorageUserId('../')).toBe(false);
  });

  it('skips an image that was already redacted', () => {
    expect(scanImageDeletion(`redacted/${USER}`, USER)).toEqual({ action: 'skip' });
    expect(scanImageDeletion(null, USER)).toEqual({ action: 'skip' });
  });
});

describe('rate limit decision', () => {
  it('allows only a boolean true and fails closed otherwise', () => {
    expect(usageAllowsRequest({ allowed: true })).toBe(true);
    expect(usageAllowsRequest([{ allowed: false }])).toBe(false);
    expect(usageAllowsRequest(null)).toBeNull();
    expect(usageAllowsRequest([])).toBeNull();
    expect(usageAllowsRequest({ allowed: 'true' })).toBeNull();
    expect(usageAllowsRequest({})).toBeNull();
  });
});
