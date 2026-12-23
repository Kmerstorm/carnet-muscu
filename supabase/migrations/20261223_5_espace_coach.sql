-- REPUSH V97 : espace coach. Uniquement des ajouts ; les tables et fonctions 82 restent en place pour les versions déjà installées.
create table if not exists public.shares98(
 link uuid primary key references public.links82(id) on delete cascade,
 effort boolean not null default false, notes boolean not null default false, body boolean not null default false, goals boolean not null default false, free boolean not null default false,
 updated_at timestamptz not null default now());
create table if not exists public.sessions98(
 link uuid not null references public.links82(id) on delete cascade, session text not null check (length(session)<=100),
 at timestamptz not null, name text not null check (length(name)<=100), free boolean not null default false,
 data jsonb not null, best jsonb not null default '{}', primary key(link,session));
create index if not exists sessions98_at on public.sessions98(link,at desc);
create table if not exists public.facts98(link uuid primary key references public.links82(id) on delete cascade, body jsonb, goals jsonb, updated_at timestamptz not null default now());
create table if not exists public.reports98(
 id uuid primary key default gen_random_uuid(), coach uuid not null references auth.users(id) on delete cascade, link uuid references public.links82(id) on delete cascade,
 questions jsonb not null, day int not null check (day between 0 and 6), remind boolean not null default true, updated_at timestamptz not null default now());
create unique index if not exists reports98_link on public.reports98(link) where link is not null;
create unique index if not exists reports98_coach on public.reports98(coach) where link is null;
create table if not exists public.pay98(
 link uuid primary key references public.links82(id) on delete cascade, state text not null check (state in ('none','paid','late')),
 label text not null default '' check (length(label)<=80), until date, updated_at timestamptz not null default now());
create table if not exists public.adfacts98(
 coach uuid primary key references auth.users(id) on delete cascade, city text not null default '' check (length(city)<=80), online boolean not null default false,
 price int check (price between 0 and 9999), langs text[] not null default '{}', specs text[] not null default '{}', updated_at timestamptz not null default now());
create table if not exists public.diplomas98(
 coach uuid primary key references auth.users(id) on delete cascade, label text not null check (length(label) between 1 and 200), path text not null,
 state text not null default 'pending' check (state in ('pending','verified','refused')), sent_at timestamptz not null default now(), checked_at timestamptz);
create table if not exists public.reviews98(
 link uuid primary key references public.links82(id) on delete cascade, coach uuid references auth.users(id) on delete cascade, athlete uuid references auth.users(id) on delete cascade,
 stars int not null check (stars between 1 and 5), body text not null default '' check (length(body)<=600), hidden boolean not null default false, created_at timestamptz not null default now());
create index if not exists reviews98_coach on public.reviews98(coach);
create table if not exists public.flags98(
 id bigint generated always as identity primary key, review uuid not null references public.reviews98(link) on delete cascade, by_user uuid references auth.users(id) on delete cascade,
 reason text not null check (length(reason) between 1 and 300), created_at timestamptz not null default now(), unique(review,by_user));
