-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708040405 | Nome remoto: fix_function_search_path
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- NÃO EXECUTAR MANUALMENTE: este arquivo documenta uma alteração que já
-- existe no banco remoto (idempotente via CREATE OR REPLACE, mas mantida
-- aqui só como registro histórico).
-- ============================================================

create or replace function public.current_user_role()
returns user_role
language sql stable
security definer
set search_path = public
as $$
  select tipo from public.users where id = auth.uid();
$$;
