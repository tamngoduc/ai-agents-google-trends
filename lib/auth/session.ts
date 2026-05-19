import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE_NAME = "gt_session";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 60; // 60 days
const SIGNATURE_VERSION = "v1";

function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured");
  }
  return secret;
}

function appPassword(): string {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    throw new Error("APP_PASSWORD is not configured");
  }
  return password;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function checkPassword(input: string): boolean {
  const expected = Buffer.from(appPassword(), "utf8");
  const received = Buffer.from(input, "utf8");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}

export function issueSessionCookieValue(now: Date = new Date()): string {
  const exp = Math.floor(now.getTime() / 1000) + SESSION_TTL_SECONDS;
  const payload = `${SIGNATURE_VERSION}.${exp}`;
  return `${payload}.${sign(payload, authSecret())}`;
}

export function verifySessionCookieValue(
  raw: string | undefined | null,
  now: Date = new Date(),
): boolean {
  if (!raw) return false;
  const parts = raw.split(".");
  if (parts.length !== 3) return false;
  const [version, expStr, providedSig] = parts;
  if (version !== SIGNATURE_VERSION) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp)) return false;
  if (exp <= Math.floor(now.getTime() / 1000)) return false;
  const payload = `${version}.${expStr}`;
  const expectedSig = sign(payload, authSecret());
  const a = Buffer.from(expectedSig, "utf8");
  const b = Buffer.from(providedSig, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function sessionCookieMaxAgeSeconds(): number {
  return SESSION_TTL_SECONDS;
}
