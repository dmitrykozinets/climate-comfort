import { createContext, useContext, useState, type ReactNode } from 'react';

export type TemperatureUnit = 'C' | 'F';

interface TemperatureUnitContextType {
  unit: TemperatureUnit;
  setUnit: (unit: TemperatureUnit) => void;
}

const TemperatureUnitContext = createContext<TemperatureUnitContextType | undefined>(undefined);

export function TemperatureUnitProvider({ children }: { children: ReactNode }) {
  const [unit, setUnit] = useState<TemperatureUnit>('C');
  return (
    <TemperatureUnitContext.Provider value={{ unit, setUnit }}>
      {children}
    </TemperatureUnitContext.Provider>
  );
}

export function useTemperatureUnit() {
  const ctx = useContext(TemperatureUnitContext);
  if (!ctx) throw new Error('useTemperatureUnit must be used within TemperatureUnitProvider');
  return ctx;
}
