import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      // Without a connection queries pause instead of failing, and resume later.
      networkMode: 'offlineFirst',
    },
  },
});
