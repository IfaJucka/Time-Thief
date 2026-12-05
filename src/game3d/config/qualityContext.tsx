import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { DEFAULT_QUALITY_TIER, type QualityTier } from './quality';

export interface QualityTierContextValue {
  quality: QualityTier;
  maxAnisotropy: number;
}

const QualityTierContext = createContext<QualityTierContextValue | null>(null);

export function QualityTierProvider({
  quality,
  maxAnisotropy = 8,
  children,
}: {
  quality: QualityTier;
  maxAnisotropy?: number;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({ quality, maxAnisotropy }),
    [maxAnisotropy, quality],
  );
  return (
    <QualityTierContext.Provider value={value}>
      {children}
    </QualityTierContext.Provider>
  );
}

export function useQualityTierContext(): QualityTierContextValue | null {
  return useContext(QualityTierContext);
}

export function resolveEffectiveQualityTier(
  contextValue: QualityTierContextValue | null,
  fallbackTier: QualityTier = DEFAULT_QUALITY_TIER,
): QualityTier {
  return contextValue?.quality ?? fallbackTier;
}
