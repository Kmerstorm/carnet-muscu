-- Abonnements : le propriétaire vient toujours du serveur ; les fonctions ne sont exécutables que par la fonction 'repush'.
create or replace function public.subowner82(h text, link text) returns uuid language sql stable set search_path='' as $$
 select owner from public.subscriptions82 where token_hash in (h,link) and owner is not null order by (token_hash=h) desc limit 1 $$;
create or replace function public.subsave82(uid uuid, q jsonb) returns jsonb language plpgsql set search_path='' as $$
begin
 insert into public.subscriptions82(token_hash,owner,product,tier,state,expires_at,auto_renew,test,updated_at)
  values(q->>'h',uid,q->>'product',q->>'tier',q->>'state',(q->>'until')::timestamptz,(q->>'renew')::boolean,coalesce((q->>'test')::boolean,false),now())
  on conflict(token_hash) do update set owner=excluded.owner,product=excluded.product,tier=excluded.tier,state=excluded.state,expires_at=excluded.expires_at,auto_renew=excluded.auto_renew,test=excluded.test,updated_at=now();
 if q->>'link' is not null then update public.subscriptions82 set state='replaced',updated_at=now() where token_hash=q->>'link' and owner=uid; end if;
 return public.tier82(uid);
end $$;
-- Droits : abonnement personnel, ou suivi en cours avec un coach actif (l'athlète invité ne paie pas).
create or replace function public.rights82(uid uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select public.tier82(uid)||jsonb_build_object('invited',exists(select 1 from public.links82 l join auth.users u on u.id=l.coach where l.athlete=uid and l.status='active'
  and u.raw_app_meta_data->>'serv_role'='coach' and (u.raw_app_meta_data->>'coach_until' is null or (u.raw_app_meta_data->>'coach_until')::timestamptz>now()))) $$;
revoke all on function public.subowner82(text,text), public.subsave82(uuid,jsonb), public.rights82(uuid) from public, anon, authenticated;
grant execute on function public.subowner82(text,text), public.subsave82(uuid,jsonb), public.rights82(uuid) to service_role;
