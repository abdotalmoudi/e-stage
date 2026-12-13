-- ============================================================================
-- E-STAGE Transformation Migration 003
-- Additive, Non-Destructive Schema, Indexes, Functions & RLS Policies
-- Safe to run on top of 001_initial_schema.sql and 002_seed_reference_companies.sql
-- ============================================================================

-- ============================================================================
-- 1. TAXONOMIES: REGIONS (12 MOROCCAN REGIONS), CITIES, SECTORS
-- ============================================================================
create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_en text not null unique,
  name_fr text not null,
  name_ar text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  region_id uuid references public.regions(id) on delete set null,
  name text not null unique,
  name_fr text not null,
  name_ar text not null,
  lat double precision,
  lng double precision,
  is_major boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.sectors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null unique,
  name_fr text not null,
  name_ar text not null,
  color_hex text not null default '#6D28D9',
  icon_name text not null default 'briefcase',
  created_at timestamptz not null default now()
);

alter table public.regions enable row level security;
alter table public.cities enable row level security;
alter table public.sectors enable row level security;

drop policy if exists "Anyone authenticated can read regions" on public.regions;
create policy "Anyone authenticated can read regions"
  on public.regions for select
  using (true);

drop policy if exists "Admins manage regions" on public.regions;
create policy "Admins manage regions"
  on public.regions for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "Anyone authenticated can read cities" on public.cities;
create policy "Anyone authenticated can read cities"
  on public.cities for select
  using (true);

drop policy if exists "Admins manage cities" on public.cities;
create policy "Admins manage cities"
  on public.cities for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "Anyone authenticated can read sectors" on public.sectors;
create policy "Anyone authenticated can read sectors"
  on public.sectors for select
  using (true);

drop policy if exists "Admins manage sectors" on public.sectors;
create policy "Admins manage sectors"
  on public.sectors for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ============================================================================
-- 2. SUBSCRIPTIONS & PREMIUM ENTITLEMENT (SERVER-ENFORCED)
-- ============================================================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_name text not null check (plan_name in ('Mensuel', 'Trimestriel', 'Annuel')),
  status text not null default 'pending' check (status in ('pending', 'active', 'expired', 'cancelled')),
  price_dh integer not null default 0,
  started_at timestamptz,
  expires_at timestamptz,
  payment_reference text default '',
  activated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_subscriptions_updated_at on public.subscriptions;
create trigger trg_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

create index if not exists idx_subscriptions_user_status
  on public.subscriptions(user_id, status, expires_at);

alter table public.subscriptions enable row level security;

drop policy if exists "Users view own subscriptions" on public.subscriptions;
create policy "Users view own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id or public.current_user_role() = 'admin');

drop policy if exists "Users can request pending subscription" on public.subscriptions;
create policy "Users can request pending subscription"
  on public.subscriptions for insert
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and activated_by is null
  );

drop policy if exists "Admins manage all subscriptions" on public.subscriptions;
create policy "Admins manage all subscriptions"
  on public.subscriptions for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create or replace function public.user_has_active_premium(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = p_user_id
      and s.status = 'active'
      and (s.expires_at is null or s.expires_at > now())
  );
$$;

-- ============================================================================
-- 3. COMPANIES EXTENSIONS, VERIFICATION AUDIT & PREMIUM CONTACT GATING
-- ============================================================================
alter table public.companies
  add column if not exists region text,
  add column if not exists region_id uuid references public.regions(id) on delete set null,
  add column if not exists sector_id uuid references public.sectors(id) on delete set null,
  add column if not exists address text,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists coordinates_verified boolean not null default false,
  add column if not exists official_phone text,
  add column if not exists careers_url text,
  add column if not exists source_reference text,
  add column if not exists source_url text,
  add column if not exists verification_status text not null default 'unverified',
  add column if not exists verified_at timestamptz,
  add column if not exists verified_by uuid references public.profiles(id) on delete set null,
  add column if not exists verification_notes text default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_companies_verification_status'
  ) then
    alter table public.companies
      add constraint chk_companies_verification_status
      check (verification_status in ('verified', 'pending_verification', 'unverified'));
  end if;
end $$;

