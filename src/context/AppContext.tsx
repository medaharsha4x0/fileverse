import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useFavorites } from '../hooks/useFavorites';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';
import { useTheme } from '../hooks/useTheme';
import type { ThemeMode } from '../types';

interface AppContextValue {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemeMode) => void;
  favoriteIds: string[];
  favoriteCount: number;
  isFavorite: (toolId: string) => boolean;
  toggleFavorite: (toolId: string) => void;
  clearFavorites: () => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { favoriteIds, favoriteCount, isFavorite, toggleFavorite, clearFavorites } =
    useFavorites();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);

  useKeyboardShortcut('k', () => setIsSearchOpen((prev) => !prev), { metaOrCtrl: true });

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      favoriteIds,
      favoriteCount,
      isFavorite,
      toggleFavorite,
      clearFavorites,
      isSearchOpen,
      openSearch,
      closeSearch,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      favoriteIds,
      favoriteCount,
      isFavorite,
      toggleFavorite,
      clearFavorites,
      isSearchOpen,
      openSearch,
      closeSearch,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
