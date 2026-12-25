-- LOCAL TEST ONLY: what the live project has beside sql/s4 when Season 5 launches: the friend results table and the card collection (the collectibles SQL as it
-- was applied, from commit d7e9621a, plus a small catalogue). Live may have moved on since (later hotfixes): that is why C_cards_reset.sql looks before it acts and
-- stops at anything it doesn't know. Never run this against production.
create or replace function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') $$;
grant execute on function auth.role() to anon, authenticated, service_role;
create table public.tops_mp_results (id bigserial primary key, created_at timestamptz not null default now(), room text, fmt jsonb, players jsonb, winner text);
alter table public.tops_mp_results enable row level security;
-- as on live (inventory of 25 Dec): everyone reads, a phone inserts straight into the table
create policy tops_mp_read on public.tops_mp_results for select to anon, authenticated using (true);
create policy tops_mp_insert on public.tops_mp_results for insert to anon, authenticated with check (jsonb_array_length(players) between 2 and 4 and length(winner) between 1 and 80);
-- TOPS collectibles, Phase 1 schema. DRAFT: do not apply while the build chat holds the Supabase lock
-- (see claude/tops-coordination.md). Spec: claude/tops-collectibles-plan.md.
-- Principles: server owns every roll and grant; every reward has a unique source key; picks are
-- rolled once, hidden until chosen, never re-rolled; one row per owned card (tc_trades, provenance).



-- ---------- catalogue ----------
create table if not exists tc_card_sets (
  id text primary key,
  name text not null,
  completion_cosmetic text,              -- cosmetic id unlocked when the set is first completed
  sort int not null default 0
);

create table if not exists tc_cards (
  id text primary key,
  set_id text not null references tc_card_sets(id),
  no int not null unique,
  name text not null,
  rarity text not null check (rarity in ('common','uncommon','rare','epic','legendary')),
  art_key text not null,
  cosmetic_id text,                       -- unlocked the first time this card is kept
  exclusive boolean not null default false,  -- e.g. Nine-Dart Club: never in normal rolls
  active boolean not null default true
);

-- drop tables are versioned so pending picks keep the odds they were rolled with
create table if not exists tc_drop_tables (
  version int primary key,
  odds jsonb not null,                    -- {"common":0.60,"uncommon":0.25,"rare":0.11,"epic":0.035,"legendary":0.005}
  pity_start int not null default 160,
  pity_hard int not null default 240,
  created_at timestamptz not null default now()
);
insert into tc_drop_tables(version, odds) values
  (1, '{"common":0.60,"uncommon":0.25,"rare":0.11,"epic":0.035,"legendary":0.005}')
on conflict do nothing;

-- ---------- ledger ----------
create table if not exists tc_reward_events (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_key text not null,               -- match:{id}:leg:{n}:visit:{n}:180 | ach:{id}:{tier} | nine:{match}:{leg}
  kind text not null check (kind in ('180','ton_checkout','achievement','nine_darter','exhibition','set_complete')),
  trust text not null check (trust in ('verified','career')),  -- online referee vs offline career
  picks int not null default 1,
  created_at timestamptz not null default now(),
  unique (user_id, source_key)
);

create table if not exists tc_ach_awards (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  tier text not null check (tier in ('bronze','silver','gold','single')),
  awarded_at timestamptz not null default now(),
  primary key (user_id, achievement_id, tier)
);

create table if not exists tc_ach_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  progress int not null default 0,
  primary key (user_id, achievement_id)
);

-- per-user pity counter
create table if not exists tc_pick_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  since_legendary int not null default 0,
  picks_opened int not null default 0
);

