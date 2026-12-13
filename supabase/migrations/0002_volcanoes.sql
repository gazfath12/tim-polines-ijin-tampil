-- PHANDU — volcano reference table (one-off injection from MAGMA /volcano/list)
-- Location is static, so this is seeded by scripts/inject-volcanoes.sh rather
-- than polled on a schedule.

create table public.volcanoes (
  id uuid primary key default gen_random_uuid(),
  ga_code text not null unique,
  name text not null,
  province_name text,
  regency_name text,
  district_name text,
  elevation_m integer,
  latitude double precision,
  longitude double precision,
  location extensions.geography(Point, 4326) generated always as (
    extensions.st_setsrid(
      extensions.st_makepoint(longitude, latitude), 4326
    )::extensions.geography
  ) stored,
  current_level integer check (current_level between 1 and 4),
  has_vona boolean not null default false,
  level_since date,
  synced_at timestamptz not null default now()
);

create index volcanoes_location_gix
  on public.volcanoes using gist (location);
create index volcanoes_level_idx
  on public.volcanoes (current_level);

alter table public.volcanoes enable row level security;

create policy volcanoes_public_read on public.volcanoes
  for select using (true);
