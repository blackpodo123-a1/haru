-- 하루 수첩 일정 공유 링크 설정
-- SQL Editor에 이 파일 전체를 붙여넣고 Run 하세요. 여러 번 실행해도 괜찮아요.
--
-- 링크에는 짧은 번호만 들어가요. 받는 사람이 링크를 열면, 그 번호로 정해 둔 기간의 "일정"만 읽어 가요.
-- 할 일, 습관, 일기, 사진은 읽을 수 없어요. 일정이 바뀌면 같은 링크에서도 바뀐 내용이 보여요.

-- 1) 공유한 기간 목록 ---------------------------------------------------------
create table if not exists public.shares (
  id         text        primary key check (id ~ '^[A-Za-z0-9]{10,24}$'),
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  a          date        not null,
  b          date        not null,
  busy       boolean     not null default false,   -- true면 제목 없이 시간만
  name       text        check (name is null or char_length(name) <= 20),
  holidays   jsonb       not null default '[]',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  check (b >= a and b - a <= 62)
);
create index if not exists shares_user on public.shares (user_id);

-- 내 공유 목록은 나만 만들고 지울 수 있어요. 다른 사람은 이 표를 직접 못 봐요.
alter table public.shares enable row level security;
drop policy if exists "shares: own rows" on public.shares;
create policy "shares: own rows" on public.shares
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.shares to authenticated;

-- 2) 링크를 연 사람에게 돌려줄 내용 ---------------------------------------------
-- 번호가 맞고 기한이 남았을 때만, 그 기간의 일정(날짜·시간·제목·영역 색)만 돌려줘요.
create or replace function public.get_share(p_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  s public.shares;
  cats jsonb;
  evs jsonb;
begin
  select * into s from public.shares where id = p_id and expires_at > now();
  if not found then
    return null;
  end if;

  select coalesce(jsonb_object_agg(c->>'id', c->>'color'), '{}'::jsonb) into cats
  from public.docs d, jsonb_array_elements(coalesce(d.data->'cats', '[]'::jsonb)) c
  where d.user_id = s.user_id and d.kind = 'settings' and not d.deleted;

  select coalesce(jsonb_agg(jsonb_build_array(
           d.data->>'date',
           coalesce(d.data->>'time', ''),
           coalesce(d.data->>'endTime', ''),
           case when s.busy then '' else coalesce(d.data->>'title', '') end,
           case when s.busy then '' else coalesce(cats->>(d.data->>'cat'), '') end
         ) order by d.data->>'date', coalesce(d.data->>'time', '')), '[]'::jsonb) into evs
  from public.docs d
  where d.user_id = s.user_id
    and d.kind = 'item'
    and not d.deleted
    and d.data->>'kind' = 'event'
    and d.data->>'date' between s.a::text and s.b::text;

  return jsonb_build_object(
    'v', 2, 'a', s.a, 'b', s.b, 'busy', s.busy, 'n', s.name, 'h', s.holidays,
    'at', (now() at time zone 'Asia/Seoul')::date, 'e', evs
  );
end $$;

revoke all on function public.get_share(text) from public;
grant execute on function public.get_share(text) to anon, authenticated;