-- ---------- picks ----------
create table if not exists tc_picks (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_event_id bigint not null references tc_reward_events(id),
  reason text not null,                   -- shown on the pack screen: "180", "Ton Out · bronze"
  keep_all boolean not null default false,-- nine-darter: all three kept
  drop_version int not null references tc_drop_tables(version),
  status text not null default 'open' check (status in ('open','resolved')),
  chosen int check (chosen between 0 and 2),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists card_picks_open on tc_picks(user_id) where status = 'open';

-- hidden options: no client grants at all; read only through the RPCs below
create table if not exists tc_pick_options (
  pick_id bigint not null references tc_picks(id) on delete cascade,
  position int not null check (position between 0 and 2),
  card_id text not null references tc_cards(id),
  primary key (pick_id, position)
);

-- ---------- ownership ----------
create table if not exists tc_owned (
  id bigserial primary key,
  card_id text not null references tc_cards(id),
  owner_id uuid not null references auth.users(id) on delete cascade,
  source_pick bigint references tc_picks(id),
  origin text not null default 'pick',    -- pick | nine_darter | exhibition | trade
  obtained_at timestamptz not null default now(),
  locked_by_trade bigint
);
create index if not exists card_instances_owner on tc_owned(owner_id, card_id);

create table if not exists tc_unlocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  cosmetic_id text not null,
  source text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, cosmetic_id)        -- permanent: never removed by trading
);

create table if not exists tc_loadouts (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot text not null,                     -- hat, glasses, face, flights, shaft, barrel, walkon, cel_180, cel_checkout, cel_win, title
  cosmetic_id text not null,
  primary key (user_id, slot)
);

create table if not exists tc_trophies (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title_id text not null,                 -- club_night, club_champs, regional, dpnz, trans_tasman, pro_tour, palace
  match_ref text not null,
  opponent text, venue text, score text, average numeric, deciding_checkout int,
  awarded_at timestamptz not null default now(),
  unique (user_id, title_id, match_ref)
);

-- ---------- RLS ----------
alter table tc_card_sets enable row level security;
alter table tc_cards enable row level security;
alter table tc_drop_tables enable row level security;
alter table tc_reward_events enable row level security;
alter table tc_ach_awards enable row level security;
alter table tc_ach_progress enable row level security;
alter table tc_pick_state enable row level security;
alter table tc_picks enable row level security;
alter table tc_pick_options enable row level security;     -- no policies: invisible to clients
alter table tc_owned enable row level security;
alter table tc_unlocks enable row level security;
alter table tc_loadouts enable row level security;
alter table tc_trophies enable row level security;

create policy "catalogue readable" on tc_card_sets for select using (true);
create policy "catalogue readable" on tc_cards for select using (true);
create policy "own events" on tc_reward_events for select using (auth.uid() = user_id);
create policy "own awards" on tc_ach_awards for select using (auth.uid() = user_id);
create policy "own progress" on tc_ach_progress for select using (auth.uid() = user_id);
create policy "own picks" on tc_picks for select using (auth.uid() = user_id);
-- mates can see each other's collections, cabinets and loadouts (bragging rights)
create policy "collections public to players" on tc_owned for select using (auth.role() = 'authenticated');
create policy "unlocks public to players" on tc_unlocks for select using (auth.role() = 'authenticated');
create policy "loadouts public to players" on tc_loadouts for select using (auth.role() = 'authenticated');
create policy "own loadout write" on tc_loadouts for insert to authenticated with check (
  auth.uid() = user_id and exists (select 1 from tc_unlocks u where u.user_id = auth.uid() and u.cosmetic_id = tc_loadouts.cosmetic_id));
create policy "trophies public to players" on tc_trophies for select using (auth.role() = 'authenticated');
-- no insert/update/delete policies elsewhere: all writes go through the security definer functions

-- ---------- functions ----------
-- roll one card for a given legendary chance, excluding exclusives
create or replace function _tc_roll(p_leg numeric, p_odds jsonb) returns text
language plpgsql volatile set search_path = public as $$
declare r numeric := random(); v_rar text; acc numeric := 0; rest numeric; k text;
begin
  if r < p_leg then v_rar := 'legendary';
  else
    rest := 1 - (p_odds->>'legendary')::numeric;
    r := (r - p_leg) / (1 - p_leg) * rest;
    foreach k in array array['common','uncommon','rare','epic'] loop
      acc := acc + (p_odds->>k)::numeric;
      if r < acc then v_rar := k; exit; end if;
    end loop;
    v_rar := coalesce(v_rar, 'epic');
  end if;
  return (select id from tc_cards where rarity = v_rar and active and not exclusive order by random() limit 1);
