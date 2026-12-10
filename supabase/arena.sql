-- ★ Đấu trường: sổ linh thú + nhật ký trận (chống gian lận)
-- Chạy 1 lần trong Supabase → SQL Editor.
-- Nguyên tắc: người chơi chỉ được ĐỌC dữ liệu của mình. Mọi lệnh ghi đi qua máy chủ trọng tài
-- (Cloudflare Worker dùng service_role key), nên sửa dữ liệu trên máy không ảnh hưởng trận đấu.

-- Sổ linh thú: ảnh chụp chỉ số đã được trọng tài kiểm tra
create table if not exists public.pet_ledger (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  pet_uid    text        not null,
  name       text,
  el         text        not null check (el in ('KIM','MOC','THUY','HOA','THO')),
  rarity     text        not null check (rarity in ('common','rare','legendary')),
  lv         int         not null check (lv between 1 and 100),
  base_lv    int         not null,             -- cấp lúc ghi sổ lần đầu: giới hạn tăng cấp tính từ mốc này
  base_at    timestamptz not null default now(),
  stats      jsonb       not null,
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  suspect    int         not null default 0,   -- số lần gửi chỉ số bất thường
  primary key (user_id, pet_uid)
);
alter table public.pet_ledger enable row level security;
drop policy if exists pet_ledger_read_own on public.pet_ledger;
create policy pet_ledger_read_own on public.pet_ledger for select using (auth.uid() = user_id);
-- Không có policy insert/update/delete: máy khách không ghi được.

-- Ghi lại những lần gửi bị từ chối (để xem ai đang thử gian lận)
create table if not exists public.pet_flags (
  id       bigserial   primary key,
  user_id  uuid        not null references auth.users(id) on delete cascade,
  pet_uid  text        not null,
  reason   text        not null,
  data     jsonb,
  at       timestamptz not null default now()
);
alter table public.pet_flags enable row level security;
drop policy if exists pet_flags_read_own on public.pet_flags;
create policy pet_flags_read_own on public.pet_flags for select using (auth.uid() = user_id);

-- Nhật ký trận do trọng tài ghi
create table if not exists public.arena_matches (
  id         bigserial   primary key,
  mode       text        not null,
  room       text,
  p1         uuid        references auth.users(id) on delete set null,
  p2         uuid        references auth.users(id) on delete set null,
  winner     uuid,
  seed       bigint,
  summary    jsonb,
  created_at timestamptz not null default now()
);
alter table public.arena_matches enable row level security;
drop policy if exists arena_matches_read_own on public.arena_matches;
create policy arena_matches_read_own on public.arena_matches for select using (auth.uid() = p1 or auth.uid() = p2);
