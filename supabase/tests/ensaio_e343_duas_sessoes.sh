#!/usr/bin/env bash
# Ensaio da E343 com DUAS sessoes ao mesmo tempo: o despachante responde
# enquanto a O.S. e alterada, nas duas ordens.
#
# Rodar SO em banco descartavel com a migration 20270115100000 aplicada e
# usuario que ignore RLS (os dados FICAM no banco):
#   bash supabase/tests/ensaio_e343_duas_sessoes.sh "$URL"
set -euo pipefail
URL=${1:?uso: ensaio_e343_duas_sessoes.sh <url do banco descartavel>}
sql() { psql "$URL" -XAtq -v ON_ERROR_STOP=1 "$@"; }
dono=00000000-0000-4000-8000-0000000000d4
sql -c "insert into auth.users (id, email) values ('$dono', 'sessoes@ensaio.invalid') on conflict do nothing"

falhas=0; total=0
nova() { # execucao -> id de O.S. completa, fechada (linha pendente)
  local id
  id=$(sql -c "insert into public.service_orders
    (user_id, os_number, client_name, product_name, technique, art_colors, art_file_data_url,
     quantity, delivery_date, mockup_image_url, execucao, champions_pedido_id, champions_item_id)
    values ('$dono', 'S' || substr(md5(random()::text), 1, 12), 'Contato', 'Caneca', 'Laser', 'Azul', 'u/a.pdf', 101, current_date + 10,
     'https://ensaio.invalid/m.png', '$1', gen_random_uuid(), gen_random_uuid()) returning id")
  sql -c "update public.service_orders set status = 'pronta' where id = '$id'"
  echo "$id"
}

for execucao in externa interna; do
  porta=supply; outra=interna
  if [ "$execucao" = interna ]; then porta=fast_gravacoes; outra=externa; fi
  for mudanca in "quantity = 555" "status = 'cancelada'" "status = 'em_producao'" "execucao = '$outra'" "deleted_at = now()"; do
    for resposta in delivered failed; do
      for primeiro in os despachante; do
        id=$(nova "$execucao")
        ev="(select event_id from public.integration_queue where entity_id = '$id' and destination = '$porta' and event = 'os.closed')"
        # reserva do despachante (o que ele vai enviar fica guardado)
        sql -c "update public.integration_queue set attempts = attempts + 1, next_attempt_at = now() + interval '1 hour' where event_id = $ev"
        os="update public.service_orders set $mudanca where id = '$id';"
        if [ "$resposta" = delivered ]; then call="public.mark_integration_delivered($ev)"
        else call="public.mark_integration_failed($ev, 'erro')"; fi
        desp="set local role service_role; select $call;"
        if [ "$primeiro" = os ]; then a=$os; b=$desp; else a=$desp; b=$os; fi
        # a primeira segura a transacao aberta; a segunda chega no meio
        sql -c "begin; $a select pg_sleep(0.8); commit;" >/dev/null & p1=$!
        sleep 0.3
        sql -c "begin; $b commit;" >/dev/null & p2=$!
        wait $p1; wait $p2
        # Invariantes: entregue = o que saiu e mudanca registrada; falha = linha
        # com o conteudo atual se ainda vale, senao fora; a outra porta nunca
        # recebe sozinha depois da entrega.
        r=$(sql -c "
          with l as (select * from public.integration_queue where entity_id = '$id'),
               p as (select * from l where destination = '$porta' and event = 'os.closed'),
               s as (select * from public.service_orders where id = '$id'),
               v as (select public.integration_os_apta(s, '$porta', 'os.closed') apta from s)
          select case
            when '$resposta' = 'delivered' then
              p.status = 'delivered'
              and coalesce(p.payload #>> '{dados,qtd_pedida}', p.payload ->> 'quantity') = '101'
              and exists (select 1 from l where event = 'os.revisar' and destination = '$porta')
              and not exists (select 1 from l where destination <> '$porta' and status = 'pending')
            when v.apta then
              p.status = 'pending'
              and coalesce(p.payload #>> '{dados,qtd_pedida}', p.payload ->> 'quantity') = s.quantity::text
            else p.status = 'skipped'
          end from p, s, v")
        total=$((total + 1))
        if [ "$r" != t ]; then
          falhas=$((falhas + 1))
          echo "FALHOU: $execucao / $mudanca / $resposta / primeiro=$primeiro"
          sql -c "select destination, event, status, last_error from public.integration_queue where entity_id = '$id'"
        fi
      done
    done
  done
done
echo "duas sessoes: $((total - falhas))/$total casos ok"
[ "$falhas" -eq 0 ]
