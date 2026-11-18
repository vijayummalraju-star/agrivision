import { useEffect, useState } from 'react';
import * as Network from 'expo-network';

export function useNetwork() {
  const [isConnected, setIsConnected] = useState(true);
  const [type, setType] = useState<Network.NetworkStateType | null>(null);

  useEffect(() => {
    let active = true;

    const check = async () => {
      const state = await Network.getNetworkStateAsync();
      if (!active) return;
      setIsConnected(state.isConnected ?? true);
      setType(state.type ?? null);
    };

    void check();
    const id = setInterval(() => void check(), 8000);

    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return { isConnected, type };
}