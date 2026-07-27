-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260726221145 | Nome remoto: answers_unique_diagnostic_question
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- ACHADO (registrado na auditoria, não corrigido nesta etapa por estar
-- fora do escopo autorizado): esta migration recria uma constraint UNIQUE
-- (diagnostic_id, question_id) que já existia desde 20260708083719 (com
-- outro nome, answers_diagnostic_id_question_id_key). O DROP IF EXISTS
-- aqui só removia uma constraint de mesmo nome que não existia ainda,
-- então o resultado líquido foi CRIAR uma segunda constraint UNIQUE
-- equivalente. Hoje as duas coexistem no banco (redundante, mas inofensivo).
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto.
-- ============================================================

-- Garante uma resposta por pergunta por diagnostico.
-- Necessario para permitir UPSERT em vez de DELETE+INSERT (RLS bloqueia DELETE publico).
-- Nao afeta dados historicos: se ja houver duplicatas, esta constraint falha e precisamos limpar antes.

-- Verificacao de duplicatas historicas (soft)
DO $$
DECLARE
  dupes int;
BEGIN
  SELECT COUNT(*) INTO dupes FROM (
    SELECT diagnostic_id, question_id
    FROM public.answers
    GROUP BY diagnostic_id, question_id
    HAVING COUNT(*) > 1
  ) t;
  IF dupes > 0 THEN
    RAISE NOTICE 'ATENCAO: existem % pares (diagnostic_id, question_id) duplicados em answers.', dupes;
  END IF;
END $$;

-- Constraint unica (permite upsert por ON CONFLICT (diagnostic_id, question_id))
ALTER TABLE public.answers
  DROP CONSTRAINT IF EXISTS answers_diagnostic_question_unique;

ALTER TABLE public.answers
  ADD CONSTRAINT answers_diagnostic_question_unique UNIQUE (diagnostic_id, question_id);