-- Sync existing verified companies so verification_status stays consistent
update public.companies
set verification_status = case
  when is_verified = true then 'verified'
  when owner_id is not null then 'pending_verification'
  else 'unverified'
end
where verification_status = 'unverified' and (is_verified = true or owner_id is not null);

-- Update verification guard so non-admins cannot forge verification_status or coordinates_verified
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
      new.coordinates_verified := false;
      new.verified_at := null;
      new.verified_by := null;
      if new.verification_status not in ('unverified', 'pending_verification') then
        new.verification_status := 'pending_verification';
      end if;
    else
      new.is_verified := old.is_verified;
      new.official_email_verified := old.official_email_verified;
      new.is_reference_sample := old.is_reference_sample;
      new.coordinates_verified := old.coordinates_verified;
      new.verified_at := old.verified_at;
      new.verified_by := old.verified_by;
      if new.verification_status = 'verified' and old.verification_status <> 'verified' then
        new.verification_status := old.verification_status;
      end if;
    end if;
  else
    -- Admin or migration: keep boolean is_verified aligned with verification_status
    if new.verification_status = 'verified' then
      new.is_verified := true;
      if new.verified_at is null then
        new.verified_at := now();
      end if;
      if new.verified_by is null and auth.uid() is not null then
        new.verified_by := auth.uid();
      end if;
    elsif tg_op = 'UPDATE' and new.is_verified = true and old.is_verified is distinct from true then
      new.verification_status := 'verified';
      if new.verified_at is null then
        new.verified_at := now();
      end if;
    elsif tg_op = 'INSERT' and new.is_verified = true then
      new.verification_status := 'verified';
      if new.verified_at is null then
        new.verified_at := now();
      end if;
    elsif new.verification_status in ('unverified', 'pending_verification') then
      new.is_verified := false;
    end if;
  end if;
  return new;
end;
$$;

create index if not exists idx_companies_verification_status on public.companies(verification_status);
create index if not exists idx_companies_region_city on public.companies(region, city);
create index if not exists idx_companies_sector_id on public.companies(sector_id);
create index if not exists idx_companies_verified_coords
  on public.companies(coordinates_verified, lat, lng)
  where coordinates_verified = true and lat is not null and lng is not null;

-- Auditable verification checks table
create table if not exists public.company_verifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  check_website_ok boolean not null default false,
  check_email_domain_ok boolean not null default false,
  check_identity_ok boolean not null default false,
  verification_status text not null check (verification_status in ('verified', 'pending_verification', 'unverified')),
  notes text default '',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_company_verifications_company on public.company_verifications(company_id, created_at desc);

alter table public.company_verifications enable row level security;

drop policy if exists "Company owners and admins view verification logs" on public.company_verifications;
create policy "Company owners and admins view verification logs"
  on public.company_verifications for select
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "Admins insert verification logs" on public.company_verifications;
create policy "Admins insert verification logs"
  on public.company_verifications for insert
  with check (public.current_user_role() = 'admin');

-- RLS-protected recruitment contacts table (for Premium Apply entitlement gating)
create table if not exists public.company_recruitment_contacts (
  company_id uuid primary key references public.companies(id) on delete cascade,
  recruitment_email text,
  hr_contact_name text default '',
  hr_phone text default '',
  careers_url text default '',
  outreach_guidance text default '',
  is_verified boolean not null default false,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_company_contacts_updated_at on public.company_recruitment_contacts;
create trigger trg_company_contacts_updated_at
  before update on public.company_recruitment_contacts
  for each row execute function public.set_updated_at();

alter table public.company_recruitment_contacts enable row level security;

drop policy if exists "Premium users, owners, and admins can read verified contacts" on public.company_recruitment_contacts;
create policy "Premium users, owners, and admins can read verified contacts"
  on public.company_recruitment_contacts for select
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()
    )
    or public.user_has_active_premium(auth.uid())
  );

drop policy if exists "Owners and admins manage recruitment contacts" on public.company_recruitment_contacts;
create policy "Owners and admins manage recruitment contacts"
  on public.company_recruitment_contacts for all
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()
    )
  )
  with check (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.companies c where c.id = company_id and c.owner_id = auth.uid()
    )
  );

