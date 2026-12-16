alter policy limited on ambar.quota
using (seat = nullif((select current_setting('ambar.seat',true)),'')::integer)
with check (seat = nullif((select current_setting('ambar.seat',true)),'')::integer and used between 1 and 30);
alter policy place on ambar.ticket
with check(token=(select current_setting('ambar.new_token',true)) and stage=0);
alter policy follow on ambar.ticket
using(token=any(string_to_array((select current_setting('ambar.tokens',true)),',')));
