-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260726220150 | Nome remoto: atualiza_questionario_sst_2026_07_26
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- Esta é a migration da "tentativa anterior" mencionada nas instruções do
-- Kauê: adiciona as colunas questions.ativa, questions.deprecated_at,
-- questions.condicao e diagnostics.contabilidade; atualiza títulos/ordens
-- de perguntas existentes; desativa (soft-delete via ativa=false) 3
-- perguntas; recria as 6 opções da pergunta "Marque o que a sua
-- consultoria..."; insere 3 perguntas condicionais novas via
-- ON CONFLICT (id) DO UPDATE (não removeu nenhum registro).
--
-- Confirmado por auditoria: preservou os 10 diagnósticos e 104 respostas
-- históricas existentes até aquele momento (nenhum DELETE em answers,
-- diagnostics ou companies nesta migration).
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto (as colunas já
-- existem, os UPDATE já rodaram e os INSERT usam ON CONFLICT DO UPDATE,
-- então reexecutar não duplicaria linhas, mas também não é necessário).
-- ============================================================

-- 1) DDL: novas colunas
ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS ativa boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS deprecated_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS condicao jsonb NULL;

COMMENT ON COLUMN public.questions.ativa IS
  'Se false, pergunta descontinuada. Mantida para integridade referencial de answers históricas.';
COMMENT ON COLUMN public.questions.deprecated_at IS
  'Momento em que a pergunta foi marcada como inativa.';
COMMENT ON COLUMN public.questions.condicao IS
  'Regra de exibição condicional: {"question_id":"<uuid>","valor":"Sim|Outros|..."}. NULL = sempre exibida.';

CREATE INDEX IF NOT EXISTS idx_questions_condicao_qid
  ON public.questions ((condicao->>'question_id'))
  WHERE condicao IS NOT NULL;

ALTER TABLE public.diagnostics
  ADD COLUMN IF NOT EXISTS contabilidade text NULL;

COMMENT ON COLUMN public.diagnostics.contabilidade IS
  'Nome da contabilidade responsável (identificação inicial do diagnóstico).';

-- 2) UPDATES de perguntas existentes
UPDATE public.questions SET titulo='Marque o que a sua consultoria de Segurança do Trabalho lhe oferece hoje.', tipo='multipla_escolha', ordem=1, obrigatoria=true, ativa=true WHERE id='b8bdb424-1187-438c-851f-daf004b1bb4a';
UPDATE public.questions SET titulo='Você está seguro quanto aos impactos legais e às implicações da Saúde e Segurança do Trabalho?', tipo='sim_nao', ordem=2, obrigatoria=true, ativa=true WHERE id='3388b1de-a62b-4693-a101-d1000019b93d';
UPDATE public.questions SET titulo='Sua documentação de Segurança do Trabalho está rigorosamente em dia? Você tem certeza disso?', tipo='sim_nao', ordem=3, obrigatoria=true, ativa=true WHERE id='42383c5b-f2a6-4d8a-b1b2-016a463e91d5';
UPDATE public.questions SET ordem=4, ativa=true WHERE id='2de7d21b-ce73-4265-b67d-4ff951431b90';
UPDATE public.questions SET tipo='sim_nao', ordem=5, obrigatoria=true, ativa=true WHERE id='cb34db62-d1ae-4c1c-89fd-d2ed37db5c05';
UPDATE public.questions SET ordem=6, ativa=true WHERE id='edfcf52a-41ba-48d1-a730-13177bf05ef2';
UPDATE public.questions SET titulo='Sua assessoria em Saúde e Segurança do Trabalho atua na prevenção de acidentes e doenças ocupacionais com frequência?', tipo='sim_nao', ordem=7, obrigatoria=true, ativa=true WHERE id='4a14a479-f6d2-42c3-88ff-6637818b8bee';
UPDATE public.questions SET titulo='Sua assessoria em Saúde e Segurança do Trabalho lhe oferece algum produto que auxilia na integração de novos colaboradores?', tipo='sim_nao', ordem=8, obrigatoria=true, ativa=true WHERE id='8edac4a0-554b-41bf-b9e6-5ad19b90b3a3';
UPDATE public.questions SET titulo='Sua assessoria em Saúde e Segurança do Trabalho ajudou a implantar programas que reduziram acidentes?', tipo='sim_nao', ordem=9, obrigatoria=true, ativa=true WHERE id='83b94819-406c-4a69-a132-0af9abee86fa';
UPDATE public.questions SET titulo='Sua liderança está devidamente treinada quanto às questões relacionadas à Gestão de Riscos Ocupacionais?', tipo='sim_nao', ordem=10, obrigatoria=true, ativa=true WHERE id='f18e0c28-2be6-49a4-b0b7-72deda2efcfb';
UPDATE public.questions SET titulo='Você conhece a diferença entre insalubridade, periculosidade e atividade especial?', tipo='sim_nao', ordem=11, obrigatoria=true, ativa=true WHERE id='362e93e3-22b1-4a1e-9957-766875391d32';
UPDATE public.questions SET titulo='Você já teve processo trabalhista relacionado à Saúde e Segurança do Trabalho?', tipo='sim_nao', ordem=13, obrigatoria=true, ativa=true WHERE id='aa274a48-a48b-4d83-a0b8-f494eaaf28f9';
UPDATE public.questions SET ordem=15, obrigatoria=false, ativa=true, condicao=jsonb_build_object('question_id','aa274a48-a48b-4d83-a0b8-f494eaaf28f9','valor','Sim') WHERE id='5b16ca12-ea7f-40bf-8d36-4ea168345b8c';
UPDATE public.questions SET titulo='Quais são suas principais dúvidas e o que você acredita que uma Consultoria em Saúde e Segurança do Trabalho pode fazer pela sua empresa?', tipo='texto_longo', ordem=16, obrigatoria=false, ativa=true WHERE id='486c3b22-442d-498f-8124-ffcc1bd74966';

