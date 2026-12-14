-- Dashboard risiko stunting Jawa Barat
-- Supabase: tabel ternormalisasi + RPC publish/read + Realtime signal.
-- Jalankan file ini di Supabase SQL Editor atau melalui Supabase CLI.

create table if not exists public.regions (
  code text primary key,
  name text not null,
  short_name text not null,
  type text not null check (type in ('kabupaten', 'kota'))
);

create table if not exists public.stunting_records (
  region_code text not null references public.regions(code) on delete cascade,
  year smallint not null,
  survey_prevalence double precision,
  program_prevalence double precision,
  recorded_count integer,
  estimated_burden integer,
  program_estimated_burden integer,
  recording_ratio double precision,
  survey_program_gap double precision,
  balita_ditimbang integer,
  bumil integer,
  births integer,
  fe3_coverage double precision,
  fe1_coverage double precision,
  anc_drop14 double precision,
  k1 double precision,
  k4 double precision,
  k6 double precision,
  bblr double precision,
  asi double precision,
  sanitasi double precision,
  diarrhea_per_1000 double precision,
  posyandu_active_pct double precision,
  bidan_per_1000 double precision,
  nakes_per_10k double precision,
  analysis_weight double precision,
  weight_imputed boolean not null default false,
  inputs jsonb not null default '{}'::jsonb,
  flags text[] not null default '{}',
  primary key (region_code, year)
);

create index if not exists stunting_records_year_idx on public.stunting_records (year);

create table if not exists public.province_year (
  year smallint primary key,
  survey_prevalence double precision,
  program_prevalence double precision,
  recorded_count integer,
  estimated_burden integer,
  program_estimated_burden integer,
  recording_ratio double precision,
  survey_program_gap double precision,
  fe3_coverage double precision,
  k1 double precision,
  k4 double precision,
  k6 double precision,
  anc_drop14 double precision,
  bblr double precision,
  asi double precision,
  sanitasi double precision,
  diarrhea_per_1000 double precision,
  posyandu_active_pct double precision,
  bidan_per_1000 double precision,
  nakes_per_10k double precision,
  region_count smallint not null default 0,
  coverage jsonb not null default '{}'::jsonb
);

create table if not exists public.dashboard_meta (
  id smallint primary key default 1 check (id = 1),
  generated_at text not null,
  province text not null,
  region_count smallint not null,
  years smallint[] not null,
  selectable_years smallint[] not null,
  survey_years smallint[] not null,
  analysis_years smallint[] not null,
  default_year smallint not null,
  default_lens text not null check (default_lens in ('survey', 'program')),
  default_determinant text not null,
  thresholds jsonb not null default '{}'::jsonb,
  source_notes text[] not null default '{}'
);

create table if not exists public.quality_report (
  id smallint primary key default 1 check (id = 1),
  datasets jsonb not null default '[]'::jsonb,
  flags jsonb not null default '[]'::jsonb,
  flag_labels jsonb not null default '{}'::jsonb,
  year_coverage jsonb not null default '[]'::jsonb,
  year_notes jsonb not null default '[]'::jsonb,
  caveats text[] not null default '{}'
);

create table if not exists public.data_events (
  id bigint generated always as identity primary key,
  published_at timestamptz not null default now(),
  note text
);

create index if not exists data_events_published_at_idx on public.data_events (published_at desc);

