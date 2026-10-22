-- 0001_init.sql — 패션 의견 아카이브 초기 스키마 (Supabase Postgres + RLS)
-- 기준: docs/data-business.md(데이터사업 v1 §2·§3), docs/taxonomy.md v3, docs/data-schema-gaps.md, docs/content.md §2
-- 원칙
--   * 모든 public 테이블 RLS ON. 쓰기는 로그인 사용자(서버 액션) 또는 관리자만.
--   * 신원(이메일·구글 sub)은 private 스키마(API 비노출). 의견은 가명 members.pid 만 참조.
--   * 선택지·태그는 영어 key 로 저장, 라벨은 앱 messages/*.json 에서 번역.
--   * 자동 분류 = suggested → 운영자 confirmed | rejected. 집계·판매는 confirmed + 동의자 + 비샘플만.
--   * 탈퇴(auth.users 삭제): 신원 행 삭제, members.user_id = null + withdrawn_at 기록 + 닉네임 withdrawn_xxxx.
--     의견은 가명으로 집계에만 남고, 공개 조회·인용·화면에서는 RLS 로 제외(세션 상세는 '비공개 참여자 N명'만).
--   * 계정 없는 오프라인 참가자: 운영자가 가명 발급 + 종이 템플릿 동의(method=paper_template) 기록 후 대리 입력(entered_by).

create schema if not exists private;
revoke all on schema private from public;

-- ───────────── 가명 멤버 (의견 작성자 단위) ─────────────
create table public.members (
  pid           text primary key default ('m_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  user_id       uuid unique references auth.users(id) on delete set null, -- null = 계정 없는 오프라인 참가자 또는 탈퇴
  withdrawn_at  timestamptz,                                                 -- not null = 탈퇴(공개 노출 제외)
  nickname      text unique check (nickname ~ '^[0-9A-Za-z가-힣_.-]{2,24}$'), -- 실명·연락처·학번 금지(입력란 안내, 운영자 검토)
  role          text not null default 'member' check (role in ('member', 'admin')),
  locale        text not null default 'ko' check (locale ~ '^[a-z]{2}$'),
  onboarded_at  timestamptz,
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now()
);

-- 신원 정보: 서비스 롤만 접근 (정책 없음)
create table private.identities (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  email       text,
  google_sub  text unique,
  created_at  timestamptz not null default now()
);
alter table private.identities enable row level security;

-- 응답자 속성: profile_attributes 동의 시만 저장
create table private.member_attributes (
  pid          text primary key references public.members(pid) on delete cascade,
  age_band     text check (age_band in ('14_18', '19_24', '25_29', '30_34', '35_39', '40_plus')),
  occupation   text check (occupation in ('fashion_student', 'student', 'creator', 'industry', 'general')),
  major_check  text check (major_check in ('self', 'referred', 'verified')),
  country      text check (country ~ '^[A-Z]{2}$'),
  updated_at   timestamptz not null default now()
);
alter table private.member_attributes enable row level security;

-- ───────────── 동의 이력 (append-only) ─────────────
create table public.consent_events (
  id              bigint generated always as identity primary key,
  member_pid      text not null references public.members(pid) on delete restrict,
  consent_key     text not null check (consent_key in (
                    'terms_of_service', 'age_14_plus',
                    'profile_attributes', 'anonymized_aggregate_reporting', 'quote_consent',
                    'marketing', 'marketing_night')),
  granted         boolean not null,
  policy_version  text not null,
  method          text not null default 'web' check (method in ('web', 'paper_template')),
  entered_by      text references public.members(pid) on delete set null, -- paper_template 을 입력한 운영자
  signed_on       date,                                                   -- 템플릿 기재일
  locale          text,
  check ((method = 'web' and entered_by is null) or (method = 'paper_template' and entered_by is not null)),
  created_at      timestamptz not null default now()
);
create index on public.consent_events (member_pid, consent_key, created_at desc);

create view public.current_consents with (security_invoker = true) as
  select distinct on (member_pid, consent_key) member_pid, consent_key, granted, policy_version, created_at
  from public.consent_events
  order by member_pid, consent_key, created_at desc, id desc;

-- ───────────── 주제 · 세션 · 태그 ─────────────
create table public.topics (
  id          uuid primary key default gen_random_uuid(),
  topic_type  text not null check (topic_type in ('brand', 'content', 'theme')),
  name        text not null,                        -- 원어 이름
  slug        text not null unique check (slug ~ '^[a-z0-9-]{1,64}$'),
  status      text not null default 'pending' check (status in ('pending', 'approved')), -- 직접 입력 → 운영자 검수
  created_by  text references public.members(pid) on delete set null,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);

create sequence public.session_no_seq;
create table public.sessions (
  id          uuid primary key default gen_random_uuid(),
  archive_no  text not null unique default ('FC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.session_no_seq')::text, 3, '0')),
  topic_id    uuid not null references public.topics(id) on delete restrict,
  title       text not null,
  format      text not null check (format in ('offline', 'video')),
  held_on     date not null,
  location    text,
  summary     text,                                 -- 에디터 요약(원문 언어)
  summary_lang text default 'ko',
  published   boolean not null default false,
  is_sample   boolean not null default false,
  created_at  timestamptz not null default now()
);

-- 고정 태그 목록. 키는 삭제·변경하지 않고 deprecated 처리
create table public.tags (
  id             uuid primary key default gen_random_uuid(),
  axis           text not null check (axis in ('category', 'aspect', 'reason', 'sentiment', 'season')),
  key            text not null check (key ~ '^[a-z0-9_]{1,40}$'),
  sort           int not null default 0,
  added_in       text not null default '1.0.0',
  deprecated_in  text,                               -- null = 사용 중
  unique (axis, key)
);
create table public.taxonomy_meta (id boolean primary key default true check (id), version text not null);
insert into public.taxonomy_meta (version) values ('1.0.0');

-- ───────────── 의견 레코드 (content.md §2 11필드 + 데이터사업 v1 §2) ─────────────
create table public.opinions (
  id                uuid primary key default gen_random_uuid(),
  topic_id          uuid not null references public.topics(id) on delete restrict,
  session_id        uuid references public.sessions(id) on delete set null,
  source            text not null check (source in ('offline', 'video', 'web_member', 'admin_input')),
  author_pid        text not null references public.members(pid) on delete restrict,
  entered_by        text references public.members(pid) on delete set null, -- 운영자 대리 입력 시 운영자 pid
  body              text not null check (char_length(body) between 1 and 2000), -- comment(템플릿 300자는 앱 zod에서)
  lang              text not null default 'ko' check (lang ~ '^[a-z]{2}$'),
  overall           smallint not null check (overall between 1 and 5),
  stance            text not null check (stance in ('positive', 'neutral', 'negative')),
  purchase_intent   text check (purchase_intent in ('would_buy', 'considering', 'would_not_buy')),
  changed           boolean not null default false,
  reason_other      text check (char_length(reason_other) <= 30),             -- 집계 제외, 운영자 매핑용
  photo_path        text,
  quote_consent     boolean not null default false,
  quote_consent_at  timestamptz,
  taxonomy_version  text not null default '1.0.0',
  classifier        text,
  status            text not null default 'published' check (status in ('pending', 'published', 'hidden')),
  is_sample         boolean not null default false,
  created_at        timestamptz not null default now(),
  edited_at         timestamptz
);
create index on public.opinions (topic_id);
create index on public.opinions (session_id);
create index on public.opinions (author_pid);

-- 공개 노출 가능한 작성자인가 (탈퇴 아님). 정책에서 사용 → members.withdrawn_at 컬럼 권한 없이 판정
create or replace function public.member_is_active(p_pid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where pid = p_pid and withdrawn_at is null);
$$;

create table public.opinion_tags (
  opinion_id    uuid not null references public.opinions(id) on delete cascade,
  tag_id        uuid not null references public.tags(id) on delete restrict,
  score         smallint check (score between 1 and 5),   -- aspect 일 때만
  origin        text not null default 'auto' check (origin in ('auto', 'author', 'operator')),
  status        text not null default 'suggested' check (status in ('suggested', 'confirmed', 'rejected')),
  confidence    numeric(3,2) check (confidence between 0 and 1),
  decided_by    text references public.members(pid) on delete set null,
  decided_at    timestamptz,
  created_at    timestamptz not null default now(),
  primary key (opinion_id, tag_id)
);
create index on public.opinion_tags (tag_id, status);

-- ───────────── 헬퍼 함수 ─────────────
create or replace function public.current_pid() returns text
language sql stable security definer set search_path = '' as $$
  select pid from public.members where user_id = auth.uid();
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where user_id = auth.uid() and role = 'admin');
$$;

create or replace function public.has_required_consents(p_pid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) = 2 from (
    select distinct on (consent_key) granted from public.consent_events
    where member_pid = p_pid and consent_key in ('terms_of_service', 'age_14_plus')
    order by consent_key, created_at desc, id desc) c
  where c.granted;
$$;

-- 가입: 가명 멤버 + 비공개 신원 행
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.members (user_id) values (new.id);
  insert into private.identities (user_id, email, google_sub)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'provider_id', new.raw_user_meta_data ->> 'sub'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- 탈퇴(user_id → null): 닉네임·속성 제거, 의견은 가명으로 보존
create or replace function private.members_detach() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.user_id is not null and new.user_id is null then
    new.nickname := 'withdrawn_' || substr(md5(new.pid), 1, 6);
    new.role := 'member';
    new.withdrawn_at := now();
    -- member_attributes(연령대 등 가명 속성)는 집계용으로 보존. 신원(private.identities)은 cascade 삭제
  end if;
  return new;
end $$;
create trigger members_detach before update on public.members
  for each row execute function private.members_detach();

-- 온보딩: 닉네임 + 필수 2 + 선택 동의 → 이벤트 기록
create or replace function public.complete_onboarding(
  p_nickname text, p_terms boolean, p_age_14_plus boolean,
  p_aggregate boolean default false, p_quote boolean default false,
  p_marketing boolean default false, p_marketing_night boolean default false,
  p_policy_version text default 'v1', p_locale text default 'ko', p_profile boolean default false
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_pid text := public.current_pid();
begin
  if v_pid is null then raise exception 'not authenticated'; end if;
  if not (coalesce(p_terms, false) and coalesce(p_age_14_plus, false)) then
    raise exception 'required consents missing';
  end if;
  insert into public.consent_events (member_pid, consent_key, granted, policy_version, method, locale)
  select v_pid, k, g, p_policy_version, 'web', p_locale from (values
    ('terms_of_service', true), ('age_14_plus', true),
    ('profile_attributes', coalesce(p_profile, false)),
    ('anonymized_aggregate_reporting', coalesce(p_aggregate, false)),
    ('quote_consent', coalesce(p_quote, false)),
    ('marketing', coalesce(p_marketing, false)),
    ('marketing_night', coalesce(p_marketing, false) and coalesce(p_marketing_night, false))) v(k, g);
  update public.members set nickname = p_nickname, locale = p_locale, onboarded_at = now() where pid = v_pid;
end $$;

-- 관리자: 계정 없는 오프라인/구글 폼 참가자에게 가명 발급
create or replace function public.admin_offline_member(p_nickname text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_pid text; v_user uuid; v_withdrawn timestamptz;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  select pid, user_id, withdrawn_at into v_pid, v_user, v_withdrawn from public.members where nickname = p_nickname;
  if v_pid is not null then
    if v_user is not null or v_withdrawn is not null then raise exception 'nickname belongs to an account member'; end if;
    return v_pid; -- 같은 닉네임의 오프라인 참가자 재사용
  end if;
  insert into public.members (user_id, nickname) values (null, p_nickname) returning pid into v_pid;
  return v_pid;
end $$;

-- 관리자: 종이/PDF 템플릿 동의 기록 (필수 2개 체크 없으면 거부). 항목별 이벤트, method = paper_template
create or replace function public.admin_record_paper_consents(
  p_pid text, p_signed_on date, p_terms boolean, p_age_14_plus boolean,
  p_profile boolean default false, p_aggregate boolean default false, p_quote boolean default false,
  p_marketing boolean default false, p_marketing_night boolean default false, p_policy_version text default 'v1'
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_op text := public.current_pid();
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if not exists (select 1 from public.members where pid = p_pid and user_id is null and withdrawn_at is null) then
    raise exception 'paper consents only for offline participants';
  end if;
  if not (coalesce(p_terms, false) and coalesce(p_age_14_plus, false)) then
    raise exception 'required consents missing on template';
  end if;
  insert into public.consent_events (member_pid, consent_key, granted, policy_version, method, entered_by, signed_on)
  select p_pid, k, g, p_policy_version, 'paper_template', v_op, p_signed_on from (values
    ('terms_of_service', true), ('age_14_plus', true),
    ('profile_attributes', coalesce(p_profile, false)),
    ('anonymized_aggregate_reporting', coalesce(p_aggregate, false)),
    ('quote_consent', coalesce(p_quote, false)),
    ('marketing', coalesce(p_marketing, false)),
    ('marketing_night', coalesce(p_marketing, false) and coalesce(p_marketing_night, false))) v(k, g);
end $$;

-- 세션 상세용: 탈퇴 참여자 수만 공개 (원문·가명 비공개)
create or replace function public.session_private_count(p_session uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(distinct o.author_pid)::int
  from public.opinions o join public.members m on m.pid = o.author_pid
  join public.sessions s on s.id = o.session_id
  where o.session_id = p_session and m.withdrawn_at is not null and o.status = 'published'
    and (s.published or public.is_admin());
$$;

-- 인용 후보 (관리자: 캐러셀·리포트용). quote_consent + 탈퇴 아님 + 비샘플 여부 표시. 닉네임은 본인이 정한 값
create or replace function public.quote_candidates(p_session uuid)
returns table (opinion_id uuid, nickname text, body text, lang text, is_sample boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query
  select o.id, m.nickname, o.body, o.lang, o.is_sample
  from public.opinions o join public.members m on m.pid = o.author_pid
  where o.session_id = p_session and o.quote_consent and m.withdrawn_at is null and o.status = 'published';
end $$;

create or replace function public.my_member()
returns table (pid text, nickname text, role text, locale text, onboarded_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select pid, nickname, role, locale, onboarded_at from public.members where user_id = auth.uid();
$$;

-- API 역할(anon/authenticated)이 아닌 직접 접속(시드·SQL 편집기·service_role)은 신뢰
create or replace function private.is_trusted() returns boolean
language sql stable as $$
  select coalesce(current_setting('role', true), 'none') not in ('anon', 'authenticated');
$$;

-- 의견 가드: 작성자 = 본인 가명, 권한 필드 보호
create or replace function private.opinions_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_admin boolean := public.is_admin() or private.is_trusted();
begin
  if tg_op = 'INSERT' then
    if not v_admin then
      new.author_pid := public.current_pid();
      if new.source = 'admin_input' then raise exception 'admin_input is admin only'; end if;
      new.status := 'published'; new.is_sample := false; new.entered_by := null;
    elsif new.author_pid is distinct from public.current_pid() and public.current_pid() is not null then
      new.entered_by := public.current_pid(); -- 운영자 대리 입력
    end if;
    if new.quote_consent then new.quote_consent_at := now(); end if;
  else
    if not v_admin and (new.author_pid is distinct from old.author_pid or new.source is distinct from old.source
        or new.status is distinct from old.status or new.is_sample is distinct from old.is_sample
        or new.entered_by is distinct from old.entered_by) then
      raise exception 'field not editable';
    end if;
    if new.quote_consent and not old.quote_consent then new.quote_consent_at := now(); end if;
    if not new.quote_consent then new.quote_consent_at := null; end if;
    new.edited_at := now();
  end if;
  return new;
end $$;
create trigger opinions_guard before insert or update on public.opinions
  for each row execute function private.opinions_guard();

-- 태그 가드: 회원은 suggested 만. 운영자가 직접 단 태그·결정은 decided_by/at 기록
create or replace function private.opinion_tags_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_admin() or private.is_trusted() then
    if tg_op = 'INSERT' and new.origin = 'operator' then new.status := 'confirmed'; end if;
    if new.status <> 'suggested' and (tg_op = 'INSERT' or new.status is distinct from old.status) then
      new.decided_by := public.current_pid(); new.decided_at := now();
    end if;
  else
    new.status := 'suggested'; new.decided_by := null; new.decided_at := null;
    if new.origin = 'operator' then new.origin := 'author'; end if;
  end if;
  return new;
end $$;
create trigger opinion_tags_guard before insert or update on public.opinion_tags
  for each row execute function private.opinion_tags_guard();

create or replace function private.append_only() returns trigger
language plpgsql as $$
begin raise exception '% is append-only', tg_table_name; end $$;
create trigger consent_append_only before update or delete on public.consent_events
  for each row execute function private.append_only();

-- 외부 리포트 집계 (관리자 전용): confirmed 태그, 집계 동의자, 비샘플, 성인 연령대 확인자만, 최소 표본
create or replace function public.report_tag_counts(p_topic uuid, p_min_authors int default 30)
returns table (axis text, key text, authors bigint, opinions bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query
  select t.axis, t.key, count(distinct o.author_pid), count(distinct o.id)
  from public.opinions o
  join public.opinion_tags ot on ot.opinion_id = o.id and ot.status = 'confirmed'
  join public.tags t on t.id = ot.tag_id
  join public.current_consents cc on cc.member_pid = o.author_pid
       and cc.consent_key = 'anonymized_aggregate_reporting' and cc.granted
  join private.member_attributes ma on ma.pid = o.author_pid and ma.age_band <> '14_18' -- 미성년·연령 미상 제외
  where o.topic_id = p_topic and o.status = 'published' and not o.is_sample
  group by t.axis, t.key
  having count(distinct o.author_pid) >= greatest(p_min_authors, 30);
end $$;

-- ───────────── 권한 · RLS ─────────────
alter table public.members        enable row level security;
alter table public.consent_events enable row level security;
alter table public.topics         enable row level security;
alter table public.sessions       enable row level security;
alter table public.tags           enable row level security;
alter table public.taxonomy_meta  enable row level security;
alter table public.opinions       enable row level security;
alter table public.opinion_tags   enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all tables in schema private from anon, authenticated;
revoke usage on schema private from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

-- members: user_id 비노출(컬럼 grant). 닉네임·로케일만 본인 수정
grant select (pid, nickname, created_at) on public.members to anon, authenticated;
grant update (nickname, locale) on public.members to authenticated;
create policy members_read on public.members for select using (true);
create policy members_update_own on public.members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy members_admin on public.members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert on public.consent_events to authenticated;
grant select on public.current_consents to authenticated;
create policy consent_read on public.consent_events for select to authenticated
  using (member_pid = public.current_pid() or public.is_admin());
create policy consent_insert on public.consent_events for insert to authenticated
  with check (member_pid = public.current_pid() and method = 'web' and entered_by is null);
-- paper_template 은 admin_record_paper_consents() 로만 기록

grant select on public.topics to anon, authenticated;
grant insert, update, delete on public.topics to authenticated;
create policy topics_read on public.topics for select
  using (status = 'approved' or created_by = public.current_pid() or public.is_admin());
create policy topics_propose on public.topics for insert to authenticated
  with check (status = 'pending' and created_by = public.current_pid()
              and public.has_required_consents(public.current_pid()));
create policy topics_admin on public.topics for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.sessions to anon, authenticated;
grant insert, update, delete on public.sessions to authenticated;
grant usage on sequence public.session_no_seq to authenticated;
create policy sessions_read on public.sessions for select using (published or public.is_admin());
create policy sessions_admin on public.sessions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.tags, public.taxonomy_meta to anon, authenticated;
grant insert, update on public.tags, public.taxonomy_meta to authenticated; -- delete 없음(deprecate)
create policy tags_read on public.tags for select using (true);
create policy tags_admin_ins on public.tags for insert to authenticated with check (public.is_admin());
create policy tags_admin_upd on public.tags for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy taxmeta_read on public.taxonomy_meta for select using (true);
create policy taxmeta_admin on public.taxonomy_meta for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.opinions to anon, authenticated;
grant insert (id, topic_id, session_id, source, body, lang, overall, stance, purchase_intent, changed,
              reason_other, photo_path, quote_consent, taxonomy_version, classifier)
  on public.opinions to authenticated;
grant update (topic_id, session_id, body, lang, overall, stance, purchase_intent, changed,
              reason_other, photo_path, quote_consent, status, author_pid, source, is_sample)
  on public.opinions to authenticated;
grant insert (author_pid, status, is_sample) on public.opinions to authenticated; -- 관리자 일괄 입력용(트리거가 회원 값 덮어씀)
grant delete on public.opinions to authenticated;
create policy opinions_read on public.opinions for select using (
  (status = 'published' and public.member_is_active(author_pid) and (session_id is null
     or exists (select 1 from public.sessions s where s.id = session_id and s.published)))
  or author_pid = public.current_pid() or public.is_admin());
-- 작성자(본인 또는 대리 입력 대상)의 필수 동의가 있어야 저장 가능
create policy opinions_insert on public.opinions for insert to authenticated with check (
  public.has_required_consents(author_pid)
  and (author_pid = public.current_pid() or public.is_admin()));
create policy opinions_update on public.opinions for update to authenticated
  using (author_pid = public.current_pid() or public.is_admin())
  with check (author_pid = public.current_pid() or public.is_admin());
create policy opinions_delete on public.opinions for delete to authenticated
  using (author_pid = public.current_pid() or public.is_admin());

grant select on public.opinion_tags to anon, authenticated;
grant insert, update, delete on public.opinion_tags to authenticated;
create policy opinion_tags_read on public.opinion_tags for select
  using (exists (select 1 from public.opinions o where o.id = opinion_id));
create policy opinion_tags_insert on public.opinion_tags for insert to authenticated with check (
  public.is_admin()
  or exists (select 1 from public.opinions o where o.id = opinion_id and o.author_pid = public.current_pid()));
create policy opinion_tags_update on public.opinion_tags for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy opinion_tags_delete on public.opinion_tags for delete to authenticated using (public.is_admin());

grant execute on function public.current_pid(), public.is_admin(), public.has_required_consents(text) to anon, authenticated;
grant execute on function public.complete_onboarding(text, boolean, boolean, boolean, boolean, boolean, boolean, text, text, boolean) to authenticated;
grant execute on function public.my_member(), public.admin_offline_member(text),
  public.admin_record_paper_consents(text, date, boolean, boolean, boolean, boolean, boolean, boolean, boolean, text),
  public.quote_candidates(uuid) to authenticated;
grant execute on function public.member_is_active(text), public.session_private_count(uuid) to anon, authenticated;
grant execute on function public.report_tag_counts(uuid, int) to authenticated;

-- ───────────── 고정 태그 시드 (taxonomy v1.0.0, 라벨은 messages/*.json) ─────────────
insert into public.tags (axis, key, sort) values
  ('category','outer',1),('category','top',2),('category','bottom',3),('category','dress',4),('category','shoes',5),
  ('category','bag',6),('category','accessory',7),('category','beauty',8),('category','overall_style',9),
  ('aspect','design',1),('aspect','fit',2),('aspect','material',3),('aspect','price',4),
  ('aspect','brand_image',5),('aspect','store_experience',6),('aspect','sustainability',7),
  ('reason','silhouette',1),('reason','color',2),('reason','detail',3),('reason','comfort',4),
  ('reason','value_for_price',5),('reason','rarity',6),('reason','brand_story',7),('reason','everyday_use',8),
  ('reason','trend_fit',9),('reason','easy_styling',10),('reason','sustainability_reason',11),('reason','store_service',12),
  ('sentiment','positive',1),('sentiment','neutral',2),('sentiment','negative',3),('sentiment','mixed',4),
  ('season','ss',1),('season','fw',2),('season','spring',3),('season','summer',4),('season','fall',5),
  ('season','winter',6),('season','all_season',7);
