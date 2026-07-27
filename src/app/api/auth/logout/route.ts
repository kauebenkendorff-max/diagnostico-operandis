import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // Mesmo se o signOut falhar (ex: sessão já expirada), seguimos para o
    // redirect: o objetivo do usuário (sair) já é satisfeito pela ausência
    // de sessão válida a partir daqui.
  }
  // Status 303 é necessário aqui: o form de logout é um POST HTML puro
  // (sem JS), e o redirect padrão (307) faria o navegador reenviar um POST
  // para /login, que só responde a GET e retornaria 405.
  return NextResponse.redirect(new URL("/admin/login", request.url), 303);
}
