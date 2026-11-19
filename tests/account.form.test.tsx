import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import { AuthForm } from '@/src/components/auth/AuthForm';

describe('sign-in form', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('submits from the password keyboard action', async () => {
    const onSubmit = jest.fn(async (_values: { email: string; password: string }) => undefined);
    await render(<AuthForm onSubmit={onSubmit} submitLabel="Sign in" defaultEmail="ada@example.com" />);

    fireEvent.changeText(screen.getByLabelText(en.auth.password), 'secret');
    fireEvent(screen.getByLabelText(en.auth.password), 'submitEditing');

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ email: 'ada@example.com', password: 'secret' });
  });
});
