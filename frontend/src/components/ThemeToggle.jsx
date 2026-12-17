import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { cx } from './ui';

/** Light/dark switch. `onDark` styles it for the dark-green sidebar. */
export default function ThemeToggle({ onDark = false, withLabel = false, className }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex items-center gap-2 rounded-lg p-2 text-sm transition-colors',
        onDark ? 'text-emerald-100/90 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100',
        withLabel && 'w-full px-3',
        className,
      )}
    >
      {dark ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
      {withLabel && <span>{dark ? 'Light theme' : 'Dark theme'}</span>}
    </button>
  );
}
