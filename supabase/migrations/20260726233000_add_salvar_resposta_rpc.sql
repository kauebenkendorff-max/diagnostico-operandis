-- ============================================================
-- RPC salvar_resposta — grava uma resposta (insert ou update) sem exigir
-- SELECT/UPDATE direto em answers para a role anon.
--
-- Contexto: a primeira tentativa de correção substituiu o upsert do
-- frontend por INSERT simples + UPDATE simples direto na tabela (sem
-- ON CONFLICT). Testado contra o banco real e CONFIRMADO que também não
-- funciona: para UPDATE/DELETE, o Postgres usa a policy de SELECT da
-- tabela (além da policy do próprio comando) para localizar a linha-alvo.
-- Como a única policy de SELECT em answers é restrita a
-- `auth.role() = 'authenticated'`, um UPDATE direto da role anon não
-- encontra a linha e não atualiza nada — silenciosamente, sem erro.
--
-- Isso não é um problema de ON CONFLICT especificamente: é qualquer
-- UPDATE/DELETE direto na tabela, para uma role sem SELECT. Não há como
-- contornar isso mantendo INSERT/UPDATE direto do cliente sem abrir
-- SELECT (decisão já tomada: não abrir).
--
-- Solução: uma função SECURITY DEFINER, no mesmo padrão já usado em
-- iniciar_diagnostico e listar_respostas. Ela roda com os privilégios de
-- quem a criou (dono da tabela answers), que não está sujeito a RLS
-- (relforcerowsecurity = false), então o INSERT ... ON CONFLICT DO UPDATE
-- interno não esbarra na exigência de SELECT — RLS simplesmente não se
-- aplica a essa execução. O ON CONFLICT aqui é seguro porque roda dentro
-- da função, nunca é exposto via REST direto pelo frontend (que continua
-- proibido de fazer upsert/ON CONFLICT contra a tabela).
--
-- O anon só precisa de EXECUTE nesta função — nenhuma policy nova de
-- SELECT/INSERT/UPDATE em answers, nenhuma alteração nas policies
-- existentes.
-- ============================================================

create or replace function public.salvar_resposta(
  p_diagnostic_id uuid,
  p_question_id uuid,
  p_option_id uuid default null,
  p_texto text default null,
  p_nota numeric default null
)
returns void
language plpgsql
security definer
set search_path = 'public'
as $function$
begin
  insert into public.answers (diagnostic_id, question_id, option_id, texto, nota)
  values (p_diagnostic_id, p_question_id, p_option_id, p_texto, p_nota)
  on conflict (diagnostic_id, question_id)
  do update set
    option_id = excluded.option_id,
    texto = excluded.texto,
    nota = excluded.nota;
end;
$function$;

-- Postgres concede EXECUTE a PUBLIC por padrão ao criar uma função; revoga
-- explicitamente para deixar o acesso restrito só a anon/authenticated.
revoke all on function public.salvar_resposta(uuid, uuid, uuid, text, numeric) from public;
grant execute on function public.salvar_resposta(uuid, uuid, uuid, text, numeric) to anon, authenticated;
