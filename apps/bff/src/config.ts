// Everything the BFF reads from its environment, in one place. Secrets stay here and never reach the browser.
const env = (name: string, fallback = "") => process.env[name] || fallback;
const trim = (url: string) => url.replace(/\/$/, "");

export const config = {
  port: Number(env("PORT", "4100")),
  apiUrl: trim(env("API_URL", "http://localhost:5231")),
  /** The API's admin key, for content edits from the admin console. Without it those edits are refused. */
  adminKey: env("ADMIN_API_KEY"),
  scheduleZone: env("AC_SCHEDULE_TZ", "America/Denver"),
  gondal: {
    host: env("AC_SERVER_HOST", "38.68.134.84"),
    httpPort: Number(env("AC_SERVER_HTTP_PORT", "18720")),
    panelUrl: trim(env("AC_SERVER_PANEL_URL", "https://usa5.assettohosting.com:60720")),
    panelUser: env("AC_PANEL_USER"),
    panelPassword: env("AC_PANEL_PASSWORD"),
  },
  elite: {
    // NEXT_PUBLIC_ names are what the web app used before the BFF; still read so nothing breaks.
    host: env("ELITE_SERVER_HOST", env("NEXT_PUBLIC_ELITE_SERVER_HOST", "38.68.134.84")),
    httpPort: Number(env("ELITE_SERVER_HTTP_PORT", env("NEXT_PUBLIC_ELITE_SERVER_HTTP_PORT", "28283"))),
    panelUrl: trim(env("FRIEND_PANEL_URL")),
    panelUser: env("FRIEND_PANEL_USER"),
    panelPassword: env("FRIEND_PANEL_PASSWORD"),
  },
};

export type Config = typeof config;

/** Opens Content Manager straight into a server. */
export const joinUrl = (host: string, httpPort: number) =>
  `https://acstuff.ru/s/q:race/online/join?ip=${host}&httpPort=${httpPort}`;
