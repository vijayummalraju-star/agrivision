import { createRef, type ComponentRef } from 'react';
import { StyleSheet, TextInput as HostTextInput } from 'react-native';
import { fireEvent, render, screen, act } from '@testing-library/react-native';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { Checkbox } from '@/src/components/ui/Checkbox';
import { IconButton } from '@/src/components/ui/IconButton';
import { LinkText } from '@/src/components/ui/LinkText';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';

describe('shared UI controls', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('keeps the button name and width while loading', async () => {
    await render(<Button title="Save" loading onPress={jest.fn()} />);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    expect(screen.getByText('Save').props.style).toEqual(expect.arrayContaining([expect.objectContaining({ opacity: 0 })]));
  });

  it('ignores a second press while an async onPress is pending', async () => {
    let resolve: () => void = () => {};
    const pending = new Promise<void>((done) => {
      resolve = done;
    });
    const onPress = jest.fn(() => pending);
    await render(<Button title="Save" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolve();
      await pending;
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('gives icon buttons a 48 dp target and a required label', async () => {
    await render(<IconButton name="close" label="Close" onPress={jest.fn()} />);
    const button = screen.getByRole('button', { name: 'Close' });
    expect(StyleSheet.flatten(button.props.style).minHeight).toBe(48);
    expect(StyleSheet.flatten(button.props.style).minWidth).toBe(48);
  });

  it('forwards a field ref and links the error to the input', async () => {
    const ref = createRef<ComponentRef<typeof HostTextInput>>();
    await render(<TextInput ref={ref} label="Email" error="Required" testID="email-field" />);
    expect(typeof ref.current?.focus).toBe('function');
    const input = screen.getByTestId('email-field');
    expect(input.props.accessibilityHint).toBe('Required');
    const errorId = screen.getByText('Required').props.nativeID as string;
    expect(input.props.accessibilityLabelledBy).toContain(errorId);
  });

  it('toggles password visibility without losing the field', async () => {
    await render(<TextInput label="Password" secureTextEntry />);
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: en.common.showPassword }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
    expect(screen.getByRole('button', { name: en.common.hidePassword })).toBeTruthy();
  });

  it('toggles a checkbox from its label and keeps a 48 dp row', async () => {
    const onChange = jest.fn();
    await render(<Checkbox checked={false} onChange={onChange} label="I agree" />);
    const row = screen.getByRole('checkbox', { name: 'I agree' });
    expect(StyleSheet.flatten(row.props.style).minHeight).toBe(48);
    await fireEvent.press(screen.getByText('I agree'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('wraps full-size chips', async () => {
    await render(
      <ChipGroup
        label="Crop"
        options={[
          { value: 'tomato', label: 'Tomato' },
          { value: 'basil', label: 'Basil' },
        ]}
        value="basil"
        onChange={jest.fn()}
      />,
    );
    const chip = screen.getByRole('radio', { name: 'Tomato' });
    expect(StyleSheet.flatten(chip.parent?.props.style).flexWrap).toBe('wrap');
    expect(StyleSheet.flatten(chip.props.style).minHeight).toBe(48);
    expect(screen.getByRole('radio', { name: 'Basil' }).props.accessibilityState).toMatchObject({ checked: true });
  });

  it('leaves nested card actions reachable and keeps child text on a plain card', async () => {
    const onOpen = jest.fn();
    const onDelete = jest.fn();
    const view = await render(
      <Card onPress={onOpen} accessibilityLabel="Open scan">
        <Text>Tomato</Text>
        <IconButton name="trash-outline" label="Delete scan" onPress={onDelete} />
      </Card>,
    );
    expect(screen.getByText('Tomato')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete scan' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Open scan' }));
    expect(onOpen).toHaveBeenCalledTimes(1);

    await view.rerender(
      <Card onPress={jest.fn()} accessibilityLabel="Open Basil">
        <Text>Basil</Text>
        <Text>Herb</Text>
      </Card>,
    );
    const card = screen.getByRole('button');
    expect(card.props.accessibilityLabel).toBeUndefined();
    expect(card.props.accessibilityHint).toBe('Open Basil');
    expect(screen.getByText('Herb')).toBeTruthy();
  });

  it('limits font scaling and marks section headings', async () => {
    await render(<Text variant="sectionHeading">Care</Text>);
    expect(screen.getByRole('header', { name: 'Care' }).props.maxFontSizeMultiplier).toBe(1.5);
    await render(<Text variant="navigationLabel">Home</Text>);
    expect(screen.getByText('Home').props.maxFontSizeMultiplier).toBe(1.25);
  });

  it('uses a button role for navigation rows and a link role inline', async () => {
    await render(<LinkText label="See all" onPress={jest.fn()} />);
    const row = screen.getByRole('button', { name: 'See all' });
    expect(StyleSheet.flatten(row.props.style).minHeight).toBe(48);
    await render(<LinkText inline label="Privacy" onPress={jest.fn()} />);
    expect(screen.getByRole('link', { name: 'Privacy' })).toBeTruthy();
  });
});
