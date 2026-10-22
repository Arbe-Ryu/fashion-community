import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./env";

/** 요청마다 Supabase 세션 쿠키 갱신 (next-intl 응답에 쿠키를 얹음) */
export async function refreshSession(req: NextRequest, res: NextResponse) {
  if (!isSupabaseConfigured()) return res;
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
    },
  });
  await supabase.auth.getUser();
  return res;
}
