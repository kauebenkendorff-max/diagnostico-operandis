-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708110828 | Nome remoto: add_update_policy_answers
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- ACHADO DE SEGURANÇA (registrado na auditoria, NÃO corrigido nesta etapa
-- por estar fora do escopo autorizado): esta policy usa
-- USING (true) WITH CHECK (true) — totalmente permissiva. É mais
-- permissiva do que a proposta em
-- propostas-sql/2026-07-14/0001_answers_unique_e_update_policy.sql, que
-- sugeria restringir a UPDATE a diagnósticos ainda não finalizados. Essa
-- restrição NÃO foi aplicada no banco real.
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto.
-- ============================================================

CREATE POLICY "publico atualiza answers" ON public.answers
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);
