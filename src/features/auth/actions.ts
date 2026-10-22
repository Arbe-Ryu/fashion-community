"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { getSupabase } from "@/lib/supabase/server";
import { getCurrentMember } from "./session";

async function origin() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

export async function signInWithGoogle(formData: FormData) {
  const locale = z.enum(siteConfig.locales).catch("ko").parse(formData.get("locale"));
  const sb = await getSupabase();
  if (!sb) redirect(`/${locale}/login?demo=1`);
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=/${locale}/login`, scopes: "openid email" },
  });
  if (error || !data.url) redirect(`/${locale}/login?error=oauth`);
  redirect(data.url);
}

export async function signOut(formData: FormData) {
  const locale = z.enum(siteConfig.locales).catch("ko").parse(formData.get("locale"));
  const sb = await getSupabase();
  await sb?.auth.signOut();
  redirect(`/${locale}`);
}

const onboardingSchema = z.object({
  locale: z.enum(siteConfig.locales),
  nickname: z.string().trim().regex(/^[0-9A-Za-z가-힣_.-]{2,20}$/),
  terms: z.literal("on"),
  age14: z.literal("on"),
  aggregate: z.literal("on").optional(),
  quote: z.literal("on").optional(),
  marketing: z.literal("on").optional(),
  marketingNight: z.literal("on").optional(),
  profile: z.literal("on").optional(),
});

export type FormState = { ok?: boolean; error?: string; message?: string };

export async function completeOnboarding(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };
  const sb = await getSupabase();
  if (!sb) return { error: "demo" };
  const v = parsed.data;
  const { error } = await sb.rpc("complete_onboarding", {
    p_nickname: v.nickname, p_terms: true, p_age_14_plus: true,
    p_aggregate: v.aggregate === "on", p_quote: v.quote === "on", p_marketing: v.marketing === "on", p_marketing_night: v.marketingNight === "on", p_profile: v.profile === "on",
    p_policy_version: siteConfig.policyVersion, p_locale: v.locale,
  });
  if (error) return { error: error.code === "23505" ? "nicknameTaken" : "invalid" };
  redirect(`/${v.locale}/write`);
}

export async function updateConsents(_: FormState, formData: FormData): Promise<FormState> {
  const sb = await getSupabase();
  if (!sb) return { error: "demo" };
  const member = await getCurrentMember();
  if (!member) return { error: "unauthorized" };

  const profile = formData.get("profile") === "on";
  const aggregate = formData.get("aggregate") === "on";
  const quote = formData.get("quote") === "on";
  const marketing = formData.get("marketing") === "on";
  const marketingNight = marketing && formData.get("marketingNight") === "on";

  const events = [
    { member_pid: member.pid, consent_key: "profile_attributes", granted: profile, policy_version: siteConfig.policyVersion, method: "web" as const },
    { member_pid: member.pid, consent_key: "anonymized_aggregate_reporting", granted: aggregate, policy_version: siteConfig.policyVersion, method: "web" as const },
    { member_pid: member.pid, consent_key: "quote_consent", granted: quote, policy_version: siteConfig.policyVersion, method: "web" as const },
    { member_pid: member.pid, consent_key: "marketing", granted: marketing, policy_version: siteConfig.policyVersion, method: "web" as const },
    { member_pid: member.pid, consent_key: "marketing_night", granted: marketingNight, policy_version: siteConfig.policyVersion, method: "web" as const },
  ];

  const { error } = await sb.from("consent_events").insert(events);
  if (error) return { error: "invalid" };
  return { ok: true, message: "saved" };
}

export async function updateMemberLocale(locale: string): Promise<{ ok: boolean; error?: string }> {
  const parsed = z.enum(siteConfig.locales).safeParse(locale);
  if (!parsed.success) return { ok: false, error: "invalid_locale" };
  const sb = await getSupabase();
  if (!sb) return { ok: true }; // demo mode
  const member = await getCurrentMember();
  if (!member) return { ok: true }; // guest
  const { error } = await sb.from("members").update({ locale: parsed.data }).eq("pid", member.pid);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
