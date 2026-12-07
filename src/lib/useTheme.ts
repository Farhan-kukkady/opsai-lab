'use client';

import { useEffect, useState } from 'react';

export type AppTheme = 'dark' | 'light';

export function useTheme() {
  const [theme, setTheme] = useState<AppTheme>('dark');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('opsai_theme');
      const initial: AppTheme = saved === 'light' ? 'light' : 'dark';
      setTheme(initial);
      document.documentElement.classList.toggle('dark', initial === 'dark');
    } catch {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: AppTheme = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem('opsai_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return { theme, toggleTheme };
}
