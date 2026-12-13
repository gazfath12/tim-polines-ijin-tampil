-- PHANDU — initial schema (PRD.md §5)
-- PostgreSQL + PostGIS. Applied with: supabase db reset / supabase db push

-- Hosted Supabase installs extensions in the `extensions` schema. Qualify every
-- PostGIS call so this migration works on both hosted and local stacks.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------
create table public.users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 3 and 100),
  nik_encrypted text not null,
  nik_hash text not null unique,
  gender char(1) not null check (gender in ('L', 'P')),
  birth_date date not null,
  phone_number text not null unique,
  emergency_contact_phone text not null,
  password_hash text not null,
  consent_accepted boolean not null default false,
  push_subscription jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_emergency_contact_differs
    check (emergency_contact_phone <> phone_number),
  constraint users_consent_required check (consent_accepted)
);

-- ---------------------------------------------------------------------------
-- user_locations
-- ---------------------------------------------------------------------------
create table public.user_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  coordinates extensions.geography(Point, 4326) generated always as (
    extensions.st_setsrid(
      extensions.st_makepoint(longitude, latitude), 4326
    )::extensions.geography
  ) stored,
  province_name text,
  regency_name text,
  recorded_at timestamptz not null default now()
);

create index user_locations_coordinates_gix
  on public.user_locations using gist (coordinates);
create index user_locations_user_recorded_idx
  on public.user_locations (user_id, recorded_at desc);

-- ---------------------------------------------------------------------------
-- disaster_events
-- ---------------------------------------------------------------------------
create table public.disaster_events (
  id uuid primary key default gen_random_uuid(),
  magma_external_id text not null unique,
  category text not null check (category in ('VOLCANO', 'EARTHQUAKE')),
  title text not null,
  previous_level text,
  current_level text,
  stage_code text not null check (
    stage_code in (
      'STAGE_1', 'STAGE_2', 'STAGE_3', 'STAGE_4',
      'STAGE_5', 'STAGE_6', 'STAGE_7', 'STAGE_8'
    )
  ),
  magnitude numeric(4, 2),
  tsunami_potential boolean not null default false,
  hazard_radius_km numeric(6, 2),
  latitude double precision,
  longitude double precision,
  epicentre_or_peak extensions.geography(Point, 4326) generated always as (
    extensions.st_setsrid(
      extensions.st_makepoint(longitude, latitude), 4326
    )::extensions.geography
  ) stored,
  province_name text,
  regency_name text,
  simplified_tts_script text,
  official_published_at timestamptz,
  synced_at timestamptz not null default now()
);

create index disaster_events_epicentre_gix
  on public.disaster_events using gist (epicentre_or_peak);
create index disaster_events_stage_idx
  on public.disaster_events (stage_code);
create index disaster_events_synced_idx
  on public.disaster_events (synced_at desc);

-- ---------------------------------------------------------------------------
-- evacuation_sessions
-- ---------------------------------------------------------------------------
create table public.evacuation_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  disaster_event_id uuid references public.disaster_events (id) on delete set null,
  phase text not null default 'PHASE_1_EVAC' check (
    phase in ('PHASE_1_EVAC', 'PHASE_2_GRACE', 'RESOLVED', 'DISPATCHED')
  ),
  safety_status text not null default 'PENDING' check (
    safety_status in (
      'PENDING', 'SAFE_EVACUATED', 'SAFE_AT_SHELTER', 'UNCONFIRMED_NEED_RESCUE'
    )
  ),
  assigned_timer_seconds integer not null,
  timer_expires_at timestamptz not null,
  grace_expires_at timestamptz not null,
  latitude double precision,
  longitude double precision,
  last_known_location extensions.geography(Point, 4326) generated always as (
    extensions.st_setsrid(
      extensions.st_makepoint(longitude, latitude), 4326
    )::extensions.geography
  ) stored,
  regency_snapshot text,
  volunteer_dispatched boolean not null default false,
  confirmed_safe_at timestamptz,
  created_at timestamptz not null default now()
);

create index evacuation_sessions_user_idx
  on public.evacuation_sessions (user_id);
create index evacuation_sessions_pending_grace_idx
  on public.evacuation_sessions (grace_expires_at)
  where safety_status = 'PENDING';

-- ---------------------------------------------------------------------------
-- mitigation_guides / evacuation_shelters / api_sync_logs
-- ---------------------------------------------------------------------------
create table public.mitigation_guides (
  id uuid primary key default gen_random_uuid(),
  stage_code text,
  category text,
  title text not null,
  steps jsonb not null default '[]'::jsonb,
  source text not null default 'PVMBG/BNPB',
  created_at timestamptz not null default now()
);

