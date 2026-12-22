create or replace function public.ms82(t timestamptz) returns bigint language sql immutable set search_path='' as $$ select (extract(epoch from t)*1000)::bigint $$;

create or replace function public.row82(l public.links82, pro boolean) returns jsonb language sql stable set search_path='' as $$
 select jsonb_strip_nulls(jsonb_build_object(
  'id',l.id,'name',l.name,'linked',l.status='active' or (l.status='ended' and l.athlete is not null),
  'coach',coalesce(p.name,l.coach_name),'coachPhoto',case when pro then null else nullif(p.photo,'') end,
  'until',public.ms82(l.invite_until),'form',l.form,'share',l.share,'food',l.food,'live',l.live,
  'joined',public.ms82(l.joined_at),'ended',public.ms82(l.ended_at),
  'notes',case when pro then l.notes end,'invite',case when pro and l.status='pending' then l.invite end,
  'week',(select m.week from public.messages82 m where m.link=l.id and m.kind='feedback' and m.by_role='premium' and m.week is not null order by m.id desc limit 1),
  'assignment',(select a.plan||jsonb_strip_nulls(jsonb_build_object('key',a.id,'version',a.version,'time',public.ms82(a.created_at),'accepted',public.ms82(a.accepted_at))) from public.assignments82 a where a.link=l.id order by a.version desc limit 1),
  'versions',case when pro then (select jsonb_agg(v.j order by v.version desc) from (select a.version,a.plan||jsonb_build_object('key',a.id,'version',a.version,'time',public.ms82(a.created_at)) j from public.assignments82 a where a.link=l.id order by a.version desc offset 1 limit 24) v) end))
 ||jsonb_build_object(
  'feedback',coalesce((select jsonb_agg(x.j order by x.id) from (select m.id,jsonb_strip_nulls(jsonb_build_object('by',m.by_role,'time',public.ms82(m.created_at),'msg',m.body,'week',m.week)) j from public.messages82 m where m.link=l.id and m.kind='feedback' order by m.id desc limit 120) x),'[]'::jsonb),
  'chat',coalesce((select jsonb_agg(x.j order by x.id) from (select m.id,jsonb_build_object('by',m.by_role,'time',public.ms82(m.created_at),'msg',m.body) j from public.messages82 m where m.link=l.id and m.kind='chat' order by m.id desc limit 150) x),'[]'::jsonb),
  'logs',coalesce((select jsonb_agg(x.j order by x.at desc) from (select g.at,jsonb_build_object('id',g.session,'key',g.assignment,'msg',g.msg,'time',public.ms82(g.at),'volume',g.volume,'name',g.name) j from public.logs82 g where g.link=l.id order by g.at desc limit 365) x),'[]'::jsonb),
  'media',coalesce((select jsonb_agg(x.j order by x.created_at desc) from (select d.created_at,jsonb_strip_nulls(jsonb_build_object('id',d.id,'by',d.by_role,'image',d.is_image,'time',public.ms82(d.created_at),'msg',d.msg,'review',d.review,'valid',d.valid)) j from public.media82 d where d.link=l.id order by d.created_at desc limit 20) x),'[]'::jsonb))
 from (select 1) one left join public.coach_profiles82 p on p.coach=l.coach $$;

create or replace function public.read82(uid uuid, pro boolean) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('role',case when pro then 'coach' else 'premium' end,
  'rows',coalesce((select jsonb_agg(public.row82(l,pro) order by l.created_at) from public.links82 l where case when pro then l.coach=uid and l.status<>'ended' else l.athlete=uid and l.status='active' end),'[]'::jsonb),
  'past',case when pro then '[]'::jsonb else coalesce((select jsonb_agg(public.row82(l,false) order by l.ended_at desc) from (select * from public.links82 where athlete=uid and status='ended' order by ended_at desc limit 10) l),'[]'::jsonb) end)
 ||case when pro then jsonb_build_object('profile',(select jsonb_build_object('name',name,'photo',photo) from public.coach_profiles82 where coach=uid),'agenda',coalesce((select events from public.agenda82 where coach=uid),'[]'::jsonb)) else '{}'::jsonb end $$;