-- Secure RPC to fetch Premium Apply contact details only when entitled by RLS/subscription
create or replace function public.get_premium_company_contact(p_company_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_has_premium boolean;
  v_comp record;
  v_contact record;
begin
  if v_uid is null then
    return jsonb_build_object('authorized', false, 'reason', 'authentication_required');
  end if;

  v_role := public.current_user_role();
  v_has_premium := public.user_has_active_premium(v_uid);

  select id, owner_id, name, website, careers_url, official_email, official_email_verified,
         official_phone, hr_contact_name, department, verification_status
  into v_comp
  from public.companies
  where id = p_company_id;

  if not found then
    return jsonb_build_object('authorized', false, 'reason', 'company_not_found');
  end if;

  if not (v_has_premium or v_role = 'admin' or v_comp.owner_id = v_uid) then
    return jsonb_build_object('authorized', false, 'reason', 'premium_required');
  end if;

  select * into v_contact
  from public.company_recruitment_contacts
  where company_id = p_company_id;

  return jsonb_build_object(
    'authorized', true,
    'company_id', v_comp.id,
    'company_name', v_comp.name,
    'recruitment_email', case
      when coalesce(v_contact.is_verified, false) and v_contact.recruitment_email is not null then v_contact.recruitment_email
      when v_comp.official_email_verified and v_comp.official_email is not null then v_comp.official_email
      else null
    end,
    'hr_contact_name', coalesce(nullif(v_contact.hr_contact_name, ''), v_comp.hr_contact_name, 'Talent Acquisition Team'),
    'department', coalesce(v_comp.department, 'Human Resources'),
    'hr_phone', coalesce(nullif(v_contact.hr_phone, ''), v_comp.official_phone),
    'careers_url', coalesce(nullif(v_contact.careers_url, ''), v_comp.careers_url, v_comp.website),
    'website', v_comp.website,
    'outreach_guidance', coalesce(v_contact.outreach_guidance, '')
  );
end;
$$;

-- ============================================================================
-- 4. CAREER INTELLIGENCE SUITE: SKILLS, CAREER PATHS, PASSPORTS, SKILL PROGRESS
-- ============================================================================
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  category text not null default 'technical' check (category in ('technical', 'soft', 'tool', 'language')),
  sector_slug text default '',
  description text default '',
  learning_resources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.career_paths (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_en text not null,
  title_fr text not null,
  title_ar text not null,
  sector_slug text not null,
  description_en text not null default '',
  description_fr text not null default '',
  description_ar text not null default '',
  required_skills text[] not null default array[]::text[],
  recommended_soft_skills text[] not null default array[]::text[],
  study_fields text[] not null default array[]::text[],
  education_levels text[] not null default array['Bac+3', 'Bac+4', 'Bac+5']::text[],
  created_at timestamptz not null default now()
);

alter table public.student_profiles
  add column if not exists soft_skills text[] not null default array[]::text[],
  add column if not exists career_interests text[] not null default array[]::text[],
  add column if not exists target_career_path_id uuid references public.career_paths(id) on delete set null;

create table if not exists public.student_skills (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid references public.skills(id) on delete set null,
  skill_name text not null,
  proficiency_level text not null default 'intermediate' check (proficiency_level in ('beginner', 'intermediate', 'advanced')),
  source text not null default 'manual' check (source in ('manual', 'cv_extracted', 'verified')),
  created_at timestamptz not null default now(),
  unique (student_id, skill_name)
);

create table if not exists public.career_passports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.profiles(id) on delete cascade,
  profile_completion_score integer not null default 0 check (profile_completion_score between 0 and 100),
  cv_quality_score integer not null default 0 check (cv_quality_score between 0 and 100),
  skill_alignment_score integer not null default 0 check (skill_alignment_score between 0 and 100),
  interview_readiness_score integer not null default 0 check (interview_readiness_score between 0 and 100),
  career_readiness_score integer not null default 0 check (career_readiness_score between 0 and 100),
  score_breakdown jsonb not null default '{}'::jsonb,
  recommended_paths jsonb not null default '[]'::jsonb,
  action_items jsonb not null default '[]'::jsonb,
  calculated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_career_passports_updated_at on public.career_passports;
create trigger trg_career_passports_updated_at
  before update on public.career_passports
  for each row execute function public.set_updated_at();

create table if not exists public.skill_learning_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  skill_name text not null,
  career_path_id uuid references public.career_paths(id) on delete set null,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  resource_url text default '',
  notes text default '',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (student_id, skill_name)
);

