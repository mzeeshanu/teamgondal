// Reading and saving the visitor's theme. The choice lives in localStorage (read before paint by
// ThemeScript) and a cookie (for the server, once profiles exist).
//
// html[data-theme] is the choice; html[data-frame] is the frame actually shown. They differ only for
// Auto, which is the game menu (on phones too: the world plays portrait clips there).
import { isThemeId, type ThemeId } from "@tg/contracts/themes";

export const STORAGE_KEY = "tg-theme";
export const PREFS_KEY = "tg-prefs";
export const INTRO_KEY = "tg-theme-intro";
export const OPEN_DIALOG = "tg:theme-dialog";

export type Frame = Exclude<ThemeId, "auto">;

export const frameFor = (id: ThemeId): Frame => (id === "auto" ? "game" : id);

export const currentTheme = (): ThemeId => {
  const v = document.documentElement.dataset.theme;
  return isThemeId(v) ? v : "auto";
};

export const currentFrame = (): Frame => frameFor(currentTheme());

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
  const html = document.documentElement;
  html.dataset.theme = id;
  html.dataset.frame = frameFor(id);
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

/** Opens the picker. Once it has been opened, the theme button stops asking for attention. */
export const openThemeDialog = () => {
  try {
    localStorage.setItem(INTRO_KEY, "done");
  } catch {}
  window.dispatchEvent(new Event(OPEN_DIALOG));
};

export const themeOptions: { id: ThemeId; name: string; detail: string }[] = [
  { id: "auto", name: "Auto", detail: "The game menu, set up for whatever screen you're on: portrait clips and a thumb-sized menu on phones." },
  { id: "game", name: "Game menu", detail: "A big menu over the track. Pages slide in front; the track stays behind." },
  { id: "tower", name: "Timing tower", detail: "The menu as a timing board down the left, with live numbers on every row." },
  { id: "dock", name: "Steering dock", detail: "A steering wheel dock at the bottom: shift lights, live count and five buttons." },
];
