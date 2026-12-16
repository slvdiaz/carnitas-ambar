-- Files are uploaded to the public ambar-productos bucket through Storage.
alter table ambar.product
  add column image_file text unique check (image_file ~ '^[0-9a-f-]{36}[.]jpg$'),
  add column revision int not null default 1;
grant insert(image_file), update(name,description,price,cat,photo,image_file,revision), delete on ambar.product to authenticated;
create policy remove_dish on ambar.product for delete to authenticated
 using ((select exists(select from ambar.staff)));

create policy ambar_photo_insert on storage.objects for insert to authenticated
 with check (bucket_id='ambar-productos' and (select exists(select from ambar.staff))
   and name ~ '^[0-9a-f-]{36}[.]jpg$');
create policy ambar_photo_select on storage.objects for select to authenticated
 using (bucket_id='ambar-productos' and (select exists(select from ambar.staff)));
create policy ambar_photo_delete on storage.objects for delete to authenticated
 using (bucket_id='ambar-productos' and (select exists(select from ambar.staff))
   and not exists(select 1 from ambar.product p where p.image_file=objects.name));

create or replace function public.ambar_api(op text,d jsonb default '{}') returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 result jsonb; products jsonb; k text; line jsonb; dish ambar.product%rowtype;
 lines jsonb:='[]'; subtotal int:=0; quantity int; seat int; prev int; dest int;
 img text; prior_image text;
 now_ms bigint:=(extract(epoch from clock_timestamp())*1000)::bigint;
