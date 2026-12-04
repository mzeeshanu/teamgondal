// Reading and saving the visitor's theme. The choice lives in localStorage (read before paint by
// ThemeScript) and a cookie (for the server, once profiles exist).
import { isThemeId, type ThemeId } from "@tg/contracts/themes";

export const STORAGE_KEY = "tg-theme";
export const INTRO_KEY = "tg-theme-intro";
export const OPEN_DIALOG = "tg:theme-dialog";

export const currentTheme = (): ThemeId => {
  const v = document.documentElement.dataset.theme;
  return isThemeId(v) ? v : "auto";
};

export const savedTheme = (): ThemeId | null => {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return isThemeId(v) ? v : null;
  } catch {
    return null;
  }
};

/** Shows a theme without saving it (the picker's live preview). */
export const previewTheme = (id: ThemeId) => {
  document.documentElement.dataset.theme = id;
};

export function saveTheme(id: ThemeId) {
  previewTheme(id);
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* private mode: the choice lasts this visit */
  }
  document.cookie = `${STORAGE_KEY}=${id}; path=/; max-age=31536000; samesite=lax`;
}

export const openThemeDialog = () => window.dispatchEvent(new Event(OPEN_DIALOG));

export const themeOptions: { id: ThemeId; name: string; detail: string }[] = [
  { id: "auto", name: "Auto", detail: "Timing tower on big screens, steering dock on phones and tablets." },
  { id: "tower", name: "Timing tower", detail: "The menu as a timing board down the left, with live numbers on every row." },
  { id: "dock", name: "Steering dock", detail: "A steering wheel dock at the bottom: shift lights, live count and five buttons." },
];
