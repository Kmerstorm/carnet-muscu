-- REPUSH V82 : relations coach / athlète dans de vraies tables. L'ancienne ligne serv72_state n'est pas supprimée.
create table if not exists public.coach_profiles82(
 coach uuid primary key references auth.users(id) on delete cascade,
 name text not null check (length(btrim(name)) between 1 and 60),
 photo text not null default '' check (length(photo)<=400000),
 updated_at timestamptz not null default now());
create table if not exists public.links82(
 id uuid primary key default gen_random_uuid(),
 coach uuid references auth.users(id) on delete set null,
 athlete uuid references auth.users(id) on delete cascade,
 coach_name text not null default 'Mon coach',
 name text not null check (length(btrim(name)) between 1 and 70),
 status text not null default 'pending' check (status in ('pending','active','ended')),
 invite uuid unique, invite_until timestamptz,
 form jsonb, share boolean not null default false, notes text check (length(notes)<=4000),
 food jsonb, live jsonb,
 created_at timestamptz not null default now(), joined_at timestamptz, ended_at timestamptz, ended_by text,
 check (status<>'active' or athlete is not null), check (coach is distinct from athlete or coach is null));
create unique index if not exists links82_one_coach on public.links82(athlete) where status='active';
create index if not exists links82_coach on public.links82(coach,status);
create index if not exists links82_athlete on public.links82(athlete);
create table if not exists public.assignments82(
 id uuid primary key default gen_random_uuid(), link uuid not null references public.links82(id) on delete cascade,
 version int not null, plan jsonb not null, accepted_at timestamptz, created_at timestamptz not null default now(), unique(link,version));
create table if not exists public.messages82(
 id bigint generated always as identity primary key, link uuid not null references public.links82(id) on delete cascade,
 kind text not null check (kind in ('chat','feedback')), by_role text not null check (by_role in ('coach','premium')),
 body text not null check (length(body) between 1 and 6000), week text, created_at timestamptz not null default now());
create index if not exists messages82_link on public.messages82(link,kind,created_at desc);
create unique index if not exists messages82_week on public.messages82(link,week) where kind='feedback' and by_role='premium' and week is not null;
create table if not exists public.logs82(
 link uuid not null references public.links82(id) on delete cascade, session text not null check (length(session)<=100),
 assignment uuid, name text not null, msg text not null check (length(msg)<=12000), volume numeric not null default 0, at timestamptz not null, primary key(link,session));
create index if not exists logs82_at on public.logs82(link,at desc);
create table if not exists public.media82(
 id uuid primary key default gen_random_uuid(), link uuid not null references public.links82(id) on delete cascade,
 by_role text not null check (by_role in ('coach','premium')), path text not null unique, is_image boolean not null default true,
 msg text not null check (length(msg) between 1 and 6000), review jsonb, valid boolean, created_at timestamptz not null default now());
create index if not exists media82_link on public.media82(link,created_at desc);
create table if not exists public.agenda82(coach uuid primary key references auth.users(id) on delete cascade, events jsonb not null default '[]', updated_at timestamptz not null default now());
create table if not exists public.push_subs82(endpoint text primary key check (length(endpoint)<=2500), owner uuid not null references auth.users(id) on delete cascade, sub jsonb not null, created_at timestamptz not null default now());
create index if not exists push_subs82_owner on public.push_subs82(owner);
create table if not exists public.push_keys82(id int primary key check (id=1), keys jsonb not null);
create table if not exists public.subscriptions82(
 token_hash text primary key, owner uuid references auth.users(id) on delete set null, product text not null, tier text not null check (tier in ('premium','coach')),
 state text not null, expires_at timestamptz, auto_renew boolean, test boolean not null default false, updated_at timestamptz not null default now());
create index if not exists subscriptions82_owner on public.subscriptions82(owner);
-- aucune table n'est accessible directement par les applis : seule la fonction serveur les lit et les écrit
do $$ declare t text; begin
 foreach t in array array['coach_profiles82','links82','assignments82','messages82','logs82','media82','agenda82','push_subs82','push_keys82','subscriptions82'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop; end $$;
