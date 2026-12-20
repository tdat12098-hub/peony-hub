-- PEONY STUDY HUB – lược đồ database. Dán toàn bộ file này vào Supabase > SQL Editor > Run.

create extension if not exists pgcrypto;

-- ============ HỒ SƠ ============
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  name text not null,
  role text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz default now()
);

create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- Người đầu tiên tạo tài khoản sẽ là admin. Các tài khoản sau mặc định là thành viên.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, username, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)),
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
    case when not exists (select 1 from profiles) then 'admin' else 'member' end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- ============ DỮ LIỆU CHUNG ============
create table documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  exam text, subject text, chapter text,
  doc_type text, level text,
  tags text[] default '{}',
  source text, description text,
  version int default 1,
  history jsonb default '[]',
  file_path text, file_name text, file_size bigint, file_mime text,
  pinned boolean default false,
  owner uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table comments (
  id uuid primary key default gen_random_uuid(),
  doc_id uuid references documents(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table chapters (
  id uuid primary key default gen_random_uuid(),
  subject text not null, name text not null,
  unique(subject, name)
);

create table study_items (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  kind text not null check (kind in ('formula','term')),
  title text not null, body text,
  user_id uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  subject text, chapter text, level text,
  body text not null,
  options jsonb not null,
  answer int not null,
  solution text, source text,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table threads (
  id uuid primary key default gen_random_uuid(),
  subject text, title text not null, body text,
  user_id uuid references profiles(id) on delete cascade,
  created_at timestamptz default now()
);
create table replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid references threads(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);
create table thread_likes (
  thread_id uuid references threads(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  primary key (thread_id, user_id)
);

create table activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  text text not null,
  created_at timestamptz default now()
);

create table settings (key text primary key, value jsonb);
insert into settings values ('leaderboard', 'false');

-- ============ DỮ LIỆU CÁ NHÂN (chỉ chủ sở hữu thấy) ============
create table bookmarks (
  user_id uuid references profiles(id) on delete cascade,
  doc_id uuid references documents(id) on delete cascade,
  primary key (user_id, doc_id)
);
create table doc_reads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  doc_id uuid references documents(id) on delete cascade,
  created_at timestamptz default now()
);
create table attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  question_id uuid references questions(id) on delete cascade,
  subject text, chosen int, correct boolean,
  created_at timestamptz default now()
);
create table wrong_notes (
  user_id uuid references profiles(id) on delete cascade,
  question_id uuid references questions(id) on delete cascade,
  chosen int, reason text default '',
  redo_count int default 0,
  history jsonb default '[]',
  primary key (user_id, question_id)
);
create table cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  subject text, front text not null, back text not null,
  ef real default 2.5, reps int default 0, interval_days int default 0,
  due timestamptz default now(),
  created_at timestamptz default now()
);
create table study_minutes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  subject text, minutes int not null,
  created_at timestamptz default now()
);
create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  title text not null, subject text, due date,
  done boolean default false,
  created_at timestamptz default now()
);
create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

-- ============ PHÂN QUYỀN (Row Level Security) ============
do $$ declare t text; begin
  foreach t in array array['bookmarks','doc_reads','attempts','wrong_notes','cards','study_minutes','tasks','notes'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own" on %I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

alter table profiles enable row level security;
create policy "profiles read" on profiles for select to authenticated using (true);
create policy "profiles update own" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));
create policy "profiles admin" on profiles for all to authenticated using (is_admin()) with check (is_admin());

alter table documents enable row level security;
create policy "docs read" on documents for select to authenticated using (true);
create policy "docs insert" on documents for insert to authenticated with check (owner = auth.uid());
create policy "docs update" on documents for update to authenticated using (owner = auth.uid() or is_admin());
create policy "docs delete" on documents for delete to authenticated using (owner = auth.uid() or is_admin());

alter table comments enable row level security;
create policy "c read" on comments for select to authenticated using (true);
create policy "c insert" on comments for insert to authenticated with check (user_id = auth.uid());
create policy "c delete" on comments for delete to authenticated using (user_id = auth.uid() or is_admin());

alter table chapters enable row level security;
create policy "ch read" on chapters for select to authenticated using (true);
create policy "ch insert" on chapters for insert to authenticated with check (true);
create policy "ch delete" on chapters for delete to authenticated using (is_admin());

alter table study_items enable row level security;
create policy "si read" on study_items for select to authenticated using (true);
create policy "si insert" on study_items for insert to authenticated with check (user_id = auth.uid());
create policy "si delete" on study_items for delete to authenticated using (user_id = auth.uid() or is_admin());

alter table questions enable row level security;
create policy "q read" on questions for select to authenticated using (true);
create policy "q insert" on questions for insert to authenticated with check (created_by = auth.uid());
create policy "q delete" on questions for delete to authenticated using (created_by = auth.uid() or is_admin());

alter table threads enable row level security;
create policy "t read" on threads for select to authenticated using (true);
create policy "t insert" on threads for insert to authenticated with check (user_id = auth.uid());
create policy "t delete" on threads for delete to authenticated using (user_id = auth.uid() or is_admin());

alter table replies enable row level security;
create policy "r read" on replies for select to authenticated using (true);
create policy "r insert" on replies for insert to authenticated with check (user_id = auth.uid());
create policy "r delete" on replies for delete to authenticated using (user_id = auth.uid() or is_admin());

alter table thread_likes enable row level security;
create policy "l read" on thread_likes for select to authenticated using (true);
create policy "l insert" on thread_likes for insert to authenticated with check (user_id = auth.uid());
create policy "l delete" on thread_likes for delete to authenticated using (user_id = auth.uid());

alter table activity enable row level security;
create policy "a read" on activity for select to authenticated using (true);
create policy "a insert" on activity for insert to authenticated with check (user_id = auth.uid());

alter table settings enable row level security;
create policy "s read" on settings for select to authenticated using (true);
create policy "s admin" on settings for all to authenticated using (is_admin()) with check (is_admin());

-- ============ BẢNG XẾP HẠNG (chỉ trả dữ liệu khi admin đã bật) ============
create or replace function leaderboard()
returns table(user_id uuid, name text, correct bigint, cards_learned bigint, minutes bigint)
language sql security definer stable set search_path = public as $$
  select p.id, p.name,
    (select count(*) from attempts a where a.user_id = p.id and a.correct),
    (select count(*) from cards c where c.user_id = p.id and c.reps > 0),
    coalesce((select sum(m.minutes) from study_minutes m where m.user_id = p.id), 0)::bigint
  from profiles p
  where coalesce((select value::text = 'true' from settings where key = 'leaderboard'), false)
$$;

-- ============ KHO TỆP ============
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 52428800)
on conflict (id) do nothing;

create policy "docs files read" on storage.objects for select to authenticated using (bucket_id = 'documents');
create policy "docs files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "docs files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
