-- rls_test.sql — 로컬 PostgreSQL 17 에서 RLS 검증
-- 실행: psql -v ON_ERROR_STOP=1 -d <db> -f tests/00_local_auth_stub.sql -f migrations/0001_init.sql -f tests/rls_test.sql
\set ON_ERROR_STOP 1
create schema if not exists t;
create or replace function t.ok(cond boolean, msg text) returns text language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; return 'ok  ' || msg; end $$;
create or replace function t.throws(q text, msg text) returns text language plpgsql as $$
begin
  begin execute q; exception when others then return 'ok  ' || msg || '  (' || sqlerrm || ')'; end;
  raise exception 'FAIL (no error): %', msg;
end $$;
create or replace function t.as_user(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true); $$;
grant usage on schema t to anon, authenticated;
grant execute on all functions in schema t to anon, authenticated;

-- ── 픽스처 (superuser) ──
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@example.com', '{"provider_id":"g-admin"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'alice@example.com', '{"provider_id":"g-alice"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'bob@example.com',   '{"provider_id":"g-bob"}'),
  ('00000000-0000-0000-0000-0000000000d1', 'newbie@example.com','{"provider_id":"g-new"}');
update public.members set role = 'admin' where user_id = '00000000-0000-0000-0000-0000000000a1';
select t.ok((select count(*) from public.members) = 4, 'trigger: auth.users → members');
select t.ok((select count(*) from private.identities where email is not null) = 4, 'trigger: email → private.identities');

-- 온보딩 (본인 권한)
begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000a1'); select public.complete_onboarding('ops_admin', true, true);
select t.as_user('00000000-0000-0000-0000-0000000000b1'); select public.complete_onboarding('alice', true, true, true, true);
select t.as_user('00000000-0000-0000-0000-0000000000c1'); select public.complete_onboarding('bob', true, true);
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select t.throws($q$select public.complete_onboarding('newbie', true, false)$q$, 'onboarding without age_14_plus rejected');
commit;

-- 관리자: 주제·세션 생성
begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.topics (id, topic_type, name, slug, status) values
  ('10000000-0000-0000-0000-000000000001', 'brand', 'Sample Brand', 'sample-brand', 'approved');
insert into public.sessions (id, topic_id, title, format, held_on, published) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Published session', 'offline', '2026-10-20', true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Draft session', 'video', '2026-10-27', false);
select t.ok((select archive_no from public.sessions where title = 'Published session') ~ '^FC-\d{4}-\d{3}$', 'archive_no FC-YYYY-NNN');
commit;

-- 회원: 의견 작성 (본인 가명으로 강제)
begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000b1');
insert into public.opinions (id, topic_id, session_id, source, body, overall, stance, quote_consent)
values ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
        '20000000-0000-0000-0000-000000000001', 'offline', 'alice public opinion', 4, 'positive', true);
insert into public.opinions (id, topic_id, session_id, source, body, overall, stance)
values ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
        '20000000-0000-0000-0000-000000000002', 'video', 'alice draft-session opinion', 3, 'neutral');
select t.ok((select author_pid from public.opinions where id = '30000000-0000-0000-0000-000000000001') = public.current_pid(), 'author_pid forced to own pid');
select t.throws($q$insert into public.opinions (topic_id, source, body, overall, stance) values ('10000000-0000-0000-0000-000000000001','admin_input','x',3,'neutral')$q$, 'member cannot use source admin_input');
insert into public.opinion_tags (opinion_id, tag_id, origin, status)
  select '30000000-0000-0000-0000-000000000001', id, 'author', 'confirmed' from public.tags where axis = 'aspect' and key = 'fit';
select t.ok((select status from public.opinion_tags limit 1) = 'suggested', 'member tag forced to suggested');
commit;

