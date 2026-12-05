-- ═══════════════════════════════════════════════════════════════════════════
-- 2027 — goal pictures and the vision board
-- Run this once in Supabase → SQL Editor (or `supabase db push`), after 0004.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Private picture storage ─────────────────────────────────────────────────
-- One private bucket. Every file lives under "<user id>/…", and the policies
-- below only let people touch files inside their own folder. Pictures are shown
-- through short-lived signed URLs, never public links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pictures', 'pictures', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "own pictures: select" on storage.objects for select to authenticated
  using (bucket_id = 'pictures' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own pictures: insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'pictures' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own pictures: update" on storage.objects for update to authenticated
  using (bucket_id = 'pictures' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'pictures' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own pictures: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'pictures' and (storage.foldername(name))[1] = auth.uid()::text);

-- ─── A picture for each goal ─────────────────────────────────────────────────
alter table public.goals
  add column if not exists image_path text check (image_path is null or char_length(image_path) <= 300);

-- ─── Vision board: pictures and short slogans ────────────────────────────────
create table public.vision_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('image', 'slogan')),
  image_path text check (image_path is null or char_length(image_path) <= 300),
  text text not null default '' check (char_length(text) <= 80),
  created_at timestamptz not null default now(),
  check ((kind = 'image' and image_path is not null) or (kind = 'slogan' and char_length(trim(text)) > 0))
);
create index vision_items_user_idx on public.vision_items (user_id, created_at);

alter table public.vision_items enable row level security;
create policy "own rows: select" on public.vision_items for select using (user_id = auth.uid());
create policy "own rows: insert" on public.vision_items for insert with check (user_id = auth.uid());
create policy "own rows: update" on public.vision_items for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows: delete" on public.vision_items for delete using (user_id = auth.uid());
