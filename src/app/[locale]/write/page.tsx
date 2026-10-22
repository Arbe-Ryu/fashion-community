import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { OpinionForm } from "@/components/forms/OpinionForm";
import { getRepo } from "@/features/archive";
import { getCurrentMember } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export default async function WritePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("form");
  const repo = getRepo();
  const member = await getCurrentMember();
  // 실제 모드: 로그인 + 온보딩(필수 동의) 필요. 서버 액션·RLS 에서도 다시 검사
  if (repo.mode === "supabase" && !member?.onboarded) {
    return <section className="section stack"><h1>{t("title")}</h1><p>{t("loginRequired")}</p><p><Link className="btn" href="/login">→</Link></p></section>;
  }
  const [sessions, topics] = await Promise.all([repo.listSessions(), repo.listTopics()]);
  return (
    <section className="stack" style={{ paddingBlock: "var(--space-8)", maxWidth: "calc(var(--container) * 0.66)" }}>
      <h1>{t("title")}</h1>
      <OpinionForm
        locale={locale}
        sessions={sessions.map((s) => ({ id: s.id, archiveNo: s.archiveNo, title: s.title, topicId: s.topic.id, format: s.format }))}
        topics={topics.map((tp) => ({ id: tp.id, name: tp.name, topicType: tp.topicType }))}
      />
    </section>
  );
}