-- 회원 B: 남의 의견 수정·삭제 불가, 관리 작업 불가
begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000c1');
update public.opinions set body = 'hacked' where id = '30000000-0000-0000-0000-000000000001';
select t.ok((select body from public.opinions where id = '30000000-0000-0000-0000-000000000001') = 'alice public opinion', 'bob cannot update alice opinion');
delete from public.opinions where id = '30000000-0000-0000-0000-000000000001';
select t.ok((select count(*) from public.opinions where id = '30000000-0000-0000-0000-000000000001') = 1, 'bob cannot delete alice opinion');
select t.ok((select count(*) from public.opinions where id = '30000000-0000-0000-0000-000000000002') = 0, 'bob cannot read opinion of unpublished session');
select t.throws($q$insert into public.sessions (topic_id, title, format, held_on) values ('10000000-0000-0000-0000-000000000001','x','offline','2026-11-01')$q$, 'member cannot create session');
select t.throws($q$insert into public.topics (topic_type, name, slug, status) values ('brand','X','x-brand','approved')$q$, 'member cannot create approved topic');
insert into public.topics (topic_type, name, slug, status, created_by) values ('brand', 'Proposed', 'proposed', 'pending', public.current_pid());
select t.ok(true, 'member can propose pending topic');
select t.throws($q$insert into public.tags (axis, key) values ('reason','hack')$q$, 'member cannot add tags');
update public.opinion_tags set status = 'confirmed';
select t.ok((select count(*) from public.opinion_tags where status = 'confirmed') = 0, 'member cannot confirm tags');
select t.throws($q$update public.members set role = 'admin' where user_id = auth.uid()$q$, 'member cannot escalate role');
update public.members set nickname = 'bobby' where pid = public.current_pid();
select t.ok((select nickname from public.my_member()) = 'bobby', 'member can update own nickname');
select t.throws($q$select user_id from public.members$q$, 'members.user_id not readable');
select t.throws($q$select email from private.identities$q$, 'private.identities not readable');
select t.ok((select count(distinct member_pid) = 1 and count(*) = 7 from public.consent_events), 'consent_events: only own rows visible');
select t.throws($q$update public.consent_events set granted = false$q$, 'consent_events update blocked');
select t.throws($q$insert into public.consent_events (member_pid, consent_key, granted, policy_version, method, entered_by) values (public.current_pid(), 'quote_consent', true, 'v1', 'paper_template', public.current_pid())$q$, 'member cannot record paper_template consent');
select t.throws($q$select public.admin_offline_member('fake_offline')$q$, 'member cannot issue offline pid');
commit;

-- 동의 미완료 회원은 의견 작성 불가
begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000d1');
select t.throws($q$insert into public.opinions (topic_id, source, body, overall, stance) values ('10000000-0000-0000-0000-000000000001','web_member','x',3,'neutral')$q$, 'member without required consents cannot post');
commit;

-- 익명(anon): 공개·승인된 것만 읽기, 쓰기 불가
begin;
set local role anon;
select t.as_user(null);
select t.ok((select count(*) from public.opinions) = 1, 'anon sees only published opinion in published session');
select t.ok((select count(*) from public.sessions) = 1, 'anon sees only published sessions');
select t.ok((select count(*) from public.topics) = 1, 'anon sees only approved topics');
select t.ok((select count(*) from public.opinion_tags) = 1, 'anon sees tags of visible opinions only');
select t.throws($q$insert into public.opinions (topic_id, source, body, overall, stance) values ('10000000-0000-0000-0000-000000000001','web_member','x',3,'neutral')$q$, 'anon cannot insert opinion');
select t.throws($q$select * from public.consent_events$q$, 'anon cannot read consent_events');
select t.throws($q$select user_id from public.members$q$, 'anon cannot read members.user_id');
commit;