do $$ declare t text; begin
 foreach t in array array['shares98','sessions98','facts98','reports98','pay98','adfacts98','diplomas98','reviews98','flags98'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop; end $$;

-- Nombre maximum d'athlètes : 15, sans limite avec Coach Pro (null).
create or replace function public.limit98(uid uuid) returns int language sql stable set search_path='' as $$
 select case when exists(select 1 from public.subscriptions82 where owner=uid and product like 'coachpro%' and state in ('active','grace','canceled') and expires_at>now()) then null else 15 end $$;

-- Retire de la séance ce que l'athlète ne partage pas.
create or replace function public.strip98(d jsonb, effort boolean, notes boolean) returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('dur',d->'dur','ex',coalesce((select jsonb_agg((case when notes then e.x else e.x-'note' end)||jsonb_build_object('sets',coalesce((select jsonb_agg(case when effort then s.x else s.x-'rpe' end order by s.n) from jsonb_array_elements(e.x->'sets') with ordinality s(x,n)),'[]'::jsonb)) order by e.n) from jsonb_array_elements(d->'ex') with ordinality e(x,n)),'[]'::jsonb)) $$;

create or replace function public.extra98(l public.links82, pro boolean) returns jsonb language sql stable set search_path='' as $$
 select jsonb_strip_nulls(jsonb_build_object(
  'shares',coalesce((select jsonb_build_object('effort',s.effort,'notes',s.notes,'body',s.body,'goals',s.goals,'free',s.free) from public.shares98 s where s.link=l.id),'{"effort":false,"notes":false,"body":false,"goals":false,"free":false}'::jsonb),
  'report',(select jsonb_build_object('questions',r.questions,'day',r.day,'remind',r.remind,'own',r.link is not null) from public.reports98 r where r.coach=l.coach and (r.link=l.id or r.link is null) order by r.link nulls last limit 1),
  'review',case when not pro then (select jsonb_build_object('stars',v.stars,'body',v.body) from public.reviews98 v where v.link=l.id) end,
  'canReview',case when not pro then l.joined_at is not null and coalesce(l.ended_at,now())-l.joined_at>=interval '7 days' and l.coach is not null end,
  'pay',case when pro then (select jsonb_build_object('state',p.state,'label',p.label,'until',p.until) from public.pay98 p where p.link=l.id) end,
  'last',case when pro then (select public.ms82(max(x.at)) from public.sessions98 x where x.link=l.id) end,
  'trend',case when pro then (select jsonb_build_object('up',count(*) filter (where g.r>g.p*1.005),'n',count(*) filter (where g.r is not null and g.p is not null)) from
   (select b.key,max(b.value::numeric) filter (where x.at>now()-interval '28 days') r,max(b.value::numeric) filter (where x.at<=now()-interval '28 days') p from public.sessions98 x, jsonb_each_text(x.best) b where x.link=l.id and x.at>now()-interval '56 days' group by b.key) g) end)) $$;

create or replace function public.read98(uid uuid, pro boolean) returns jsonb language plpgsql stable set search_path='' as $$
declare r jsonb:=public.read82(uid,pro);
begin
 r:=r||jsonb_build_object('rows',coalesce((select jsonb_agg(x.j||coalesce((select public.extra98(l,pro) from public.links82 l where l.id=(x.j->>'id')::uuid),'{}') order by x.n) from jsonb_array_elements(r->'rows') with ordinality x(j,n)),'[]'::jsonb),
  'past',coalesce((select jsonb_agg(x.j||coalesce((select public.extra98(l,pro) from public.links82 l where l.id=(x.j->>'id')::uuid),'{}') order by x.n) from jsonb_array_elements(r->'past') with ordinality x(j,n)),'[]'::jsonb));
 if pro then r:=r||jsonb_build_object('limit',public.limit98(uid),
  'leads',coalesce((select jsonb_agg(jsonb_build_object('athlete',athlete,'name',nickname)) from public.coach_leads77 where coach=uid and reply is null),'[]'::jsonb),
  'report',(select jsonb_build_object('questions',questions,'day',day,'remind',remind) from public.reports98 where coach=uid and link is null),
  'diploma',(select jsonb_build_object('label',label,'state',state) from public.diplomas98 where coach=uid)); end if;
 return r;
end $$;

create or replace function public.put98(l uuid, q jsonb, isfree boolean) returns void language plpgsql set search_path='' as $$
declare s public.shares98;
begin
 select * into s from public.shares98 where link=l;
 insert into public.sessions98(link,session,at,name,free,data,best) values(l,q->>'session',least(now(),to_timestamp((q->>'time')::numeric/1000)),q->>'name',isfree,public.strip98(q->'data',coalesce(s.effort,false),coalesce(s.notes,false)),q->'best')
  on conflict(link,session) do update set at=excluded.at,name=excluded.name,free=excluded.free,data=excluded.data,best=excluded.best;
end $$;

create or replace function public.write98(uid uuid, pro boolean, op text, q jsonb) returns jsonb language plpgsql set search_path='' as $$
declare l public.links82; s public.shares98; r jsonb; n int; m int; k uuid; target uuid; made uuid;
begin
 if op in ('new','leadAccept') and pro then
  perform pg_advisory_xact_lock(hashtextextended(uid::text,98));
  m:=public.limit98(uid);select count(*) into n from public.links82 where coach=uid and status<>'ended';
  if m is not null and n>=m then raise exception 'Limite de % athlètes atteinte. Tes suivis en cours continuent. Pour en ajouter, passe à Coach Pro.',m; end if;
 end if;
 if op='join' and not pro then
  select * into l from public.links82 where invite=(q->>'code')::uuid and status='pending';
  if found and l.coach is not null then
   perform pg_advisory_xact_lock(hashtextextended(l.coach::text,98));
   m:=public.limit98(l.coach);select count(*) into n from public.links82 where coach=l.coach and status='active';
   if m is not null and n>=m then raise exception 'Ce coach a atteint son nombre maximum d’athlètes. Préviens-le avant de réessayer.'; end if;
  end if;
 end if;
 if op='leadAccept' and pro then
  if not exists(select 1 from public.coach_leads77 where coach=uid and athlete=(q->>'athlete')::uuid and reply is null) then raise exception 'Demande retirée ou déjà traitée.'; end if;
  insert into public.links82(coach,coach_name,name,invite,invite_until) select uid,coalesce((select name from public.coach_profiles82 where coach=uid),'Mon coach'),left(btrim(nickname),70),gen_random_uuid(),now()+interval '7 days' from public.coach_leads77 where coach=uid and athlete=(q->>'athlete')::uuid returning id,invite into made,k;
  update public.coach_leads77 set reply=k::text where coach=uid and athlete=(q->>'athlete')::uuid;
  return public.read98(uid,pro)||jsonb_build_object('_target',(q->>'athlete')::uuid,'_new',made);
 elsif op='leadRefuse' and pro then
  update public.coach_leads77 set reply='non' where coach=uid and athlete=(q->>'athlete')::uuid and reply is null;
  return public.read98(uid,pro);
 elsif op='reports' and pro and q->>'id' is null then
  update public.reports98 set questions=q->'questions',day=(q->>'day')::int,remind=(q->>'remind')::boolean,updated_at=now() where coach=uid and link is null;
  if not found then insert into public.reports98(coach,questions,day,remind) values(uid,q->'questions',(q->>'day')::int,(q->>'remind')::boolean); end if;
  return public.read98(uid,pro);
 elsif op='adfacts' and pro then
  insert into public.adfacts98 values(uid,q->>'city',(q->>'online')::boolean,(q->>'price')::int,array(select jsonb_array_elements_text(q->'langs')),array(select jsonb_array_elements_text(q->'specs')),now())
   on conflict(coach) do update set city=excluded.city,online=excluded.online,price=excluded.price,langs=excluded.langs,specs=excluded.specs,updated_at=now();
  return public.read98(uid,pro);
 elsif op='diploma' and pro then
  insert into public.diplomas98(coach,label,path) values(uid,q->>'label',q->>'path') on conflict(coach) do update set label=excluded.label,path=excluded.path,state='pending',sent_at=now(),checked_at=null;
  return public.read98(uid,pro);
 elsif op in ('rate','unreview') then
  if pro then raise exception 'Accès refusé'; end if;
  select * into l from public.links82 where id=(q->>'id')::uuid and athlete=uid and coach is not null;
  if not found then raise exception 'Accès refusé'; end if;
  if op='unreview' then delete from public.reviews98 where link=l.id; return public.read98(uid,pro); end if;
  if l.joined_at is null or coalesce(l.ended_at,now())-l.joined_at<interval '7 days' then raise exception 'Un avis est possible après 7 jours de suivi.'; end if;
  insert into public.reviews98(link,coach,athlete,stars,body) values(l.id,l.coach,uid,(q->>'stars')::int,coalesce(q->>'body','')) on conflict(link) do update set stars=excluded.stars,body=excluded.body,created_at=now();
  return public.read98(uid,pro);
 elsif op='flag' then
  insert into public.flags98(review,by_user,reason) values((q->>'review')::uuid,uid,q->>'reason') on conflict(review,by_user) do update set reason=excluded.reason,created_at=now();
  return public.read98(uid,pro);
 elsif op in ('shares','session','sessions','facts','pay') or op='reports' then
  select * into l from public.links82 where id=(q->>'id')::uuid and status<>'ended' and case when pro then coach=uid else athlete=uid and status='active' end for update;
  if not found then raise exception 'Accès refusé'; end if;
  if op='pay' and pro then
   insert into public.pay98(link,state,label,until) values(l.id,q->>'state',coalesce(q->>'label',''),(q->>'until')::date) on conflict(link) do update set state=excluded.state,label=excluded.label,until=excluded.until,updated_at=now();
  elsif op='reports' and pro then
   if q->'questions'='null'::jsonb or q->'questions' is null then delete from public.reports98 where link=l.id;
   else insert into public.reports98(coach,link,questions,day,remind) values(uid,l.id,q->'questions',(q->>'day')::int,(q->>'remind')::boolean) on conflict(link) where link is not null do update set questions=excluded.questions,day=excluded.day,remind=excluded.remind,updated_at=now(); end if;
  elsif op='shares' and not pro then
   if not l.share then raise exception 'Active d’abord le partage des séances.'; end if;
   insert into public.shares98(link,effort,notes,body,goals,free) values(l.id,(q->>'effort')::boolean,(q->>'notes')::boolean,(q->>'body')::boolean,(q->>'goals')::boolean,(q->>'free')::boolean)
    on conflict(link) do update set effort=excluded.effort,notes=excluded.notes,body=excluded.body,goals=excluded.goals,free=excluded.free,updated_at=now() returning * into s;
   -- Ce qui n'est plus partagé est effacé du serveur tout de suite.
   if not s.free then delete from public.sessions98 where link=l.id and free; end if;
   update public.sessions98 set data=public.strip98(data,s.effort,s.notes) where link=l.id and not (s.effort and s.notes);
   update public.facts98 set body=case when s.body then body end,goals=case when s.goals then goals end where link=l.id;
  elsif op in ('session','sessions') and not pro then
   select * into s from public.shares98 where link=l.id;
   if not l.share then raise exception 'Accès refusé'; end if;
   if op='sessions' then
    if not coalesce(s.free,false) then raise exception 'Accès refusé'; end if;
    perform public.put98(l.id,x,true) from jsonb_array_elements(q->'list') x where not exists(select 1 from public.sessions98 o where o.link=l.id and o.session=x->>'session' and not o.free);
   else
    if (q->>'free')::boolean and not coalesce(s.free,false) then raise exception 'Accès refusé'; end if;
    perform public.put98(l.id,q,(q->>'free')::boolean);
   end if;
   delete from public.sessions98 where link=l.id and session in (select session from public.sessions98 where link=l.id order by at desc offset 400);
  elsif op='facts' and not pro then
   select * into s from public.shares98 where link=l.id;
   if not l.share or not (coalesce(s.body,false) or coalesce(s.goals,false)) then raise exception 'Accès refusé'; end if;
   insert into public.facts98(link,body,goals) values(l.id,case when s.body then q->'body' end,case when s.goals then q->'goals' end) on conflict(link) do update set body=excluded.body,goals=excluded.goals,updated_at=now();
  else raise exception 'Accès refusé'; end if;
  return public.read98(uid,pro);
 end if;
 r:=public.write82(uid,pro,op,q);
 if op='previewInvite' then return r; end if;
 if op='consent' and not (q->>'share')::boolean then
  delete from public.sessions98 where link=(q->>'id')::uuid;delete from public.facts98 where link=(q->>'id')::uuid;delete from public.shares98 where link=(q->>'id')::uuid;
 end if;
 return public.read98(uid,pro)||jsonb_build_object('_target',r->'_target','_remove',r->'_remove','_new',r->'_new');
end $$;

create or replace function public.progress98(uid uuid, pro boolean, link_id uuid) returns jsonb language plpgsql stable set search_path='' as $$
declare l public.links82;
begin
 select * into l from public.links82 where id=link_id and case when pro then coach=uid and status='active' else athlete=uid end;
 if not found then raise exception 'Accès refusé'; end if;
 return jsonb_build_object('progress',jsonb_build_object('id',l.id,'share',l.share,
  'sessions',coalesce((select jsonb_agg(jsonb_build_object('id',x.session,'t',public.ms82(x.at),'name',x.name,'free',x.free,'d',x.data) order by x.at desc) from public.sessions98 x where x.link=l.id),'[]'::jsonb),
  'body',(select body from public.facts98 where link=l.id),'goals',(select goals from public.facts98 where link=l.id)));
end $$;

create or replace function public.directory98(uid uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('directory',coalesce((select jsonb_agg(jsonb_build_object('coach',a.coach,'title',a.title,'details',a.details,'city',coalesce(f.city,''),'online',coalesce(f.online,false),'price',f.price,'langs',coalesce(to_jsonb(f.langs),'[]'::jsonb),'specs',coalesce(to_jsonb(f.specs),'[]'::jsonb),
   'photo',nullif(p.photo,''),'verified',exists(select 1 from public.diplomas98 d where d.coach=a.coach and d.state='verified'),
   'stars',(select round(avg(v.stars),1) from public.reviews98 v where v.coach=a.coach and not v.hidden),'count',(select count(*) from public.reviews98 v where v.coach=a.coach and not v.hidden),
   'reviews',coalesce((select jsonb_agg(v.j order by v.created_at desc) from (select v.created_at,jsonb_build_object('id',v.link,'stars',v.stars,'body',v.body,'t',public.ms82(v.created_at),'mine',v.athlete=uid) j from public.reviews98 v where v.coach=a.coach and not v.hidden order by v.created_at desc limit 20) v),'[]'::jsonb),
   'lead',(select jsonb_build_object('reply',e.reply) from public.coach_leads77 e where e.coach=a.coach and e.athlete=uid)) order by a.title)
  from public.coach_ads77 a left join public.adfacts98 f on f.coach=a.coach left join public.coach_profiles82 p on p.coach=a.coach
  join auth.users u on u.id=a.coach and u.raw_app_meta_data->>'serv_role'='coach' and (u.raw_app_meta_data->>'coach_until' is null or (u.raw_app_meta_data->>'coach_until')::timestamptz>now())),'[]'::jsonb)) $$;

create or replace function public.export98(uid uuid) returns jsonb language sql stable set search_path='' as $$
 select public.export82(uid)||jsonb_build_object('seances_partagees',coalesce((select jsonb_agg(to_jsonb(x)) from public.sessions98 x join public.links82 l on l.id=x.link where l.athlete=uid),'[]'::jsonb),
  'mesures_partagees',coalesce((select jsonb_agg(to_jsonb(x)) from public.facts98 x join public.links82 l on l.id=x.link where l.athlete=uid),'[]'::jsonb),
  'avis',coalesce((select jsonb_agg(to_jsonb(x)) from public.reviews98 x where x.athlete=uid),'[]'::jsonb),
  'paiements_notes',coalesce((select jsonb_agg(to_jsonb(x)) from public.pay98 x join public.links82 l on l.id=x.link where l.coach=uid),'[]'::jsonb),
  'annonce',(select to_jsonb(x) from public.adfacts98 x where x.coach=uid)) $$;

do $$ declare f text; begin
 for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace='public'::regnamespace and p.proname in ('limit98','strip98','extra98','read98','put98','write98','progress98','directory98','export98') loop
  execute 'revoke all on function '||f||' from public, anon, authenticated'; execute 'grant execute on function '||f||' to service_role';
 end loop; end $$;
