import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { BootstrapData } from '../types/salon';

interface SalonContextValue {
  data: BootstrapData | null;
  loading: boolean;
  error: string | null;
  refreshBootstrap: () => Promise<void>;
  selectedServiceIds: number[];
  toggleSelectedService: (id: number) => void;
  setSelectedServiceIds: React.Dispatch<React.SetStateAction<number[]>>;
  selectedOfferId: number | null;
  setSelectedOfferId: (id: number | null) => void;
}

const SalonContext = createContext<SalonContextValue | null>(null);

export const SalonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState<number | null>(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to load salon information.');
      }
      const json: BootstrapData = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach salon server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const toggleSelectedService = useCallback((id: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  return (
    <SalonContext.Provider
      value={{
        data,
        loading,
        error,
        refreshBootstrap,
        selectedServiceIds,
        toggleSelectedService,
        setSelectedServiceIds,
        selectedOfferId,
        setSelectedOfferId,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
};

export function useSalon() {
  const ctx = useContext(SalonContext);
  if (!ctx) throw new Error('useSalon must be used inside SalonProvider');
  return ctx;
}