-- 관리자: 태그 확정, 일괄 입력(오프라인 참가자 가명), 집계
begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000a1');
update public.opinion_tags set status = 'confirmed';
select t.ok((select count(*) from public.opinion_tags where status = 'confirmed' and decided_by is not null) = 1, 'admin confirms tag (decided_by recorded)');
select t.ok(public.admin_offline_member('offline_p1') like 'm_%', 'admin issues pid for offline participant');
select t.ok(public.admin_offline_member('offline_p1') = public.admin_offline_member('offline_p1'), 'offline pid reused by nickname');
select t.throws($q$select public.admin_offline_member('ops_admin')$q$, 'cannot reuse nickname of an account member');
select t.throws($q$insert into public.opinions (topic_id, session_id, source, author_pid, body, overall, stance) select '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'offline', pid, 'no consent yet', 2, 'negative' from public.members where nickname = 'offline_p1'$q$, 'proxy entry blocked without template consents');
select t.throws($q$select public.admin_record_paper_consents((select pid from public.members where nickname = 'offline_p1'), '2026-10-20', true, false)$q$, 'paper template without age_14_plus rejected');
select public.admin_record_paper_consents((select pid from public.members where nickname = 'offline_p1'), '2026-10-20', true, true, p_quote => true);
select t.ok((select count(*) from public.consent_events ce join public.members m on m.pid = ce.member_pid
             where m.nickname = 'offline_p1' and ce.method = 'paper_template' and ce.entered_by = public.current_pid() and ce.signed_on = '2026-10-20') = 7,
            'paper consents recorded per item (method, entered_by, signed_on)');
insert into public.opinions (topic_id, session_id, source, author_pid, body, overall, stance, quote_consent)
  select '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'offline', pid, 'proxy row', 2, 'negative', true
  from public.members where nickname = 'offline_p1';
select t.ok((select entered_by from public.opinions where body = 'proxy row') = public.current_pid(), 'proxy entry records entered_by = operator');
select t.ok((select count(*) from public.report_tag_counts('10000000-0000-0000-0000-000000000001')) = 0, 'report suppresses cells < 30 authors');
commit;

begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000b1');
select t.throws($q$select * from public.report_tag_counts('10000000-0000-0000-0000-000000000001')$q$, 'report is admin only');
commit;

-- 탈퇴: 신원 삭제, 의견은 가명으로 집계에만 남고 공개·인용에서 제외
delete from auth.users where id = '00000000-0000-0000-0000-0000000000b1';
select t.ok((select count(*) from private.identities where email = 'alice@example.com') = 0, 'deletion removes identity (email, google id)');
select t.ok((select count(*) from public.opinions where id = '30000000-0000-0000-0000-000000000001') = 1, 'deletion keeps pseudonymous opinion for aggregates');
select t.ok((select nickname like 'withdrawn_%' and user_id is null and withdrawn_at is not null from public.members m join public.opinions o on o.author_pid = m.pid
             where o.id = '30000000-0000-0000-0000-000000000001'), 'deletion: user link null, nickname withdrawn_xxxx');
begin;
set local role anon;
select t.as_user(null);
select t.ok((select count(*) from public.opinions where id = '30000000-0000-0000-0000-000000000001') = 0, 'anon cannot read withdrawn member opinion');
select t.ok((select count(*) from public.opinion_tags where opinion_id = '30000000-0000-0000-0000-000000000001') = 0, 'anon cannot read withdrawn member tags');
select t.ok(public.session_private_count('20000000-0000-0000-0000-000000000001') = 1, 'session shows private participant count only');
select t.ok((select count(*) from public.opinions where body = 'proxy row') = 1, 'anon reads proxy-entered offline opinion');
commit;
begin;
set local role authenticated;
select t.as_user('00000000-0000-0000-0000-0000000000a1');
select t.ok((select count(*) from public.quote_candidates('20000000-0000-0000-0000-000000000001')) = 1
            and (select nickname from public.quote_candidates('20000000-0000-0000-0000-000000000001')) = 'offline_p1',
            'quotes: quote_consent + active member only, with chosen nickname');
commit;

select 'ALL RLS TESTS PASSED' as result;
