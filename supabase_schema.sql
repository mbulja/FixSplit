-- SplitFix Database Schema
-- Run this in your Supabase SQL Editor

-- Reports table
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  description text not null,
  image_url text,
  latitude float not null,
  longitude float not null,
  category text not null default 'other' check (category in ('road','lighting','waste','vandalism','water','parks','traffic','other')),
  severity text not null default 'medium' check (severity in ('low','medium','high','critical')),
  severity_score int not null default 5 check (severity_score between 1 and 10),
  ai_summary text,
  trust_score float not null default 0.5 check (trust_score between 0 and 1),
  status text not null default 'pending' check (status in ('pending','approved','rejected','resolved')),
  is_visible boolean not null default false,
  duplicate_of uuid references reports(id) on delete set null,
  vote_count int not null default 0
);

-- Votes table (kept for future auth)
create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references reports(id) on delete cascade not null,
  created_at timestamptz default now()
);

-- Indexes
create index if not exists reports_status_idx on reports(status);
create index if not exists reports_is_visible_idx on reports(is_visible);
create index if not exists reports_category_idx on reports(category);
create index if not exists reports_created_at_idx on reports(created_at desc);

-- Row Level Security (allow all for hackathon - tighten for production)
alter table reports enable row level security;
alter table votes enable row level security;

-- Allow all operations for now
create policy "Allow all on reports" on reports for all using (true) with check (true);
create policy "Allow all on votes" on votes for all using (true) with check (true);

-- Storage bucket for report images
-- Run this separately in Supabase Storage dashboard or via API:
-- Create a public bucket named "report-images"
insert into storage.buckets (id, name, public) values ('report-images', 'report-images', true)
on conflict (id) do nothing;

create policy "Allow all on report-images" on storage.objects for all using (bucket_id = 'report-images') with check (bucket_id = 'report-images');
