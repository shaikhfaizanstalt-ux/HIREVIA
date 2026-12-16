-- AI-researched preparation topics. Generated content stays pending until an Admin approves it.
create table if not exists public.ai_preparation_topics (
  id uuid primary key default gen_random_uuid(),
  topic_name text not null,
  topic_slug text not null unique,
  overview text not null,
  key_concepts jsonb not null default '[]'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  status text not null default 'pending_review'
    check (status in ('pending_review', 'published', 'rejected')),
  created_by uuid not null references public.profiles(id) on delete cascade,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_preparation_topics_name_length check (char_length(topic_name) between 2 and 100),
  constraint ai_preparation_topics_overview_length check (char_length(overview) between 20 and 5000),
  constraint ai_preparation_topics_concepts_array check (jsonb_typeof(key_concepts) = 'array'),
  constraint ai_preparation_topics_questions_array check (jsonb_typeof(questions) = 'array'),
  constraint ai_preparation_topics_sources_array check (jsonb_typeof(sources) = 'array')
);

create index if not exists ai_preparation_topics_status_created_idx
  on public.ai_preparation_topics (status, created_at desc);
create index if not exists ai_preparation_topics_creator_created_idx
  on public.ai_preparation_topics (created_by, created_at desc);

alter table public.ai_preparation_topics enable row level security;

grant select, update on public.ai_preparation_topics to authenticated;

create policy "Students and users can read published AI topics"
  on public.ai_preparation_topics
  for select
  to authenticated
  using (
    status = 'published'
    or created_by = (select auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.account_status = 'Active'
    )
  );

create policy "Active platform admins can review AI topics"
  on public.ai_preparation_topics
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.account_status = 'Active'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'admin'
        and p.account_status = 'Active'
    )
  );

comment on table public.ai_preparation_topics is
  'AI-researched interview preparation topics. New content requires active Admin approval before students can access it.';
