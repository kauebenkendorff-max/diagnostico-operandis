-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708051206 | Nome remoto: replace_questionnaire_with_sst_consultancy_questions_v2
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- ATENÇÃO — esta migration contém DELETE em massa (answers, attachments,
-- comments, diagnostics, options, questions, categories). Isso já
-- aconteceu no passado (08/07), contra os dados de teste daquele momento,
-- ANTES dos 11 diagnósticos/124 respostas atuais existirem.
--
-- NÃO EXECUTAR MANUALMENTE. Reexecutar este arquivo hoje apagaria todos os
-- diagnósticos e respostas atualmente no banco. Mantido apenas como
-- registro histórico de que o questionário de 10 categorias (seed_questions)
-- foi substituído por um questionário único de categoria "Diagnóstico SST".
-- ============================================================

delete from answers;
delete from attachments;
delete from comments;
delete from diagnostics;
delete from options;
delete from questions;
delete from categories where nome <> 'SST';

update categories set nome = 'Diagnóstico SST', ordem = 1
where nome = 'SST';

insert into questions (category_id, titulo, tipo, ordem, obrigatoria)
select c.id, q.titulo, 'texto_longo'::question_type, q.ordem, true
from categories c,
(values
  (1, 'O que a sua consultoria em SST lhe oferece hoje?'),
  (2, 'Você está seguro quanto aos impactos legais e às implicações da SST?'),
  (3, 'Sua documentação em SST está 100% em dia? Você tem certeza disso?'),
  (4, 'Você paga insalubridade ou periculosidade aos seus funcionários?'),
  (5, 'Se sim, você sabe por que paga?'),
  (6, 'Se não paga, você tem certeza de que sua empresa não está vulnerável?'),
  (7, 'Sua empresa de SST atua na prevenção de acidentes e doenças ocupacionais com frequência?'),
  (8, 'Sua empresa de SST auxilia na integração de novos colaboradores?'),
  (9, 'Sua empresa de SST ajudou a implantar programas que reduziram acidentes?'),
  (10, 'Sua liderança está treinada nas questões de SST?'),
  (11, 'Você conhece a diferença entre insalubridade e periculosidade?'),
  (12, 'Você conhece a diferença entre insalubridade e atividade especial?'),
  (13, 'Qual é a SST que lhe atende hoje?'),
  (14, 'Você tem ou já teve algum processo trabalhista? Se sim, qual o resultado? Você teve assistência técnica na perícia?')
) as q(ordem, titulo)
where c.nome = 'Diagnóstico SST';
