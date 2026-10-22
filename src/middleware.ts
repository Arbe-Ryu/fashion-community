import createIntlMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { refreshSession } from "./lib/supabase/middleware";

const intl = createIntlMiddleware(routing);

// 미들웨어: 언어 라우팅 + 세션 쿠키 갱신만. 권한 검사는 서버 액션·RLS 에서.
export default async function middleware(req: NextRequest) {
  return refreshSession(req, intl(req));
}

export const config = { matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"] };
