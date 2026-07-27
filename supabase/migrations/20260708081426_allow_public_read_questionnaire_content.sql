-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708081426 | Nome remoto: allow_public_read_questionnaire_content
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- Estas policies não existem em supabase/migrations/0001_init.sql (lá só
-- havia leitura para "authenticated"). São necessárias para que o
-- respondente anônimo do formulário público consiga carregar categorias/
-- perguntas/opções antes de logar.
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto (CREATE POLICY sem
-- IF NOT EXISTS falharia com "policy already exists").
-- ============================================================

create policy "publico le categories"
on categories for select
to public
using (true);

create policy "publico le questions"
on questions for select
to public
using (true);

create policy "publico le options"
on options for select
to public
using (true);
