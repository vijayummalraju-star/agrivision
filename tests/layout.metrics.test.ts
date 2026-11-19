import { contentColumns, contentWidthFor, layout } from '@/src/constants/layout';
import { keyboardOverlap, keyboardBehavior } from '@/src/hooks/useKeyboardOverlap';
import { tabBarFrame } from '@/src/components/navigation/tabBarMetrics';

describe('layout measurements', () => {
  it('keeps the keyboard padding at zero when the window already resized', () => {
    expect(keyboardBehavior('ios')).toBe('padding');
    expect(keyboardBehavior('android')).toBeUndefined();
    expect(keyboardOverlap(300, 800, 500)).toBe(0);
    expect(keyboardOverlap(300, 800, 560)).toBe(60);
    expect(keyboardOverlap(300, 800, 800)).toBe(300);
    expect(keyboardOverlap(0, 800, 800)).toBe(0);
  });

  it('adds the system inset to the tab bar instead of using a fixed height', () => {
    expect(tabBarFrame(0)).toEqual({ height: layout.tabBarContentHeight, paddingTop: 8, paddingBottom: 0 });
    expect(tabBarFrame(48).height).toBe(layout.tabBarContentHeight + 48);
    expect(tabBarFrame(48).paddingBottom).toBe(48);
    expect(tabBarFrame(-4).paddingBottom).toBe(0);
    expect(tabBarFrame(0, 1.25).height).toBe(layout.tabBarContentHeight + 10);
    expect(tabBarFrame(0, 3).height).toBe(layout.tabBarContentHeight + 10);
  });

  it('uses one column below 600 and caps the content width', () => {
    expect(contentColumns(599)).toBe(1);
    expect(contentColumns(600)).toBe(2);
    expect(contentWidthFor(1024, 0, 0)).toBe(layout.maxContentWidth);
    expect(contentWidthFor(360, 0, 0)).toBe(360);
    expect(contentWidthFor(400, 20, 24)).toBe(356);
  });
});
