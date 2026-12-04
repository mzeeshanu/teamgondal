"use client";

import { useEffect, useState } from "react";
import type { ThemeId } from "@tg/contracts/themes";
import { ThemeChoices } from "@/themes/ThemeChoices";
import { currentTheme, INTRO_KEY, saveTheme } from "@/themes/theme";

/** The theme choice, saved as soon as it changes. */
export function AppearanceSettings() {
  const [value, setValue] = useState<ThemeId>("auto");
  const [saved, setSaved] = useState(false);
  useEffect(() => setValue(currentTheme()), []);
  return (
    <>
      <ThemeChoices
        value={value}
        name="theme-settings"
        onChange={(id) => {
          setValue(id);
          saveTheme(id);
          try {
            localStorage.setItem(INTRO_KEY, "done");
          } catch {}
          setSaved(true);
        }}
      />
      <p className="mt-3 h-5 text-sm text-green-400" role="status">
        {saved ? "Saved." : ""}
      </p>
    </>
  );
}
