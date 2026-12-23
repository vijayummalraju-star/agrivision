import { render } from '@testing-library/react-native';
import DiseasesScreen from '@/app/diseases/index';
import en from '@/src/i18n/locales/en.json';

function collectText(node: unknown, seen = new Set<unknown>(), out: string[] = []): string[] {
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node));
    return out;
  }
  if (node == null || typeof node !== 'object' || seen.has(node)) return out;
  seen.add(node);
  const current = node as {
    children?: unknown;
    props?: { children?: unknown; accessibilityLabel?: unknown; placeholder?: unknown };
  };
  for (const value of [current.props?.accessibilityLabel, current.props?.placeholder]) {
    if (typeof value === 'string') out.push(value);
  }
  for (const bucket of [current.children, current.props?.children]) {
    if (typeof bucket === 'string' || typeof bucket === 'number') out.push(String(bucket));
    else if (Array.isArray(bucket)) bucket.forEach((child) => collectText(child, seen, out));
    else collectText(bucket, seen, out);
  }
  return out;
}

jest.mock('@/src/components/ui/Screen', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children }: { children: React.ReactNode }) => React.createElement(View, null, children),
  };
});

jest.mock('@/src/hooks/useListContentStyle', () => ({
  useListContentStyle: () => ({ flexGrow: 1, paddingBottom: 16 }),
}));

jest.mock('@/src/hooks/useResponsiveWidth', () => ({
  useResponsiveWidth: () => ({ columns: 1, windowWidth: 360, windowHeight: 640, contentWidth: 328, wide: false }),
}));

jest.mock('@/src/hooks/useDiseases', () => ({
  useDiseases: () => ({
    data: undefined,
    diseases: [],
    isLoading: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

describe('disease library search', () => {
  it('puts the search field above the disclaimer so a short screen keeps it visible', async () => {
    const view = await render(<DiseasesScreen />);
    const text = collectText(view.root);
    const searchAt = text.indexOf(en.diseases.searchLabel);
    const disclaimerAt = text.indexOf(en.disclaimer.short);
    expect(searchAt).toBeGreaterThan(-1);
    expect(disclaimerAt).toBeGreaterThan(searchAt);
  });
});
