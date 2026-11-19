import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { PlantForm } from '@/src/components/plants/PlantForm';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';

describe('garden plant form', () => {
  beforeEach(async () => {
    if (i18n.language !== 'en') await i18n.changeLanguage('en');
  });

  it('saves a plant only once when save is pressed twice', async () => {
    const onSubmit = jest.fn(() => new Promise<void>(() => undefined));
    await render(<PlantForm onSubmit={onSubmit} />);
    fireEvent.changeText(screen.getByLabelText(en.plants.name), 'Tomato bed');

    const save = screen.getByRole('button', { name: en.common.save });
    fireEvent.press(save);
    fireEvent.press(save);

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });
});
