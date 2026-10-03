-- Keep leases authoritative in PostgreSQL, including after a timed-out request resumes.
create function public.advance_generation(p_job uuid, p_lease uuid, p_state text,
  p_error text, p_release boolean)
returns boolean language plpgsql set search_path = '' as $$
declare changed integer;
begin
  if p_state is not null and p_state not in ('queued','running','saving','failed')
    then raise exception 'Invalid generation transition'; end if;
  update public.jobs set state=coalesce(p_state,state), error_code=p_error,
    lease_token=case when p_release then null else lease_token end,
    leased_until=case when p_release then null else leased_until end,
    updated_at=now()
  where id=p_job and lease_token=p_lease and leased_until > now()
    and state in ('queued','running','saving')
    and (p_state is null or (
      not (state='running' and p_state='queued')
      and not (state='saving' and p_state in ('queued','running'))));
  get diagnostics changed = row_count;
  return changed=1;
end $$;
revoke all on function public.advance_generation(uuid,uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.advance_generation(uuid,uuid,text,text,boolean) to service_role;

create or replace function public.complete_generation(p_job uuid, p_lease uuid, p_path text,
  p_bytes bigint, p_width integer, p_height integer, p_duration numeric, p_hash text)
returns boolean language plpgsql set search_path = '' as $$
declare j public.jobs;
begin
  select * into j from public.jobs where id=p_job for update;
  if not found or j.lease_token is distinct from p_lease or j.state <> 'saving'
    or j.leased_until is null or j.leased_until <= now() then return false; end if;
  insert into public.assets(id,project_id,kind,path,status,source,content_type,bytes,width,height,duration_seconds,sha256)
    values(j.id,j.project_id,'video',p_path,'ready','fal request ' || j.request_id,'video/mp4',p_bytes,p_width,p_height,p_duration,p_hash);
  update public.jobs set state='succeeded',output_asset_id=j.id,error_code=null,lease_token=null,leased_until=null,updated_at=now()
    where id=j.id;
  return true;
end $$;

-- A slow/uncertain job must remain recoverable even after 30 newer terminal attempts.
-- Invoker rights retain the existing owner RLS; no owner argument or SECURITY DEFINER.
create function public.project_jobs(p_project uuid)
returns setof public.jobs language sql stable set search_path = '' as $$
  with recent as (
    select id from public.jobs where project_id=p_project order by created_at desc,id desc limit 30
  )
  select j.* from public.jobs j where j.project_id=p_project
    and (j.id in (select id from recent) or j.state in ('submitting','submission_unknown','queued','running','saving'))
  order by j.created_at desc,j.id desc;
$$;
revoke all on function public.project_jobs(uuid) from public,anon;
grant execute on function public.project_jobs(uuid) to authenticated,service_role;
