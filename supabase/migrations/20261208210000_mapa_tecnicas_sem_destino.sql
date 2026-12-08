-- As 3 tecnicas do seletor de OS que nao tinham destino no Fast.
--
-- Sem linha no mapa, public.integration_fg_technique() devolve NULL e o evento
-- cai em 'skipped' com motivo 'tecnica nao mapeada': nenhum job nasce no Fast.
-- A OS fica pronta no Design e nada aparece para a producao.
--
-- Destino escolhido pela maquina que executa a tecnica, sem inventar id:
--   Digital UV       -> uv      (a impressora UV do Fast; 'uv' = UV DTF)
--   Adesivo Resinado -> uv      (adesivo vinilico impresso em UV e resinado)
--   Filme de Recorte -> corte   (plotter de recorte, ja mapeado para 'corte')
--
-- Nao apaga linhas fora desta lista: o mapa e editavel por owner/admin na tela
-- (20261127020000) e uma linha criada la continua valendo.

INSERT INTO public.integration_technique_map (promo_technique, fg_technique_id)
SELECT public.integration_norm_technique(v.k), v.fg_technique_id
FROM (VALUES
  ('Digital UV',                      'uv'),
  ('Adesivo Resinado',                'uv'),
  ('Filme de Recorte',                'corte')
) AS v(k, fg_technique_id)
ON CONFLICT (promo_technique) DO UPDATE SET
  fg_technique_id = EXCLUDED.fg_technique_id,
  updated_at      = now();

-- Verificacao: as 3 tecnicas passam a resolver para um id que existe no Fast.
DO $verif$
DECLARE
  r record;
  v_got text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('Digital UV',       'uv'),
      ('Adesivo Resinado', 'uv'),
      ('Filme de Recorte', 'corte')
    ) AS t(texto, esperado)
  LOOP
    v_got := public.integration_fg_technique(r.texto);
    IF v_got IS DISTINCT FROM r.esperado THEN
      RAISE EXCEPTION 'tecnicas sem destino: "%" resolve para "%", esperado "%"',
        r.texto, v_got, r.esperado;
    END IF;
  END LOOP;
END
$verif$;