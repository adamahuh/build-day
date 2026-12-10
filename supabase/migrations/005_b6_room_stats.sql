-- Applied 2026-12-10 as migration "b6_room_stats".
-- B6: totals for the live room. Counts only; never returns visitor hashes. Host seed answers are not counted.
create function public.room_stats()
returns table (comments int, commenters int, fire int, lol int)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public.item_comments where status <> 'hidden' and nickname <> 'host')::int,
    (select count(distinct visitor_hash) from public.item_comments where nickname <> 'host')::int,
    (select count(*) from public.item_reactions where kind = 'fire')::int,
    (select count(*) from public.item_reactions where kind = 'lol')::int
$$;
revoke execute on function public.room_stats() from public;
grant execute on function public.room_stats() to anon, authenticated;
