
create table public.kit_checkout_config (
  singleton boolean primary key default true check(singleton),
  resource_id uuid not null unique references public.resources(id) on delete restrict,
  product_id uuid not null unique,
  organization_id uuid not null,
  checkout_link text not null,
  enabled boolean not null default false
);
create table public.kit_checkout_attempts (
  id uuid primary key,
  token_hash text not null,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  status text not null default 'pending' check(status in ('pending','paid','refunded')),
  order_id uuid unique,
  checkout_id uuid unique,
  paid_at timestamptz
);
alter table public.kit_checkout_config enable row level security;
alter table public.kit_checkout_attempts enable row level security;
revoke all on public.kit_checkout_config,public.kit_checkout_attempts from public,anon,authenticated;
grant select,insert,update on public.kit_checkout_config,public.kit_checkout_attempts to service_role;
create policy "admins read paid kit storage" on storage.objects for select to authenticated using(bucket_id='resource-paid-files' and (select public.is_admin()));
create policy "admins upload paid kit storage" on storage.objects for insert to authenticated with check(bucket_id='resource-paid-files' and (select public.is_admin()));
create policy "admins remove paid kit storage" on storage.objects for delete to authenticated using(bucket_id='resource-paid-files' and (select public.is_admin()));
create function public.kit_file_state() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('resource_id',r.id,'published',r.published,'price',r.price,'currency',r.currency,'price_type',r.price_type,'delivery',r.delivery,'file_path',rc.file_path,'file_name',rc.file_name,'source_size',(select (o.metadata->>'size')::bigint from storage.objects o where o.bucket_id='resource-files' and o.name=rc.file_path),'private_size',(select (o.metadata->>'size')::bigint from storage.objects o where o.bucket_id='resource-paid-files' and o.name=rc.file_path),'private_bucket',(select not public from storage.buckets where id='resource-paid-files')) from public.kit_checkout_config c join public.resources r on r.id=c.resource_id join public.resource_content rc on rc.resource_id=r.id where c.singleton
$$;
revoke execute on function public.kit_file_state() from public,anon,authenticated;
grant execute on function public.kit_file_state() to service_role;
create function public.kit_apply_polar_event(p_body text,p_id text,p_ts text,p_sig text) returns text language plpgsql security invoker set search_path='' as $$
declare s text; k bytea; expected text; payload jsonb; d jsonb; et text; c public.kit_checkout_config%rowtype; ref uuid; oid uuid; cid uuid;
begin
 if p_id is null or p_ts is null or p_sig is null or p_body is null or p_ts !~ '^[0-9]{1,12}$' then return 'invalid'; end if;
 if abs(extract(epoch from now())-p_ts::bigint)>300 then return 'invalid'; end if;
 select decrypted_secret into s from vault.decrypted_secrets where name='torquelabs_kit_polar_webhook';
 if s is null then return 'not_configured'; end if;
 begin k:=decode(regexp_replace(s,'^whsec_',''),'base64'); exception when others then return 'not_configured'; end;
 expected:='v1,'||encode(extensions.hmac(convert_to(p_id||'.'||p_ts||'.'||p_body,'UTF8'),k,'sha256'),'base64');
 if not exists(select 1 from regexp_split_to_table(p_sig,'[[:space:]]+') as v where v=expected) then return 'invalid'; end if;
 payload:=p_body::jsonb; d:=payload->'data'; et:=payload->>'type';
 if et not in ('order.paid','order.refunded') or d is null then return 'ignored'; end if;
 select * into c from public.kit_checkout_config where singleton;
 if d->>'product_id' is distinct from c.product_id::text then return 'ignored'; end if;
 if coalesce(d->>'organization_id',payload->>'organization_id',d->'product'->>'organization_id',c.organization_id::text) <> c.organization_id::text then return 'ignored'; end if;
 begin ref:=(d->'metadata'->>'reference_id')::uuid; oid:=(d->>'id')::uuid; cid:=(d->>'checkout_id')::uuid; exception when invalid_text_representation then return 'ignored'; end;
 if oid is null then return 'ignored'; end if;
 if et='order.refunded' then
   update public.kit_checkout_attempts set status='refunded',order_id=coalesce(order_id,oid),checkout_id=coalesce(checkout_id,cid) where order_id=oid or (id=ref and order_id is null and cid is not null);
   return 'ok';
 end if;
 if ref is null or cid is null or d->>'paid' is distinct from 'true' or d->>'status' is distinct from 'paid' or lower(coalesce(d->>'currency',''))<>'usd' or d->>'subtotal_amount' is distinct from '1900' or d->>'net_amount' is distinct from '1900' or coalesce(d->>'discount_amount','0')<>'0' or d->>'subscription_id' is not null then return 'ignored'; end if;
 update public.kit_checkout_attempts set status='paid',order_id=oid,checkout_id=cid,paid_at=now() where id=ref and status='pending' and created_at>now()-interval '30 days';
 return 'ok';
end $$;
revoke execute on function public.kit_apply_polar_event(text,text,text,text) from public,anon,authenticated;
grant execute on function public.kit_apply_polar_event(text,text,text,text) to service_role;