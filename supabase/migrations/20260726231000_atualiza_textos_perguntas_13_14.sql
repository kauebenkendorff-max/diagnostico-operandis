-- ============================================================
-- Atualização de texto — perguntas 13 e 14 (numeração final aprovada)
-- Aplicada em 2026-07-26, etapa "atualização das perguntas".
--
-- Ajusta o texto de duas perguntas condicionais JÁ EXISTENTES (preserva os
-- IDs, não recria nem apaga linhas), para o texto final aprovado pelo Kauê:
--
--   id 06a71eca-fd22-5c12-882e-c248cbe87b99 (ordem 14):
--     de "Se sim, você teve assistência técnica no processo?"
--     para "Você teve assistência técnica durante o processo trabalhista?"
--
--   id 5b16ca12-ea7f-40bf-8d36-4ea168345b8c (ordem 15):
--     de "Se sim, você teve assistência técnica na perícia?"
--     para "Você teve assistência técnica durante a perícia?"
--
-- Não toca em answers, diagnostics, companies ou em nenhuma outra pergunta.
-- Não altera ordem, tipo, obrigatoriedade, ativa ou condicao dessas linhas.
-- ============================================================

update public.questions
set titulo = 'Você teve assistência técnica durante o processo trabalhista?'
where id = '06a71eca-fd22-5c12-882e-c248cbe87b99';

update public.questions
set titulo = 'Você teve assistência técnica durante a perícia?'
where id = '5b16ca12-ea7f-40bf-8d36-4ea168345b8c';
