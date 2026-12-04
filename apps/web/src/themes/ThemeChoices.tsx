"use client";

import type { ThemeId } from "@tg/contracts/themes";
import { ThemePreview } from "./Previews";
import { themeOptions } from "./theme";

/** The themes as cards to choose from. Used by the dialog and the settings page. */
export function ThemeChoices({ value, onChange, name }: { value: ThemeId; onChange: (id: ThemeId) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {themeOptions.map((o) => {
        const on = o.id === value;
        return (
          <label
            key={o.id}
            className={`group flex cursor-pointer items-start gap-3 rounded-xl border bg-ink p-3 transition sm:block has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white ${
              on ? "border-racing" : "border-line hover:border-cream/40"
            }`}
          >
            <input type="radio" name={name} value={o.id} checked={on} onChange={() => onChange(o.id)} className="sr-only" />
            <ThemePreview id={o.id} className="w-24 shrink-0 rounded-md sm:w-full" />
            <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2 sm:mt-3">
              <span className="font-display text-sm font-black [font-stretch:110%]">{o.name}</span>
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${on ? "border-racing bg-racing" : "border-line"}`}
                aria-hidden="true"
              >
                {on && <span className="h-1.5 w-1.5 rounded-full bg-ink" />}
              </span>
            </span>
            <span className="mt-1 block text-xs text-muted">{o.detail}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
