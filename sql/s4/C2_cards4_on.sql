-- S4 cards, C2: switch them on (at the switchover, after tops_season_set('S4_ACTIVE')). PREPARED, NOT APPLIED. See C1_cards4_seed.sql.
-- Reconciles to the manifest exactly: live cards on, held cards off; each set's reward is the manifest's (null for a held set, a set with a held card, and Home Sweet Home).
begin;
update public.tc_cards set active = (id in ('tn2_funnel','tn2_nosebeers','tn2_boatbumps','tn2_nostril','tn2_pinger','tn2_dragon','tn2_insurance','tn2_wizard','tn2_diplomatic','tn2_spew','tn2_recovery','tn2_3am9','bn_bigsesh','bn_kebab','bn_durry','bn_lostrent','bn_multi','bn_walkofshame','bn_tinnie','bn_pingpong','bn_beerbong','bn_greenroom','bn_bathroom','bn_lockin','hm_shack','hm_drip','hm_cashjob','hm_freshcoat','hm_cardwall','hm_inspector','hm_firstboard','hm_renoblowout','hm_trophyshelf','hm_housewarming','hm_mancave','hm_mansion','td_dairydave','td_gail','td_postie','td_gossip','td_utedog','td_prop','td_mack','td_bookie','td_moonbeam','td_mayor','td_localhero','td_tui','bs_walkon','bs_fancydress','bs_pyro','bs_kauricup','bs_gameshot','bs_scorebug','bs_mc','bs_clayton','bs_aspinall','bs_twohand','bs_heta','bs_sid','ad_doubletop','ad_mankini','ad_walkofshame','ad_shaftpolish','ad_stripdarts','ad_hottub','ad_lostproperty','ad_budgie','ad_streaker','ad_ladiesnight','ad_room180','ad_hitthespot')) where set_id like 's4\_%';
update public.tc_card_sets set completion_cosmetic = 'title_boystripdegenerate' where id = 's4_boys_trip';
update public.tc_card_sets set completion_cosmetic = 'flight_tinnie' where id = 's4_big_night_out';
update public.tc_card_sets set completion_cosmetic = null where id = 's4_home_sweet_home';
update public.tc_card_sets set completion_cosmetic = 'flight_tui' where id = 's4_tui_downs';
update public.tc_card_sets set completion_cosmetic = 'walk_bigstage' where id = 's4_big_stage';
update public.tc_card_sets set completion_cosmetic = null where id = 's4_after_dark';
update public.tc_card_sets set completion_cosmetic = null where id = 's4_after_dark';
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