-- 3) SOFT-DELETE
UPDATE public.questions SET ativa=false, deprecated_at=now() WHERE id='c4e33172-7ae4-4499-b5c4-14f75ddef488';
UPDATE public.questions SET ativa=false, deprecated_at=now() WHERE id='34e2fda2-91f0-4489-919b-531a549112e8';
UPDATE public.questions SET ativa=false, deprecated_at=now() WHERE id='0cb7b5c6-ad9f-4efb-b53e-502f12e3fc90';

-- 4) OPTIONS da pergunta 1
DELETE FROM public.options WHERE question_id='b8bdb424-1187-438c-851f-daf004b1bb4a';
INSERT INTO public.options (question_id, texto, valor, ordem) VALUES
  ('b8bdb424-1187-438c-851f-daf004b1bb4a','Laudos','laudos',1),
  ('b8bdb424-1187-438c-851f-daf004b1bb4a','Treinamentos','treinamentos',2),
  ('b8bdb424-1187-438c-851f-daf004b1bb4a','Exames','exames',3),
  ('b8bdb424-1187-438c-851f-daf004b1bb4a','Consultoria na gestão da segurança','consultoria',4),
  ('b8bdb424-1187-438c-851f-daf004b1bb4a','Capacitação de lideranças','capacitacao',5),
  ('b8bdb424-1187-438c-851f-daf004b1bb4a','Outros','outros',6);

-- 5) INSERT novas perguntas condicionais
INSERT INTO public.questions (id, category_id, titulo, descricao, tipo, obrigatoria, ordem, ativa, condicao)
VALUES ('1e908cd7-9416-5d03-ba5d-dc66fdeb0e39','e8a86231-cc12-480e-8482-96e5f5a542cf','Especifique:','Campo aberto para descrever outros serviços oferecidos pela consultoria.','texto_longo',true,1,true,jsonb_build_object('question_id','b8bdb424-1187-438c-851f-daf004b1bb4a','valor','outros'))
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, tipo=EXCLUDED.tipo, obrigatoria=EXCLUDED.obrigatoria, ordem=EXCLUDED.ordem, ativa=EXCLUDED.ativa, condicao=EXCLUDED.condicao;

INSERT INTO public.questions (id, category_id, titulo, descricao, tipo, obrigatoria, ordem, ativa, condicao)
VALUES ('9ebd4143-5707-5521-a516-63e7dba3fd28','e8a86231-cc12-480e-8482-96e5f5a542cf','Qual programa foi implantado?',NULL,'texto_longo',true,9,true,jsonb_build_object('question_id','83b94819-406c-4a69-a132-0af9abee86fa','valor','Sim'))
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, tipo=EXCLUDED.tipo, obrigatoria=EXCLUDED.obrigatoria, ordem=EXCLUDED.ordem, ativa=EXCLUDED.ativa, condicao=EXCLUDED.condicao;

INSERT INTO public.questions (id, category_id, titulo, descricao, tipo, obrigatoria, ordem, ativa, condicao)
VALUES ('06a71eca-fd22-5c12-882e-c248cbe87b99','e8a86231-cc12-480e-8482-96e5f5a542cf','Se sim, você teve assistência técnica no processo?',NULL,'sim_nao',false,14,true,jsonb_build_object('question_id','aa274a48-a48b-4d83-a0b8-f494eaaf28f9','valor','Sim'))
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, tipo=EXCLUDED.tipo, obrigatoria=EXCLUDED.obrigatoria, ordem=EXCLUDED.ordem, ativa=EXCLUDED.ativa, condicao=EXCLUDED.condicao;
