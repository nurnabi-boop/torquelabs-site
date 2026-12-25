-- Additive configuration. Existing resource rows retain their delivery settings.
alter table public.resources add column if not exists social_access jsonb not null default '{}'::jsonb
  check (jsonb_typeof(social_access) = 'object');

create schema if not exists torque_social;
revoke all on schema torque_social from public, anon, authenticated;
create table if not exists torque_social.events (
  resource_id uuid not null references public.resources(id) on delete cascade,
  source text not null check (source in ('facebook','x','instagram','direct')),
  visitor uuid not null,
  event text not null check (event in ('visit','post_valid','post_invalid','like_click','repost_click','follow_click','claim')),
  created_at timestamptz not null default now(),
  primary key (resource_id, source, visitor, event)
);
alter table torque_social.events enable row level security;
revoke all on torque_social.events from public, anon, authenticated;

-- Public, narrowly scoped endpoint for anonymous session-based analytics.
-- URLs, emails, IP addresses and social identities are not recorded here.
create or replace function public.record_resource_social_event(p_resource uuid, p_source text, p_visitor uuid, p_event text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_visitor is null or p_source is null or p_source not in ('facebook','x','instagram','direct')
    or p_event is null or p_event not in ('visit','post_valid','post_invalid','like_click','repost_click','follow_click') then
    raise exception 'Invalid event';
  end if;
  if p_source = 'direct' and p_event <> 'visit' then raise exception 'Invalid event'; end if;
  if not exists (select 1 from public.resources where id = p_resource and published) then return; end if;
  insert into torque_social.events(resource_id,source,visitor,event) values (p_resource,p_source,p_visitor,p_event)
  on conflict do nothing;
end;
$$;
revoke all on function public.record_resource_social_event(uuid,text,uuid,text) from public;
grant execute on function public.record_resource_social_event(uuid,text,uuid,text) to anon, authenticated;

-- Claim a published, downloadable resource using the existing delivery and lead
-- data. Serialize claims for a resource/email to avoid duplicate counts.
create or replace function public.claim_resource_with_source(p_resource uuid, p_name text, p_email text, p_source text, p_visitor uuid)
returns json language plpgsql security definer set search_path = '' as $$
declare
  r public.resources;
  c public.resource_content;
  sw boolean;
  normalized_email text := lower(btrim(p_email));
begin
  if p_source is null or p_source not in ('facebook','x','instagram','direct') or p_visitor is null then
    raise exception 'Invalid source';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 200
    or normalized_email is null or length(normalized_email) > 254 or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Please provide your correct email and name.';
  end if;
  select * into r from public.resources where id = p_resource and published;
  if not found then raise exception 'This resource is not available.'; end if;
  if r.price_type = 'paid' or r.delivery not in ('link','file','text') then raise exception 'This resource can''t be downloaded.'; end if;
  select * into c from public.resource_content where resource_id = r.id;
  if not found or (r.delivery = 'link' and coalesce(c.link_url,'') !~* '^https?://[^[:space:]]+$')
    or (r.delivery = 'file' and coalesce(c.file_path,'') = '')
    or (r.delivery = 'text' and coalesce(c.body,'') = '') then
    raise exception 'This resource is not ready.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(r.id::text || ':' || normalized_email, 0));
  if not exists (select 1 from public.leads where resource_id = r.id and kind = 'download' and lower(btrim(email)) = normalized_email) then
    insert into public.leads(name,email,resource_id,kind) values (btrim(p_name),normalized_email,r.id,'download');
    update public.resources set download_count = download_count + 1 where id = r.id;
    insert into torque_social.events(resource_id,source,visitor,event) values (r.id,p_source,pg_catalog.gen_random_uuid(),'claim')
    on conflict do nothing;
  end if;
  sw := lower(btrim(coalesce(r.category,''))) = 'software';
  return json_build_object('delivery', r.delivery, 'link_url', c.link_url, 'file_path', c.file_path, 'file_name', c.file_name, 'body', c.body, 'title', r.title,
    'guide_path', case when sw then c.guide_path end, 'guide_name', case when sw then c.guide_name end);
end;
$$;
revoke all on function public.claim_resource_with_source(uuid,text,text,text,uuid) from public;
grant execute on function public.claim_resource_with_source(uuid,text,text,text,uuid) to anon, authenticated;

-- Only existing admins may read aggregated analytics.
create or replace function public.resource_social_stats(p_resource uuid)
returns table(source text, event text, total bigint) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  return query select e.source,e.event,count(*) from torque_social.events e where e.resource_id = p_resource group by e.source,e.event;
end;
$$;
revoke all on function public.resource_social_stats(uuid) from public, anon;
grant execute on function public.resource_social_stats(uuid) to authenticated;
