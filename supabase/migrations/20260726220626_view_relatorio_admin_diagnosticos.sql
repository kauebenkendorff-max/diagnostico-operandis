-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260726220626 | Nome remoto: view_relatorio_admin_diagnosticos
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- ACHADO CRÍTICO DE SEGURANÇA (confirmado pelo advisor de segurança do
-- Supabase, nível ERROR): esta view é criada sem SECURITY INVOKER, então
-- por padrão do Postgres roda como SECURITY DEFINER — ela expõe
-- companies/diagnostics/answers de TODAS as empresas contornando a RLS de
-- quem está consultando. Corrigido pela migration
-- 20260726230000_fix_vw_diagnosticos_completos_security_invoker.sql
-- (aplicada nesta mesma etapa de correção controlada).
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto. Reexecutar este
-- arquivo sozinho reverteria a correção de segurança aplicada depois.
-- ============================================================

CREATE OR REPLACE VIEW public.vw_diagnosticos_completos AS
SELECT
  d.id                    AS diagnostico_id,
  d.contabilidade,
  d.status,
  d.inicio,
  d.fim,
  d.score,
  c.razao_social          AS empresa_razao_social,
  c.fantasia              AS empresa_fantasia,
  c.cnpj                  AS empresa_cnpj,
  c.cidade                AS empresa_cidade,
  c.estado                AS empresa_estado,
  c.funcionarios          AS empresa_funcionarios,
  q.ordem                 AS pergunta_ordem,
  q.titulo                AS pergunta_titulo,
  q.tipo                  AS pergunta_tipo,
  q.ativa                 AS pergunta_ativa,
  (q.condicao IS NOT NULL) AS pergunta_condicional,
  a.texto                 AS resposta_texto,
  a.nota                  AS resposta_nota,
  a.created_at            AS resposta_criada_em
FROM public.diagnostics d
  LEFT JOIN public.companies c ON c.id = d.company_id
  LEFT JOIN public.answers   a ON a.diagnostic_id = d.id
  LEFT JOIN public.questions q ON q.id = a.question_id;

COMMENT ON VIEW public.vw_diagnosticos_completos IS
  'View achatada de diagnósticos com empresa, contabilidade e respostas. Uso: relatórios/exportações admin.';

CREATE INDEX IF NOT EXISTS idx_diagnostics_contabilidade
  ON public.diagnostics (contabilidade)
  WHERE contabilidade IS NOT NULL;
