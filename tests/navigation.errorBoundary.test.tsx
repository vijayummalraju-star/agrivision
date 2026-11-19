import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import { ScreenErrorBoundary } from '@/src/components/navigation/ScreenErrorBoundary';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

describe('screen error boundary', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('shows a translated message and does not reveal the raw error', async () => {
    const retry = jest.fn(async () => undefined);
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ScreenErrorBoundary error={new Error('secret-token')} retry={retry} />
      </SafeAreaProvider>,
    );
    expect(screen.getByText(en.shell.errorTitle)).toBeTruthy();
    expect(screen.getByText(en.shell.errorBody)).toBeTruthy();
    expect(screen.queryByText(/secret-token/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: en.common.retry }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