-- ---------------------------------------------------------------------------
-- Baca snapshot dashboard dalam satu request/transaksi.
-- ---------------------------------------------------------------------------
create or replace function public.get_dashboard()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $function$
  select jsonb_build_object(
    'meta', coalesce(
      (
        select jsonb_build_object(
          'generatedAt', generated_at,
          'province', province,
          'regionCount', region_count,
          'years', to_jsonb(years),
          'selectableYears', to_jsonb(selectable_years),
          'surveyYears', to_jsonb(survey_years),
          'analysisYears', to_jsonb(analysis_years),
          'defaultYear', default_year,
          'defaultLens', default_lens,
          'defaultDeterminant', default_determinant,
          'thresholds', thresholds,
          'sourceNotes', to_jsonb(source_notes)
        )
        from public.dashboard_meta
        where id = 1
      ),
      '{}'::jsonb
    ),
    'regions', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'code', code,
            'name', name,
            'shortName', short_name,
            'type', type
          )
          order by code
        )
        from public.regions
      ),
      '[]'::jsonb
    ),
    'records', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'code', region_code,
            'year', year,
            'surveyPrevalence', survey_prevalence,
            'programPrevalence', program_prevalence,
            'recordedCount', recorded_count,
            'estimatedBurden', estimated_burden,
            'programEstimatedBurden', program_estimated_burden,
            'recordingRatio', recording_ratio,
            'surveyProgramGap', survey_program_gap,
            'balitaDitimbang', balita_ditimbang,
            'bumil', bumil,
            'births', births,
            'fe3Coverage', fe3_coverage,
            'fe1Coverage', fe1_coverage,
            'ancDrop14', anc_drop14,
            'k1', k1,
            'k4', k4,
            'k6', k6,
            'bblr', bblr,
            'asi', asi,
            'sanitasi', sanitasi,
            'diarrheaPer1000', diarrhea_per_1000,
            'posyanduActivePct', posyandu_active_pct,
            'bidanPer1000', bidan_per_1000,
            'nakesPer10k', nakes_per_10k,
            'inputs', inputs,
            'flags', to_jsonb(flags),
            'analysisWeight', analysis_weight,
            'weightImputed', weight_imputed
          )
          order by region_code, year
        )
        from public.stunting_records
      ),
      '[]'::jsonb
    ),
    'province', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'year', year,
            'surveyPrevalence', survey_prevalence,
            'programPrevalence', program_prevalence,
            'recordedCount', recorded_count,
            'estimatedBurden', estimated_burden,
            'programEstimatedBurden', program_estimated_burden,
            'recordingRatio', recording_ratio,
            'surveyProgramGap', survey_program_gap,
            'fe3Coverage', fe3_coverage,
            'k1', k1,
            'k4', k4,
            'k6', k6,
            'ancDrop14', anc_drop14,
            'bblr', bblr,
            'asi', asi,
            'sanitasi', sanitasi,
            'diarrheaPer1000', diarrhea_per_1000,
            'posyanduActivePct', posyandu_active_pct,
            'bidanPer1000', bidan_per_1000,
            'nakesPer10k', nakes_per_10k,
            'regionCount', region_count,
            'coverage', coverage
          )
          order by year
        )
        from public.province_year
      ),
      '[]'::jsonb
    ),
    'quality', coalesce(
      (
        select jsonb_build_object(
          'datasets', datasets,
          'flags', flags,
          'flagLabels', flag_labels,
          'yearCoverage', year_coverage,
          'yearNotes', year_notes,
          'caveats', to_jsonb(caveats)
        )
        from public.quality_report
        where id = 1
      ),
      '{}'::jsonb
    )
  );
$function$;

