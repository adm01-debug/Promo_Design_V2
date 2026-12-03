-- Item P1 do BACKEND_AUDIT_REPORT: nao existia indice com `event_type`.
-- O painel de notificacoes filtra por tipo dentro de uma janela de tempo
-- (`event_type = ... AND created_at >= ...`), mas so havia
-- (user_id, read) e (user_id, created_at DESC), o que obriga seq scan ou
-- filtro em memoria quando o volume cresce.
--
-- Ordem (event_type, created_at DESC) casa exatamente com o predicado
-- de igualdade + range ordenado por data.
CREATE INDEX IF NOT EXISTS idx_notifications_event_type_created
  ON public.notifications (event_type, created_at DESC);