import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import type { Database } from "./database";
import { isLoanId } from "./loans";
import { sessionCookies, supabaseConfig } from "./supabase/config";

const cookieName = "vn24-lookup";
const sessionDuration = 30 * 60;
const lookupSession = z.object({
  phone: z.string().regex(/^84[35789]\d{8}$/),
  loanId: z.uuid().nullable(),
  expires: z.number().int(),
});

type LookupResult =
  | { status: "found"; loanId?: string }
  | { status: "unavailable" | "missing" | "limited" };

export function lookupConfig() {
  const config = supabaseConfig();
  const secret = process.env.CUSTOMER_LOOKUP_SECRET;
  return config && secret && /^[a-f0-9]{64}$/.test(secret) ? { ...config, secret } : null;
}

function digest(secret: string, label: string, value: string) {
  return createHmac("sha256", secret).update(label + ":" + value).digest("hex");
}

function lookupClient(config: NonNullable<ReturnType<typeof lookupConfig>>) {
  return createClient<Database>(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function dbKey(secret: string) {
  return digest(secret, "supabase", "phone-lookup");
}

function resolveClientIp(requestHeaders: Headers) {
  if (process.env.VERCEL === "1") {
    return requestHeaders.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "local";
  }
  const forwarded =
    requestHeaders.get("cf-connecting-ip") ??
    requestHeaders.get("x-real-ip") ??
    requestHeaders.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

export async function startCustomerLookup(phone: string, loanId: string | null): Promise<LookupResult> {
  const config = lookupConfig();
  if (!config) return { status: "unavailable" };

  const requestHeaders = await headers();
  const address = resolveClientIp(requestHeaders);
  const { data, error } = await lookupClient(config).rpc("lookup_customer", {
    p_phone: phone,
    p_loan: loanId,
    p_key: dbKey(config.secret),
    p_bucket: digest(config.secret, "bucket", address),
  });
  if (error || !data) return { status: "unavailable" };
  if (data === "unavailable" || data === "missing" || data === "limited") return { status: data };
  if (data !== "found" && !isLoanId(data)) return { status: "unavailable" };

  const expires = Math.floor(Date.now() / 1000) + sessionDuration;
  const payload = Buffer.from(JSON.stringify({ phone, loanId, expires })).toString("base64url");
  const signature = digest(config.secret, "session", payload);
  (await cookies()).set(cookieName, `${payload}.${signature}`, {
    ...sessionCookies, maxAge: sessionDuration, path: "/",
  });
  return { status: "found", loanId: isLoanId(data) ? data : undefined };
}

export const getCustomerLookup = cache(async () => {
  const config = lookupConfig();
  const value = (await cookies()).get(cookieName)?.value;
  if (!config || !value || value.length > 512) return null;

  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra !== undefined || !/^[a-f0-9]{64}$/.test(signature)) return null;
  const expected = digest(config.secret, "session", payload);
  if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) return null;

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const parsed = lookupSession.safeParse(decoded);
  if (!parsed.success || parsed.data.expires <= Math.floor(Date.now() / 1000)) return null;
  return parsed.data;
});

export function customerLoans(session: NonNullable<Awaited<ReturnType<typeof getCustomerLookup>>>, id?: string, start = 0) {
  const config = lookupConfig();
  if (!config) throw new Error("Dịch vụ tra cứu chưa sẵn sàng.");
  return lookupClient(config).rpc("read_customer_loans", {
    p_phone: session.phone,
    p_loan: session.loanId ?? id ?? null,
    p_key: dbKey(config.secret),
    p_start: start,
  });
}

export async function clearCustomerLookup() {
  (await cookies()).set(cookieName, "", {
    ...sessionCookies,
    maxAge: 0,
    path: "/",
  });
}
