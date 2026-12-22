begin;
create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30 and btrim(name) <> ''),
  message text not null check (char_length(message) between 1 and 200 and btrim(message) <> ''),
  spoiler boolean not null default false,
  gift text not null check (gift in ('assets/gift1.png','assets/gift2.png','assets/gift3.png')),
  x real not null check (x between 0 and 100),
  y real not null check (y between 0 and 100),
  created_at timestamptz not null default now()
);
alter table public.gifts enable row level security;
revoke all on public.gifts from public, anon, authenticated;
grant select, insert (name, message, spoiler, gift, x, y) on public.gifts to anon;
create policy "Read public gifts" on public.gifts for select to anon using (true);
create policy "Add gifts" on public.gifts for insert to anon with check (true);
commit;
