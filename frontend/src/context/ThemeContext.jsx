import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'qa-theme';
const ThemeContext = createContext(null);

const systemPrefersDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

function readStored() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

/**
 * Light / dark theme. Until the user picks one, it follows the operating-system setting
 * (and keeps following it if that changes). An explicit choice is remembered per browser.
 */
export function ThemeProvider({ children }) {
  const [chosen, setChosen] = useState(readStored);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  const theme = chosen ?? (systemDark ? 'dark' : 'light');

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a110f' : '#065f46');
  }, [theme]);

  const setTheme = useCallback((t) => {
    setChosen(t);
    try {
      localStorage.setItem(STORAGE_KEY, t);
    } catch {
      /* private mode: choice lasts for this tab only */
    }
  }, []);

  const toggle = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);
  const value = useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);
