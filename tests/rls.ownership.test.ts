/**
 * Locks the client-side storage path convention. Database RLS itself is
 * covered by tests/db (PGlite, offline) and tests/integration (live stack).
 */

function assertStoragePathOwnedByUser(userId: string, storagePath: string): boolean {
  return storagePath.startsWith(`${userId}/`);
}

describe('storage path ownership convention', () => {
  const userId = '11111111-1111-1111-1111-111111111111';

  it('accepts paths under the user folder', () => {
    expect(assertStoragePathOwnedByUser(userId, `${userId}/scans/a.jpg`)).toBe(true);
  });

  it('rejects other users paths', () => {
    expect(
      assertStoragePathOwnedByUser(userId, '22222222-2222-2222-2222-222222222222/scans/a.jpg'),
    ).toBe(false);
  });

  it('rejects bare filenames without user prefix', () => {
    expect(assertStoragePathOwnedByUser(userId, 'leaf.jpg')).toBe(false);
  });
});
