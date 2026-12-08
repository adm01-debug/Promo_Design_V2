-- RB-059: Mapa de tecnicas Promo Design -> Fast Gravacoes (parte segura).
--
-- Defeito (20261125180000_fix_fg_technique_map_ids.sql:16-52): para caber nos
-- ids curtos da producao do Fast, o mapa fundiu tecnicas diferentes num id so e
-- apagou hot stamping, corte, decalque e embossing. Num banco novo (migrations
-- em ordem de nome) esse DELETE roda depois do INSERT de 20261124111500 e as 4
-- tecnicas viram 'skipped'.
--
-- Esta migration cobre APENAS os textos que resolvem para ids que ja existem em
-- producao no Fast (laser, serigrafia, sublimacao, tampografia, dtf, uv, bordado,
-- hotstamp, corte, decalque, embossing). Texto generico de OS antiga ('Laser',
-- 'Serigrafia', 'Sublimacao', 'DTF') vai para o id generico que o Fast ja tem.
--
-- A separacao fina (fiber-laser, laser-co2, laser-uv, silk-*, decal-oven,
-- thermal-press, sublimation-mug, dtf-uv-application) esta em
-- 20261206210500_mapa_tecnicas_fast_especificas.sql, que so pode ir para
-- producao depois que o Fast cadastrar aqueles ids: antes disso o erp-api
-- responde 400 (technique_id inexistente) e o evento cai em 'failed'.
--
-- Nao apaga linhas fora desta lista: o mapa e editavel por owner/admin na tela
-- (20261127020000) e uma linha criada la continua valendo.

INSERT INTO public.integration_technique_map (promo_technique, fg_technique_id)
SELECT public.integration_norm_technique(v.k), v.fg_technique_id
FROM (VALUES
  ('laser',                           'laser'),
  ('serigrafia',                      'serigrafia'),
  ('silk screen',                     'serigrafia'),
  ('tampografia',                     'tampografia'),
  ('tampo',                           'tampografia'),
  ('dtf',                             'dtf'),
  ('dtf textil',                      'dtf'),
  ('(dtf) transfer digital têxtil',   'dtf'),
  ('dtf uv',                          'uv'),
  ('(dtf) transfer digital uv',       'uv'),
  ('sublimação',                      'sublimacao'),
  ('sublimação têxtil',               'sublimacao'),
  ('sublimao',                        'sublimacao'),
  ('sublimao textil',                 'sublimacao'),
  ('hot stamping',                    'hotstamp'),
  ('hot stamp',                       'hotstamp'),
  ('hot stamping (baixo relevo)',     'hotstamp'),
  ('embossing',                       'embossing'),
  ('corte',                           'corte'),
  ('corte mídia',                     'corte'),
  ('decalque',                        'decalque'),
  ('bordado',                         'bordado')
) AS v(k, fg_technique_id)
ON CONFLICT (promo_technique) DO UPDATE SET
  fg_technique_id = EXCLUDED.fg_technique_id,
  updated_at      = now();

-- Verificacao: nenhum texto generico aponta para id ausente no Fast e as 4
-- tecnicas antes apagadas voltam a resolver.
DO $verif$
DECLARE
  r record;
  v_got text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('Laser',                         'laser'),
      ('Serigrafia',                    'serigrafia'),
      ('Silk Screen',                   'serigrafia'),
      ('Tampografia',                   'tampografia'),
      ('Tampo',                         'tampografia'),
      ('(DTF) Transfer Digital Textil', 'dtf'),
      ('(DTF) Transfer Digital UV',     'uv'),
      ('DTF',                           'dtf'),
      ('Sublimacao',                    'sublimacao'),
      ('Sublimacao Textil',             'sublimacao'),
      ('Sublimao',                      'sublimacao'),
      ('Hot Stamping (Baixo Relevo)',   'hotstamp'),
      ('Embossing',                     'embossing'),
      ('Corte',                         'corte'),
      ('Corte Midia',                   'corte'),
      ('Decalque',                      'decalque'),
      ('Bordado',                       'bordado')
    ) AS t(texto, esperado)
  LOOP
    v_got := public.integration_fg_technique(r.texto);
    IF v_got IS DISTINCT FROM r.esperado THEN
      RAISE EXCEPTION 'RB-059 seguro: tecnica "%" resolve para "%", esperado "%"',
        r.texto, v_got, r.esperado;
    END IF;
  END LOOP;
END
$verif$;
