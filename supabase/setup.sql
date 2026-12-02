-- 하루 수첩 Supabase 설정
-- Supabase 대시보드 → SQL Editor → New query 에 이 파일 내용을 통째로 붙여넣고 Run 을 누르세요.
-- 여러 번 실행해도 괜찮게 만들어 두었어요.

-- 1) 기록을 담는 표 ---------------------------------------------------------
-- 할 일·일정(item), 날짜별 기록(day: 습관·일기·휴일), 설정(settings)을 한 줄씩 저장해요.
create table if not exists public.docs (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text        not null check (kind in ('item', 'day', 'settings')),
  key        text        not null,
  data       jsonb,
  deleted    boolean     not null default false,
  cts        bigint      not null default 0,          -- 기기에서 바꾼 시각(밀리초)
  updated_at timestamptz not null default now(),      -- 서버에 들어온 시각
  primary key (user_id, kind, key)
);

create index if not exists docs_user_updated on public.docs (user_id, updated_at);

-- 더 예전에 바꾼 내용이 늦게 도착해도 최신 내용을 덮어쓰지 않게 막아요.
create or replace function public.docs_guard() returns trigger
language plpgsql as $$
begin
  if new.cts < old.cts then
    return null;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists docs_guard on public.docs;
create trigger docs_guard before update on public.docs
  for each row execute function public.docs_guard();

-- 2) 내 기록은 나만 보고 쓰게 -------------------------------------------------
alter table public.docs enable row level security;

drop policy if exists "docs: own rows" on public.docs;
create policy "docs: own rows" on public.docs
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 새 표를 자동으로 API에 열지 않는 설정이어도 앱이 이 표만은 쓸 수 있게 직접 허용해요.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;

-- 다른 기기에서 바꾼 내용이 바로 오도록 실시간 알림에 표를 넣어요.
do $$
begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null;
          when undefined_object then null;
end $$;

-- 3) 사진 저장소 -------------------------------------------------------------
-- 비공개 버킷이고, 각자 자기 폴더(사용자 id)에만 올리고 볼 수 있어요.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "photos: read own"   on storage.objects;
drop policy if exists "photos: add own"    on storage.objects;
drop policy if exists "photos: change own" on storage.objects;
drop policy if exists "photos: remove own" on storage.objects;

create policy "photos: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos: add own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos: change own" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "photos: remove own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