drop trigger if exists trg_skill_learning_progress_updated_at on public.skill_learning_progress;
create trigger trg_skill_learning_progress_updated_at
  before update on public.skill_learning_progress
  for each row execute function public.set_updated_at();

alter table public.skills enable row level security;
alter table public.career_paths enable row level security;
alter table public.student_skills enable row level security;
alter table public.career_passports enable row level security;
alter table public.skill_learning_progress enable row level security;

drop policy if exists "Read skills taxonomy" on public.skills;
create policy "Read skills taxonomy" on public.skills for select using (true);
drop policy if exists "Admins manage skills" on public.skills;
create policy "Admins manage skills" on public.skills for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "Read career paths" on public.career_paths;
create policy "Read career paths" on public.career_paths for select using (true);
drop policy if exists "Admins manage career paths" on public.career_paths;
create policy "Admins manage career paths" on public.career_paths for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "Students manage own skills" on public.student_skills;
create policy "Students manage own skills" on public.student_skills for all
  using (auth.uid() = student_id or public.current_user_role() = 'admin')
  with check (auth.uid() = student_id or public.current_user_role() = 'admin');

drop policy if exists "Students manage own career passport" on public.career_passports;
create policy "Students manage own career passport" on public.career_passports for all
  using (auth.uid() = student_id or public.current_user_role() = 'admin')
  with check (auth.uid() = student_id or public.current_user_role() = 'admin');

drop policy if exists "Students manage own skill learning progress" on public.skill_learning_progress;
create policy "Students manage own skill learning progress" on public.skill_learning_progress for all
  using (auth.uid() = student_id or public.current_user_role() = 'admin')
  with check (auth.uid() = student_id or public.current_user_role() = 'admin');

create index if not exists idx_student_skills_student on public.student_skills(student_id);
create index if not exists idx_skill_learning_student on public.skill_learning_progress(student_id);

-- ============================================================================
-- 5. INTERVIEW SIMULATOR
-- ============================================================================
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('technical', 'hr')),
  sector_slug text not null default '',
  career_path_id uuid references public.career_paths(id) on delete set null,
  target_role text not null default '',
  language text not null default 'en' check (language in ('fr', 'ar', 'en', 'darija')),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'config_required')),
  overall_score integer check (overall_score is null or (overall_score >= 0 and overall_score <= 100)),
  summary_feedback text default '',
  ai_provider text default '',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.interview_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  question_index integer not null,
  question_text text not null,
  user_answer text not null,
  score integer check (score is null or (score >= 0 and score <= 100)),
  feedback text default '',
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  evaluated_by_ai boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_interview_sessions_student on public.interview_sessions(student_id, created_at desc);
create index if not exists idx_interview_responses_session on public.interview_responses(session_id, question_index);

alter table public.interview_sessions enable row level security;
alter table public.interview_responses enable row level security;

drop policy if exists "Students manage own interview sessions" on public.interview_sessions;
create policy "Students manage own interview sessions"
  on public.interview_sessions for all
  using (auth.uid() = student_id or public.current_user_role() = 'admin')
  with check (auth.uid() = student_id or public.current_user_role() = 'admin');

drop policy if exists "Students manage own interview responses" on public.interview_responses;
create policy "Students manage own interview responses"
  on public.interview_responses for all
  using (auth.uid() = student_id or public.current_user_role() = 'admin')
  with check (auth.uid() = student_id or public.current_user_role() = 'admin');

-- ============================================================================
-- 6. APPLICATION TRACKING SYSTEM (ATS) + HISTORY (NON-DESTRUCTIVE EXTENSION)
-- ============================================================================
alter table public.applications
  alter column company_id drop not null,
  alter column applicant_name drop not null,
  alter column applicant_email drop not null,
  alter column applicant_phone drop not null,
  alter column internship_type drop not null,
  alter column cv_path drop not null,
  alter column cv_name drop not null,
  alter column cover_letter drop not null;