end $$;

create or replace function _tc_leg_chance(p_since int, p_odds jsonb, p_start int, p_hard int) returns numeric
language sql immutable as $$
  select case
    when p_since + 1 >= p_hard then 1
    when p_since + 1 < p_start then (p_odds->>'legendary')::numeric
    else (p_odds->>'legendary')::numeric + (0.25 - (p_odds->>'legendary')::numeric)
         * power((p_since + 1 - p_start)::numeric / (p_hard - p_start), 2)
  end $$;

-- record a reward event once and create its picks with options pre-rolled.
-- Called by the server referee (verified) or by the client for offline career (trust = 'career').
-- Returns the number of new picks (0 if this source_key was already paid).
create or replace function tc_award(p_source_key text, p_kind text, p_reason text, p_trust text default 'career', p_user uuid default null)
returns int language plpgsql security definer set search_path = public as $$
declare uid uuid := coalesce(p_user, auth.uid()); ev bigint; n int := 1; dv tc_drop_tables; pk bigint; st tc_pick_state; lc numeric; pos int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  -- only the referee (service role) may award for someone else or mark an award verified
  if (p_user is not null or p_trust = 'verified') and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'verified awards come from the referee only';
  end if;
  insert into tc_reward_events(user_id, source_key, kind, trust, picks) values (uid, p_source_key, p_kind, p_trust, n)
    on conflict (user_id, source_key) do nothing returning id into ev;
  if ev is null then return 0; end if;                       -- already paid: idempotent
  select * into dv from tc_drop_tables order by version desc limit 1;
  insert into tc_pick_state(user_id) values (uid) on conflict do nothing;
  select * into st from tc_pick_state where user_id = uid;
  insert into tc_picks(user_id, reward_event_id, reason, keep_all, drop_version)
    values (uid, ev, p_reason, p_kind = 'nine_darter', dv.version) returning id into pk;
  -- options are rolled now, at the pity level current when the pick was earned
  lc := _tc_leg_chance(st.since_legendary, dv.odds, dv.pity_start, dv.pity_hard);
  if p_kind = 'nine_darter' then lc := greatest(lc, 0.05); end if;
  for pos in 0..2 loop
    insert into tc_pick_options(pick_id, position, card_id) values (pk, pos, _tc_roll(lc, dv.odds));
  end loop;
  if p_kind = 'nine_darter' then  -- guaranteed exclusive card on top of the three
    insert into tc_owned(card_id, owner_id, source_pick, origin)
      select id, uid, pk, 'nine_darter' from tc_cards where id = 'ninex';
  end if;
  return n;
end $$;

-- open picks, redacted: no options until resolved
create or replace function tc_open_picks() returns table(id bigint, reason text, keep_all boolean, created_at timestamptz)
language sql security definer set search_path = public stable as $$
  select id, reason, keep_all, created_at from tc_picks where user_id = auth.uid() and status = 'open' order by id $$;

