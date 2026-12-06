-- RB-059 — Mapa de tecnicas Promo Design -> Fast Gravacoes 1:1.
--
-- Defeito (20261125180000_fix_fg_technique_map_ids.sql:16-52): para caber nos
-- ids curtos da producao do Fast, o mapa fundiu tecnicas diferentes num id so
-- (Laser Fiber + Laser CO2 -> 'laser'; Laser UV + DTF UV + Aplicacao DTF-UV ->
-- 'uv'; os 3 silks -> 'serigrafia'; prensa termica e caneca -> 'sublimacao') e
-- apagou hot stamping, corte, decalque e embossing. Num banco novo (migrations
-- em ordem de nome) esse DELETE roda depois do INSERT de 20261124111500 e as 4
-- tecnicas viram 'skipped'. Em producao a ordem de aplicacao foi outra e as
-- linhas sobreviveram (copia de 01/12), mas o arquivo continua errado.
--
-- Regra desta migration: cada texto de tecnica que o Design emite aponta para
-- exatamente UMA tecnica do Fast, com o mesmo significado. Texto generico de OS
-- antiga ('Laser', 'Serigrafia', 'Sublimacao', 'DTF') vai para o id generico
-- que o Fast ja tem; texto especifico vai para o id especifico.
--
-- Ids do Fast usados (public.techniques do Fast Gravacoes):
--   * ja existem em producao (copia de 01/12/2026): laser, serigrafia,
--     sublimacao, tampografia, dtf, uv ("UV DTF"), bordado, hotstamp, corte,
--     decalque, embossing.
--   * definidos no proprio repo do Fast (20251212212803_e2782029...sql:80-96)
--     e AUSENTES na producao: fiber-laser, laser-co2, laser-uv, silk-textile,
--     silk-vinyl-flat, silk-vinyl-rotative, silk-decal, decal-oven,
--     thermal-press, sublimation-mug, dtf-uv-application.
--
-- ORDEM DE APLICACAO: esta migration so pode ir para producao DEPOIS que o Fast
-- cadastrar os 11 ids ausentes (cartao do Fast). Antes disso o erp-api responde
-- 400 (technique_id inexistente) para essas tecnicas.
--
-- Sem tecnica no Fast (nenhum id inventado aqui; ficam 'skipped' com motivo ate
-- o Fast cadastrar): Digital UV, Adesivo Resinado, Filme de Recorte.
--
-- Nao apaga linhas fora desta lista: o mapa e editavel por owner/admin na tela
-- (20261127020000) e uma linha criada la continua valendo.

INSERT INTO public.integration_technique_map (promo_technique, fg_technique_id)
SELECT public.integration_norm_technique(v.k), v.fg_technique_id
FROM (VALUES
  -- Laser: generico, fibra, CO2 e UV separados.
  ('laser',                           'laser'),
  ('laser fiber',                     'fiber-laser'),
  ('laser fibra',                     'fiber-laser'),
  ('fibra laser',                     'fiber-laser'),
  ('fiber laser',                     'fiber-laser'),
  ('laser co2',                       'laser-co2'),
  ('laser co 2',                      'laser-co2'),
  ('laser uv',                        'laser-uv'),
  -- Serigrafia: generico e os 3 silks separados.
  ('serigrafia',                      'serigrafia'),
  ('silk screen',                     'serigrafia'),
  ('serigrafia têxtil',               'silk-textile'),
  ('silk textil',                     'silk-textile'),
  ('serigrafia vinílica plana',       'silk-vinyl-flat'),
  ('silk vinilico plano',             'silk-vinyl-flat'),
  ('serigrafia vinílica rotativa',    'silk-vinyl-rotative'),
  ('silk vinilico rotativo',          'silk-vinyl-rotative'),
  -- Tampografia.
  ('tampografia',                     'tampografia'),
  ('tampo',                           'tampografia'),
  -- DTF: textil ('dtf'), DTF UV ('uv' = "UV DTF" no Fast) e aplicacao separados.
  ('dtf',                             'dtf'),
  ('dtf textil',                      'dtf'),
  ('(dtf) transfer digital têxtil',   'dtf'),
  ('dtf uv',                          'uv'),
  ('(dtf) transfer digital uv',       'uv'),
  ('aplicacao dtf uv',                'dtf-uv-application'),
  ('aplicação dtf-uv',                'dtf-uv-application'),
  -- Sublimacao e prensa termica separadas; caneca separada do textil.
  ('sublimação',                      'sublimacao'),
  ('sublimação têxtil',               'sublimacao'),
  ('sublimação - caneca',             'sublimation-mug'),
  ('sublimação caneca',               'sublimation-mug'),
  ('prensa térmica',                  'thermal-press'),
  -- Apelidos das OS antigas com encoding quebrado ('Sublima<U+FFFD>o').
  ('sublimao',                        'sublimacao'),
  ('sublimao textil',                 'sublimacao'),
  ('sublimao - caneca',               'sublimation-mug'),
  ('sublimao caneca',                 'sublimation-mug'),
  -- Hot stamping (com e sem fita) e embossing.
  ('hot stamping',                    'hotstamp'),
  ('hot stamp',                       'hotstamp'),
  ('hot stamping (baixo relevo)',     'hotstamp'),
  ('embossing',                       'embossing'),
  -- Corte de midia (plotter).
  ('corte',                           'corte'),
  ('corte mídia',                     'corte'),
  -- Decalque: generico, impressao em silk e queima no forno separados.
  ('decalque',                        'decalque'),
  ('silk decalque',                   'silk-decal'),
  ('decalque forno',                  'decal-oven'),
  -- Bordado.
  ('bordado',                         'bordado')
) AS v(k, fg_technique_id)
ON CONFLICT (promo_technique) DO UPDATE SET
  fg_technique_id = EXCLUDED.fg_technique_id,
  updated_at      = now();

-- Verificacao: as tecnicas da lista da OS (src/features/service-orders/types.ts
-- TECHNIQUES) resolvem para o id esperado, e nenhuma fusao proibida voltou.
DO $verif$
DECLARE
  r record;
  v_got text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('Laser Fiber',                   'fiber-laser'),
      ('Laser UV',                      'laser-uv'),
      ('Laser Co2',                     'laser-co2'),
      ('Serigrafia Têxtil',             'silk-textile'),
      ('Serigrafia Vinílica Plana',     'silk-vinyl-flat'),
      ('Serigrafia Vinílica Rotativa',  'silk-vinyl-rotative'),
      ('Tampografia',                   'tampografia'),
      ('(DTF) Transfer Digital Têxtil', 'dtf'),
      ('(DTF) Transfer Digital UV',     'uv'),
      ('Sublimação - Caneca',           'sublimation-mug'),
      ('Sublimação Têxtil',             'sublimacao'),
      ('Hot Stamping (Baixo Relevo)',   'hotstamp'),
      ('Bordado',                       'bordado'),
      ('Decalque',                      'decalque'),
      ('Aplicação DTF-UV',              'dtf-uv-application'),
      ('Prensa Térmica',                'thermal-press'),
      ('Silk Decalque',                 'silk-decal'),
      ('Decalque Forno',                'decal-oven'),
      ('Corte',                         'corte'),
      ('Embossing',                     'embossing')
    ) AS t(texto, esperado)
  LOOP
    v_got := public.integration_fg_technique(r.texto);
    IF v_got IS DISTINCT FROM r.esperado THEN
      RAISE EXCEPTION 'RB-059: tecnica "%" resolve para "%", esperado "%"',
        r.texto, v_got, r.esperado;
    END IF;
  END LOOP;
END
$verif$;
