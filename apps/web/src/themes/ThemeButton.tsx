"use client";

import { useEffect, useState } from "react";
import { INTRO_KEY, OPEN_DIALOG, openThemeDialog, savedTheme } from "./theme";

/**
 * The theme button every frame shows. On a first visit it hops now and then with a dot on it, until the
 * visitor opens the picker (from here or anywhere else); then it sits still for good.
 */
export function ThemeButton({ className, children, label }: { className: string; children: React.ReactNode; label?: string }) {
  const [hint, setHint] = useState(false);

  useEffect(() => {
    try {
      setHint(!savedTheme() && !localStorage.getItem(INTRO_KEY));
    } catch {
      return;
    }
    const seen = () => setHint(false);
    window.addEventListener(OPEN_DIALOG, seen);
    return () => window.removeEventListener(OPEN_DIALOG, seen);
  }, []);

  return (
    <button
      type="button"
      onClick={openThemeDialog}
      title={hint ? "New: choose how the site looks" : "Theme"}
      aria-label={hint ? "Choose a theme (new)" : "Choose a theme"}
      className={`${className} relative ${hint ? "theme-hint" : ""}`}
    >
      {children}
      {label}
      {hint && (
        <span className="absolute -top-1 -right-1 flex h-3 w-3" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-racing opacity-75" />
          <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-ink bg-racing" />
        </span>
      )}
    </button>
  );
}

/** The picker's mark: a steering wheel. */
export function ThemeIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 3v6.5M4.2 16.5l5.6-3.2M19.8 16.5l-5.6-3.2" />
    </svg>
  );
}
