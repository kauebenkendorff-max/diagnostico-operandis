-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708081034 | Nome remoto: add_iniciar_diagnostico_rpc
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- Esta é a primeira versão da RPC iniciar_diagnostico usada por
-- src/app/questionario/empresa/page.tsx. Foi substituída pela migration
-- 20260708105859 (fix_iniciar_diagnostico_upsert_cnpj), que é a versão
-- atualmente em produção. Mantida aqui só como registro histórico.
--
-- NÃO EXECUTAR MANUALMENTE nesta ordem sem também aplicar 20260708105859
-- em seguida, ou a função voltaria a uma versão sem upsert por CNPJ.
-- ============================================================

create or replace function public.iniciar_diagnostico(empresa jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  nova_empresa_id uuid;
  novo_diagnostico_id uuid;
begin
  insert into companies (
    razao_social, fantasia, cnpj, responsavel, cargo, telefone, whatsapp,
    email, funcionarios, cidade, estado, segmento, cnae, possui_sesmt
  )
  values (
    empresa->>'razao_social',
    empresa->>'fantasia',
    empresa->>'cnpj',
    empresa->>'responsavel',
    empresa->>'cargo',
    empresa->>'telefone',
    empresa->>'whatsapp',
    empresa->>'email',
    nullif(empresa->>'funcionarios','')::int,
    empresa->>'cidade',
    empresa->>'estado',
    empresa->>'segmento',
    empresa->>'cnae',
    coalesce(nullif(empresa->>'possui_sesmt',''),'nao')::sesmt_status
  )
  returning id into nova_empresa_id;

  insert into diagnostics (company_id, status)
  values (nova_empresa_id, 'em_andamento')
  returning id into novo_diagnostico_id;

  return novo_diagnostico_id;
end;
$$;

grant execute on function public.iniciar_diagnostico(jsonb) to anon, authenticated;
