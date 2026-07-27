-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708082345 | Nome remoto: allow_staff_delete_diagnostics
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- Esta é a policy de DELETE em diagnostics que hoje faz o botão "Excluir"
-- do admin (src/components/admin/excluir-diagnostico-button.tsx) funcionar.
-- Nota: libera para master, administrador E consultor — mais amplo do que
-- a proposta em propostas-sql/2026-07-14/0003_diagnostics_delete_policy.sql
-- (que sugeria restringir a master/administrador). Ambas as versões nunca
-- foram reconciliadas; o banco está usando esta (mais ampla).
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto.
-- ============================================================

create policy "master/admin/consultor excluem diagnostics"
on diagnostics for delete
to public
using (current_user_role() = any (array['master'::user_role, 'administrador'::user_role, 'consultor'::user_role]));
