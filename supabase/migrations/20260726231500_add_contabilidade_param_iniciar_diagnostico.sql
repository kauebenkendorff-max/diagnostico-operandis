-- ============================================================
-- Adiciona parâmetro opcional p_contabilidade à RPC iniciar_diagnostico
-- Aplicada em 2026-07-26, etapa "atualização das perguntas".
--
-- Objetivo: permitir salvar diagnostics.contabilidade (coluna já existente,
-- criada pela migration 20260726220150) no momento da criação/reaproveitamento
-- do diagnóstico, sem alterar nenhum comportamento existente:
--
--   - upsert de companies por CNPJ: inalterado;
--   - reaproveitamento de diagnóstico "em_andamento" da mesma empresa: inalterado;
--   - assinatura antiga iniciar_diagnostico(empresa jsonb): deixa de existir
--     como overload separado (é preciso DROP explícito, porque Postgres trata
--     (jsonb) e (jsonb, text) como funções distintas — CREATE OR REPLACE
--     sozinho criaria uma segunda função ao invés de substituir a antiga).
--     O novo parâmetro tem DEFAULT NULL, então qualquer chamada antiga que
--     envie só {empresa: ...} continua funcionando sem mudança de contrato.
--
-- Não altera nenhuma linha de companies, diagnostics, answers ou questions.
-- ============================================================

drop function if exists public.iniciar_diagnostico(jsonb);

create or replace function public.iniciar_diagnostico(empresa jsonb, p_contabilidade text default null)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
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
    if p_contabilidade is not null then
      update diagnostics
      set contabilidade = p_contabilidade
      where id = diagnostico_existente_id;
    end if;
    return diagnostico_existente_id;
  end if;

  insert into diagnostics (company_id, status, contabilidade)
  values (nova_empresa_id, 'em_andamento', p_contabilidade)
  returning id into novo_diagnostico_id;

  return novo_diagnostico_id;
end;
$function$;

grant execute on function public.iniciar_diagnostico(jsonb, text) to anon, authenticated;
