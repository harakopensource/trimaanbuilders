import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Property } from '../types';
import { useToast } from './ToastContext';

const STORAGE_KEY = 'trimaan_compare_items_v1';
export const MAX_COMPARE_ITEMS = 4;

interface CompareContextValue {
  items: Property[];
  maxItems: number;
  isCompared: (propertyId: string) => boolean;
  addToCompare: (property: Property) => boolean;
  removeFromCompare: (propertyId: string) => void;
  toggleCompare: (property: Property) => void;
  clearCompare: () => void;
  syncItems: (freshItems: Property[]) => void;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

function loadStoredItems(): Property[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Property => Boolean(item && typeof item._id === 'string' && item.title))
      .slice(0, MAX_COMPARE_ITEMS);
  } catch {
    return [];
  }
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [items, setItems] = useState<Property[]>(() => loadStoredItems());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const isCompared = useCallback(
    (propertyId: string) => items.some((item) => item._id === propertyId),
    [items]
  );

  const addToCompare = useCallback(
    (property: Property): boolean => {
      if (items.some((item) => item._id === property._id)) {
        return true;
      }
      if (items.length >= MAX_COMPARE_ITEMS) {
        showToast(
          `You can compare up to ${MAX_COMPARE_ITEMS} properties at a time. Remove one to add another.`,
          'info'
        );
        return false;
      }
      setItems((prev) => {
        if (prev.some((i) => i._id === property._id) || prev.length >= MAX_COMPARE_ITEMS) {
          return prev;
        }
        return [...prev, property];
      });
      showToast(`Added "${property.propertyCode}" to comparison (${items.length + 1}/${MAX_COMPARE_ITEMS}).`, 'success');
      return true;
    },
    [items, showToast]
  );

  const removeFromCompare = useCallback(
    (propertyId: string) => {
      setItems((prev) => prev.filter((item) => item._id !== propertyId));
      showToast('Removed property from comparison.', 'info');
    },
    [showToast]
  );

  const toggleCompare = useCallback(
    (property: Property) => {
      if (items.some((item) => item._id === property._id)) {
        removeFromCompare(property._id);
      } else {
        addToCompare(property);
      }
    },
    [items, addToCompare, removeFromCompare]
  );

  const clearCompare = useCallback(() => {
    setItems([]);
    showToast('Comparison list cleared.', 'info');
  }, [showToast]);

  const syncItems = useCallback((freshItems: Property[]) => {
    const valid = freshItems.slice(0, MAX_COMPARE_ITEMS);
    setItems(valid);
  }, []);

  return (
    <CompareContext.Provider
      value={{
        items,
        maxItems: MAX_COMPARE_ITEMS,
        isCompared,
        addToCompare,
        removeFromCompare,
        toggleCompare,
        clearCompare,
        syncItems,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used inside CompareProvider');
  }
  return ctx;
}
