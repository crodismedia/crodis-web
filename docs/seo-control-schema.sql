create table public.seo_control_events (
 id bigint generated always as identity primary key,
 category text not null check(category in ('404','noindex','canonical','crawled','openseo')),
 url text not null check(length(url) between 1 and 6000 and url ~ '^https?://(www\.)?tallermap\.es(/|$)'),
 status text not null check(status in ('reported','configured','resolved','inactive','justified','pending','needs_google','error','technical_ok')),
 evidence text not null default '' check(length(evidence)<=2500),
 destination text check(destination is null or (length(destination)<=6000 and destination ~ '^https?://(www\.)?tallermap\.es(/|$)')),
 source text not null check(source in ('gsc_import','historical','live_check','manual','openseo')),
 observed_at timestamptz not null default now(),
 actor_id uuid default auth.uid()
);
alter table public.seo_control_events enable row level security;
revoke all on public.seo_control_events from public, anon, authenticated;
grant select on public.seo_control_events to authenticated;
grant insert(category,url,status,evidence,destination,source) on public.seo_control_events to authenticated;
grant usage on sequence public.seo_control_events_id_seq to authenticated;
create policy seo_control_admin_read on public.seo_control_events for select to authenticated using ((select public.es_administrador()));
create policy seo_control_admin_append on public.seo_control_events for insert to authenticated with check ((select public.es_administrador()) and actor_id=(select auth.uid()));
create index seo_control_event_latest_idx on public.seo_control_events(category,md5(url),id desc);
create view public.seo_control_latest with (security_invoker=true) as select distinct on(category,md5(url),url) id,category,url,status,evidence,destination,source,observed_at,actor_id from public.seo_control_events order by category,md5(url),url,id desc;
revoke all on public.seo_control_latest from public,anon,authenticated;
grant select on public.seo_control_latest to authenticated;