-- Une opération = une transaction. Les refus sont levés avec un message lisible (code P0001).
create or replace function public.write82(uid uuid, pro boolean, op text, q jsonb) returns jsonb language plpgsql set search_path='' as $$
declare l public.links82; v int; k uuid; cut text[]:='{}'; target uuid; who text:=case when pro then 'coach' else 'premium' end;
begin
 if op='new' and pro then
  if (select count(*) from public.links82 where coach=uid and status<>'ended')>=300 then raise exception 'Limite de 300 fiches atteinte.'; end if;
  insert into public.links82(coach,coach_name,name,invite,invite_until) values(uid,coalesce((select name from public.coach_profiles82 where coach=uid),'Mon coach'),q->>'name',gen_random_uuid(),now()+interval '7 days') returning * into l;
 elsif op='profile' and pro then
  insert into public.coach_profiles82 values(uid,q->>'name',coalesce(q->>'photo',''),now()) on conflict(coach) do update set name=excluded.name,photo=excluded.photo,updated_at=now();
  update public.links82 set coach_name=q->>'name' where coach=uid;
 elsif op='agenda' and pro then
  insert into public.agenda82 values(uid,'[]',now()) on conflict do nothing;
  perform 1 from public.agenda82 where coach=uid for update;
  if (select events from public.agenda82 where coach=uid) is distinct from q->'before' then raise exception 'Planning modifié ailleurs. Recharge avant de réessayer.'; end if;
  update public.agenda82 set events=q->'events',updated_at=now() where coach=uid;
 elsif op in ('join','previewInvite') and not pro then
  if exists(select 1 from public.links82 where athlete=uid and status='active') then raise exception 'Ce compte a déjà un coach. Consulte My Coach pour voir le suivi actuel.'; end if;
  select * into l from public.links82 where invite=(q->>'code')::uuid and status='pending' and coach is not null and coach<>uid for update;
  if not found then raise exception 'Invitation inconnue, remplacée ou déjà utilisée. Demande un nouveau lien au coach.'; end if;
  if l.invite_until<=now() then raise exception 'Invitation expirée. Demande un nouveau lien au coach.'; end if;
  if op='previewInvite' then return jsonb_build_object('coach',coalesce((select name from public.coach_profiles82 where coach=l.coach),l.coach_name),'until',public.ms82(l.invite_until)); end if;
  update public.links82 set athlete=uid,status='active',invite=null,joined_at=now() where id=l.id;
 else
  select * into l from public.links82 where id=(q->>'id')::uuid and status<>'ended' and case when pro then coach=uid else athlete=uid and status='active' end for update;
  if not found then raise exception 'Accès refusé'; end if;
  target:=case when pro then l.athlete else l.coach end;
  if op='unlink' then
   if l.status='pending' then delete from public.links82 where id=l.id;
   else update public.links82 set status='ended',ended_at=now(),ended_by=who,live=null,share=false where id=l.id; end if;
  elsif op='removeFood' and pro then update public.links82 set food=null where id=l.id;
  elsif op='notes' and pro then update public.links82 set notes=q->>'msg' where id=l.id;
  elsif op='renew' and pro and l.status='pending' then update public.links82 set invite=gen_random_uuid(),invite_until=now()+interval '7 days' where id=l.id;
  elsif op='meals' and pro then update public.links82 set food=(q->'food')||jsonb_build_object('key',gen_random_uuid(),'time',public.ms82(now())) where id=l.id;
  elsif op='assign' and pro and l.status='active' then
   select coalesce(max(version),0)+1 into v from public.assignments82 where link=l.id;
   insert into public.assignments82(link,version,plan) values(l.id,v,q->'plan');
   delete from public.assignments82 where link=l.id and version<=v-25;
  elsif op='accept' and not pro then
   select id into k from public.assignments82 where link=l.id order by version desc limit 1;
   if k is distinct from (q->>'key')::uuid then raise exception 'Une version plus récente est disponible.'; end if;
   update public.assignments82 set accepted_at=coalesce(accepted_at,now()) where id=k;
  elsif op in ('weekly','reply','chat') then
   if (op='weekly' and pro) or (op='reply' and not pro) or l.status<>'active' then raise exception 'Accès refusé'; end if;
   if (select count(*) from public.messages82 where link=l.id and by_role=who and created_at>now()-interval '1 minute')>=20 then raise exception 'Trop de messages d’affilée. Attends une minute.'; end if;
   if op='weekly' and exists(select 1 from public.messages82 where link=l.id and kind='feedback' and by_role='premium' and week=q->>'week') then raise exception 'Bilan déjà transmis'; end if;
   insert into public.messages82(link,kind,by_role,body,week) values(l.id,case when op='chat' then 'chat' else 'feedback' end,who,q->>'msg',case when op='weekly' then q->>'week' end);
  elsif op='form' and not pro then update public.links82 set form=q->'form' where id=l.id;
  elsif op='consent' and not pro then
   update public.links82 set share=(q->>'share')::boolean,live=null where id=l.id;
   if not (q->>'share')::boolean then delete from public.logs82 where link=l.id; end if;
  elsif op='log' and not pro and l.share then
   if not exists(select 1 from public.assignments82 where link=l.id and id=(q->>'key')::uuid) then raise exception 'Version inconnue'; end if;
   insert into public.logs82(link,session,assignment,name,msg,volume,at) values(l.id,q->>'session',(q->>'key')::uuid,q->>'name',q->>'msg',(q->>'volume')::numeric,least(now(),to_timestamp((q->>'time')::numeric/1000)))
    on conflict(link,session) do update set assignment=excluded.assignment,name=excluded.name,msg=excluded.msg,volume=excluded.volume,at=excluded.at;
   update public.links82 set live=null where id=l.id;
   delete from public.logs82 where link=l.id and session in (select session from public.logs82 where link=l.id order by at desc offset 365);
  elsif op='live' and not pro and l.share then update public.links82 set live=case when q->>'msg' is null then null else jsonb_build_object('by',who,'time',public.ms82(now()),'msg',q->>'msg') end where id=l.id;
  elsif op='media' and l.status='active' then
   insert into public.media82(link,by_role,path,is_image,msg) values(l.id,who,q->>'path',true,q->>'msg');
   with old as (delete from public.media82 where id in (select id from public.media82 where link=l.id order by created_at desc,id offset 20) returning path) select coalesce(array_agg(path),'{}') into cut from old;
  elsif op='review' and pro then
   update public.media82 set review=jsonb_build_object('by',who,'time',public.ms82(now()),'msg',q->>'msg'),valid=(q->>'valid')::boolean where id=(q->>'media')::uuid and link=l.id;
   if not found then raise exception 'Média inconnu'; end if;
  else raise exception 'Accès refusé'; end if;
 end if;
 return public.read82(uid,pro)||jsonb_build_object('_target',target,'_remove',to_jsonb(cut),'_new',l.id);
