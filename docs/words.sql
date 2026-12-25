-- The words people type for "what does it like to talk about", without who typed them, so popular ones can get their own icon.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
--
-- The app can only add to it. Nobody can read it with the app's key: look at it in the dashboard, or run the query at the bottom.
create table if not exists public.typed_words (
  id bigint generated always as identity primary key,
  word text not null check (char_length(word) between 1 and 20),
  day date not null default current_date -- the day, not the time, so it can't be matched to anyone
);
alter table public.typed_words enable row level security;
drop policy if exists "anyone can add a word" on public.typed_words;
create policy "anyone can add a word" on public.typed_words for insert to anon with check (true);
revoke all on public.typed_words from anon, authenticated;
grant insert (word) on public.typed_words to anon;

-- The most typed ones:
-- select word, count(*) from public.typed_words group by word order by count desc limit 50;
