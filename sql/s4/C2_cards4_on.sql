-- S4 cards, C2: switch them on (at the switchover, after tops_season_set('S4_ACTIVE')). PREPARED, NOT APPLIED. See C1_cards4_seed.sql.
begin;
update public.tc_cards set active = true where set_id like 's4\_%';
update public.tc_card_sets set completion_cosmetic = 'title_boystripdegenerate' where id = 's4_boys_trip';
update public.tc_card_sets set completion_cosmetic = 'flight_tinnie' where id = 's4_big_night_out';
update public.tc_card_sets set completion_cosmetic = 'flight_tui' where id = 's4_tui_downs';
update public.tc_card_sets set completion_cosmetic = 'walk_bigstage' where id = 's4_big_stage';
-- within the rolled rarity, half the time a Season 4 card (when the pool has both); the odds table and pity untouched
create or replace function public._tc_roll(p_leg numeric, p_odds jsonb) returns text language plpgsql set search_path to 'public' as $function$
declare r numeric := random(); v_rar text; acc numeric := 0; rest numeric; k text; v_new boolean; v_has_new boolean; v_has_old boolean;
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
  v_has_new := exists (select 1 from tc_cards where rarity = v_rar and active and not exclusive and set_id like 's4\_%');
  v_has_old := exists (select 1 from tc_cards where rarity = v_rar and active and not exclusive and set_id not like 's4\_%');
  if v_has_new and v_has_old then v_new := random() < 0.5;
    return (select id from tc_cards where rarity = v_rar and active and not exclusive and (set_id like 's4\_%') = v_new order by random() limit 1); end if;
  return (select id from tc_cards where rarity = v_rar and active and not exclusive order by random() limit 1);
end $function$;
commit;