-- ---------------------------------------------------------------------------
-- Publish seluruh dashboard secara atomik. Hanya service role yang boleh.
-- ---------------------------------------------------------------------------
create or replace function public.publish_dashboard(payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $function$
declare
  v_event_id bigint;
  v_region_count integer;
  v_record_count integer;
begin
  if payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'Payload dashboard harus berupa object JSON';
  end if;

  if jsonb_typeof(payload -> 'regions') is distinct from 'array'
     or jsonb_typeof(payload -> 'records') is distinct from 'array'
     or jsonb_typeof(payload -> 'province') is distinct from 'array' then
    raise exception 'Payload harus memiliki array regions, records, dan province';
  end if;

  if jsonb_typeof(payload -> 'meta') is distinct from 'object'
     or jsonb_typeof(payload -> 'quality') is distinct from 'object' then
    raise exception 'Payload harus memiliki object meta dan quality';
  end if;

  v_region_count := jsonb_array_length(payload -> 'regions');
  v_record_count := jsonb_array_length(payload -> 'records');

  if v_region_count = 0 or v_record_count = 0 then
    raise exception 'Payload tidak boleh kosong';
  end if;

  if coalesce((payload -> 'meta' ->> 'regionCount')::integer, -1) <> v_region_count then
    raise exception 'meta.regionCount (%) tidak sama dengan jumlah regions (%)',
      coalesce((payload -> 'meta' ->> 'regionCount')::integer, -1), v_region_count;
  end if;

  if (
    select count(*)
    from jsonb_array_elements(payload -> 'records') as r
  ) <> (
    select count(*)
    from (
      select distinct r ->> 'code', r ->> 'year'
      from jsonb_array_elements(payload -> 'records') as r
    ) as distinct_records
  ) then
    raise exception 'Payload records mengandung duplikat (code, year)';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(payload -> 'records') as r
    where not exists (
      select 1
      from jsonb_array_elements(payload -> 'regions') as g
      where g ->> 'code' = r ->> 'code'
    )
  ) then
    raise exception 'Ada record dengan region code yang tidak terdaftar';
  end if;

  -- Supabase memasang pg_safeupdate: DELETE tanpa WHERE ditolak.
  delete from public.stunting_records where true;
  delete from public.regions where true;
  delete from public.province_year where true;
  delete from public.dashboard_meta where true;
  delete from public.quality_report where true;

  insert into public.regions (code, name, short_name, type)
  select
    r ->> 'code',
    r ->> 'name',
    r ->> 'shortName',
    r ->> 'type'
  from jsonb_array_elements(payload -> 'regions') as r;

  insert into public.stunting_records (
    region_code,
    year,
    survey_prevalence,
    program_prevalence,
    recorded_count,
    estimated_burden,
    program_estimated_burden,
    recording_ratio,
    survey_program_gap,
    balita_ditimbang,
    bumil,
    births,
    fe3_coverage,
    fe1_coverage,
    anc_drop14,
    k1,
    k4,
    k6,
    bblr,
    asi,
    sanitasi,
    diarrhea_per_1000,
    posyandu_active_pct,
    bidan_per_1000,
    nakes_per_10k,
    analysis_weight,
    weight_imputed,
    inputs,
    flags
  )
  select
    r."code",
    r."year",
    r."surveyPrevalence",
    r."programPrevalence",
    r."recordedCount",
    r."estimatedBurden",
    r."programEstimatedBurden",
    r."recordingRatio",
    r."surveyProgramGap",
    r."balitaDitimbang",
    r."bumil",
    r."births",
    r."fe3Coverage",
    r."fe1Coverage",
    r."ancDrop14",
    r."k1",
    r."k4",
    r."k6",
    r."bblr",
    r."asi",
    r."sanitasi",
    r."diarrheaPer1000",
    r."posyanduActivePct",
    r."bidanPer1000",
    r."nakesPer10k",
    r."analysisWeight",
    coalesce(r."weightImputed", false),
    coalesce(r."inputs", '{}'::jsonb),
    coalesce(r."flags", '{}'::text[])
  from jsonb_to_recordset(payload -> 'records') as r(
    "code" text,
    "year" smallint,
    "surveyPrevalence" double precision,
    "programPrevalence" double precision,
    "recordedCount" integer,
    "estimatedBurden" integer,
    "programEstimatedBurden" integer,
    "recordingRatio" double precision,
    "surveyProgramGap" double precision,
    "balitaDitimbang" integer,
    "bumil" integer,
    "births" integer,
    "fe3Coverage" double precision,
    "fe1Coverage" double precision,
    "ancDrop14" double precision,
    "k1" double precision,
    "k4" double precision,
    "k6" double precision,
    "bblr" double precision,
    "asi" double precision,
    "sanitasi" double precision,
    "diarrheaPer1000" double precision,
    "posyanduActivePct" double precision,
    "bidanPer1000" double precision,
    "nakesPer10k" double precision,
    "analysisWeight" double precision,
    "weightImputed" boolean,
    "inputs" jsonb,
    "flags" text[]
  );

  insert into public.province_year (
    year,
    survey_prevalence,
    program_prevalence,
    recorded_count,
    estimated_burden,
    program_estimated_burden,
    recording_ratio,
    survey_program_gap,
    fe3_coverage,
    k1,
    k4,
    k6,
    anc_drop14,
    bblr,
    asi,
    sanitasi,
    diarrhea_per_1000,
    posyandu_active_pct,
    bidan_per_1000,
    nakes_per_10k,
    region_count,
    coverage
  )
  select
    p."year",
    p."surveyPrevalence",
    p."programPrevalence",
    p."recordedCount",
    p."estimatedBurden",
    p."programEstimatedBurden",
    p."recordingRatio",
    p."surveyProgramGap",
    p."fe3Coverage",
    p."k1",
    p."k4",
    p."k6",
    p."ancDrop14",
    p."bblr",
    p."asi",
    p."sanitasi",
    p."diarrheaPer1000",
    p."posyanduActivePct",
    p."bidanPer1000",
    p."nakesPer10k",
    coalesce(p."regionCount", 0),
    coalesce(p."coverage", '{}'::jsonb)
  from jsonb_to_recordset(payload -> 'province') as p(
    "year" smallint,
    "surveyPrevalence" double precision,
    "programPrevalence" double precision,
    "recordedCount" integer,
    "estimatedBurden" integer,
    "programEstimatedBurden" integer,
    "recordingRatio" double precision,
    "surveyProgramGap" double precision,
    "fe3Coverage" double precision,
    "k1" double precision,
    "k4" double precision,
    "k6" double precision,
    "ancDrop14" double precision,
    "bblr" double precision,
    "asi" double precision,
    "sanitasi" double precision,
    "diarrheaPer1000" double precision,
    "posyanduActivePct" double precision,
    "bidanPer1000" double precision,
    "nakesPer10k" double precision,
    "regionCount" smallint,
    "coverage" jsonb
  );

  insert into public.dashboard_meta (
    id,
    generated_at,
    province,
    region_count,
    years,
    selectable_years,
    survey_years,
    analysis_years,
    default_year,
    default_lens,
    default_determinant,
    thresholds,
    source_notes
  )
  select
    1,
    coalesce(m."generatedAt", now()::text),
    coalesce(m."province", 'Jawa Barat'),
    coalesce(m."regionCount", v_region_count::smallint),
    coalesce(m."years", '{}'::smallint[]),
    coalesce(m."selectableYears", '{}'::smallint[]),
    coalesce(m."surveyYears", '{}'::smallint[]),
    coalesce(m."analysisYears", '{}'::smallint[]),
    coalesce(m."defaultYear", 2023::smallint),
    coalesce(m."defaultLens", 'survey'),
    coalesce(m."defaultDeterminant", 'sanitasi'),
    coalesce(m."thresholds", '{}'::jsonb),
    coalesce(m."sourceNotes", '{}'::text[])
  from jsonb_to_record(payload -> 'meta') as m(
    "generatedAt" text,
    "province" text,
    "regionCount" smallint,
    "years" smallint[],
    "selectableYears" smallint[],
    "surveyYears" smallint[],
    "analysisYears" smallint[],
    "defaultYear" smallint,
    "defaultLens" text,
    "defaultDeterminant" text,
    "thresholds" jsonb,
    "sourceNotes" text[]
  );

  insert into public.quality_report (
    id,
    datasets,
    flags,
    flag_labels,
    year_coverage,
    year_notes,
    caveats
  )
  select
    1,
    coalesce(q."datasets", '[]'::jsonb),
    coalesce(q."flags", '[]'::jsonb),
    coalesce(q."flagLabels", '{}'::jsonb),
    coalesce(q."yearCoverage", '[]'::jsonb),
    coalesce(q."yearNotes", '[]'::jsonb),
    coalesce(q."caveats", '{}'::text[])
  from jsonb_to_record(payload -> 'quality') as q(
    "datasets" jsonb,
    "flags" jsonb,
    "flagLabels" jsonb,
    "yearCoverage" jsonb,
    "yearNotes" jsonb,
    "caveats" text[]
  );

  insert into public.data_events (note)
  values ('publish ' || coalesce(payload -> 'meta' ->> 'generatedAt', now()::text))
  returning id into v_event_id;

  return jsonb_build_object(
    'ok', true,
    'eventId', v_event_id,
    'regions', v_region_count,
    'records', v_record_count
  );
