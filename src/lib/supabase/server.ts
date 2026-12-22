import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "@/lib/database";
import { sessionCookies, supabaseConfig } from "./config";

export const getSupabase = cache(async (canWrite = false) => {
  const config = supabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  return createServerClient<Database>(config.url, config.key, {
    cookieOptions: sessionCookies,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => {
        if (!canWrite) return;
        for (const { name, value, options } of values) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
});

export const getSession = cache(async (canWrite = false) => {
  const supabase = await getSupabase(canWrite);
  const result = await supabase?.auth.getClaims();
  return { supabase, claims: result?.data?.claims };
});

export const getStaff = cache(async (canWrite = false) => {
  const session = await getSession(canWrite);
  if (!session.claims || !session.supabase) return null;

  const [{ data: isStaff, error }, factors] = await Promise.all([
    session.supabase.rpc("is_staff"),
    session.supabase.auth.mfa.listFactors(),
  ]);
  if (error) throw new Error("Không thể kiểm tra quyền quản trị.");
  if (!isStaff) return null;

  if (factors.error) throw new Error("Không thể kiểm tra trạng thái xác thực hai lớp.");

  const verifiedFactors = factors.data.all.filter((factor) => factor.status === "verified");
  const mfaEnabled = verifiedFactors.length > 0;
  const hasMfa = session.claims.aal === "aal2";
  const factorId = factors.data.totp[0]?.id ?? verifiedFactors[0]?.id;

  return {
    supabase: session.supabase,
    hasMfa,
    mfaEnabled,
    needsMfa: mfaEnabled && !hasMfa,
    factorId,
  };
});
