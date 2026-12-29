-- Prova da 20261229090000 em banco descartável. Tudo volta no ROLLBACK do fim.
-- Uso: psql -v ON_ERROR_STOP=1 -f scripts/sql/prova-excluir-vira-arquivar.sql
\set QUIET on
\pset format unaligned
\pset tuples_only on
BEGIN;
CREATE TEMP TABLE r(n serial, caso text, ok boolean);
GRANT ALL ON r TO authenticated, service_role; GRANT ALL ON SEQUENCE r_n_seq TO authenticated, service_role;

INSERT INTO auth.users(id, email) VALUES
 ('00000000-0000-4000-8000-0000000000a1','dono@teste.local'),('00000000-0000-4000-8000-0000000000a2','designer@teste.local'),
 ('00000000-0000-4000-8000-0000000000a3','leitor@teste.local'),('00000000-0000-4000-8000-0000000000b1','outra@teste.local');
INSERT INTO public.organizations(id, name, slug, created_by) VALUES
 ('00000000-0000-4000-8000-00000000000a','TESTE A','teste-a','00000000-0000-4000-8000-0000000000a1'),
 ('00000000-0000-4000-8000-00000000000b','TESTE B','teste-b','00000000-0000-4000-8000-0000000000b1');
INSERT INTO public.organization_members(organization_id, user_id, role) VALUES
 ('00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-0000000000a1','owner'),
 ('00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-0000000000a2','designer'),
 ('00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-0000000000a3','viewer'),
 ('00000000-0000-4000-8000-00000000000b','00000000-0000-4000-8000-0000000000b1','owner')
ON CONFLICT DO NOTHING;

CREATE FUNCTION pg_temp.entra(u text) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub','00000000-0000-4000-8000-0000000000'||u,'role','authenticated','aal','aal2')::text, true),
         set_config('request.jwt.claim.sub','00000000-0000-4000-8000-0000000000'||u, true) $$;

SELECT pg_temp.entra('a1');
INSERT INTO public.clients(id, organization_id, name, created_by) VALUES
 ('00000000-0000-4000-8000-0000000000c1','00000000-0000-4000-8000-00000000000a','TESTE cliente','00000000-0000-4000-8000-0000000000a1');
SELECT pg_temp.entra('a2');
INSERT INTO public.mockup_drafts(id, user_id, organization_id, name) VALUES
 ('00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-0000000000a2','00000000-0000-4000-8000-00000000000a','TESTE rascunho'),
 ('00000000-0000-4000-8000-0000000000d2','00000000-0000-4000-8000-0000000000a2','00000000-0000-4000-8000-00000000000a','TESTE rascunho 2');
INSERT INTO public.approval_tokens(token, mockup_id, organization_id, created_by, expires_at) VALUES
 ('teste-token','00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-0000000000a2', now()+interval '5 days');
INSERT INTO public.magic_up_styles(id, organization_id, slug, name, prompt) VALUES
 ('00000000-0000-4000-8000-0000000000e1','00000000-0000-4000-8000-00000000000a','teste-estilo','TESTE estilo','texto de teste do estilo');
INSERT INTO public.dam_collections(id, organization_id, name, parent_id, created_by) VALUES
 ('00000000-0000-4000-8000-0000000000f1','00000000-0000-4000-8000-00000000000a','TESTE mãe',NULL,'00000000-0000-4000-8000-0000000000a2'),
 ('00000000-0000-4000-8000-0000000000f2','00000000-0000-4000-8000-00000000000a','TESTE filha','00000000-0000-4000-8000-0000000000f1','00000000-0000-4000-8000-0000000000a2'),
 ('00000000-0000-4000-8000-0000000000f3','00000000-0000-4000-8000-00000000000a','TESTE neta','00000000-0000-4000-8000-0000000000f2','00000000-0000-4000-8000-0000000000a2');
INSERT INTO public.notifications(id, user_id, os_number, new_status) VALUES
 ('00000000-0000-4000-8000-000000000101','00000000-0000-4000-8000-0000000000a2','TESTE','aprovado');

