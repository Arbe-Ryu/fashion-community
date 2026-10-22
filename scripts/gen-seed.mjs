// supabase/seed/sample_data.json → supabase/seed.sql (예시 데이터, is_sample = true)
// 실행: node scripts/gen-seed.mjs
import { readFileSync, writeFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("../supabase/seed/sample_data.json", import.meta.url), "utf8"));
const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const slug = (s) => "sample-" + s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const out = [
  "-- seed.sql — 예시 데이터 (자동 생성: node scripts/gen-seed.mjs). 실제 응답 아님, is_sample = true → 집계·판매 제외",
  "-- 마이그레이션 후 실행. supabase db reset 시 자동 실행됩니다.",
  "begin;",
];
const topics = new Map();
data.sessions.forEach((s, i) => {
  const key = s.topic_name;
  if (!topics.has(key)) {
    const id = `00000000-0000-4000-a000-${String(topics.size + 1).padStart(12, "0")}`;
    topics.set(key, id);
    const sl = slug(s.session_id + "-" + s.topic_type);
    out.push(`insert into public.topics (id, topic_type, name, slug, status, is_sample) values (${q(id)}, ${q(s.topic_type)}, ${q(s.topic_name)}, ${q(sl)}, 'approved', true);`);
  }
  s._uuid = `00000000-0000-4000-b000-${String(i + 1).padStart(12, "0")}`;
  out.push(`insert into public.sessions (id, archive_no, topic_id, title, format, held_on, published, is_sample, summary, summary_lang) values (${q(s._uuid)}, ${q("FC-SAMPLE-" + String(i + 1).padStart(3, "0"))}, ${q(topics.get(key))}, ${q(s.title_ko)}, ${q(s.source === "video" ? "video" : "offline")}, ${q(s.date)}, true, true, ${q("[예시] " + s.title_en)}, 'en');`);
});
const sessById = Object.fromEntries(data.sessions.map((s) => [s.session_id, s]));
const members = new Map();
data.opinions.forEach((o, i) => {
  if (!members.has(o.member_nickname)) {
    const pid = `m_sample${String(members.size + 1).padStart(4, "0")}`;
    members.set(o.member_nickname, pid);
    out.push(`insert into public.members (pid, user_id, nickname, is_sample) values (${q(pid)}, null, ${q(o.member_nickname)}, true);`);
  }
  const s = sessById[o.session_id];
  const id = `00000000-0000-4000-c000-${String(i + 1).padStart(12, "0")}`;
  out.push(`insert into public.opinions (id, topic_id, session_id, source, author_pid, body, lang, overall, stance, purchase_intent, changed, quote_consent, taxonomy_version, classifier, is_sample) values (${q(id)}, ${q(topics.get(s.topic_name))}, ${q(s._uuid)}, ${q(o.source)}, ${q(members.get(o.member_nickname))}, ${q(o.comment)}, ${q(o.lang)}, ${o.overall}, ${q(o.stance)}, ${q(o.purchase_intent)}, ${o.changed}, ${o.quote_consent}, ${q(o.taxonomy_version)}, 'sample', true);`);
  const status = o.tag_status === "confirmed" ? "confirmed" : "suggested";
  const tags = [
    ...Object.entries(o.aspects).map(([k, v]) => ["aspect", k, v]),
    ...o.reasons.map((k) => ["reason", k, null]),
    ...s.category.map((k) => ["category", k, null]),
    ...(s.season ? [["season", s.season, null]] : []),
    ["sentiment", o.stance, null],
  ];
  for (const [axis, key, score] of tags) {
    out.push(`insert into public.opinion_tags (opinion_id, tag_id, score, origin, status) select ${q(id)}, id, ${score ?? "null"}, 'operator', ${q(status)} from public.tags where axis = ${q(axis)} and key = ${q(key)};`);
  }
});
out.push("commit;", "");
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out.join("\n"));
console.log(`seed.sql: ${data.sessions.length} sessions, ${data.opinions.length} opinions, ${members.size} sample members`);