-- choose a card. Atomic and idempotent: a repeat call returns the same result.
create or replace function tc_choose(p_pick bigint, p_pos int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p tc_picks; kept text; is_leg boolean; res jsonb; c record;
begin
  select * into p from tc_picks where id = p_pick and user_id = uid for update;
  if not found then raise exception 'no such pick'; end if;
  if p.status = 'open' then
    if p_pos not between 0 and 2 then raise exception 'bad position'; end if;
    update tc_picks set status = 'resolved', chosen = p_pos, resolved_at = now() where id = p.id;
    for c in select o.position, o.card_id, d.rarity, d.cosmetic_id from tc_pick_options o join tc_cards d on d.id = o.card_id
             where o.pick_id = p.id and (p.keep_all or o.position = p_pos) loop
      insert into tc_owned(card_id, owner_id, source_pick) values (c.card_id, uid, p.id);
      if c.cosmetic_id is not null then
        insert into tc_unlocks(user_id, cosmetic_id, source) values (uid, c.cosmetic_id, 'card:' || c.card_id) on conflict do nothing;
      end if;
    end loop;
    select bool_or(d.rarity = 'legendary') into is_leg from tc_pick_options o join tc_cards d on d.id = o.card_id
      where o.pick_id = p.id and (p.keep_all or o.position = p_pos);
    update tc_pick_state set picks_opened = picks_opened + 1,
      since_legendary = case when is_leg then 0 else since_legendary + 1 end where user_id = uid;
    perform _tc_check_sets(uid);
    p.chosen := p_pos;
  end if;
  select jsonb_build_object(
    'chosen', p.chosen,
    'options', (select jsonb_agg(jsonb_build_object('pos', o.position, 'id', o.card_id) order by o.position) from tc_pick_options o where o.pick_id = p.id),
    'owned', (select jsonb_object_agg(card_id, n) from (select card_id, count(*) n from tc_owned
              where owner_id = uid and card_id in (select card_id from tc_pick_options where pick_id = p.id) group by card_id) x)
  ) into res;
  return res;
end $$;

create or replace function _tc_check_sets(p_uid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  for s in select cs.id, cs.completion_cosmetic from tc_card_sets cs where cs.completion_cosmetic is not null
    and not exists (select 1 from tc_unlocks u where u.user_id = p_uid and u.cosmetic_id = cs.completion_cosmetic)
    and not exists (select 1 from tc_cards d where d.set_id = cs.id and d.active and not d.exclusive
                    and not exists (select 1 from tc_owned i where i.owner_id = p_uid and i.card_id = d.id)) loop
    insert into tc_unlocks(user_id, cosmetic_id, source) values (p_uid, s.completion_cosmetic, 'set:' || s.id) on conflict do nothing;
  end loop;
end $$;

revoke all on function _tc_roll, _tc_leg_chance, _tc_check_sets from public, anon, authenticated;
grant execute on function tc_award, tc_open_picks, tc_choose to authenticated;


-- Phase 4 adds: tc_trades, tc_trade_items, tc_trade_offer / tc_trade_accept (lock both sides, fixed order, atomic swap, 48h expiry).
-- TOPS collectibles, Phase 4: trading duplicate legendaries between mates. DRAFT (see coordination doc).
-- Rules: only a duplicate legendary can be offered (you always keep one copy); offered cards are locked;
-- the receiver accepts the exact offer; both sides lock in a fixed order and swap atomically; offers expire in 48 h.
-- Achievements and unlocked cosmetics never move with a card.


create table if not exists tc_trades (
  id bigserial primary key,
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open','accepted','declined','cancelled','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '48 hours',
  closed_at timestamptz,
  check (sender_id <> receiver_id)
);
create table if not exists tc_trade_items (
  trade_id bigint not null references tc_trades(id) on delete cascade,
  card_instance_id bigint not null references tc_owned(id),
  side text not null check (side in ('give','get')),
  primary key (trade_id, card_instance_id)
);
alter table tc_trades enable row level security;
alter table tc_trade_items enable row level security;
create policy "own tc_trades" on tc_trades for select using (auth.uid() in (sender_id, receiver_id));
create policy "own trade items" on tc_trade_items for select using (exists (select 1 from tc_trades t where t.id = trade_id and auth.uid() in (t.sender_id, t.receiver_id)));

-- expire old offers and release their locks (call from both RPCs; cheap)
create or replace function _tc_expire() returns void language sql security definer set search_path = public as $$
  update tc_owned set locked_by_trade = null where locked_by_trade in (select id from tc_trades where status = 'open' and expires_at < now());
  update tc_trades set status = 'expired', closed_at = now() where status = 'open' and expires_at < now();
$$;

-- offer: p_give = my duplicate legendary instance ids, p_get = their instance ids I want
create or replace function tc_trade_offer(p_to uuid, p_give bigint[], p_get bigint[]) returns bigint
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); tid bigint; i bigint; c record;
begin
  perform _tc_expire();
  if me is null then raise exception 'not signed in'; end if;
  if coalesce(array_length(p_give,1),0) = 0 then raise exception 'offer at least one card'; end if;
  insert into tc_trades(sender_id, receiver_id) values (me, p_to) returning id into tid;
  foreach i in array p_give loop
    select ci.*, d.rarity into c from tc_owned ci join tc_cards d on d.id = ci.card_id where ci.id = i for update of ci;
    if not found or c.owner_id <> me then raise exception 'not your card'; end if;
    if c.rarity <> 'legendary' then raise exception 'only legendaries trade'; end if;
    if c.locked_by_trade is not null then raise exception 'card already in a trade'; end if;
    if (select count(*) from tc_owned where owner_id = me and card_id = c.card_id and locked_by_trade is null) < 2 then raise exception 'you must keep one copy'; end if;
    update tc_owned set locked_by_trade = tid where id = i;
    insert into tc_trade_items values (tid, i, 'give');
  end loop;
  foreach i in array coalesce(p_get, '{}') loop
    select ci.*, d.rarity into c from tc_owned ci join tc_cards d on d.id = ci.card_id where ci.id = i;
    if not found or c.owner_id <> p_to then raise exception 'they do not own that card'; end if;
    if c.rarity <> 'legendary' then raise exception 'only legendaries trade'; end if;
    insert into tc_trade_items values (tid, i, 'get');
  end loop;
  return tid;
end $$;

-- respond: accept or decline (receiver), cancel (sender). Atomic and idempotent.
create or replace function tc_trade_respond(p_trade bigint, p_action text) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t tc_trades; it record; n int;
begin
  perform _tc_expire();
  select * into t from tc_trades where id = p_trade for update;
  if not found or me not in (t.sender_id, t.receiver_id) then raise exception 'no such trade'; end if;
  if t.status <> 'open' then return t.status; end if;
  if p_action = 'cancel' and me = t.sender_id or p_action = 'decline' and me = t.receiver_id then
    update tc_owned set locked_by_trade = null where locked_by_trade = t.id;
    update tc_trades set status = case when p_action = 'cancel' then 'cancelled' else 'declined' end, closed_at = now() where id = t.id;
    return p_action;
  end if;
  if p_action <> 'accept' or me <> t.receiver_id then raise exception 'not allowed'; end if;
  -- lock every card involved in id order (deadlock-safe), then revalidate
  perform 1 from tc_owned where id in (select card_instance_id from tc_trade_items where trade_id = t.id) order by id for update;
  for it in select ti.side, ci.* from tc_trade_items ti join tc_owned ci on ci.id = ti.card_instance_id where ti.trade_id = t.id loop
    if it.side = 'give' and (it.owner_id <> t.sender_id or it.locked_by_trade <> t.id) then raise exception 'offer changed'; end if;
    if it.side = 'get' then
      if it.owner_id <> t.receiver_id or it.locked_by_trade is not null then raise exception 'your card is no longer available'; end if;
      select count(*) into n from tc_owned where owner_id = t.receiver_id and card_id = it.card_id;
      if n < 2 then raise exception 'you must keep one copy'; end if;
    end if;
  end loop;
  update tc_owned ci set owner_id = case ti.side when 'give' then t.receiver_id else t.sender_id end, locked_by_trade = null, origin = 'trade'
    from tc_trade_items ti where ti.trade_id = t.id and ci.id = ti.card_instance_id;
  update tc_trades set status = 'accepted', closed_at = now() where id = t.id;
  perform _tc_check_sets(t.sender_id); perform _tc_check_sets(t.receiver_id);
  return 'accepted';
end $$;

-- cards a user can offer: duplicate legendaries not in a trade (keeps one copy back)
create or replace function tc_tradeable(p_user uuid default null) returns table(instance_id bigint, card_id text)
language plpgsql security definer set search_path = public volatile as $$
begin
  perform _tc_expire();
  return query select x.id, x.card_id from (
    select ci.id, ci.card_id, row_number() over (partition by ci.card_id order by ci.obtained_at, ci.id) rn
    from tc_owned ci join tc_cards d on d.id = ci.card_id
    where ci.owner_id = coalesce(p_user, auth.uid()) and d.rarity = 'legendary' and ci.locked_by_trade is null) x
  where x.rn > 1;
end $$;

revoke all on function _tc_expire from public, anon, authenticated;
grant execute on function tc_trade_offer, tc_trade_respond, tc_tradeable to authenticated;

-- TOPS collectibles, client sync: one-call state, one-time import of save-file collections, exhibition grants.

alter table tc_pick_state add column if not exists imported_at timestamptz;

-- everything the client needs to render: owned counts, unlocks, open picks (redacted), pity counter
create or replace function tc_state() returns jsonb
language sql security definer set search_path = public stable as $$
  select jsonb_build_object(
    'own', coalesce((select jsonb_object_agg(card_id, n) from (select card_id, count(*) n from tc_owned where owner_id = auth.uid() group by card_id) x), '{}'),
    'unl', coalesce((select jsonb_object_agg(cosmetic_id, source) from tc_unlocks where user_id = auth.uid()), '{}'),
    'picks', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'reason', reason, 'keepAll', keep_all) order by id) from tc_picks where user_id = auth.uid() and status = 'open'), '[]'),
    'since', coalesce((select since_legendary from tc_pick_state where user_id = auth.uid()), 0),
    'imported', (select imported_at is not null from tc_pick_state where user_id = auth.uid())
  ) $$;

