-- F9 — demo event isolation. Demo rows are never written by the MAGMA worker.
alter table public.disaster_events
  add column if not exists is_demo boolean not null default false;

create index if not exists disaster_events_demo_idx
  on public.disaster_events (is_demo)
  where is_demo;

drop function if exists public.check_user_hazard_zones(
  double precision,
  double precision
);

create function public.check_user_hazard_zones(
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
  tsunami_potential boolean,
  is_demo boolean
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
    de.tsunami_potential,
    de.is_demo
  from public.disaster_events de
  cross join user_point
  where de.epicentre_or_peak is not null
  order by distance_meters asc;
$$;
