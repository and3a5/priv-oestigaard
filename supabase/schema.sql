-- Database for Østigård. Lim inn i SQL Editor i Supabase og kjør én gang.
-- Legg så inn familien nederst, med e-postadressene de skal logge inn med.

create table if not exists medlem (epost text primary key, navn text);
alter table medlem enable row level security;

create or replace function er_medlem() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from medlem where lower(epost) = lower(auth.jwt() ->> 'email')) $$;

create table if not exists skifte (
  id text primary key,
  navn text, vekst text, notat text,
  endret timestamptz not null default now()
);

create table if not exists saaing (
  id uuid primary key default gen_random_uuid(),
  skifte_id text not null,
  dato date not null,
  vekst text not null,
  sort text,
  forgrode text,
  saamengde numeric,
  jordarbeid text,
  laglighet text,
  hvorfor text,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

create table if not exists gjodsling (
  id uuid primary key default gen_random_uuid(),
  skifte_id text not null,
  dato date not null,
  vare text not null,
  areal numeric not null,
  mengde numeric not null,
  n_pst numeric not null,
  p_pst numeric not null,
  metode text,
  hvorfor text,
  kg_n numeric generated always as (areal * mengde * n_pst / 100) stored,
  kg_p numeric generated always as (areal * mengde * p_pst / 100) stored,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

create table if not exists sproyting (
  id uuid primary key default gen_random_uuid(),
  skifte_id text not null,
  dato date not null,
  klokka time,
  middel text not null,
  dose text not null,
  areal numeric not null,
  vekst text not null,
  bbch text,
  skadegjorer text not null,
  vind numeric,
  vannavstand numeric,
  utfort_av text,
  virkning text,
  hvorfor text,
  eppo text,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

create table if not exists hosting (
  id uuid primary key default gen_random_uuid(),
  skifte_id text not null,
  dato date not null,
  slag text not null,
  areal numeric not null,
  kg numeric,
  vann numeric,
  baller numeric,
  legde numeric,
  kjoreforhold text,
  hvorfor text,
  kg_15 numeric generated always as (kg * (100 - vann) / 85) stored,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

create table if not exists levering (
  id uuid primary key default gen_random_uuid(),
  dato date not null,
  vekst text not null,
  mottaker text,
  seddel text,
  kg numeric not null,
  vann numeric not null,
  hl_vekt numeric,
  pris numeric,
  torketrekk numeric,
  oppgjor numeric,
  kg_15 numeric generated always as (kg * (100 - vann) / 85) stored,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

create table if not exists jordprove (
  id uuid primary key default gen_random_uuid(),
  skifte_id text not null,
  dato date not null,
  jordart text not null,
  mold numeric,
  ph numeric not null,
  p_al numeric not null,
  k_al numeric,
  mg_al numeric,
  sted text,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

create table if not exists jordarbeid (
  id uuid primary key default gen_random_uuid(),
  skifte_id text not null,
  dato date not null,
  tiltak text not null,
  detalj text,
  kostnad numeric,
  hvorfor text,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

create table if not exists observasjon (
  id uuid primary key default gen_random_uuid(),
  skifte_id text not null,
  dato date not null,
  tema text not null,
  tekst text not null,
  hvorfor text,
  lagt_inn_av text default (auth.jwt() ->> 'email'),
  opprettet timestamptz not null default now()
);

-- Bare familien får lese og skrive
do $$ declare t text; begin
  foreach t in array array['skifte','saaing','gjodsling','sproyting','hosting','levering','jordprove','jordarbeid','observasjon'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists familien on %I', t);
    execute format('create policy familien on %I for all to authenticated using (er_medlem()) with check (er_medlem())', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

-- Nyttige oversikter
create or replace view avling_per_skifte with (security_invoker = true) as
select skifte_id, extract(year from dato)::int as aar, slag, sum(kg_15) as kg_15, sum(areal) as dekar,
       round(sum(kg_15) / nullif(sum(areal), 0)) as kg_per_daa, sum(baller) as baller
from hosting group by 1, 2, 3;

create or replace view gjodselregnskap with (security_invoker = true) as
select skifte_id, extract(year from dato)::int as aar, round(sum(kg_n), 1) as kg_n, round(sum(kg_p), 1) as kg_p
from gjodsling group by 1, 2;
grant select on avling_per_skifte, gjodselregnskap to authenticated;

-- insert into medlem (epost, navn) values ('deg@eksempel.no', 'Andreas'), ('far@eksempel.no', 'Far');
