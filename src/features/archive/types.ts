import type { PurchaseIntent, Source, Stance, TagAxis, TagStatus, TopicType } from "@/features/taxonomy/keys";

export interface Topic { id: string; topicType: TopicType; name: string; slug: string; status?: "pending" | "approved"; isSample: boolean }
export interface OpinionTag { tagId?: string; axis: TagAxis; key: string; score: number | null; status: TagStatus; origin: string; confidence?: number | null }
export interface Opinion {
  id: string;
  sessionId: string | null;
  topicId: string;
  source: Source;
  authorPid: string;
  nickname: string | null; // 공개 닉네임 (탈퇴 회원 의견은 RLS 로 아예 조회되지 않음)
  enteredBy: string | null; // 운영자 대리 입력 시 운영자 pid
  body: string;
  lang: string;
  overall: number;
  stance: Stance;
  purchaseIntent: PurchaseIntent | null;
  changed: boolean;
  quoteConsent: boolean;
  isSample: boolean;
  createdAt: string;
  tags: OpinionTag[];
}
export interface Session {
  id: string;
  archiveNo: string;
  title: string;
  topic: Topic;
  format: "offline" | "video";
  heldOn: string;
  summary: string | null;
  summaryLang: string | null;
  isSample: boolean;
  opinions: Opinion[];
  privateCount: number; // 탈퇴 참여자 수 (원문·가명 비공개)
}
export interface ArchiveFilters {
  topicType?: string;
  topic?: string; // slug
  aspect?: string;
  reason?: string;
  season?: string;
  source?: string;
  q?: string;
  sort?: "archiveNo" | "date" | "participants" | "title";
  order?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}
export interface TagDef { id?: string; axis: TagAxis; key: string; deprecated: boolean }

/** 데이터 접근 인터페이스. UI 는 이 인터페이스만 사용 → Supabase/데모 교체 가능 */
export interface ArchiveRepo {
  mode: "supabase" | "demo";
  listSessions(filters?: ArchiveFilters): Promise<Session[]>;
  getSession(archiveNo: string): Promise<Session | null>;
  listTopics(): Promise<Topic[]>;
  listPendingTopics?(): Promise<Topic[]>;
  listTags(): Promise<TagDef[]>;
}
