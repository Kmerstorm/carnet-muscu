-- Copie des relations existantes. Rejouable : ne copie que ce qui manque.
insert into public.coach_profiles82(coach,name,photo)
 select e.key::uuid, coalesce(nullif(btrim(left(e.value->>'name',60)),''),'Mon coach'), coalesce(e.value->>'photo','') from public.serv72_state s, jsonb_each(coalesce(s.payload->'profiles','{}')) e join auth.users u on u.id::text=e.key on conflict do nothing;
insert into public.links82(id,coach,athlete,coach_name,name,status,invite,invite_until,form,share,notes,food,created_at,joined_at)
 select (r->>'id')::uuid,uo.id,um.id,coalesce(r->>'coach','Mon coach'),left(r->>'name',70),case when um.id is null then 'pending' else 'active' end,(r->>'invite')::uuid,to_timestamp((r->>'until')::numeric/1000),r->'form',coalesce((r->>'share')::boolean,false),r->>'notes',r->'food',
  to_timestamp((r->>'until')::numeric/1000)-interval '7 days',case when um.id is not null then to_timestamp((r->>'until')::numeric/1000)-interval '7 days' end
 from public.serv72_state s, jsonb_array_elements(s.payload->'rows') r join auth.users uo on uo.id::text=r->>'owner' left join auth.users um on um.id::text=r->>'member'
 where (r->>'member') is null or um.id is not null on conflict do nothing;
insert into public.assignments82(id,link,version,plan,accepted_at,created_at)
 select (a->>'key')::uuid,(r->>'id')::uuid,coalesce((a->>'version')::int,1),a-'key'-'time'-'version'-'accepted',to_timestamp((a->>'accepted')::numeric/1000),to_timestamp((a->>'time')::numeric/1000)
 from public.serv72_state s, jsonb_array_elements(s.payload->'rows') r, lateral (select r->'assignment' a where r ? 'assignment' union all select jsonb_array_elements(coalesce(r->'versions','[]'))) x
 where exists(select 1 from public.links82 l where l.id=(r->>'id')::uuid) on conflict do nothing;
insert into public.messages82(link,kind,by_role,body,week,created_at)
 select (r->>'id')::uuid,x.kind,x.m->>'by',left(x.m->>'msg',6000),x.m->>'week',to_timestamp((x.m->>'time')::numeric/1000)
 from public.serv72_state s, jsonb_array_elements(s.payload->'rows') r, lateral (select 'chat' kind,jsonb_array_elements(coalesce(r->'chat','[]')) m union all select 'feedback',jsonb_array_elements(coalesce(r->'feedback','[]'))) x
 where exists(select 1 from public.links82 l where l.id=(r->>'id')::uuid) and not exists(select 1 from public.messages82 z where z.link=(r->>'id')::uuid)
 order by (x.m->>'time')::numeric;
insert into public.logs82(link,session,assignment,name,msg,volume,at)
 select (r->>'id')::uuid,g->>'id',(g->>'key')::uuid,g->>'name',g->>'msg',(g->>'volume')::numeric,to_timestamp((g->>'time')::numeric/1000) from public.serv72_state s, jsonb_array_elements(s.payload->'rows') r, jsonb_array_elements(coalesce(r->'logs','[]')) g
 where exists(select 1 from public.links82 l where l.id=(r->>'id')::uuid) on conflict do nothing;
insert into public.media82(id,link,by_role,path,is_image,msg,review,valid,created_at)
 select (d->>'id')::uuid,(r->>'id')::uuid,d->>'by',d->>'path',coalesce((d->>'image')::boolean,false),d->>'msg',d->'review',(d->>'valid')::boolean,to_timestamp((d->>'time')::numeric/1000) from public.serv72_state s, jsonb_array_elements(s.payload->'rows') r, jsonb_array_elements(coalesce(r->'media','[]')) d
 where d->>'path' is not null and exists(select 1 from public.links82 l where l.id=(r->>'id')::uuid) on conflict do nothing;
insert into public.agenda82(coach,events) select e.key::uuid,e.value from public.serv72_state s, jsonb_each(coalesce(s.payload->'agenda','{}')) e join auth.users u on u.id::text=e.key on conflict do nothing;
insert into public.push_keys82(id,keys) select 1,s.payload->'notifications'->'keys' from public.serv72_state s where s.payload->'notifications' ? 'keys' on conflict do nothing;
insert into public.push_subs82(endpoint,owner,sub) select x->>'endpoint',e.key::uuid,x from public.serv72_state s, jsonb_each(coalesce(s.payload->'notifications'->'subs','{}')) e join auth.users u on u.id::text=e.key, jsonb_array_elements(e.value) x on conflict do nothing;
