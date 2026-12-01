// Race control sign in: one shared key (RACE_CONTROL_KEY) until Discord sign in lands.
// The cookie holds an HMAC of the key, so changing the key signs everyone out.
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "tg_race_control";

function token() {
  const key = process.env.RACE_CONTROL_KEY;
  return key ? createHmac("sha256", key).update("race-control-v1").digest("hex") : null;
}

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function raceControlConfigured() {
  return Boolean(process.env.RACE_CONTROL_KEY);
}

export async function isRaceControlAdmin() {
  const t = token();
  const c = (await cookies()).get(COOKIE)?.value;
  return Boolean(t && c && same(c, t));
}

export async function signInRaceControl(key: string) {
  const expected = process.env.RACE_CONTROL_KEY;
  const t = token();
  if (!expected || !t || !same(key.trim(), expected)) return false;
  (await cookies()).set(COOKIE, t, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return true;
}

export async function signOutRaceControl() {
  (await cookies()).delete(COOKIE);
}
