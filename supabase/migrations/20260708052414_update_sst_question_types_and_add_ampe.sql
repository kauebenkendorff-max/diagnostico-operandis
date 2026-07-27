-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708052414 | Nome remoto: update_sst_question_types_and_add_ampe
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- NÃO EXECUTAR MANUALMENTE: este arquivo documenta uma alteração que já
-- existe no banco remoto (ajuste de tipos de pergunta e inclusão da
-- pergunta "Você já é associado a AMPE?", posteriormente removida/alterada
-- pela migration 20260726220150).
-- ============================================================

update questions set tipo = 'sim_nao'::question_type
where ordem in (2,3,4,6,7,8,9,10,11,12);

update questions set obrigatoria = true;

insert into questions (category_id, titulo, tipo, ordem, obrigatoria)
select c.id, 'Você já é associado a AMPE?', 'sim_nao'::question_type, 15, true
from categories c
where c.nome = 'Diagnóstico SST';
