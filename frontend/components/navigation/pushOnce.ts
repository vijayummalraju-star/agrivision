import { router, type Href } from 'expo-router';

/**
 * Push a screen without leaving a second copy in the stack.
 * The same path with the same params is collapsed. A different id stays.
 */
export function pushOnce(href: Href): void {
  router.push(href, { dangerouslySingular: true });
}
