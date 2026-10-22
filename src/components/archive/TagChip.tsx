import { getTranslations } from "next-intl/server";
import type { OpinionTag } from "@/features/archive/types";

/** 태그는 키로 저장, 라벨만 번역. suggested 는 점선 테두리 */
export async function TagChip({ tag, showScore = false }: { tag: Pick<OpinionTag, "axis" | "key" | "status" | "score">; showScore?: boolean }) {
  const t = await getTranslations("tags");
  const s = await getTranslations("session");
  const label = t.has(`${tag.axis}.${tag.key}`) ? t(`${tag.axis}.${tag.key}`) : tag.key;
  return (
    <span className="tag" data-status={tag.status} title={`${tag.axis}:${tag.key} · ${s(tag.status === "confirmed" ? "confirmed" : "suggested")}`}>
      {label}{showScore && tag.score ? ` ${tag.score}` : ""}
    </span>
  );
}