create table public.evacuation_shelters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  province_name text not null default 'DI Yogyakarta',
  regency_name text not null,
  latitude double precision not null,
  longitude double precision not null,
  location extensions.geography(Point, 4326) generated always as (
    extensions.st_setsrid(
      extensions.st_makepoint(longitude, latitude), 4326
    )::extensions.geography
  ) stored,
  capacity integer,
  is_active boolean not null default true
);

create index evacuation_shelters_location_gix
  on public.evacuation_shelters using gist (location);

create table public.api_sync_logs (
  id bigint generated always as identity primary key,
  endpoint text not null,
  status text not null check (
    status in ('SUCCESS', 'ERROR', 'RATE_LIMITED', 'AUTH_ERROR')
  ),
  message text,
  synced_at timestamptz not null default now()
);

create index api_sync_logs_synced_idx
  on public.api_sync_logs (synced_at desc);

-- ---------------------------------------------------------------------------
-- RPC: check_user_hazard_zones (geofencing, cross-regency)
-- ---------------------------------------------------------------------------
create or replace function public.check_user_hazard_zones(
  p_lon double precision,
  p_lat double precision
)
returns table (
  disaster_event_id uuid,
  title text,
  category text,
  stage_code text,
  distance_meters double precision,
  hazard_radius_km numeric,
  in_radius boolean,
  regency_name text,
  province_name text,
  tsunami_potential boolean
)
language sql
stable
as $$
  with user_point as (
    select extensions.st_setsrid(
      extensions.st_makepoint(p_lon, p_lat), 4326
    )::extensions.geography as g
  )
  select
    de.id,
    de.title,
    de.category,
    de.stage_code,
    extensions.st_distance(de.epicentre_or_peak, user_point.g) as distance_meters,
    de.hazard_radius_km,
    (
      de.epicentre_or_peak is not null
      and de.hazard_radius_km is not null
      and extensions.st_dwithin(
        de.epicentre_or_peak,
        user_point.g,
        (de.hazard_radius_km * 1000)::double precision
      )
    ) as in_radius,
    de.regency_name,
    de.province_name,
    de.tsunami_potential
  from public.disaster_events de
  cross join user_point
  where de.epicentre_or_peak is not null
  order by distance_meters asc;
$$;

-- ---------------------------------------------------------------------------
-- RPC: process_expired_evacuations (server-side Dead-Man's Switch)
-- ---------------------------------------------------------------------------
create or replace function public.process_expired_evacuations()
returns integer
language plpgsql
as $$
declare
  updated_count integer;
begin
  with expired as (
    select id
    from public.evacuation_sessions
    where safety_status = 'PENDING'
      and grace_expires_at <= now()
    for update skip locked
  )
  update public.evacuation_sessions es
  set
    safety_status = 'UNCONFIRMED_NEED_RESCUE',
    phase = 'DISPATCHED',
    volunteer_dispatched = true
  from expired
  where es.id = expired.id;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

grant execute on function public.check_user_hazard_zones(double precision, double precision)
  to authenticated, service_role;
grant execute on function public.process_expired_evacuations()
  to service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security (service role bypasses; these protect direct client access)
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.user_locations enable row level security;
alter table public.disaster_events enable row level security;
alter table public.evacuation_sessions enable row level security;
alter table public.evacuation_shelters enable row level security;
alter table public.mitigation_guides enable row level security;
alter table public.api_sync_logs enable row level security;

create policy users_select_own on public.users
  for select using (auth.uid() = id);

create policy user_locations_select_own on public.user_locations
  for select using (auth.uid() = user_id);

create policy evacuation_sessions_select_own on public.evacuation_sessions
  for select using (auth.uid() = user_id);

create policy disaster_events_public_read on public.disaster_events
  for select using (true);

create policy evacuation_shelters_public_read on public.evacuation_shelters
  for select using (true);

create policy mitigation_guides_public_read on public.mitigation_guides
  for select using (true);

-- ---------------------------------------------------------------------------
-- Seed: pilot DIY evacuation shelters (illustrative coordinates)
-- ---------------------------------------------------------------------------
insert into public.evacuation_shelters
  (name, regency_name, latitude, longitude, capacity)
values
  ('Barak Pengungsian Glagaharjo', 'Sleman', -7.6105, 110.4421, 500),
  ('Balai Desa Umbulharjo', 'Sleman', -7.6532, 110.4531, 300),
  ('Titik Kumpul Wukirsari', 'Sleman', -7.6801, 110.4372, 250);