alter table public.applications
  add column if not exists is_external boolean not null default false,
  add column if not exists external_company_name text default '',
  add column if not exists external_company_url text default '',
  add column if not exists external_city text default '',
  add column if not exists external_sector text default '',
  add column if not exists tracking_status text not null default 'application_sent',
  add column if not exists applied_at date default current_date,
  add column if not exists interview_date timestamptz,
  add column if not exists personal_notes text default '',
  add column if not exists is_archived boolean not null default false,
  add column if not exists source_channel text not null default 'e_stage';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_applications_tracking_status'
  ) then
    alter table public.applications
      add constraint chk_applications_tracking_status
      check (tracking_status in ('interested', 'contacted', 'application_sent', 'interview', 'accepted', 'rejected'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'chk_applications_company_or_external'
  ) then
    alter table public.applications
      add constraint chk_applications_company_or_external
      check (company_id is not null or nullif(trim(external_company_name), '') is not null);
  end if;
end $$;

-- Sync tracking_status for existing rows
update public.applications
set tracking_status = case status
  when 'under_review' then 'application_sent'
  when 'accepted' then 'accepted'
  when 'rejected' then 'rejected'
  else 'application_sent'
end
where tracking_status = 'application_sent' and status <> 'pending';

create table if not exists public.application_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  previous_status text default '',
  new_status text not null,
  note text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_applications_student_tracking
  on public.applications(student_id, is_archived, tracking_status, created_at desc);
create index if not exists idx_application_history_app
  on public.application_history(application_id, created_at desc);

alter table public.application_history enable row level security;

drop policy if exists "Students manage own application updates" on public.applications;
create policy "Students manage own application updates"
  on public.applications for update
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

drop policy if exists "Students delete own external or interested applications" on public.applications;
create policy "Students delete own external or interested applications"
  on public.applications for delete
  using (auth.uid() = student_id and (is_external = true or tracking_status = 'interested'));

-- Prevent students from tampering with recruiter status/notes on in-platform applications
create or replace function public.guard_student_application_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and auth.uid() = new.student_id
     and public.current_user_role() = 'student'
     and old.is_external = false
  then
    new.status := old.status;
    new.is_shortlisted := old.is_shortlisted;
    new.recruiter_notes := old.recruiter_notes;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_student_application_fields on public.applications;
create trigger trg_guard_student_application_fields
  before update on public.applications
  for each row execute function public.guard_student_application_fields();

-- Automatically record application status changes in application_history
create or replace function public.log_application_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.application_history (application_id, changed_by, previous_status, new_status, note)
    values (new.id, auth.uid(), '', new.tracking_status, coalesce(nullif(new.personal_notes, ''), 'Application record created'));
  elsif old.tracking_status is distinct from new.tracking_status or old.status is distinct from new.status then
    insert into public.application_history (application_id, changed_by, previous_status, new_status, note)
    values (
      new.id,
      auth.uid(),
      coalesce(old.tracking_status, old.status),
      coalesce(new.tracking_status, new.status),
      coalesce(nullif(new.recruiter_notes, ''), nullif(new.personal_notes, ''), 'Status updated')
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_log_application_history on public.applications;
create trigger trg_log_application_history
  after insert or update on public.applications
  for each row execute function public.log_application_status_change();

drop policy if exists "Users view own application history" on public.application_history;
create policy "Users view own application history"
  on public.application_history for select
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.applications a
      where a.id = application_id
        and (
          a.student_id = auth.uid()
          or exists (
            select 1 from public.companies c where c.id = a.company_id and c.owner_id = auth.uid()
          )
        )
    )
  );

drop policy if exists "Authorized users insert application history" on public.application_history;
create policy "Authorized users insert application history"
  on public.application_history for insert
  with check (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.applications a
      where a.id = application_id and a.student_id = auth.uid()
    )
  );

-- ============================================================================
-- 7. USER PREFERENCES (LANGUAGE FR/AR/EN & THEME)
-- ============================================================================
create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  language text not null default 'en' check (language in ('fr', 'ar', 'en')),
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

