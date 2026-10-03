-- M1: all writes use server-only RPCs; authenticated users receive owner-scoped reads.
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  title text not null check (length(title) between 1 and 120),
  version integer not null default 0,
  updated_at timestamptz not null default now()
);
create table public.project_revisions (
  project_id uuid not null references public.projects(id),
  version integer not null check (version > 0),
  document jsonb not null check (jsonb_typeof(document) = 'object'),
  created_at timestamptz not null default now(),
  primary key (project_id, version)
);
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id),
  kind text not null check (kind in ('character','product','start_frame','video')),
  path text not null unique,
  status text not null default 'pending' check (status in ('pending','ready')),
  source text not null check (length(source) between 1 and 500),
  parent_ids uuid[] not null default '{}',
  content_type text not null,
  bytes bigint not null default 0 check (bytes between 0 and 52428800),
  width integer, height integer, duration_seconds numeric,
  sha256 text,
  created_at timestamptz not null default now()
);
create table public.sprint_budget (
  id boolean primary key default true check (id),
  limit_microusd bigint not null default 20000000 check (limit_microusd = 20000000),
  protected_microusd bigint not null default 3000000 check (protected_microusd >= 0),
  external_microusd bigint not null default 0 check (external_microusd >= 0)
);
insert into public.sprint_budget(id) values(true);
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id),
  revision integer not null,
  position integer not null check (position between 1 and 3),
  idempotency_key uuid not null,
  fingerprint text not null,
  snapshot jsonb not null,
  model text not null,
  state text not null default 'submitting' check (state in ('submitting','submission_unknown','queued','running','saving','succeeded','failed')),
  request_id text unique, status_url text, result_url text,
  reserved_microusd bigint not null check (reserved_microusd > 0),
  actual_microusd bigint check (actual_microusd >= 0),
  output_asset_id uuid references public.assets(id),
  error_code text,
  lease_token uuid, leased_until timestamptz,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, idempotency_key),
  foreign key(project_id, revision) references public.project_revisions(project_id, version)
);
create index projects_owner on public.projects(owner_id, updated_at desc);
create index assets_project on public.assets(project_id);
create index jobs_project on public.jobs(project_id, created_at desc);
create unique index jobs_one_active_shot on public.jobs(project_id, position)
  where state in ('submitting','submission_unknown','queued','running','saving');

alter table public.projects enable row level security;
alter table public.project_revisions enable row level security;
alter table public.assets enable row level security;
alter table public.jobs enable row level security;
alter table public.sprint_budget enable row level security;
create policy project_read on public.projects for select to authenticated using (owner_id = (select auth.uid()));
create policy revision_read on public.project_revisions for select to authenticated using (
  exists(select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));
create policy asset_read on public.assets for select to authenticated using (
  exists(select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));
create policy job_read on public.jobs for select to authenticated using (
  exists(select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));
revoke all on public.projects, public.project_revisions, public.assets, public.jobs, public.sprint_budget from anon, authenticated;
grant select on public.projects, public.project_revisions, public.assets, public.jobs to authenticated;
grant all on public.projects, public.project_revisions, public.assets, public.jobs, public.sprint_budget to service_role;

