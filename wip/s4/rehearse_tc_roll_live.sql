-- _tc_roll and _tc_check_sets exactly as read from live (read-only, 30 Nov), for the rehearsal copy
create or replace function public._tc_roll(p_leg numeric, p_odds jsonb) returns text language plpgsql set search_path to 'public' as $function$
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
end $function$;
