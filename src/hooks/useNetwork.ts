import { useNetworkState } from 'expo-network';

/**
 * Connection state from the system, updated as it changes. Until the first
 * reading arrives the app assumes it is online.
 */
export function useNetwork() {
  const state = useNetworkState();
  const isConnected = state.isConnected !== false && state.isInternetReachable !== false;
  return { isConnected, type: state.type ?? null };
}
