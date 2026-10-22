import "server-only";
import { getSupabase } from "@/lib/supabase/server";

export interface CurrentMember { pid: string; nickname: string | null; role: "member" | "admin"; onboarded: boolean }

/** 현재 로그인 멤버 (가명 정보만). 이메일은 앱 어디에서도 읽지 않는다. */
export async function getCurrentMember(): Promise<CurrentMember | null> {
  const sb = await getSupabase();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser(); // getUser 는 서버에서 JWT 검증
  if (!auth.user) return null;
  const { data } = await sb.rpc("my_member").maybeSingle<{ pid: string; nickname: string | null; role: string; onboarded_at: string | null }>();
  if (!data) return null;
  return { pid: data.pid, nickname: data.nickname, role: data.role === "admin" ? "admin" : "member", onboarded: Boolean(data.onboarded_at) };
}

export async function requireMember() {
  const m = await getCurrentMember();
  if (!m || !m.onboarded) throw new Error("unauthorized");
  return m;
}
export async function requireAdmin() {
  const m = await requireMember();
  if (m.role !== "admin") throw new Error("forbidden");
  return m;
}

/** 회원의 현재 동의 상태 (current_consents 뷰 조회) */
export async function getCurrentConsents(memberPid: string): Promise<Record<string, boolean>> {
  const sb = await getSupabase();
  if (!sb) return {};
  const { data } = await sb
    .from("current_consents")
    .select("consent_key, granted")
    .eq("member_pid", memberPid);
  if (!data) return {};
  const consents: Record<string, boolean> = {};
  for (const row of data as { consent_key: string; granted: boolean }[]) {
    consents[row.consent_key] = row.granted;
  }
  return consents;
}
