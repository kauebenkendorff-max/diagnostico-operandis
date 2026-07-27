-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708083719 | Nome remoto: add_unique_constraint_answers_diagnostic_question
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- ATENÇÃO: esta constraint (nome answers_diagnostic_id_question_id_key)
-- coexiste hoje no banco com outra UNIQUE equivalente sobre as mesmas
-- colunas, criada depois pela migration 20260726221145
-- (answers_diagnostic_question_unique). São duas constraints redundantes
-- sobre (diagnostic_id, question_id) — achado registrado na auditoria,
-- não corrigido nesta etapa por estar fora do escopo autorizado.
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto.
-- ============================================================

alter table answers
add constraint answers_diagnostic_id_question_id_key unique (diagnostic_id, question_id);
