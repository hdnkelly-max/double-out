-- S4 After Dark set (Director dir-s4-art 69aa1e49, Nos. 205-216): 12 cards, no set reward. Add only, idempotent, cards go in ACTIVE.
-- Same shape as C1 + C2 for the 60 (tools/cards4-gen.py / cards4-sql.py from tc/cards4.js; C1/C2 regenerated to include it). Rarity odds untouched:
-- _tc_roll picks the rarity first, then a card in it (half Season 4), so legendary stays the rarest. Set reward null = _tc_check_sets never unlocks it.
begin;
insert into public.tc_card_sets (id, name, completion_cosmetic, sort) values ('s4_after_dark', 'After Dark', null, 19) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_doubletop', 's4_after_dark', 205, 'Double Top', 'common', 'assets/cards/art/ad_doubletop.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_mankini', 's4_after_dark', 206, 'Mankini Walk-On', 'common', 'assets/cards/art/ad_mankini.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_walkofshame', 's4_after_dark', 207, 'Walk of Shame', 'common', 'assets/cards/art/ad_walkofshame.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_shaftpolish', 's4_after_dark', 208, 'Shaft Polish', 'common', 'assets/cards/art/ad_shaftpolish.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_stripdarts', 's4_after_dark', 209, 'Strip Darts', 'common', 'assets/cards/art/ad_stripdarts.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_hottub', 's4_after_dark', 210, 'Hot Tub Time', 'uncommon', 'assets/cards/art/ad_hottub.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_lostproperty', 's4_after_dark', 211, 'Lost Property', 'uncommon', 'assets/cards/art/ad_lostproperty.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_budgie', 's4_after_dark', 212, 'Budgie Smugglers', 'uncommon', 'assets/cards/art/ad_budgie.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_streaker', 's4_after_dark', 213, 'The Streaker', 'rare', 'assets/cards/art/ad_streaker.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_ladiesnight', 's4_after_dark', 214, 'Ladies'' Night', 'rare', 'assets/cards/art/ad_ladiesnight.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_room180', 's4_after_dark', 215, 'Room 180', 'epic', 'assets/cards/art/ad_room180.webp', null, false, true) on conflict (id) do nothing;
insert into public.tc_cards (id, set_id, no, name, rarity, art_key, cosmetic_id, exclusive, active) values ('ad_hitthespot', 's4_after_dark', 216, 'Hit the Spot', 'legendary', 'assets/cards/art/ad_hitthespot.webp', null, false, true) on conflict (id) do nothing;
do $chk$ declare n int; begin
  select count(*) into n from (values
    ('ad_doubletop', 205, 'Double Top', 'common'),
    ('ad_mankini', 206, 'Mankini Walk-On', 'common'),
    ('ad_walkofshame', 207, 'Walk of Shame', 'common'),
    ('ad_shaftpolish', 208, 'Shaft Polish', 'common'),
    ('ad_stripdarts', 209, 'Strip Darts', 'common'),
    ('ad_hottub', 210, 'Hot Tub Time', 'uncommon'),
    ('ad_lostproperty', 211, 'Lost Property', 'uncommon'),
    ('ad_budgie', 212, 'Budgie Smugglers', 'uncommon'),
    ('ad_streaker', 213, 'The Streaker', 'rare'),
    ('ad_ladiesnight', 214, 'Ladies'' Night', 'rare'),
    ('ad_room180', 215, 'Room 180', 'epic'),
    ('ad_hitthespot', 216, 'Hit the Spot', 'legendary')) m(id, no, name, rarity) left join public.tc_cards c using (id)
    where c.id is null or (c.set_id, c.no, c.name, c.rarity, c.art_key, c.exclusive) is distinct from ('s4_after_dark', m.no, m.name, m.rarity, 'assets/cards/art/' || m.id || '.webp', false);
  if n > 0 then raise exception 'C3: % After Dark rows differ from the manifest', n; end if;
  select count(*) into n from public.tc_cards where set_id = 's4_after_dark'; if n <> 12 then raise exception 'C3: % cards in the set, not 12', n; end if;
  select count(*) into n from public.tc_card_sets where id = 's4_after_dark' and name = 'After Dark' and completion_cosmetic is null and sort = 19; if n <> 1 then raise exception 'C3: set row wrong'; end if;
end $chk$;
commit;
