-- ============================================================
-- MotoWatch: Police check & radar trap reporting
-- ============================================================

-- Extensions
create extension if not exists postgis;

-- ============================================================
-- TABLES
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  report_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.hazards (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  hazard_type text not null check (
    hazard_type in ('police_check', 'radar_trap', 'speed_camera', 'accident', 'road_block')
  ),
  location geography(Point, 4326) not null,
  lat double precision not null,
  lng double precision not null,
  note text check (char_length(note) <= 200),
  confirm_count int not null default 1,
  dismiss_count int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours')
);

-- Spatial index for proximity queries
create index hazards_location_gix on public.hazards using gist (location);
-- Covering index for active, unexpired hazard lookups
create index hazards_active_idx on public.hazards (is_active, expires_at) where is_active = true;
-- Geohash column for Realtime channel sharding
alter table public.hazards add column geohash5 text generated always as (
  -- Approximate geohash prefix (5 chars ≈ 4.9km × 4.9km cell)
  -- We compute this on the server via trigger instead (generated columns can't call functions)
  null
) stored;

-- Replace generated column with a real one populated by trigger
alter table public.hazards drop column geohash5;
alter table public.hazards add column geohash5 text;
create index hazards_geohash5_idx on public.hazards (geohash5);

create table public.hazard_votes (
  hazard_id uuid not null references public.hazards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (hazard_id, user_id)
);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Populate geography location + geohash5 from lat/lng on insert/update
create or replace function public.set_hazard_location()
returns trigger language plpgsql as $$
begin
  new.location := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
  -- geohash5: first 5 characters of base32 geohash (~4.9km cell)
  new.geohash5 := left(ST_GeoHash(ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326), 5), 5);
  return new;
end;
$$;

create trigger hazard_set_location
  before insert or update of lat, lng on public.hazards
  for each row execute function public.set_hazard_location();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', 'Rider'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Hazard vote: update counts and optionally deactivate
create or replace function public.vote_on_hazard(
  p_hazard_id uuid,
  p_vote smallint
)
returns void language plpgsql security definer as $$
declare
  v_confirm int;
  v_dismiss int;
begin
  -- Upsert the vote
  insert into public.hazard_votes (hazard_id, user_id, vote)
  values (p_hazard_id, auth.uid(), p_vote)
  on conflict (hazard_id, user_id) do update set vote = excluded.vote;

  -- Recompute aggregates
  select
    coalesce(sum(case when vote = 1 then 1 else 0 end), 0),
    coalesce(sum(case when vote = -1 then 1 else 0 end), 0)
  into v_confirm, v_dismiss
  from public.hazard_votes
  where hazard_id = p_hazard_id;

  -- Update hazard
  update public.hazards
  set
    confirm_count = v_confirm,
    dismiss_count = v_dismiss,
    -- Extend TTL by 15 min on each confirm (capped at 4h from now)
    expires_at = case
      when p_vote = 1
      then least(expires_at + interval '15 minutes', now() + interval '4 hours')
      else expires_at
    end,
    -- Deactivate when 3+ dismisses AND dismisses outweigh confirms
    is_active = case
      when v_dismiss >= 3 and v_dismiss > v_confirm then false
      else is_active
    end
  where id = p_hazard_id;
end;
$$;

-- Nearby hazards RPC (called from client)
create or replace function public.hazards_nearby(
  p_lat double precision,
  p_lng double precision,
  p_radius_m int default 5000
)
returns setof public.hazards
language sql stable security definer as $$
  select *
  from public.hazards
  where
    is_active = true
    and expires_at > now()
    and ST_DWithin(
      location,
      ST_MakePoint(p_lng, p_lat)::geography,
      p_radius_m
    )
  order by location <-> ST_MakePoint(p_lng, p_lat)::geography
  limit 200;
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.hazards enable row level security;
alter table public.hazard_votes enable row level security;

-- Profiles
create policy "users read own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "users update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid());

-- Hazards: anyone authenticated can read active hazards
create policy "read active hazards"
  on public.hazards for select
  to authenticated
  using (is_active = true and expires_at > now());

-- Hazards: authenticated users insert their own
create policy "insert own hazards"
  on public.hazards for insert
  to authenticated
  with check (reporter_id = auth.uid());

-- Hazards: reporter can delete within 5 minutes
create policy "reporter delete hazard"
  on public.hazards for delete
  to authenticated
  using (reporter_id = auth.uid() and created_at > now() - interval '5 minutes');

-- Votes: managed via SECURITY DEFINER function only
create policy "read votes"
  on public.hazard_votes for select
  to authenticated
  using (true);

-- ============================================================
-- REALTIME
-- ============================================================

-- Enable realtime for hazards table
alter publication supabase_realtime add table public.hazards;

-- ============================================================
-- NIGHTLY CLEANUP (run manually or via pg_cron if available)
-- ============================================================
-- select cron.schedule('cleanup-expired-hazards', '0 3 * * *',
--   $$ update public.hazards set is_active = false
--      where is_active = true and expires_at < now() $$);
