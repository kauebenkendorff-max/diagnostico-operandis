import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Cliente com service_role — bypassa RLS. Uso exclusivo server-side (rotas
// de API, geração de relatório/PDF/e-mail). NUNCA importar em arquivo
// "use client": a env var não tem prefixo NEXT_PUBLIC_ e não é inlined no
// bundle do navegador, mas o import em código client ainda seria um erro
// de arquitetura.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}
