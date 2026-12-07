-- Run this once in your new Supabase project's SQL Editor.
-- The table stores only the question text. No sender profile or identity columns.
create table if not exists public.questions (
  id bigint generated always as identity primary key,
  question text not null check (char_length(question) between 1 and 1000)
);
alter table public.questions enable row level security;
-- Do not add public policies. Only the server uses the private service-role key.
