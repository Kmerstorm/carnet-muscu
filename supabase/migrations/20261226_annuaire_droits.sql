-- L'annuaire lit auth.users, que service_role ne peut pas lire directement : même réglage que rights82.
-- Exécution toujours réservée à service_role ; aucune donnée modifiée.
alter function public.directory98(uuid) security definer;
revoke all on function public.directory98(uuid) from public, anon, authenticated;
grant execute on function public.directory98(uuid) to service_role;
