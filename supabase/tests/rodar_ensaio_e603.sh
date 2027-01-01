#!/usr/bin/env bash
# Roda o ensaio da E603 num banco descartavel, na ordem da main, e confere que
# as funcoes do caminho sao as de producao (len/md5).
#
#   bash supabase/tests/rodar_ensaio_e603.sh
#
# Nunca aponte para producao: o script so aceita 127.0.0.1/localhost.
# Depende do `pg-descartavel` (dados em memoria, some ao parar).
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
NOME="${NOME:-e603-ensaio}"

if pg-descartavel url "$NOME" >/dev/null 2>&1; then
  URL="$(pg-descartavel url "$NOME")"
else
  pg-descartavel subir --imagem postgres:17 --nome "$NOME" --horas 2 \
    --dono repo/Promo_Design_V2-ensaio-e603 >/dev/null
  URL="$(pg-descartavel url "$NOME")"
fi
case "$URL" in
  *@127.0.0.1*|*@localhost*) ;;
  *) echo "recusado: $URL nao e banco descartavel" >&2; exit 1 ;;
esac

cd "$RAIZ"

# Ordem do caminho. Cada arquivo e migration da main: nada de copia local.
ARQUIVOS=(
  supabase/tests/preparo_ensaio_e603.sql
  supabase/migrations/20261125120000_integration_multi_destino.sql
  supabase/migrations/20261127020000_mapa_tecnicas_editavel.sql
  supabase/migrations/20261231120000_os_fechada_no_barramento.sql
  supabase/migrations/20270105110000_arte_ausente_nao_fica_perdida.sql
  supabase/migrations/20270105170000_falha_de_os_volta_para_a_fila.sql
  supabase/migrations/20270108100000_job_do_fast_leva_arte_e_mockup.sql
  supabase/migrations/20270111100000_os_do_pedido_formalizado.sql
  supabase/migrations/20270112100000_cores_do_evento_em_lista.sql
  supabase/migrations/20270113100000_os_fechada_so_com_ids_do_contrato.sql
)

# `mockup_drafts` e tabela do front (mockups), fora do caminho da O.S.: a
# migration que a altera para ali e o resto do arquivo continua valendo.
TOLERADO='relation "public.mockup_drafts" does not exist'

for f in "${ARQUIVOS[@]}"; do
  saida="$(psql "$URL" -v ON_ERROR_STOP=1 -q -f "$f" 2>&1 || true)"
  erro="$(printf '%s\n' "$saida" | grep -E '^psql:.*ERROR:' || true)"
  if [ -n "$erro" ] && ! printf '%s\n' "$erro" | grep -qF "$TOLERADO"; then
    echo "FALHOU em $f:"; printf '%s\n' "$erro"; exit 1
  fi
  printf 'ok   %s\n' "$f"
done

echo '--- ensaio ---'
psql "$URL" -At -f supabase/tests/ensaio_e603_os_do_pedido.sql 2>&1 | sed -E 's/^psql:[^ ]* //'

echo '--- funcoes do caminho (esperado de producao) ---'
psql "$URL" -At -c "
  select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') '
         || length(p.prosrc) || '/' || left(md5(p.prosrc), 8)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('design_os_fechada_falta','design_os_fechada_dados',
       'design_os_fechada_tentar_publicar','tg_os_fechada_arte_chegou',
       'tg_os_fechada_publicar','integration_os_cores','integration_os_payload',
       'design_os_dos_itens_do_pedido','eventos_tratador_do_sistema')
   order by 1"