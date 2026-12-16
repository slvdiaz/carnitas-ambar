-- El seguimiento de clientes vence por inactividad. Cocina conserva su historial.
alter table ambar.ticket add column last_activity bigint;
alter policy follow on ambar.ticket using (
 token=any(string_to_array((select current_setting('ambar.tokens',true)),','))
 and coalesce(last_activity,placed) > (extract(epoch from statement_timestamp())*1000)::bigint - 7200000
);

grant update(last_activity) on ambar.ticket to anon;
create policy renew_visit on ambar.ticket for update to anon
using (
 token=any(string_to_array((select current_setting('ambar.tokens',true)),','))
 and coalesce(last_activity,placed) > (extract(epoch from statement_timestamp())*1000)::bigint - 7200000
)
with check (last_activity = (extract(epoch from statement_timestamp())*1000)::bigint);

-- Solo una interacción del cliente llama a esta función. Consultar el estado no renueva la visita.
create function public.ambar_activity(tokens text[]) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if cardinality(tokens) not between 1 and 20 or array_ndims(tokens)<>1
    or exists(select 1 from unnest(tokens) v where v is null or v !~ '^[0-9a-f]{32}$')
 then raise exception 'Seguimiento inválido.'; end if;
 perform set_config('ambar.tokens',array_to_string(tokens,','),true);
 update ambar.ticket set last_activity=(extract(epoch from statement_timestamp())*1000)::bigint
 where token=any(tokens);
end; $$;
revoke all on function public.ambar_activity(text[]) from public, authenticated;
grant execute on function public.ambar_activity(text[]) to anon;
notify pgrst,'reload schema';
