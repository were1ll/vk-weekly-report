
-- Выполнить целиком в Supabase → SQL Editor → New query
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text default 'Константин Краснов',
  role text default 'Инструктор ВК',
  rank text default 'Младший Лейтенант',
  badge text default '284-843',
  signature text default 'werel',
  mention text default '<@&1321249390026817639>'
);

create table if not exists public.report_links (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  category text not null check (category in (
    'Принять участие на призыве',
    'Проведение присяги',
    'Отчеты ВА',
    'Отчёты УКМБ',
    'Проведение лекции',
    'Электронные заявки',
    'Принятие общевойскового экзамена',
    'Тренировки',
    'Экскурсии',
    'Мероприятия'
  )),
  url text not null,
  week_start date not null,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.report_links enable row level security;

drop policy if exists "Own profile" on public.profiles;
create policy "Own profile" on public.profiles
for all to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Own links" on public.report_links;
create policy "Own links" on public.report_links
for all to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.report_links to authenticated;
