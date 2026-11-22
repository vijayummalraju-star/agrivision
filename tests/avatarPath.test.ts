import { buildAvatarStoragePath, isOwnedAvatarPath } from '@/src/utils/avatarPath';

const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('avatar paths', () => {
  it('accepts a file stored directly under the owner id', () => {
    expect(isOwnedAvatarPath(`${USER}/1700000000_avatar.jpg`, USER)).toBe(true);
    expect(isOwnedAvatarPath(`${USER.toUpperCase()}/avatar.jpg`, USER)).toBe(true);
    const built = buildAvatarStoragePath(USER);
    expect(isOwnedAvatarPath(built, USER)).toBe(true);
    expect(built.startsWith(`${USER}/`)).toBe(true);
  });

  it('rejects another user, a URL, traversal and the bucket root', () => {
    expect(isOwnedAvatarPath(`${OTHER}/avatar.jpg`, USER)).toBe(false);
    expect(isOwnedAvatarPath('https://example.test/a.png', USER)).toBe(false);
    expect(isOwnedAvatarPath(`${USER}/../${OTHER}/secret.jpg`, USER)).toBe(false);
    expect(isOwnedAvatarPath(`${USER}/nested/avatar.jpg`, USER)).toBe(false);
    expect(isOwnedAvatarPath('avatar.jpg', USER)).toBe(false);
    expect(isOwnedAvatarPath(`${USER}/..`, USER)).toBe(false);
    expect(() => buildAvatarStoragePath('not-a-user')).toThrow('errors.notAllowed');
  });
});