-- Allow authenticated users whose public.profiles row was cleared to recreate student/company profile safely
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id and role in ('student', 'company'));

drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences"
  on public.user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 8. REAL AI SUPPORT AGENT & RATE LIMITING
-- ============================================================================
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'New Conversation',
  detected_language text not null default 'en',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_ai_conversations_updated_at on public.ai_conversations;
create trigger trg_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.set_updated_at();

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  attachments jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_rate_limits (
  user_id uuid not null references public.profiles(id) on delete cascade,
  window_start timestamptz not null,
  request_count integer not null default 1,
  primary key (user_id, window_start)
);

create index if not exists idx_ai_conversations_user on public.ai_conversations(user_id, last_message_at desc);
create index if not exists idx_ai_messages_conv on public.ai_messages(conversation_id, created_at asc);

alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_rate_limits enable row level security;

drop policy if exists "Users manage own AI conversations" on public.ai_conversations;
create policy "Users manage own AI conversations"
  on public.ai_conversations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own AI messages" on public.ai_messages;
create policy "Users manage own AI messages"
  on public.ai_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users view own AI rate limits" on public.ai_rate_limits;
create policy "Users view own AI rate limits"
  on public.ai_rate_limits for select
  using (auth.uid() = user_id or public.current_user_role() = 'admin');

-- ============================================================================
-- 9. HUMAN SUPPORT TICKET SYSTEM (ESCALATION -> yourfuturewithestage@gmail.com)
-- ============================================================================
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique default ('EST-' || upper(substr(gen_random_uuid()::text, 1, 8))),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null default 'general' check (category in ('account', 'cv_scanner', 'matching', 'premium', 'company_verification', 'ats', 'technical', 'general')),
  subject text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  attachment_path text default '',
  attachment_name text default '',
  support_email text not null default 'yourfuturewithestage@gmail.com',
  assigned_admin_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_support_tickets_updated_at on public.support_tickets;
create trigger trg_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute function public.set_updated_at();

create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role text not null default 'user' check (sender_role in ('user', 'admin', 'system')),
  message text not null,
  attachment_path text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_user on public.support_tickets(user_id, created_at desc);
create index if not exists idx_support_tickets_status on public.support_tickets(status, created_at desc);
create index if not exists idx_support_ticket_messages_ticket on public.support_ticket_messages(ticket_id, created_at asc);

alter table public.support_tickets enable row level security;
alter table public.support_ticket_messages enable row level security;

drop policy if exists "Users view own tickets and admins view all" on public.support_tickets;
create policy "Users view own tickets and admins view all"
  on public.support_tickets for select
  using (auth.uid() = user_id or public.current_user_role() = 'admin');

drop policy if exists "Users create own tickets" on public.support_tickets;
create policy "Users create own tickets"
  on public.support_tickets for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admins update any ticket" on public.support_tickets;
create policy "Admins update any ticket"
  on public.support_tickets for update
  using (public.current_user_role() = 'admin' or auth.uid() = user_id)
  with check (public.current_user_role() = 'admin' or auth.uid() = user_id);

drop policy if exists "Ticket participants view messages" on public.support_ticket_messages;
create policy "Ticket participants view messages"
  on public.support_ticket_messages for select
  using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "Ticket participants send messages" on public.support_ticket_messages;
create policy "Ticket participants send messages"
  on public.support_ticket_messages for insert
  with check (
    auth.uid() = sender_id
    and (
      public.current_user_role() = 'admin'
      or exists (
        select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()
      )
    )
  );

-- Support attachments bucket
insert into storage.buckets (id, name, public)
values ('support-attachments', 'support-attachments', false)
on conflict (id) do nothing;

drop policy if exists "Users upload own support attachments" on storage.objects;
create policy "Users upload own support attachments"
  on storage.objects for insert
  with check (bucket_id = 'support-attachments' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Users read own support attachments" on storage.objects;
create policy "Users read own support attachments"
  on storage.objects for select
  using (
    bucket_id = 'support-attachments'
    and (
      auth.uid()::text = (storage.foldername(name))[1]
      or public.current_user_role() = 'admin'
    )
  );
