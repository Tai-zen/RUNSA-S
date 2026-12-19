import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      onClick={toggleTheme}
      className={`group relative inline-flex items-center rounded-full border transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f52ba] dark:focus-visible:ring-[#5fa5ff] shrink-0 ${
        compact ? 'w-[56px] h-[30px] p-[3px]' : 'w-[64px] h-[34px] p-[3px]'
      } bg-[#e7edf5] dark:bg-[#072b66] border-[#0b4197]/20 dark:border-[#82b9ff]/25 hover:border-[#0f52ba]/45 dark:hover:border-[#5fa5ff]/55`}
    >
      {/* Track background icons */}
      <span
        aria-hidden="true"
        className={`absolute left-2 flex items-center justify-center transition-opacity duration-300 ${
          isDark ? 'opacity-50 text-[#f8fafc]/75' : 'opacity-0'
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
      </span>
      <span
        aria-hidden="true"
        className={`absolute right-2 flex items-center justify-center transition-opacity duration-300 ${
          isDark ? 'opacity-0' : 'opacity-55 text-[#03163b]'
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
      </span>

      {/* Sliding thumb */}
      <span
        aria-hidden="true"
        className={`relative z-10 flex items-center justify-center rounded-full shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          compact ? 'w-[22px] h-[22px]' : 'w-[26px] h-[26px]'
        } ${
          isDark
            ? `${compact ? 'translate-x-[26px]' : 'translate-x-[30px]'} bg-[#0f52ba] text-[#ffe46b] shadow-[#03163b]/60`
            : 'translate-x-0 bg-[#ffffff] text-[#7c5b10] shadow-[#03163b]/20'
        }`}
      >
        {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
      </span>
    </button>
  );
}