end;
$function$;

-- ---------------------------------------------------------------------------
-- RLS: publik hanya boleh membaca.
-- ---------------------------------------------------------------------------
alter table public.regions enable row level security;
alter table public.stunting_records enable row level security;
alter table public.province_year enable row level security;
alter table public.dashboard_meta enable row level security;
alter table public.quality_report enable row level security;
alter table public.data_events enable row level security;

drop policy if exists "public read regions" on public.regions;
create policy "public read regions"
  on public.regions for select to anon, authenticated using (true);

drop policy if exists "public read stunting records" on public.stunting_records;
create policy "public read stunting records"
  on public.stunting_records for select to anon, authenticated using (true);

drop policy if exists "public read province year" on public.province_year;
create policy "public read province year"
  on public.province_year for select to anon, authenticated using (true);

drop policy if exists "public read dashboard meta" on public.dashboard_meta;
create policy "public read dashboard meta"
  on public.dashboard_meta for select to anon, authenticated using (true);

drop policy if exists "public read quality report" on public.quality_report;
create policy "public read quality report"
  on public.quality_report for select to anon, authenticated using (true);

drop policy if exists "public read data events" on public.data_events;
create policy "public read data events"
  on public.data_events for select to anon, authenticated using (true);

revoke all on table public.regions from anon, authenticated;
revoke all on table public.stunting_records from anon, authenticated;
revoke all on table public.province_year from anon, authenticated;
revoke all on table public.dashboard_meta from anon, authenticated;
revoke all on table public.quality_report from anon, authenticated;
revoke all on table public.data_events from anon, authenticated;

grant select on table public.regions to anon, authenticated;
grant select on table public.stunting_records to anon, authenticated;
grant select on table public.province_year to anon, authenticated;
grant select on table public.dashboard_meta to anon, authenticated;
grant select on table public.quality_report to anon, authenticated;
grant select on table public.data_events to anon, authenticated;

grant all on table public.regions to service_role;
grant all on table public.stunting_records to service_role;
grant all on table public.province_year to service_role;
grant all on table public.dashboard_meta to service_role;
grant all on table public.quality_report to service_role;
grant all on table public.data_events to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke all on function public.publish_dashboard(jsonb) from public;
revoke all on function public.publish_dashboard(jsonb) from anon, authenticated;
grant execute on function public.publish_dashboard(jsonb) to service_role;

revoke all on function public.get_dashboard() from public;
grant execute on function public.get_dashboard() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Realtime: satu event per publish.
-- ---------------------------------------------------------------------------
do $block$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'data_events'
     ) then
    execute 'alter publication supabase_realtime add table public.data_events';
  end if;
end;
$block$;
