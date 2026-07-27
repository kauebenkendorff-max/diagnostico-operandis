-- ============================================================
-- MIGRAÇÃO JÁ APLICADA NO SUPABASE REMOTO (projeto diagnostico-operandis)
-- Versão remota: 20260708050035 | Nome remoto: seed_master_user
-- Capturada via auditoria somente-leitura em 2026-07-26 para alinhar o
-- repositório ao estado real do banco.
--
-- NÃO EXECUTAR MANUALMENTE: este arquivo documenta uma alteração que já
-- existe no banco remoto (cria/atualiza o usuário master original).
-- ============================================================

insert into public.users (id, nome, email, tipo)
values ('97da4667-f3ed-4dd8-b8d9-91c891c50801', 'Kaué', 'kaue.benkendorff@gmail.com', 'master')
on conflict (id) do update set tipo = 'master';
