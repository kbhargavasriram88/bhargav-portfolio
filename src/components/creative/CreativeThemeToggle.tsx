"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useCreativeLanguage } from "./CreativeLanguageProvider";

const emptySubscribe = () => () => {};

export function CreativeThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useCreativeLanguage();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted ? resolvedTheme === "dark" : true;
  const label = isDark ? t.controls.themeToLight : t.controls.themeToDark;

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--cm-border)] bg-[var(--cm-surface)] text-[var(--cm-text)] transition-colors hover:border-[var(--cm-accent-cyan)] hover:bg-[var(--cm-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cm-focus-ring)] cursor-pointer"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[var(--cm-accent-cyan)]" aria-hidden="true" />
      )}
    </button>
  );
}
