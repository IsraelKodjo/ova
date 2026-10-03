-- A storage copy can be retried; attaching it to the job is one transaction.
create function public.complete_generation(p_job uuid, p_lease uuid, p_path text,
  p_bytes bigint, p_width integer, p_height integer, p_duration numeric, p_hash text)
returns boolean language plpgsql set search_path = '' as $$
declare j public.jobs;
begin
  select * into j from public.jobs where id=p_job for update;
  if not found or j.lease_token is distinct from p_lease or j.state <> 'saving' then return false; end if;
  insert into public.assets(id,project_id,kind,path,status,source,content_type,bytes,width,height,duration_seconds,sha256)
    values(j.id,j.project_id,'video',p_path,'ready','fal request ' || j.request_id,'video/mp4',p_bytes,p_width,p_height,p_duration,p_hash);
  update public.jobs set state='succeeded',output_asset_id=j.id,error_code=null,lease_token=null,leased_until=null,updated_at=now()
    where id=j.id;
  return true;
end $$;
revoke all on function public.complete_generation(uuid,uuid,text,bigint,integer,integer,numeric,text) from public, anon, authenticated;
grant execute on function public.complete_generation(uuid,uuid,text,bigint,integer,integer,numeric,text) to service_role;