-- rascunho: o designer exclui, a linha fica, some da lista, o link de aprovação fecha
SET LOCAL ROLE authenticated; SELECT pg_temp.entra('a2');
DELETE FROM public.mockup_drafts WHERE id='00000000-0000-4000-8000-0000000000d1';
INSERT INTO r(caso,ok) SELECT 'rascunho some da lista de quem arquivou', count(*)=0 FROM public.mockup_drafts WHERE id='00000000-0000-4000-8000-0000000000d1';
INSERT INTO r(caso,ok) SELECT 'os outros rascunhos continuam na lista', count(*)=1 FROM public.mockup_drafts WHERE id='00000000-0000-4000-8000-0000000000d2';
RESET ROLE;
INSERT INTO r(caso,ok) SELECT 'a linha continua no banco com quem e quando', count(*)=1 FROM public.mockup_drafts WHERE id='00000000-0000-4000-8000-0000000000d1' AND archived_at IS NOT NULL AND archived_by='00000000-0000-4000-8000-0000000000a2';
INSERT INTO r(caso,ok) SELECT 'link de aprovação do rascunho arquivado expira', public.get_approval_by_token('teste-token')->>'status'='expired';
INSERT INTO r(caso,ok) SELECT 'arquivar fica na trilha', count(*)>=1 FROM public.audit_log WHERE table_name='mockup_drafts' AND record_id::text='00000000-0000-4000-8000-0000000000d1';

-- quem não podia excluir continua sem poder arquivar
SET LOCAL ROLE authenticated; SELECT pg_temp.entra('a3');
DELETE FROM public.clients WHERE id='00000000-0000-4000-8000-0000000000c1';
SELECT pg_temp.entra('b1');
DELETE FROM public.clients WHERE id='00000000-0000-4000-8000-0000000000c1';
DELETE FROM public.mockup_drafts WHERE id='00000000-0000-4000-8000-0000000000d2';
RESET ROLE;
INSERT INTO r(caso,ok) SELECT 'leitor e outra organização não arquivam', count(*)=2 FROM (SELECT 1 FROM public.clients WHERE id='00000000-0000-4000-8000-0000000000c1' AND archived_at IS NULL UNION ALL SELECT 1 FROM public.mockup_drafts WHERE id='00000000-0000-4000-8000-0000000000d2' AND archived_at IS NULL) x;

-- coleção: as de dentro vão junto; estilo: o nome fica livre; aviso: limpa sem apagar
SET LOCAL ROLE authenticated; SELECT pg_temp.entra('a2');
DELETE FROM public.dam_collections WHERE id='00000000-0000-4000-8000-0000000000f1';
DELETE FROM public.magic_up_styles WHERE id='00000000-0000-4000-8000-0000000000e1';
INSERT INTO public.magic_up_styles(organization_id, slug, name, prompt) VALUES ('00000000-0000-4000-8000-00000000000a','teste-estilo','TESTE de novo','outro texto de teste');
DELETE FROM public.notifications WHERE user_id='00000000-0000-4000-8000-0000000000a2';
RESET ROLE;
INSERT INTO r(caso,ok) SELECT 'coleção, filha e neta arquivadas', count(*)=3 FROM public.dam_collections WHERE name LIKE 'TESTE%' AND archived_at IS NOT NULL;
INSERT INTO r(caso,ok) SELECT 'estilo com o mesmo nome pode ser criado de novo', count(*)=2 FROM public.magic_up_styles WHERE slug='teste-estilo';
INSERT INTO r(caso,ok) SELECT 'limpar avisos não apaga', count(*)=1 FROM public.notifications WHERE id='00000000-0000-4000-8000-000000000101' AND archived_at IS NOT NULL;

