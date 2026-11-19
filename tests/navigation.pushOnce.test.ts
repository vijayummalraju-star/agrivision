import { router } from 'expo-router';
import { pushOnce } from '@/src/components/navigation/pushOnce';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

describe('pushOnce', () => {
  beforeEach(() => {
    jest.mocked(router.push).mockClear();
  });

  it('pushes with a singular history so a second tap does not stack the same screen', () => {
    pushOnce('/plants/new');
    expect(router.push).toHaveBeenCalledWith('/plants/new', { dangerouslySingular: true });
  });
});
