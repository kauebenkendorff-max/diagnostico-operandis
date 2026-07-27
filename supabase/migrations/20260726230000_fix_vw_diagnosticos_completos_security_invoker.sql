-- ============================================================
-- CORREÇÃO DE SEGURANÇA — vw_diagnosticos_completos
-- Aplicada em 2026-07-26, etapa de correção controlada.
--
-- Achado do advisor de segurança do Supabase (nível ERROR,
-- security_definer_view): a view public.vw_diagnosticos_completos foi
-- criada sem SECURITY INVOKER, então roda por padrão como SECURITY
-- DEFINER — ou seja, com os privilégios de quem criou a view, ignorando a
-- RLS de quem está consultando. Isso permitia, em tese, que qualquer
-- chamada com acesso à view lesse companies/diagnostics/answers de TODAS
-- as empresas, contornando as policies que protegem essas tabelas
-- individualmente.
--
-- Esta migration NÃO recria a view (mesma definição/colunas) e NÃO toca em
-- nenhuma linha de dado — é uma alteração de comportamento de avaliação de
-- RLS (DDL puro sobre o objeto view), suportada nativamente pelo Postgres
-- 15+ (este projeto roda Postgres 17).
-- ============================================================

alter view public.vw_diagnosticos_completos set (security_invoker = true);
