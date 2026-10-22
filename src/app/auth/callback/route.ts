import { NextResponse, type NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

// Google OAuth 콜백: code → 세션 교환. next 는 내부 경로만 허용(오픈 리다이렉트 방지)
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/ko/login";
  const next = /^\/[a-z]{2}(\/[\w\-/]*)?$/.test(nextParam) ? nextParam : "/ko/login";
  const sb = await getSupabase();
  if (code && sb) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/ko/login?error=oauth", url.origin));
}
