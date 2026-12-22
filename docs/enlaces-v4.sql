create table public.tm_enlaces_historial (
 id bigint generated always as identity primary key,
 fecha timestamptz not null default now(),
 slug text not null check(slug ~ '^[a-z0-9-]+$'),
 origen text not null check(length(origen)<=2048 and origen ~ '^https?://[^[:space:]]+$'),
 estado text not null check(estado in ('Activo','Retirado','Sin enlace','Pendiente'))
);
alter table public.tm_enlaces_historial enable row level security;
revoke all on public.tm_enlaces_historial from public,anon,authenticated;
grant select on public.tm_enlaces_historial to authenticated;
grant insert (slug,origen,estado) on public.tm_enlaces_historial to authenticated;
create policy leer_enlaces on public.tm_enlaces_historial for select to authenticated using ((select public.es_administrador()));
create policy registrar_enlaces on public.tm_enlaces_historial for insert to authenticated with check ((select public.es_administrador()));