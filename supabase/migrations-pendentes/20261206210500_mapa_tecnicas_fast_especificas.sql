-- RB-059: Mapa de tecnicas Design -> Fast: separacao fina dos ids especificos.
--
-- PRE-REQUISITO DE PRODUCAO: o Fast Gravacoes precisa cadastrar em
-- `public.techniques` os ids usados abaixo. Sao eles: fiber-laser, laser-co2,
-- laser-uv, silk-textile, silk-vinyl-flat, silk-vinyl-rotative, silk-decal,
-- decal-oven, thermal-press, sublimation-mug, dtf-uv-application.
--
-- Antes desse cadastro o erp-api responde 400 (technique_id inexistente) e o
-- evento de integracao cai em 'failed'. Por isso esta migration e separada da
-- parte segura (20261206210000) e so deve ser aplicada em producao depois do
-- cartao do Fast.
--
-- Em ambiente novo (sem Fast) ela e inofensiva: apenas popula o mapa.

INSERT INTO public.integration_technique_map (promo_technique, fg_technique_id)
SELECT public.integration_norm_technique(v.k), v.fg_technique_id
FROM (VALUES
  ('laser fiber',                     'fiber-laser'),
  ('laser fibra',                     'fiber-laser'),
  ('fibra laser',                     'fiber-laser'),
  ('fiber laser',                     'fiber-laser'),
  ('laser co2',                       'laser-co2'),
  ('laser co 2',                      'laser-co2'),
  ('laser uv',                        'laser-uv'),
  ('serigrafia têxtil',               'silk-textile'),
  ('silk textil',                     'silk-textile'),
  ('serigrafia vinílica plana',       'silk-vinyl-flat'),
  ('silk vinilico plano',             'silk-vinyl-flat'),
  ('serigrafia vinílica rotativa',    'silk-vinyl-rotative'),
  ('silk vinilico rotativo',          'silk-vinyl-rotative'),
  ('aplicacao dtf uv',                'dtf-uv-application'),
  ('aplicação dtf-uv',                'dtf-uv-application'),
  ('sublimação - caneca',             'sublimation-mug'),
  ('sublimação caneca',               'sublimation-mug'),
  ('prensa térmica',                  'thermal-press'),
  ('sublimao - caneca',               'sublimation-mug'),
  ('sublimao caneca',                 'sublimation-mug'),
  ('silk decalque',                   'silk-decal'),
  ('decalque forno',                  'decal-oven')
) AS v(k, fg_technique_id)
ON CONFLICT (promo_technique) DO UPDATE SET
  fg_technique_id = EXCLUDED.fg_technique_id,
  updated_at      = now();

-- Verificacao: cada texto especifico resolve para o seu id, e os genericos nao
-- foram arrastados pela separacao.
DO $verif$
DECLARE
  r record;
  v_got text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('Laser Fiber',                   'fiber-laser'),
      ('Laser Co2',                     'laser-co2'),
      ('Laser UV',                      'laser-uv'),
      ('Serigrafia Textil',             'silk-textile'),
      ('Serigrafia Vinilica Plana',     'silk-vinyl-flat'),
      ('Serigrafia Vinilica Rotativa',  'silk-vinyl-rotative'),
      ('Silk Decalque',                 'silk-decal'),
      ('Decalque Forno',                'decal-oven'),
      ('Prensa Termica',                'thermal-press'),
      ('Sublimacao - Caneca',           'sublimation-mug'),
      ('Aplicacao DTF-UV',              'dtf-uv-application'),
      ('Laser',                         'laser'),
      ('Serigrafia',                    'serigrafia')
    ) AS t(texto, esperado)
  LOOP
    v_got := public.integration_fg_technique(r.texto);
    IF v_got IS DISTINCT FROM r.esperado THEN
      RAISE EXCEPTION 'RB-059 especifico: tecnica "%" resolve para "%", esperado "%"',
        r.texto, v_got, r.esperado;
    END IF;
  END LOOP;
END
$verif$;
