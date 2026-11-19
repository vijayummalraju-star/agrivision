import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/build/react-navigation/bottom-tabs/utils/BottomTabBarHeightContext';
import { HeaderShownContext } from 'expo-router/build/react-navigation/elements/Header/HeaderShownContext';
import { Screen, shouldLiftForKeyboard } from '@/src/components/ui/Screen';
import { layout } from '@/src/constants/layout';
import { spacing } from '@/src/theme';

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual<typeof import('react-native-safe-area-context')>(
    'react-native-safe-area-context',
  );
  return {
    ...actual,
    useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 3, right: 5 }),
  };
});

function flat(style: unknown): Record<string, number | string> {
  if (style == null || style === false) return {};
  if (Array.isArray(style)) return Object.assign({}, ...style.map(flat));
  if (typeof style === 'object') return style as Record<string, number | string>;
  return {};
}

describe('Screen', () => {
  it('lifts list screens only when they ask to avoid the keyboard', () => {
    expect(shouldLiftForKeyboard({})).toBe(false);
    expect(shouldLiftForKeyboard({ scroll: true })).toBe(true);
    expect(shouldLiftForKeyboard({ footer: true })).toBe(true);
    expect(shouldLiftForKeyboard({ avoidKeyboard: true })).toBe(true);
  });

  it('pads the top inset when the navigation header is hidden', async () => {
    await render(
      <Screen>
        <Text>Hidden</Text>
      </Screen>,
    );
    expect(flat(screen.getByTestId('screen-frame').props.style).paddingTop).toBe(47);
    expect(flat(screen.getByTestId('screen-body').props.style).paddingBottom).toBe(spacing.xl + 34);
    expect(flat(screen.getByTestId('screen-frame').props.style).maxWidth).toBe(layout.maxContentWidth);
    expect(flat(screen.getByTestId('screen-frame').props.style).paddingLeft).toBe(3);
    expect(flat(screen.getByTestId('screen-frame').props.style).paddingRight).toBe(5);
  });

  it('does not pad the top inset again under a visible header', async () => {
    await render(
      <HeaderShownContext.Provider value>
        <Screen>
          <Text>Shown</Text>
        </Screen>
      </HeaderShownContext.Provider>,
    );
    expect(flat(screen.getByTestId('screen-frame').props.style).paddingTop).toBe(0);
  });

  it('does not add the bottom inset again on an unpadded list screen', async () => {
    await render(
      <Screen padded={false}>
        <Text>List</Text>
      </Screen>,
    );
    expect(flat(screen.getByTestId('screen-body').props.style).paddingBottom).toBe(0);
  });

  it('skips the bottom inset inside the tab bar and keeps a scroll view able to grow', async () => {
    await render(
      <BottomTabBarHeightContext.Provider value={80}>
        <Screen scroll>
          <Text>Tab</Text>
        </Screen>
      </BottomTabBarHeightContext.Provider>,
    );
    const body = screen.getByTestId('screen-body');
    expect(flat(body.props.contentContainerStyle).paddingBottom).toBe(spacing.xl);
    expect(flat(body.props.contentContainerStyle).flexGrow).toBe(1);
    expect(body.props.keyboardShouldPersistTaps).toBe('handled');
  });

  it('pins the footer above the system inset and leaves that inset off the body', async () => {
    await render(
      <Screen footer={<Text>Save</Text>}>
        <Text>Form</Text>
      </Screen>,
    );
    expect(flat(screen.getByTestId('screen-body').props.style).paddingBottom).toBe(spacing.xl);
    expect(flat(screen.getByTestId('screen-footer').props.style).paddingBottom).toBe(34);
    expect(screen.getByText('Save')).toBeTruthy();
  });

  it('passes a refresh control through to the scroll view', async () => {
    const refreshControl = <></>;
    await render(
      <Screen scroll refreshControl={refreshControl as never}>
        <Text>Rows</Text>
      </Screen>,
    );
    expect(screen.getByTestId('screen-body').props.refreshControl).toBe(refreshControl);
  });
});
