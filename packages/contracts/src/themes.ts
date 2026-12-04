// The ways the site can be framed. Stored per device now, on the driver's profile once accounts land.
// Names, previews and styling live in the web app; this is only the stored value.
export const themeIds = ["auto", "game", "tower", "dock"] as const;
export type ThemeId = (typeof themeIds)[number];
export const isThemeId = (v: unknown): v is ThemeId => themeIds.includes(v as ThemeId);
export const defaultTheme: ThemeId = "auto";
