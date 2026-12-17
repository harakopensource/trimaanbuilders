import React, { createContext, useContext, useState } from 'react';

export interface ActivePropertySummary {
  title: string;
  propertyCode?: string;
  slug?: string;
}

interface ActivePropertyContextValue {
  activeProperty: ActivePropertySummary | null;
  setActiveProperty: (property: ActivePropertySummary | null) => void;
}

const ActivePropertyContext = createContext<ActivePropertyContextValue | undefined>(undefined);

export function ActivePropertyProvider({ children }: { children: React.ReactNode }) {
  const [activeProperty, setActiveProperty] = useState<ActivePropertySummary | null>(null);

  return (
    <ActivePropertyContext.Provider value={{ activeProperty, setActiveProperty }}>
      {children}
    </ActivePropertyContext.Provider>
  );
}

export function useActiveProperty() {
  const ctx = useContext(ActivePropertyContext);
  if (!ctx) {
    throw new Error('useActiveProperty must be used inside ActivePropertyProvider');
  }
  return ctx;
}