-- one-time import of a save-file collection (career trust, same as offline play). Ignored after the first call.
-- p: { own:{card:count}, unl:[cos], paid:[source_key], picks:[{reason, opts:[card,card,card], keepAll}], since }
create or replace function tc_import(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); k text; v jsonb; i int; pk bigint; ev bigint; pos int; dv int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  insert into tc_pick_state(user_id) values (uid) on conflict do nothing;
  if (select imported_at from tc_pick_state where user_id = uid) is not null then return tc_state(); end if;
  select max(version) into dv from tc_drop_tables;
  for k, v in select * from jsonb_each(coalesce(p->'own', '{}')) loop
    if exists (select 1 from tc_cards where id = k) then
      for i in 1..least(greatest((v #>> '{}')::int, 0), 20) loop insert into tc_owned(card_id, owner_id, origin) values (k, uid, 'import'); end loop;
    end if;
  end loop;
  insert into tc_unlocks(user_id, cosmetic_id, source) select uid, x, 'import' from jsonb_array_elements_text(coalesce(p->'unl', '[]')) x on conflict do nothing;
  insert into tc_reward_events(user_id, source_key, kind, trust, picks) select uid, x, 'achievement', 'career', 0 from jsonb_array_elements_text(coalesce(p->'paid', '[]')) x on conflict do nothing;
  for v in select * from jsonb_array_elements(coalesce(p->'picks', '[]')) loop
    insert into tc_reward_events(user_id, source_key, kind, trust, picks) values (uid, 'import:' || md5(v::text || clock_timestamp()::text), 'achievement', 'career', 1) returning id into ev;
    insert into tc_picks(user_id, reward_event_id, reason, keep_all, drop_version) values (uid, ev, coalesce(v->>'reason', 'Card pick'), coalesce((v->>'keepAll')::boolean, false), dv) returning id into pk;
    pos := 0;
    for k in select jsonb_array_elements_text(v->'opts') loop
      if pos < 3 and exists (select 1 from tc_cards where id = k) then insert into tc_pick_options values (pk, pos, k); pos := pos + 1; end if;
    end loop;
    while pos < 3 loop insert into tc_pick_options values (pk, pos, _tc_roll(0.005, (select odds from tc_drop_tables where version = dv))); pos := pos + 1; end loop;
  end loop;
  update tc_pick_state set since_legendary = coalesce((p->>'since')::int, since_legendary), imported_at = now() where user_id = uid;
  perform _tc_check_sets(uid);
  return tc_state();
end $$;

-- exhibition win / first loss: grant a specific card once per source key
create or replace function tc_grant(p_source_key text, p_card text, p_cosmetic text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); ev bigint;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_card not in (select id from tc_cards where set_id in ('legends', 'exhibitions')) then raise exception 'not grantable'; end if;
  insert into tc_reward_events(user_id, source_key, kind, trust, picks) values (uid, p_source_key, 'exhibition', 'career', 0)
    on conflict (user_id, source_key) do nothing returning id into ev;
  if ev is null then return false; end if;
  insert into tc_owned(card_id, owner_id, origin) values (p_card, uid, 'exhibition');
  if p_cosmetic is not null then insert into tc_unlocks(user_id, cosmetic_id, source) values (uid, p_cosmetic, 'exh:' || p_card) on conflict do nothing; end if;
  insert into tc_unlocks(user_id, cosmetic_id, source) select uid, cosmetic_id, 'card:' || id from tc_cards where id = p_card and cosmetic_id is not null on conflict do nothing;
  perform _tc_check_sets(uid);
  return true;
end $$;

grant execute on function tc_state, tc_import, tc_grant to authenticated;

-- TOPS collectibles, trade screen reads: my offers (open + recent), and the spare legendaries mates can trade.

create or replace function tc_my_trades() returns jsonb
language plpgsql security definer set search_path = public volatile as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  perform _tc_expire();
  return coalesce((select jsonb_agg(x order by x.open desc, x.created_at desc) from (
    select t.id, t.status, t.status = 'open' as open, t.created_at, t.expires_at,
      case when t.sender_id = me then 'out' else 'in' end as dir,
      case when t.sender_id = me then t.receiver_id else t.sender_id end as other,
      (select coalesce(jsonb_agg(ci.card_id), '[]') from tc_trade_items ti join tc_owned ci on ci.id = ti.card_instance_id where ti.trade_id = t.id and ti.side = 'give') as give,
      (select coalesce(jsonb_agg(ci.card_id), '[]') from tc_trade_items ti join tc_owned ci on ci.id = ti.card_instance_id where ti.trade_id = t.id and ti.side = 'get') as get
    from tc_trades t
    where me in (t.sender_id, t.receiver_id) and (t.status = 'open' or t.closed_at > now() - interval '7 days')
    order by t.created_at desc limit 30) x), '[]');
end $$;

-- spare (tradeable) legendaries for me and a list of mates: { "<uuid>": [{"i":instance,"c":card}], ... }
create or replace function tc_trade_board(p_users uuid[]) returns jsonb
language plpgsql security definer set search_path = public volatile as $$
declare me uuid := auth.uid(); u uuid; res jsonb := '{}';
begin
  if me is null then raise exception 'not signed in'; end if;
  perform _tc_expire();
  foreach u in array (array[me] || coalesce(p_users[1:40], '{}')) loop
    res := res || jsonb_build_object(u::text, coalesce((select jsonb_agg(jsonb_build_object('i', instance_id, 'c', card_id)) from tc_tradeable(u)), '[]'));
  end loop;
  return res;
end $$;

-- accept: substitute a free copy when the asked-for one is busy; nobody ends a trade with zero copies
create or replace function tc_trade_respond(p_trade bigint, p_action text) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t tc_trades; it record; n int; alt bigint;
begin
  perform _tc_expire();
  select * into t from tc_trades where id = p_trade for update;
  if not found or me not in (t.sender_id, t.receiver_id) then raise exception 'no such trade'; end if;
  if t.status <> 'open' then return t.status; end if;
  if p_action = 'cancel' and me = t.sender_id or p_action = 'decline' and me = t.receiver_id then
    update tc_owned set locked_by_trade = null where locked_by_trade = t.id;
    update tc_trades set status = case when p_action = 'cancel' then 'cancelled' else 'declined' end, closed_at = now() where id = t.id;
    return p_action;
  end if;
  if p_action <> 'accept' or me <> t.receiver_id then raise exception 'not allowed'; end if;
  perform 1 from tc_owned where id in (select card_instance_id from tc_trade_items where trade_id = t.id) order by id for update;
  for it in select ti.side, ci.* from tc_trade_items ti join tc_owned ci on ci.id = ti.card_instance_id where ti.trade_id = t.id loop
    if it.side = 'give' and (it.owner_id <> t.sender_id or it.locked_by_trade <> t.id) then raise exception 'offer changed'; end if;
    if it.side = 'get' and (it.owner_id <> t.receiver_id or it.locked_by_trade is not null) then
      -- the asked-for copy is busy: any other free copy of the same card will do
      select o.id into alt from tc_owned o where o.owner_id = t.receiver_id and o.card_id = it.card_id and o.locked_by_trade is null
        and o.id not in (select card_instance_id from tc_trade_items where trade_id = t.id) order by o.obtained_at desc, o.id desc limit 1 for update;
      if alt is null then raise exception 'your card is no longer available'; end if;
      update tc_trade_items set card_instance_id = alt where trade_id = t.id and card_instance_id = it.id;
    end if;
  end loop;
  -- both players keep at least one copy that is not leaving in this or another open trade
  for it in select ti.side, ci.card_id, count(*) k from tc_trade_items ti join tc_owned ci on ci.id = ti.card_instance_id where ti.trade_id = t.id group by 1, 2 loop
    select count(*) into n from tc_owned o where o.owner_id = case it.side when 'give' then t.sender_id else t.receiver_id end and o.card_id = it.card_id
      and o.id not in (select card_instance_id from tc_trade_items where trade_id = t.id) and (o.locked_by_trade is null);
    if n < 1 then
      if exists (select 1 from tc_owned o where o.owner_id = case it.side when 'give' then t.sender_id else t.receiver_id end and o.card_id = it.card_id and o.locked_by_trade is not null and o.locked_by_trade <> t.id) then
        raise exception '%', case it.side when 'give' then 'their spare is tied up in another offer' else 'your spare is in another offer, cancel that one first' end;
      end if;
      raise exception '%', case it.side when 'give' then 'they no longer have a spare' else 'you must keep one copy' end;
    end if;
  end loop;
  update tc_owned ci set owner_id = case ti.side when 'give' then t.receiver_id else t.sender_id end, locked_by_trade = null, origin = 'trade'
    from tc_trade_items ti where ti.trade_id = t.id and ci.id = ti.card_instance_id;
  update tc_trades set status = 'accepted', closed_at = now() where id = t.id;
  perform _tc_check_sets(t.sender_id); perform _tc_check_sets(t.receiver_id);
  return 'accepted';
end $$;

revoke all on function tc_my_trades, tc_trade_board from public, anon;
grant execute on function tc_my_trades, tc_trade_board to authenticated;


insert into public.tc_card_sets (id, name, completion_cosmetic, sort) values ('regulars', 'The Regulars', null, 1), ('legends', 'Legends', null, 2), ('nineclub', 'Nine-Dart Club', null, 3);
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive) values ('deano','regulars',1,'Deano','common','a','wear_mullet',false), ('shazza','regulars',2,'Shazza','uncommon','a','wear_towel',false),
  ('jonno','regulars',3,'Jonno','rare','a',null,false), ('kev','regulars',4,'Kev','epic','a',null,false), ('power','legends',5,'The Power','legendary','a','title_power',false), ('ninex','nineclub',6,'Nine','legendary','a','flight_gold',true);

-- Hayden's other projects live in the same database. The season's files must leave them exactly alone (tests/s5-launch-sql.js 8)
create table public.grow_readings (id bigserial primary key, v numeric); insert into public.grow_readings (v) values (1), (2);
create table public.mkt_items (id bigserial primary key, t text); insert into public.mkt_items (t) values ('a');
create table public.pantry_state (id int primary key, d jsonb); insert into public.pantry_state values (1, '{}');
create table public.holdings (user_id uuid, n int); create table public.profiles (id uuid primary key, name text); insert into public.profiles values ('11111111-1111-4111-8111-111111111111', 'x');
alter table public.holdings enable row level security; alter table public.profiles enable row level security;
create policy "own holdings" on public.holdings for all using (user_id = auth.uid()); create policy "own profile" on public.profiles for all using (id = auth.uid());
create function public.pantry_state_touch() returns trigger language plpgsql set search_path = '' as $$ begin return new; end $$;
create trigger pantry_state_touch before update on public.pantry_state for each row execute function public.pantry_state_touch();
grant all on public.grow_readings, public.mkt_items, public.pantry_state, public.holdings, public.profiles to anon, authenticated;
