-- ---------------------------------------------------------------------------
-- Fecha o catalogo oficial de personalizacao no mapa Design -> Fast.
--
-- Fonte: "Cadastro - Tecnicas - Tipos - Personalizacao.xlsx" (Vision360), 37
-- tecnicas em 13 grupos. Destas, 21 nao existiam em TECHNIQUES
-- (src/features/service-orders/types.ts): sem opcao no seletor, a OS dessas
-- tecnicas nem podia ser classificada, e se o texto chegasse livre ao evento
-- `os.closed` ele resolvia para NULL -> evento 'skipped', nenhum job nascia.
--
-- Todos os destinos abaixo JA existem em public.techniques do Fast: nenhum id
-- novo e inventado, nenhuma maquina nova e cadastrada. O criterio e a maquina
-- que executa a tecnica:
--
--   uv             impressora UV (UV DTF)      -> Adesivo Vinil, Digital UV Circular
--   bordado        bordadeira                  -> termocolantes (BRT/BRTA)
--   decalque       aplicacao de decalque       -> porcelana e vidro (a queima e
--                                                 etapa posterior, ja coberta
--                                                 por decal-oven)
--   embossing      emborrachado                -> Emborrachado Termocolante
--   corte          plotter de recorte          -> as 8 variantes de filme
--   thermal-press  prensa termica              -> Heat Transfer e Transfer
--                                                 Cilindrico (calor + pressao)
--   laser-co2 / fiber-laser / laser-uv          -> cada laser e a sua versao
--                                                 rotativa (L/R no codigo oficial)
--   silk-textile   silk textil                 -> Silk Textil Plana Alto Relevo
--
-- Chave que ja tenha destino (ajustado pela operacao) nao e sobrescrita.
-- Idempotente. Somente dados: sem tabela, coluna ou funcao.
-- ---------------------------------------------------------------------------
INSERT INTO public.integration_technique_map (promo_technique, fg_technique_id)
SELECT promo_technique, fg_technique_id
FROM (VALUES
    ('Adesivo Vinil', 'uv'),
    ('Bordado Termocolante (Patch)', 'bordado'),
    ('Bordado Termocolante Alta Definição (Patch)', 'bordado'),
    ('Decalque Porcelana', 'decalque'),
    ('Decalque Vidro', 'decalque'),
    ('Digital UV Circular', 'uv'),
    ('Emborrachado Termocolante', 'embossing'),
    ('Filme de Recorte Holográfico', 'corte'),
    ('Filme de Recorte Glitter', 'corte'),
    ('Filme de Recorte Metalizado', 'corte'),
    ('Filme de Recorte Perfurado', 'corte'),
    ('Filme de Recorte Alto Relevo 3D Espuma', 'corte'),
    ('Filme de Recorte Alto Relevo 3D Puff', 'corte'),
    ('Filme de Recorte Alto Relevo', 'corte'),
    ('Filme de Recorte Alto Relevo Flocado', 'corte'),
    ('Heat Transfer', 'thermal-press'),
    ('Laser Co2 Rotativo', 'laser-co2'),
    ('Laser Fiber Rotativo', 'fiber-laser'),
    ('Laser UV Rotativo', 'laser-uv'),
    ('Serigrafia Têxtil Alto Relevo', 'silk-textile'),
    ('Transfer Cilíndrico Rotativo', 'thermal-press')
) AS v(promo_technique, fg_technique_id)
ON CONFLICT (promo_technique) DO NOTHING;

-- Guarda: se alguma das 21 chaves nao resolver para o destino esperado, aborta
-- em vez de deixar a tecnica cair em 'skipped' silenciosamente.
DO $verif$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
    ('Adesivo Vinil', 'uv'),
    ('Bordado Termocolante (Patch)', 'bordado'),
    ('Bordado Termocolante Alta Definição (Patch)', 'bordado'),
    ('Decalque Porcelana', 'decalque'),
    ('Decalque Vidro', 'decalque'),
    ('Digital UV Circular', 'uv'),
    ('Emborrachado Termocolante', 'embossing'),
    ('Filme de Recorte Holográfico', 'corte'),
    ('Filme de Recorte Glitter', 'corte'),
    ('Filme de Recorte Metalizado', 'corte'),
    ('Filme de Recorte Perfurado', 'corte'),
    ('Filme de Recorte Alto Relevo 3D Espuma', 'corte'),
    ('Filme de Recorte Alto Relevo 3D Puff', 'corte'),
    ('Filme de Recorte Alto Relevo', 'corte'),
    ('Filme de Recorte Alto Relevo Flocado', 'corte'),
    ('Heat Transfer', 'thermal-press'),
    ('Laser Co2 Rotativo', 'laser-co2'),
    ('Laser Fiber Rotativo', 'fiber-laser'),
    ('Laser UV Rotativo', 'laser-uv'),
    ('Serigrafia Têxtil Alto Relevo', 'silk-textile'),
    ('Transfer Cilíndrico Rotativo', 'thermal-press')
    ) AS v(promo_technique, esperado)
  LOOP
    IF public.integration_fg_technique(r.promo_technique) IS DISTINCT FROM r.esperado THEN
      RAISE EXCEPTION 'tecnica % resolve para %, esperado %',
        r.promo_technique,
        coalesce(public.integration_fg_technique(r.promo_technique), '<NULL>'),
        r.esperado;
    END IF;
  END LOOP;
END
$verif$;
