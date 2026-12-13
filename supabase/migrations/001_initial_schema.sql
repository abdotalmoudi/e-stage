-- ============================================================================
-- E-Stage Database Schema, Triggers, Row Level Security & Storage Policies
-- Run this script in your Supabase SQL Editor (or via Supabase CLI migrations).
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper: updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text default '',
  role text not null default 'student' check (role in ('student', 'company', 'admin')),
  avatar_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper: role check using security definer to avoid recursive RLS
-- Must be created AFTER public.profiles exists
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Prevent non-admins from escalating their own role or active status
create or replace function public.guard_profile_privilege_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() <> 'admin' then
    new.role := old.role;
    new.is_active := old.is_active;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_privileges on public.profiles;
create trigger trg_guard_profile_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privilege_fields();

-- ============================================================================
-- 2. STUDENT PROFILES
-- ============================================================================
create table if not exists public.student_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  city text not null default 'Casablanca',
  preferred_cities text[] not null default array['Casablanca']::text[],
  university text not null default '',
  degree text not null default '',
  study_field text not null default 'Computer Science',
  education_level text not null default 'Bac+5',
  graduation_year integer not null default 2026,
  internship_type text not null default 'pfe' check (internship_type in ('pfe', 'summer', 'technical', 'observation')),
  skills text[] not null default array[]::text[],
  languages jsonb not null default '[{"name":"Arabic","level":"Native"},{"name":"French","level":"Fluent"},{"name":"English","level":"Intermediate"}]'::jsonb,
  experiences jsonb not null default '[]'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  certifications jsonb not null default '[]'::jsonb,
  bio text not null default '',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_student_profiles_updated_at on public.student_profiles;
create trigger trg_student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. COMPANIES
-- ============================================================================
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references public.profiles(id) on delete set null,
  name text not null,
  slug text unique,
  logo_url text default '',
  description text not null default '',
  industry text not null default 'Technology & Consulting',
  city text not null default 'Casablanca',
  cities text[] not null default array['Casablanca']::text[],
  study_fields text[] not null default array['Computer Science']::text[],
  internship_types text[] not null default array['pfe', 'technical']::text[],
  required_skills text[] not null default array[]::text[],
  preferred_languages text[] not null default array['French', 'English']::text[],
  preferred_education_levels text[] not null default array['Bac+3', 'Bac+4', 'Bac+5']::text[],
  website text default '',
  official_email text,
  official_email_verified boolean not null default false,
  hr_contact_name text default 'Talent Acquisition Team',
  department text default 'Human Resources',
  is_verified boolean not null default false,
  is_reference_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_companies_updated_at on public.companies;
create trigger trg_companies_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

-- Prevent non-admins from self-verifying company or official email
create or replace function public.guard_company_verification_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_user_role() <> 'admin' then
    if tg_op = 'INSERT' then
      new.is_verified := false;
      new.official_email_verified := false;
      new.is_reference_sample := false;
    else
      new.is_verified := old.is_verified;
      new.official_email_verified := old.official_email_verified;
      new.is_reference_sample := old.is_reference_sample;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_company_verification on public.companies;
create trigger trg_guard_company_verification
  before insert or update on public.companies
  for each row execute function public.guard_company_verification_fields();