begin
 if octet_length(d::text)>24000 then raise exception 'La solicitud es demasiado grande.'; end if;
 if op not in ('menu','pedir','seguir') then
  if auth.uid() is null then raise exception 'Acceso restringido.'; end if;
  if not exists(select from ambar.staff) then raise exception 'Sin permisos de cocina.'; end if;
 end if;
 if op in ('menu','admin') then
  select jsonb_agg(jsonb_build_object('id',id,'name',name,'desc',description,'cat',cat,'price',price,'photo',photo,'image',image_file,'revision',revision,'available',available) order by id)
  into products from ambar.product;
  products:=coalesce(products,'[]'::jsonb);
  if op='menu' then return jsonb_build_object('products',products); end if;
  select coalesce(jsonb_agg(t.payload||jsonb_build_object('id',t.id,'stage',t.stage,'placed',t.placed,'changed',t.changed) order by placed,id),'[]') into result
  from (select * from ambar.ticket where stage<3 union all (select * from ambar.ticket where stage>=3 order by changed desc limit 150)) t;
  return jsonb_build_object('orders',result,'products',products,'tables',8,'now',now_ms);
 elsif op='seguir' then
  if jsonb_typeof(d->'tokens') is distinct from 'array' or jsonb_array_length(d->'tokens')>20 then raise exception 'Seguimiento inválido.'; end if;
  select string_agg(v,',') into k from jsonb_array_elements_text(d->'tokens') v where v ~ '^[0-9a-f]{32}$';
  perform set_config('ambar.tokens',coalesce(k,''),true);
  select coalesce(jsonb_agg(t.payload||jsonb_build_object('id',t.id,'stage',t.stage,'placed',t.placed,'changed',t.changed) order by t.id desc),'[]') into result
  from ambar.ticket t where token=any(string_to_array(k,','));
  return result;
 elsif op='pedir' then
  k:=d->>'token'; seat:=(d->>'table')::int;
  if k is null or k !~ '^[0-9a-f]{32}$' or seat is null or seat not between 1 and 8
    or jsonb_typeof(d->'items') is distinct from 'array' or jsonb_array_length(d->'items') not between 1 and 40
    or length(d->>'note')>180 then raise exception 'Revisa los datos del pedido.'; end if;
  perform pg_advisory_xact_lock(81542,seat);
  perform set_config('ambar.tokens',k,true);
  perform set_config('ambar.new_token',k,true);
  if exists(select from ambar.ticket where token=k) then return '{"ok":true}'; end if;
  perform set_config('ambar.seat',seat::text,true);
  insert into ambar.quota as q values(seat,now_ms/60000,1)
  on conflict on constraint quota_pkey do update set minute=excluded.minute,
    used=case when q.minute=excluded.minute then q.used+1 else 1 end
  where q.minute<>excluded.minute or q.used<30;
  if not found then raise exception 'La mesa tiene muchos pedidos. Intenta de nuevo en un minuto.'; end if;
  for line in select * from jsonb_array_elements(d->'items') loop
   quantity:=(line->>'qty')::int;
   if quantity is null or quantity not between 1 and 30 or length(line->>'comment')>150 then raise exception 'Revisa las cantidades y notas.'; end if;
   select * into dish from ambar.product where id=(line->>'id')::int;
   if not found or not dish.available then raise exception 'Un producto se agotó. Revisa el pedido.'; end if;
   if dish.price is distinct from (line->>'price')::int then raise exception 'El precio cambió. Vuelve a agregar el producto.'; end if;
   if line ? 'name' and dish.name is distinct from (line->>'name') then raise exception 'El producto cambió. Vuelve a agregarlo.'; end if;
   subtotal:=subtotal+dish.price*quantity;
   lines:=lines||jsonb_build_object('name',dish.name,'id',dish.id,'price',dish.price,'qty',quantity,'comment',trim(coalesce(line->>'comment','')));
  end loop;
  insert into ambar.ticket(token,mesa,payload) values(k,seat,jsonb_build_object('table',seat,'total',subtotal,'note',trim(coalesce(d->>'note','')),'items',lines)) on conflict (token) do nothing;
 elsif op='admin/estado' then
  prev:=(d->>'from')::int; dest:=(d->>'to')::int;
  update ambar.ticket set stage=dest,changed=now_ms where id=(d->>'id')::int and stage=prev and prev between 0 and 2 and dest in (prev+1,4);
  if not found then raise exception 'El pedido ya cambió. Revisa el tablero.'; end if;
 elsif op='admin/producto' then
  update ambar.product set available=(d->>'available')::boolean where id=(d->>'id')::int;
  if not found then raise exception 'Ese producto no existe.'; end if;
 elsif op in ('admin/nuevo','admin/editar','admin/eliminar') then
  if op!='admin/nuevo' then
   select image_file into prior_image from ambar.product
    where id=(d->>'id')::int and revision=(d->>'revision')::int for update;
   if not found then raise exception 'El producto cambió. Cierra esta ventana y vuelve a abrirlo.'; end if;
  end if;
  if op='admin/eliminar' then
   delete from ambar.product where id=(d->>'id')::int;
  else
   img:=nullif(d->>'image','');
   if img is not null and not exists (
     select from storage.objects where bucket_id='ambar-productos' and name=img
   ) then raise exception 'No se encontró la foto. Vuelve a subirla.'; end if;
   if op='admin/nuevo' then
    insert into ambar.product(name,description,price,cat,photo,image_file)
     values(trim(d->>'name'),trim(coalesce(d->>'desc','')),(d->>'price')::int,d->>'cat',(d->>'photo')::int,img);
   else
    update ambar.product set name=trim(d->>'name'),description=trim(coalesce(d->>'desc','')),
     price=(d->>'price')::int,cat=d->>'cat',photo=(d->>'photo')::int,image_file=img,revision=revision+1
     where id=(d->>'id')::int;
   end if;
  end if;
  return jsonb_build_object('ok',true,'unused',case when prior_image is distinct from img then prior_image end);
 else raise exception 'Acción desconocida.';
 end if;
 return '{"ok":true}';
exception when unique_violation then raise exception 'Ya existe un producto con este nombre.';
end; $$;
revoke all on function public.ambar_api(text,jsonb) from public;
grant execute on function public.ambar_api(text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
