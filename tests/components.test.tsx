import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import te from '@/src/i18n/locales/te.json';
import { AssessmentBadge } from '@/src/components/scan/AssessmentBadge';
import { Checkbox } from '@/src/components/ui/Checkbox';
import { DemoBanner, DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Notice } from '@/src/components/ui/Notice';

describe('shared components', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('AssessmentBadge shows the outcome in words, never as a percentage', async () => {
    await render(<AssessmentBadge status="possible_issue" />);
    expect(screen.getByText(en.assessment.possible_issue)).toBeTruthy();
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('AssessmentBadge follows the chosen language', async () => {
    await i18n.changeLanguage('te');
    await render(<AssessmentBadge status="healthy" />);
    expect(screen.getByText(te.assessment.healthy)).toBeTruthy();
  });

  it('DisclaimerBanner states that guidance is educational', async () => {
    await render(<DisclaimerBanner />);
    expect(screen.getByText(en.disclaimer.educational)).toBeTruthy();
  });

  it('DisclaimerBanner has a short form and accepts custom text', async () => {
    const view = await render(<DisclaimerBanner short />);
    expect(screen.getByText(en.disclaimer.short)).toBeTruthy();
    await view.rerender(<DisclaimerBanner text="Custom note" />);
    expect(screen.getByText('Custom note')).toBeTruthy();
  });

  it('DemoBanner labels sample data as not being a real analysis', async () => {
    await render(<DemoBanner />);
    expect(screen.getByText(en.demo.title)).toBeTruthy();
    expect(screen.getByText(en.demo.body)).toBeTruthy();
  });

  it('Checkbox reports its state and toggles', async () => {
    const onChange = jest.fn();
    const view = await render(<Checkbox checked={false} onChange={onChange} label="I agree" />);
    const box = screen.getByRole('checkbox', { name: 'I agree' });
    expect(box.props.accessibilityState).toEqual({ checked: false });

    await fireEvent.press(box);
    expect(onChange).toHaveBeenCalledWith(true);

    await view.rerender(<Checkbox checked onChange={onChange} label="I agree" error="Required" />);
    expect(screen.getByRole('checkbox', { name: 'I agree' }).props.accessibilityState).toEqual({
      checked: true,
    });
    expect(screen.getByText('Required')).toBeTruthy();
  });

  it('Notice shows its message and runs its action', async () => {
    const onAction = jest.fn();
    await render(
      <Notice tone="warning" title="Camera access is off" message="Allow access" actionLabel="Open" onAction={onAction} />,
    );
    expect(screen.getByText('Camera access is off')).toBeTruthy();
    expect(screen.getByText('Allow access')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Open' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('Notice announces errors to screen readers', async () => {
    await render(<Notice tone="error" message="Could not save" />);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('ErrorState offers a translated retry', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState message="Could not load" onRetry={onRetry} />);
    expect(screen.getByText('Could not load')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: en.common.retry }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