-- ============================================================================
-- 4. CV ANALYSES
-- ============================================================================
create table if not exists public.cv_analyses (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size integer not null,
  is_valid_cv boolean not null default false,
  quality_score integer not null default 0 check (quality_score >= 0 and quality_score <= 100),
  readability_score integer not null default 0 check (readability_score >= 0 and readability_score <= 100),
  extracted_skills text[] not null default array[]::text[],
  detected_sections text[] not null default array[]::text[],
  missing_sections text[] not null default array[]::text[],
  suggestions jsonb not null default '[]'::jsonb,
  extracted_profile jsonb not null default '{}'::jsonb,
  raw_text_preview text default '',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 5. INTERNSHIP OFFERS
-- ============================================================================
create table if not exists public.internship_offers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null,
  description text not null,
  internship_type text not null check (internship_type in ('pfe', 'summer', 'technical', 'observation')),
  study_field text not null,
  city text not null,
  duration_months integer not null default 4 check (duration_months >= 1 and duration_months <= 12),
  education_level text not null default 'Bac+5',
  required_skills text[] not null default array[]::text[],
  languages text[] not null default array['French', 'English']::text[],
  is_paid boolean not null default false,
  status text not null default 'active' check (status in ('active', 'paused', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_offers_updated_at on public.internship_offers;
create trigger trg_offers_updated_at
  before update on public.internship_offers
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. APPLICATIONS
-- ============================================================================
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  offer_id uuid references public.internship_offers(id) on delete set null,
  application_type text not null default 'standard' check (application_type in ('standard', 'premium')),
  applicant_name text not null,
  applicant_email text not null,
  applicant_phone text not null,
  internship_type text not null check (internship_type in ('pfe', 'summer', 'technical', 'observation')),
  cv_path text not null,
  cv_name text not null,
  cover_letter text not null,
  additional_message text default '',
  portfolio_url text default '',
  match_score integer not null default 0 check (match_score >= 0 and match_score <= 100),
  status text not null default 'pending' check (status in ('pending', 'under_review', 'accepted', 'rejected')),
  is_shortlisted boolean not null default false,
  recruiter_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_applications_updated_at on public.applications;
create trigger trg_applications_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. SAVED COMPANIES, NOTIFICATIONS & SUPPORT MESSAGES
-- ============================================================================
create table if not exists public.saved_companies (
  student_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, company_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  link text default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sender text not null check (sender in ('user', 'system')),
  message text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. AUTH USER CREATION TRIGGER
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  user_name text;
  user_phone text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if requested_role in ('student', 'company') then
    safe_role := requested_role;
  else
    safe_role := 'student';
  end if;

  user_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  user_phone := coalesce(new.raw_user_meta_data->>'phone', '');

  insert into public.profiles (id, email, full_name, phone, role)
  values (new.id, new.email, user_name, user_phone, safe_role)
  on conflict (id) do nothing;

  if safe_role = 'student' then
    insert into public.student_profiles (id)
    values (new.id)
    on conflict (id) do nothing;

    insert into public.notifications (user_id, title, message, type, link)
    values (
      new.id,
      'Welcome to E-Stage!',
      'Complete your profile and upload your CV in PDF format to unlock personalized Moroccan internship matches.',
      'welcome',
      '/student/profile'
    );
  elsif safe_role = 'company' then
    insert into public.companies (owner_id, name, slug, description, industry, city, is_verified, is_reference_sample)
    values (
      new.id,
      user_name,
      lower(regexp_replace(user_name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(new.id::text, 1, 6),
      'Company profile pending completion.',
      'Technology & Digital',
      'Casablanca',
      false,
      false
    )
    on conflict (owner_id) do nothing;

    insert into public.notifications (user_id, title, message, type, link)
    values (
      new.id,
      'Company account created',
      'Complete your company profile and publish internship offers. An administrator will review your verification request.',
      'welcome',
      '/company/profile'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.student_profiles enable row level security;
alter table public.companies enable row level security;
alter table public.cv_analyses enable row level security;
alter table public.internship_offers enable row level security;
alter table public.applications enable row level security;
alter table public.saved_companies enable row level security;
alter table public.notifications enable row level security;
alter table public.support_messages enable row level security;

-- PROFILES POLICIES
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Companies can view applicant profiles" on public.profiles;
create policy "Companies can view applicant profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.applications a
      join public.companies c on c.id = a.company_id
      where a.student_id = profiles.id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  using (public.current_user_role() = 'admin');

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role in ('student', 'company'));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  using (public.current_user_role() = 'admin');

-- STUDENT PROFILES POLICIES
drop policy if exists "Students can manage own academic profile" on public.student_profiles;
create policy "Students can manage own academic profile"
  on public.student_profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Companies can view applicant student profiles" on public.student_profiles;
create policy "Companies can view applicant student profiles"
  on public.student_profiles for select
  using (
    exists (
      select 1 from public.applications a
      join public.companies c on c.id = a.company_id
      where a.student_id = student_profiles.id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Admins can view all student profiles" on public.student_profiles;
create policy "Admins can view all student profiles"
  on public.student_profiles for select
  using (public.current_user_role() = 'admin');

-- COMPANIES POLICIES
drop policy if exists "Authenticated users can view companies" on public.companies;
create policy "Authenticated users can view companies"
  on public.companies for select
  using (auth.role() = 'authenticated');

drop policy if exists "Company owners can insert own company" on public.companies;
create policy "Company owners can insert own company"
  on public.companies for insert
  with check (auth.uid() = owner_id and public.current_user_role() = 'company');

drop policy if exists "Company owners can update own company" on public.companies;
create policy "Company owners can update own company"
  on public.companies for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Admins can manage all companies" on public.companies;
create policy "Admins can manage all companies"
  on public.companies for all
  using (public.current_user_role() = 'admin');

-- CV ANALYSES POLICIES
drop policy if exists "Students can manage own CV analyses" on public.cv_analyses;
create policy "Students can manage own CV analyses"
  on public.cv_analyses for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

drop policy if exists "Companies can view CV analyses of their applicants" on public.cv_analyses;
create policy "Companies can view CV analyses of their applicants"
  on public.cv_analyses for select
  using (
    exists (
      select 1 from public.applications a
      join public.companies c on c.id = a.company_id
      where a.student_id = cv_analyses.student_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Admins can view all CV analyses" on public.cv_analyses;
create policy "Admins can view all CV analyses"
  on public.cv_analyses for select
  using (public.current_user_role() = 'admin');

-- INTERNSHIP OFFERS POLICIES
drop policy if exists "Authenticated users can view active offers" on public.internship_offers;
create policy "Authenticated users can view active offers"
  on public.internship_offers for select
  using (
    status = 'active'
    or exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid())
    or public.current_user_role() = 'admin'
  );

drop policy if exists "Company owners can manage own offers" on public.internship_offers;
create policy "Company owners can manage own offers"
  on public.internship_offers for all
  using (
    exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid())
  )
  with check (
    exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid())
  );

drop policy if exists "Admins can manage all offers" on public.internship_offers;
create policy "Admins can manage all offers"
  on public.internship_offers for all
  using (public.current_user_role() = 'admin');

-- APPLICATIONS POLICIES
drop policy if exists "Students can view own applications" on public.applications;
create policy "Students can view own applications"
  on public.applications for select
  using (auth.uid() = student_id);

drop policy if exists "Students can create own applications" on public.applications;
create policy "Students can create own applications"
  on public.applications for insert
  with check (auth.uid() = student_id);

drop policy if exists "Companies can view applications to own company" on public.applications;
create policy "Companies can view applications to own company"
  on public.applications for select
  using (
    exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid())
  );

drop policy if exists "Companies can update applications to own company" on public.applications;
create policy "Companies can update applications to own company"
  on public.applications for update
  using (
    exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid())
  )
  with check (
    exists (select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid())
  );

drop policy if exists "Admins can manage all applications" on public.applications;
create policy "Admins can manage all applications"
  on public.applications for all
  using (public.current_user_role() = 'admin');

-- SAVED COMPANIES POLICIES
drop policy if exists "Students manage own saved companies" on public.saved_companies;
create policy "Students manage own saved companies"
  on public.saved_companies for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

-- NOTIFICATIONS POLICIES
drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Companies can notify their applicants" on public.notifications;
create policy "Companies can notify their applicants"
  on public.notifications for insert
  with check (
    auth.uid() = user_id
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.applications a
      join public.companies c on c.id = a.company_id
      where a.student_id = notifications.user_id and c.owner_id = auth.uid()
    )
  );

-- SUPPORT MESSAGES POLICIES
drop policy if exists "Users manage own support messages" on public.support_messages;
create policy "Users manage own support messages"
  on public.support_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins view all support messages" on public.support_messages;
create policy "Admins view all support messages"
  on public.support_messages for select
  using (public.current_user_role() = 'admin');

-- ============================================================================
-- 10. STORAGE BUCKETS & POLICIES
-- ============================================================================
insert into storage.buckets (id, name, public)
values
  ('cvs', 'cvs', false),
  ('avatars', 'avatars', true),
  ('logos', 'logos', true)
on conflict (id) do nothing;

-- CVs: student owns <user_id>/filename
drop policy if exists "Students upload own CVs" on storage.objects;
create policy "Students upload own CVs"
  on storage.objects for insert
  with check (bucket_id = 'cvs' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Students read own CVs" on storage.objects;
create policy "Students read own CVs"
  on storage.objects for select
  using (bucket_id = 'cvs' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Students delete own CVs" on storage.objects;
create policy "Students delete own CVs"
  on storage.objects for delete
  using (bucket_id = 'cvs' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Companies read applicant CVs" on storage.objects;
create policy "Companies read applicant CVs"
  on storage.objects for select
  using (
    bucket_id = 'cvs'
    and exists (
      select 1 from public.applications a
      join public.companies c on c.id = a.company_id
      where a.cv_path = storage.objects.name
        and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Admins read all CVs" on storage.objects;
create policy "Admins read all CVs"
  on storage.objects for select
  using (bucket_id = 'cvs' and public.current_user_role() = 'admin');

-- Avatars: public read, user owns <user_id>/...
drop policy if exists "Public read avatars" on storage.objects;
create policy "Public read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Users upload own avatar" on storage.objects;
create policy "Users upload own avatar"
  on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users update own avatar" on storage.objects;
create policy "Users update own avatar"
  on storage.objects for update
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

-- Logos: public read, user owns <user_id>/...
drop policy if exists "Public read logos" on storage.objects;
create policy "Public read logos"
  on storage.objects for select
  using (bucket_id = 'logos');

drop policy if exists "Companies upload own logo" on storage.objects;
create policy "Companies upload own logo"
  on storage.objects for insert
  with check (bucket_id = 'logos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Companies update own logo" on storage.objects;
create policy "Companies update own logo"
  on storage.objects for update
  using (bucket_id = 'logos' and auth.uid()::text = (storage.foldername(name))[1]);