-- restaurar: só dono/administrador
SET LOCAL ROLE authenticated; SELECT pg_temp.entra('a2');
DO $$ BEGIN PERFORM public.restaurar_arquivado('mockup_drafts','00000000-0000-4000-8000-0000000000d1'); INSERT INTO r(caso,ok) VALUES('designer não restaura',false);
EXCEPTION WHEN insufficient_privilege THEN INSERT INTO r(caso,ok) VALUES('designer não restaura',true); END $$;
SELECT pg_temp.entra('b1');
DO $$ BEGIN PERFORM public.restaurar_arquivado('mockup_drafts','00000000-0000-4000-8000-0000000000d1'); INSERT INTO r(caso,ok) VALUES('dono de outra organização não restaura',false);
EXCEPTION WHEN insufficient_privilege THEN INSERT INTO r(caso,ok) VALUES('dono de outra organização não restaura',true); END $$;
DO $$ BEGIN PERFORM * FROM public.listar_arquivados('00000000-0000-4000-8000-00000000000a','mockup_drafts'); INSERT INTO r(caso,ok) VALUES('dono de outra organização não lista',false);
EXCEPTION WHEN insufficient_privilege THEN INSERT INTO r(caso,ok) VALUES('dono de outra organização não lista',true); END $$;
SELECT pg_temp.entra('a1');
INSERT INTO r(caso,ok) SELECT 'dono vê o arquivado', count(*)=1 FROM public.listar_arquivados('00000000-0000-4000-8000-00000000000a','mockup_drafts');
INSERT INTO r(caso,ok) SELECT 'dono restaura', public.restaurar_arquivado('mockup_drafts','00000000-0000-4000-8000-0000000000d1');
INSERT INTO r(caso,ok) SELECT 'restaurado volta à lista', count(*)=1 FROM public.mockup_drafts WHERE id='00000000-0000-4000-8000-0000000000d1';
DO $$ BEGIN PERFORM public.restaurar_arquivado('magic_up_styles','00000000-0000-4000-8000-0000000000e1'); INSERT INTO r(caso,ok) VALUES('restaurar com nome repetido avisa',false);
EXCEPTION WHEN unique_violation THEN INSERT INTO r(caso,ok) VALUES('restaurar com nome repetido avisa',true); END $$;
DELETE FROM public.clients WHERE id='00000000-0000-4000-8000-0000000000c1';
RESET ROLE;
INSERT INTO r(caso,ok) SELECT 'dono arquiva cliente e a linha fica', count(*)=1 FROM public.clients WHERE id='00000000-0000-4000-8000-0000000000c1' AND archived_at IS NOT NULL;

-- O.S., arquivo do DAM e regra de aviso
INSERT INTO public.service_orders(id, user_id, organization_id, os_number, client_name, product_name, technique) VALUES
 ('00000000-0000-4000-8000-000000000111','00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-00000000000a','TESTE-1','TESTE','TESTE','TESTE');
INSERT INTO public.assets(id, organization_id, name, asset_type, file_path, created_by) VALUES
 ('00000000-0000-4000-8000-000000000112','00000000-0000-4000-8000-00000000000a','TESTE arte','logo','teste/arte.png','00000000-0000-4000-8000-0000000000a1');
INSERT INTO public.audit_alert_rules(id, user_id, organization_id, name, is_active) VALUES
 ('00000000-0000-4000-8000-000000000113','00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-00000000000a','TESTE regra', true);
SET LOCAL ROLE authenticated; SELECT pg_temp.entra('a1');
DELETE FROM public.service_orders WHERE id='00000000-0000-4000-8000-000000000111';
DELETE FROM public.assets WHERE id='00000000-0000-4000-8000-000000000112';
DELETE FROM public.audit_alert_rules WHERE id='00000000-0000-4000-8000-000000000113';
DO $$ BEGIN DELETE FROM public.brand_guidelines WHERE false; INSERT INTO r(caso,ok) VALUES('diretriz de marca não se exclui',false);
EXCEPTION WHEN insufficient_privilege THEN INSERT INTO r(caso,ok) VALUES('diretriz de marca não se exclui',true); END $$;
RESET ROLE;
INSERT INTO r(caso,ok) SELECT 'O.S. vai para arquivada', count(*)=1 FROM public.service_orders WHERE id='00000000-0000-4000-8000-000000000111' AND deleted_at IS NOT NULL;
INSERT INTO r(caso,ok) SELECT 'arte vai para arquivada', count(*)=1 FROM public.assets WHERE id='00000000-0000-4000-8000-000000000112' AND is_archived;
INSERT INTO r(caso,ok) SELECT 'regra arquivada para de avisar', count(*)=1 FROM public.audit_alert_rules WHERE id='00000000-0000-4000-8000-000000000113' AND archived_at IS NOT NULL AND NOT is_active;

