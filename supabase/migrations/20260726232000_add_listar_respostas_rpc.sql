-- ============================================================
-- RPC listar_respostas — leitura restrita de answers para o fluxo
-- público do questionário, sem abrir SELECT direto na tabela.
--
-- Contexto: o upsert usado para salvar respostas (INSERT ... ON CONFLICT
-- DO UPDATE) exige, no Postgres, que a role também tenha visibilidade via
-- SELECT sobre a tabela para resolver a detecção de conflito — mesmo com
-- as policies de INSERT e UPDATE já permissivas. Abrir uma policy de
-- SELECT `using (true)` em answers tornaria as respostas de TODOS os
-- diagnósticos publicamente legíveis via GET /rest/v1/answers. Decisão:
-- não fazer isso. Em vez disso, o frontend deixou de usar upsert (ver
-- src/app/questionario/[diagnosticoId]/grupo/[numero]/page.tsx) e passa a
-- usar INSERT com fallback para UPDATE simples quando a linha já existe —
-- nenhum dos dois exige SELECT.
--
-- Esta função cobre o outro uso de SELECT direto em answers: carregar
-- respostas já salvas ao entrar/voltar num grupo do questionário e na
-- tela de revisão. Ela só devolve linhas do diagnostic_id explicitamente
-- informado pelo chamador — o parâmetro não tem valor default, então não
-- há como chamá-la sem informar um diagnostic_id; e mesmo que alguém
-- force null, `diagnostic_id = null` nunca é verdadeiro em SQL, então o
-- retorno seria vazio, nunca a tabela inteira.
--
-- NÃO cria nenhuma policy de SELECT em answers. RLS continua habilitado e
-- GET /rest/v1/answers direto continua bloqueado para anon.
-- ============================================================

create or replace function public.listar_respostas(p_diagnostic_id uuid)
returns table (
  question_id uuid,
  option_id uuid,
  texto text,
  nota numeric
)
language sql
stable
security definer
set search_path = 'public'
as $function$
  select question_id, option_id, texto, nota
  from public.answers
  where diagnostic_id = p_diagnostic_id;
$function$;

-- Postgres concede EXECUTE a PUBLIC por padrão ao criar uma função; revoga
-- explicitamente para deixar o acesso restrito só a anon/authenticated.
revoke all on function public.listar_respostas(uuid) from public;
grant execute on function public.listar_respostas(uuid) to anon, authenticated;