end $$;

create or replace function public.mediapath82(uid uuid, pro boolean, link_id uuid, media_id uuid) returns text language sql stable set search_path='' as $$
 select case when media_id is null then l.id::text else (select d.path from public.media82 d where d.link=l.id and d.id=media_id) end
 from public.links82 l where l.id=link_id and case when pro then l.coach=uid and l.status='active' else l.athlete=uid and l.status in ('active','ended') end $$;

create or replace function public.tier82(uid uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce((select jsonb_build_object('tier',tier,'until',public.ms82(expires_at),'state',state,'product',product,'renew',auto_renew) from public.subscriptions82
  where owner=uid and state in ('active','grace','canceled') and expires_at>now() order by (tier='coach') desc,expires_at desc limit 1),jsonb_build_object('tier','free')) $$;

create or replace function public.export82(uid uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('suivis_athlete',coalesce((select jsonb_agg(public.row82(l,false)) from public.links82 l where l.athlete=uid),'[]'::jsonb),
  'suivis_coach',coalesce((select jsonb_agg(public.row82(l,true)) from public.links82 l where l.coach=uid),'[]'::jsonb),
  'profil_coach',(select to_jsonb(p) from public.coach_profiles82 p where p.coach=uid),'planning',(select events from public.agenda82 where coach=uid),
  'abonnements',coalesce((select jsonb_agg(jsonb_build_object('produit',product,'etat',state,'fin',expires_at)) from public.subscriptions82 where owner=uid),'[]'::jsonb),
  'sauvegarde',(select jsonb_build_object('rev',rev,'date',saved_at,'donnees',data) from public.serv74_backup where owner=uid)) $$;

-- Avant suppression du compte : renvoie les fichiers à effacer. Les suivis côté coach sont clos, l'athlète garde son historique.
create or replace function public.forget82(uid uuid) returns text[] language plpgsql set search_path='' as $$
declare p text[];
begin
 select coalesce(array_agg(d.path),'{}') into p from public.media82 d join public.links82 l on l.id=d.link where l.athlete=uid or (l.coach=uid and d.by_role='coach') or (l.coach=uid and l.athlete is null);
 delete from public.links82 where athlete=uid or (coach=uid and status='pending');
 delete from public.media82 d using public.links82 l where l.id=d.link and l.coach=uid and d.by_role='coach';
 update public.links82 set status='ended',ended_at=coalesce(ended_at,now()),ended_by='coach',notes=null,live=null,coach_name='Ancien coach' where coach=uid;
 return p;
end $$;

create or replace function public.saveback82(uid uuid, r int, d jsonb) returns jsonb language plpgsql set search_path='' as $$
declare o public.serv74_backup;
begin
 select * into o from public.serv74_backup where owner=uid for update;
 if coalesce(o.rev,0)<>r then return jsonb_build_object('conflict',true,'rev',coalesce(o.rev,0),'saved_at',o.saved_at); end if;
 insert into public.serv74_backup(owner,rev,saved_at,data) values(uid,r+1,now(),d) on conflict(owner) do update set rev=excluded.rev,saved_at=excluded.saved_at,data=excluded.data returning * into o;
 return jsonb_build_object('rev',o.rev,'saved_at',o.saved_at);
end $$;

do $$ declare f text; begin
 for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('ms82','row82','read82','write82','mediapath82','tier82','export82','forget82','saveback82') loop
  execute 'revoke all on function '||f||' from public, anon, authenticated'; execute 'grant execute on function '||f||' to service_role';
 end loop; end $$;
