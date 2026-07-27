-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708040344 | Nome remoto: seed_default_questionnaire
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- NÃO EXECUTAR MANUALMENTE: este arquivo documenta uma alteração que já
-- existe no banco remoto. Reexecutá-la pode falhar (dados já existem) ou
-- duplicar o questionário/categorias padrão.
-- ============================================================

insert into public.questionnaires (titulo, descricao, status)
values ('Diagnóstico Operandis', 'Questionário padrão de maturidade em SST, Saúde Ocupacional, Gestão de Riscos e Fatores Psicossociais', 'ativo');

with q as (select id from public.questionnaires where titulo = 'Diagnóstico Operandis' limit 1)
insert into public.categories (questionnaire_id, nome, ordem)
select q.id, g.nome, g.ordem from q, (values
  ('SST', 1), ('NR1', 2), ('Ergonomia', 3), ('Psicossociais', 4), ('Saúde', 5),
  ('Treinamentos', 6), ('Documentação', 7), ('Cultura', 8), ('RH', 9), ('Liderança', 10)
) as g(nome, ordem);
