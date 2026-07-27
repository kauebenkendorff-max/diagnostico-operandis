-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708050409 | Nome remoto: seed_questions
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- NÃO EXECUTAR MANUALMENTE: este arquivo documenta o questionário inicial
-- (10 categorias: SST, NR1, Ergonomia, Psicossociais, Saúde, Treinamentos,
-- Documentação, Cultura, RH, Liderança). Esse questionário foi SUBSTITUÍDO
-- pela migration 20260708051206 (replace_questionnaire_with_sst_consultancy_questions_v2),
-- que apagou estas perguntas/categorias. Mantido aqui só como registro
-- histórico do que já rodou no remoto — não reflete o estado atual.
-- ============================================================

-- SST
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'A empresa possui PGR (Programa de Gerenciamento de Riscos) atualizado?', 'escolha_unica'::question_type, true, 1 from categories where nome = 'SST'
union all
select id, 'Quantos acidentes de trabalho ocorreram nos últimos 12 meses?', 'numero'::question_type, true, 2 from categories where nome = 'SST'
union all
select id, 'A empresa possui CIPA constituída?', 'sim_nao'::question_type, true, 3 from categories where nome = 'SST';

insert into options (question_id, texto, ordem)
select id, 'Sim', 1 from questions where titulo = 'A empresa possui PGR (Programa de Gerenciamento de Riscos) atualizado?'
union all
select id, 'Não', 2 from questions where titulo = 'A empresa possui PGR (Programa de Gerenciamento de Riscos) atualizado?'
union all
select id, 'Em implantação', 3 from questions where titulo = 'A empresa possui PGR (Programa de Gerenciamento de Riscos) atualizado?';

-- NR1
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'Foi realizado o levantamento de riscos psicossociais conforme a NR-1?', 'escolha_unica'::question_type, true, 1 from categories where nome = 'NR1'
union all
select id, 'Data da última atualização do PGR', 'data'::question_type, false, 2 from categories where nome = 'NR1';

insert into options (question_id, texto, ordem)
select id, 'Sim', 1 from questions where titulo = 'Foi realizado o levantamento de riscos psicossociais conforme a NR-1?'
union all
select id, 'Não', 2 from questions where titulo = 'Foi realizado o levantamento de riscos psicossociais conforme a NR-1?'
union all
select id, 'Em andamento', 3 from questions where titulo = 'Foi realizado o levantamento de riscos psicossociais conforme a NR-1?';

-- Ergonomia
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'Como você avalia o nível de conforto ergonômico dos postos de trabalho?', 'escala'::question_type, true, 1 from categories where nome = 'Ergonomia'
union all
select id, 'Quais posturas geram mais desconforto aos colaboradores?', 'multipla_escolha'::question_type, false, 2 from categories where nome = 'Ergonomia';

insert into options (question_id, texto, ordem)
select id, 'Sentado prolongado', 1 from questions where titulo = 'Quais posturas geram mais desconforto aos colaboradores?'
union all
select id, 'Levantamento de peso', 2 from questions where titulo = 'Quais posturas geram mais desconforto aos colaboradores?'
union all
select id, 'Movimentos repetitivos', 3 from questions where titulo = 'Quais posturas geram mais desconforto aos colaboradores?'
union all
select id, 'Postura em pé prolongada', 4 from questions where titulo = 'Quais posturas geram mais desconforto aos colaboradores?';

-- Psicossociais
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'Qual o nível de estresse percebido pelos colaboradores? (0 a 10)', 'slider'::question_type, true, 1 from categories where nome = 'Psicossociais'
union all
select id, 'Existem relatos de assédio moral ou sexual?', 'sim_nao'::question_type, true, 2 from categories where nome = 'Psicossociais';

-- Saúde
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'A empresa realiza exames periódicos (PCMSO)?', 'sim_nao'::question_type, true, 1 from categories where nome = 'Saúde'
union all
select id, 'Percentual estimado de colaboradores com atestados recorrentes (%)', 'numero'::question_type, false, 2 from categories where nome = 'Saúde';

-- Treinamentos
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'Quais treinamentos de segurança são oferecidos atualmente?', 'multipla_escolha'::question_type, true, 1 from categories where nome = 'Treinamentos'
union all
select id, 'Upload do certificado de treinamento mais recente', 'upload'::question_type, false, 2 from categories where nome = 'Treinamentos';

insert into options (question_id, texto, ordem)
select id, 'NR-35 (Trabalho em altura)', 1 from questions where titulo = 'Quais treinamentos de segurança são oferecidos atualmente?'
union all
select id, 'NR-33 (Espaço confinado)', 2 from questions where titulo = 'Quais treinamentos de segurança são oferecidos atualmente?'
union all
select id, 'NR-12 (Máquinas e equipamentos)', 3 from questions where titulo = 'Quais treinamentos de segurança são oferecidos atualmente?'
union all
select id, 'NR-10 (Elétrica)', 4 from questions where titulo = 'Quais treinamentos de segurança são oferecidos atualmente?'
union all
select id, 'Brigada de incêndio', 5 from questions where titulo = 'Quais treinamentos de segurança são oferecidos atualmente?';

-- Documentação
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'A empresa possui todos os documentos de SST atualizados?', 'escolha_unica'::question_type, true, 1 from categories where nome = 'Documentação'
union all
select id, 'Observações sobre a documentação de SST', 'texto_longo'::question_type, false, 2 from categories where nome = 'Documentação';

insert into options (question_id, texto, ordem)
select id, 'Sim', 1 from questions where titulo = 'A empresa possui todos os documentos de SST atualizados?'
union all
select id, 'Não', 2 from questions where titulo = 'A empresa possui todos os documentos de SST atualizados?'
union all
select id, 'Parcialmente', 3 from questions where titulo = 'A empresa possui todos os documentos de SST atualizados?';

-- Cultura
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'Como você avalia a cultura de segurança da empresa?', 'escala'::question_type, true, 1 from categories where nome = 'Cultura'
union all
select id, 'A liderança incentiva o reporte de quase-acidentes?', 'sim_nao'::question_type, true, 2 from categories where nome = 'Cultura';

-- RH
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'Número total de colaboradores', 'numero'::question_type, true, 1 from categories where nome = 'RH'
union all
select id, 'Existe processo de integração de segurança para novos colaboradores?', 'sim_nao'::question_type, true, 2 from categories where nome = 'RH';

-- Liderança
insert into questions (category_id, titulo, tipo, obrigatoria, ordem)
select id, 'A liderança participa ativamente das ações de SST?', 'escala'::question_type, true, 1 from categories where nome = 'Liderança'
union all
select id, 'Comentários adicionais sobre liderança e segurança', 'texto_longo'::question_type, false, 2 from categories where nome = 'Liderança';
