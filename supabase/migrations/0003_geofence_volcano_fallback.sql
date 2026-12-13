-- PHANDU — geofence RPC uses the static `volcanoes` table as a coordinate
-- fallback because live `volcano/list/status-date` payloads do not carry
-- coordinates. Worker backfills too; this keeps the RPC robust if a sync
-- happened before the reference table was seeded.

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
  ),
  located as (
    select
      de.*,
      coalesce(de.epicentre_or_peak, v.location) as hazard_point
    from public.disaster_events de
    left join public.volcanoes v on v.ga_code = de.magma_external_id
  )
  select
    located.id,
    located.title,
    located.category,
    located.stage_code,
    extensions.st_distance(located.hazard_point, user_point.g) as distance_meters,
    located.hazard_radius_km,
    (
      located.hazard_point is not null
      and located.hazard_radius_km is not null
      and extensions.st_dwithin(
        located.hazard_point,
        user_point.g,
        (located.hazard_radius_km * 1000)::double precision
      )
    ) as in_radius,
    located.regency_name,
    located.province_name,
    located.tsunami_potential
  from located
  cross join user_point
  where located.hazard_point is not null
  order by distance_meters asc;
$$;

create index if not exists evacuation_sessions_pending_pair_idx
  on public.evacuation_sessions (user_id, disaster_event_id)
  where safety_status = 'PENDING';
