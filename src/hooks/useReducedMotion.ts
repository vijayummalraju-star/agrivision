import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * `null` until the platform answers. `true` when the user prefers less motion.
 * Callers should not animate while this is `null` or `true`.
 */
export function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduced(Boolean(value));
      })
      .catch(() => {
        if (active) setReduced(false);
      });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      setReduced(Boolean(value));
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
