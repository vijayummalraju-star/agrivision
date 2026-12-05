import { getMessages } from '@/src/services/assistant';
import { supabase } from '@/src/services/supabase';

jest.mock('@/src/services/supabase', () => ({ supabase: { from: jest.fn() } }));

describe('getMessages', () => {
  it('loads the newest messages and returns them oldest first', async () => {
    const query: Record<string, jest.Mock> = {
      select: jest.fn(() => query),
      eq: jest.fn(() => query),
      in: jest.fn(() => query),
      order: jest.fn(() => query),
      limit: jest.fn(async () => ({ data: [{ id: 'm3' }, { id: 'm2' }, { id: 'm1' }], error: null })),
    };
    jest.mocked(supabase.from).mockReturnValue(query as never);

    const messages = await getMessages('conv-1');

    expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(query.limit).toHaveBeenCalledWith(200);
    expect(messages.map((m) => m.id)).toEqual(['m1', 'm2', 'm3']);
  });
});