create function public.save_project(p_owner uuid, p_id uuid, p_expected integer, p_document jsonb)
returns public.projects language plpgsql set search_path = '' as $$
declare p public.projects; ref text;
begin
  if p_expected = 0 then
    insert into public.projects(id, owner_id, title) values(p_id, p_owner, p_document->>'title');
  end if;
  select * into p from public.projects where id = p_id and owner_id = p_owner for update;
  if not found then raise exception 'OVA_ACCESS'; end if;
  if p.version <> p_expected then raise exception 'OVA_CONFLICT'; end if;
  -- Referenced assets must be verified and belong to this project, even for server-side writes.
  for ref in
    select jsonb_array_elements_text(p_document #> '{bible,character,reference_asset_ids}')
    union all select jsonb_array_elements_text(p_document #> '{bible,product,reference_asset_ids}')
    union all select item->>'start_frame_asset_id' from jsonb_array_elements(p_document->'shots') item
  loop
    if ref is not null and not exists(select 1 from public.assets where id = ref::uuid and project_id = p_id and status = 'ready')
    then raise exception 'OVA_ASSET'; end if;
  end loop;
  insert into public.project_revisions(project_id, version, document) values(p_id, p.version+1, p_document);
  update public.projects set title = p_document->>'title', version = p.version+1, updated_at = now() where id = p_id returning * into p;
  return p;
end $$;

create function public.reserve_generation(p_owner uuid, p_project uuid, p_revision integer, p_position integer,
  p_key uuid, p_fingerprint text, p_snapshot jsonb, p_model text, p_cost bigint)
returns jsonb language plpgsql set search_path = '' as $$
declare p public.projects; j public.jobs; b public.sprint_budget; total bigint; doc jsonb; frame uuid; char_ref text; prod_ref text;
begin
  select * into p from public.projects where id = p_project and owner_id = p_owner for update;
  if not found then raise exception 'OVA_ACCESS'; end if;
  select * into j from public.jobs where project_id = p_project and idempotency_key = p_key;
  if found then
    if j.fingerprint <> p_fingerprint then raise exception 'OVA_KEY'; end if;
    return jsonb_build_object('created', false, 'job', to_jsonb(j));
  end if;
  if p.version <> p_revision then raise exception 'OVA_CONFLICT'; end if;
  if p_model <> 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video' or p_cost not between 1 and 2000000
  then raise exception 'Invalid generation configuration'; end if;
  if exists(select 1 from public.jobs where project_id = p_project and position = p_position and state in ('submitting','submission_unknown','queued','running','saving'))
  then raise exception 'OVA_ACTIVE'; end if;
  select document into doc from public.project_revisions where project_id = p_project and version = p_revision;
  frame := (doc->'shots'->(p_position-1)->>'start_frame_asset_id')::uuid;
  if frame is null or not exists(select 1 from public.assets where id = frame and project_id = p_project and kind = 'start_frame' and status = 'ready')
  then raise exception 'OVA_ASSET'; end if;
  if jsonb_array_length(doc #> '{bible,character,reference_asset_ids}') = 0 or jsonb_array_length(doc #> '{bible,product,reference_asset_ids}') = 0
  then raise exception 'OVA_ASSET'; end if;
  for char_ref in select jsonb_array_elements_text(doc #> '{bible,character,reference_asset_ids}') loop
    if not exists(select 1 from public.assets a, public.assets f where a.id = char_ref::uuid and a.kind = 'character' and a.status = 'ready' and a.project_id = p_project and f.id = frame and a.id = any(f.parent_ids))
    then raise exception 'OVA_ASSET'; end if;
  end loop;
  for prod_ref in select jsonb_array_elements_text(doc #> '{bible,product,reference_asset_ids}') loop
    if not exists(select 1 from public.assets a, public.assets f where a.id = prod_ref::uuid and a.kind = 'product' and a.status = 'ready' and a.project_id = p_project and f.id = frame and a.id = any(f.parent_ids))
    then raise exception 'OVA_ASSET'; end if;
  end loop;
  select * into b from public.sprint_budget where id for update;
  select coalesce(sum(coalesce(actual_microusd,reserved_microusd)),0) + b.external_microusd into total from public.jobs;
  if total + p_cost > b.limit_microusd - b.protected_microusd then raise exception 'OVA_BUDGET'; end if;
  insert into public.jobs(project_id,revision,position,idempotency_key,fingerprint,snapshot,model,reserved_microusd)
    values(p_project,p_revision,p_position,p_key,p_fingerprint,p_snapshot,p_model,p_cost) returning * into j;
  return jsonb_build_object('created',true,'job',to_jsonb(j));
end $$;

create function public.claim_job(p_owner uuid, p_job uuid)
returns jsonb language plpgsql set search_path = '' as $$
declare j public.jobs;
begin
  select j1.* into j from public.jobs j1 join public.projects p on p.id=j1.project_id
    where j1.id=p_job and p.owner_id=p_owner for update of j1;
  if not found then raise exception 'OVA_ACCESS'; end if;
  if j.state = 'submitting' and j.updated_at < now() - interval '1 minute' then
    update public.jobs set state='submission_unknown', error_code='submission_unconfirmed', updated_at=now() where id=j.id;
    return null;
  end if;
  if j.state not in ('queued','running','saving') or j.leased_until > now()
    or j.last_synced_at > now() - interval '5 seconds' then return null; end if;
  update public.jobs set lease_token=gen_random_uuid(), leased_until=now()+interval '90 seconds', last_synced_at=now()
    where id=j.id returning * into j;
  return to_jsonb(j);
end $$;

create function public.budget_status()
returns jsonb language sql set search_path = '' as $$
  select jsonb_build_object('limit', b.limit_microusd, 'protected', b.protected_microusd,
    'committed', coalesce(sum(coalesce(j.actual_microusd,j.reserved_microusd)),0)+b.external_microusd,
    'confirmed', coalesce(sum(j.actual_microusd),0)+b.external_microusd)
  from public.sprint_budget b left join public.jobs j on true where b.id
  group by b.limit_microusd,b.protected_microusd,b.external_microusd;
$$;

revoke all on function public.save_project(uuid,uuid,integer,jsonb) from public, anon, authenticated;
revoke all on function public.reserve_generation(uuid,uuid,integer,integer,uuid,text,jsonb,text,bigint) from public, anon, authenticated;
revoke all on function public.claim_job(uuid,uuid) from public, anon, authenticated;
revoke all on function public.budget_status() from public, anon, authenticated;
grant execute on function public.save_project(uuid,uuid,integer,jsonb) to service_role;
grant execute on function public.reserve_generation(uuid,uuid,integer,integer,uuid,text,jsonb,text,bigint) to service_role;
grant execute on function public.claim_job(uuid,uuid) to service_role;
grant execute on function public.budget_status() to service_role;