-- manutenção e chave de serviço não passam pelo gatilho
SET LOCAL ROLE service_role;
DELETE FROM public.notifications WHERE id='00000000-0000-4000-8000-000000000101';
RESET ROLE;
INSERT INTO r(caso,ok) SELECT 'chave de serviço segue como antes', count(*)=0 FROM public.notifications WHERE id='00000000-0000-4000-8000-000000000101';
-- link novo só para o que está ativo
INSERT INTO public.brand_guidelines(id, organization_id, client_id) VALUES
 ('00000000-0000-4000-8000-000000000114','00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-0000000000c1') ON CONFLICT DO NOTHING;
INSERT INTO r(caso,ok) SELECT 'rascunho ativo ganha link novo', length(public.create_approval_token('00000000-0000-4000-8000-0000000000d2',NULL,'00000000-0000-4000-8000-0000000000a2'))=48;
UPDATE public.mockup_drafts SET archived_at=now() WHERE id='00000000-0000-4000-8000-0000000000d2';
DO $$ BEGIN PERFORM public.create_approval_token('00000000-0000-4000-8000-0000000000d2',NULL,'00000000-0000-4000-8000-0000000000a2'); INSERT INTO r(caso,ok) VALUES('rascunho arquivado não ganha link novo',false);
EXCEPTION WHEN raise_exception THEN INSERT INTO r(caso,ok) VALUES('rascunho arquivado não ganha link novo',true); END $$;
DO $$ BEGIN PERFORM public.create_approval_token('00000000-0000-4000-8000-0000000000d2',NULL,NULL); INSERT INTO r(caso,ok) VALUES('nem pela chave de serviço',false);
EXCEPTION WHEN raise_exception THEN INSERT INTO r(caso,ok) VALUES('nem pela chave de serviço',true); END $$;
DO $$ BEGIN PERFORM public.create_brand_share_token((SELECT id FROM public.brand_guidelines WHERE client_id='00000000-0000-4000-8000-0000000000c1'),'00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-0000000000a1'); INSERT INTO r(caso,ok) VALUES('marca de cliente arquivado não ganha link novo',false);
EXCEPTION WHEN raise_exception THEN INSERT INTO r(caso,ok) VALUES('marca de cliente arquivado não ganha link novo', SQLERRM LIKE 'manual nao encontrado%'); END $$;
UPDATE public.clients SET archived_at=NULL WHERE id='00000000-0000-4000-8000-0000000000c1';
INSERT INTO r(caso,ok) SELECT 'marca de cliente ativo ganha link novo', length(public.create_brand_share_token((SELECT id FROM public.brand_guidelines WHERE client_id='00000000-0000-4000-8000-0000000000c1'),'00000000-0000-4000-8000-00000000000a','00000000-0000-4000-8000-0000000000a1'))=48;

-- o que não se exclui pela API, nem pelo dono
SET LOCAL ROLE authenticated; SELECT pg_temp.entra('a1');
DO $$ BEGIN DELETE FROM public.organizations WHERE id='00000000-0000-4000-8000-00000000000a'; INSERT INTO r(caso,ok) VALUES('organização não se exclui pela API',false);
EXCEPTION WHEN insufficient_privilege THEN INSERT INTO r(caso,ok) VALUES('organização não se exclui pela API',true); END $$;
DO $$ BEGIN DELETE FROM public.brand_guidelines_history; INSERT INTO r(caso,ok) VALUES('histórico da marca não se exclui',false);
EXCEPTION WHEN insufficient_privilege THEN INSERT INTO r(caso,ok) VALUES('histórico da marca não se exclui',true); END $$;
RESET ROLE;
-- todas as 17 tabelas têm o gatilho
INSERT INTO r(caso,ok) SELECT 'gatilho nas 17 tabelas', count(*)=17 FROM pg_trigger WHERE tgname='trg_aa_arquivar_no_lugar_de_excluir';

SELECT CASE WHEN ok THEN 'ok    ' ELSE 'FALHOU' END||' '||caso FROM r ORDER BY n;
SELECT count(*) FILTER (WHERE ok)||' de '||count(*)||' casos' FROM r;
ROLLBACK;
