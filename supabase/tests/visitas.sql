-- Comprobación transaccional con pedidos sintéticos, sin consumir folios.
begin;
do $$
declare
 t bigint:=(extract(epoch from statement_timestamp())*1000)::bigint;
 recent text:=replace(gen_random_uuid()::text,'-','');
 expired text:=replace(gen_random_uuid()::text,'-','');
 active text:=replace(gen_random_uuid()::text,'-','');
 d jsonb:=jsonb_build_object('tokens',array[recent,expired,active]);
 tickets jsonb;
begin
 insert into ambar.ticket(id,token,mesa,payload,placed) overriding system value
 values (-101,recent,1,'{}',t-7199999),(-102,expired,1,'{}',t-7200000),(-103,active,1,'{}',t-9000000);
 update ambar.ticket set last_activity=t-1000 where token=active;
 set local role anon;
 tickets:=public.ambar_api('seguir',d);
 if jsonb_array_length(tickets)<>2 or tickets @> '[{"id":-102}]' then raise exception 'Vencimiento incorrecto'; end if;
 if exists(select from ambar.ticket where token=recent and last_activity is not null) then raise exception 'La lectura renovó la sesión'; end if;
 perform public.ambar_activity(array[recent,expired]);
 if jsonb_array_length(public.ambar_api('seguir',d))<>2 then raise exception 'Se reactivó un pedido vencido'; end if;
 reset role;
 if (select count(*) from ambar.ticket where id in (-101,-102,-103))<>3
    or (select last_activity from ambar.ticket where token=recent) is distinct from t
    or (select last_activity from ambar.ticket where token=expired) is not null
    or (select last_activity from ambar.ticket where token=active) is distinct from t-1000
 then raise exception 'Renovación o conservación incorrecta'; end if;
end $$;
rollback;
