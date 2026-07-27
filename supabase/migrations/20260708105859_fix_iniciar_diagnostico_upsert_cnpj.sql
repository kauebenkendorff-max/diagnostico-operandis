-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708105859 | Nome remoto: fix_iniciar_diagnostico_upsert_cnpj
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- Esta é a definição ATUAL (confirmada por introspecção em 2026-07-26) da
-- RPC public.iniciar_diagnostico, usada por
-- src/app/questionario/empresa/page.tsx. Substitui a versão criada em
-- 20260708081034: agora faz upsert por CNPJ (on conflict) e reaproveita um
-- diagnóstico "em_andamento" existente da mesma empresa em vez de sempre
-- criar um novo.
--
-- Nunca seta questionnaire_id nem contabilidade (ambos ficam sempre NULL
-- nos diagnósticos criados por este fluxo) — achado já registrado na
-- auditoria.
--
-- NÃO EXECUTAR MANUALMENTE: já existe no banco remoto (CREATE OR REPLACE é
-- idempotente, mas o arquivo é mantido só como documentação).
-- ============================================================

CREATE OR REPLACE FUNCTION public.iniciar_diagnostico(empresa jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  nova_empresa_id uuid;
  novo_diagnostico_id uuid;
  diagnostico_existente_id uuid;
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
  on conflict (cnpj) do update set
    razao_social = excluded.razao_social,
    fantasia = excluded.fantasia,
    responsavel = excluded.responsavel,
    cargo = excluded.cargo,
    telefone = excluded.telefone,
    whatsapp = excluded.whatsapp,
    email = excluded.email,
    funcionarios = excluded.funcionarios,
    cidade = excluded.cidade,
    estado = excluded.estado,
    segmento = excluded.segmento,
    cnae = excluded.cnae,
    possui_sesmt = excluded.possui_sesmt
  returning id into nova_empresa_id;

  select id into diagnostico_existente_id
  from diagnostics
  where company_id = nova_empresa_id and status = 'em_andamento'
  order by inicio desc
  limit 1;

  if diagnostico_existente_id is not null then
    return diagnostico_existente_id;
  end if;

  insert into diagnostics (company_id, status)
  values (nova_empresa_id, 'em_andamento')
  returning id into novo_diagnostico_id;

  return novo_diagnostico_id;
end;
$function$;
