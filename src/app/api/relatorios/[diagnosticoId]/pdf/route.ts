import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buscarDadosRelatorio } from "@/lib/relatorio";
import { gerarPdfRelatorio } from "@/lib/relatorio-pdf";

// Download do PDF pelo administrador. Protegido por sessão (mesma regra
// das páginas /admin: exige usuário autenticado) — os dados em si são
// buscados com o cliente service_role dentro de buscarDadosRelatorio, sem
// depender de RLS.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ diagnosticoId: string }> }
) {
  const { diagnosticoId } = await params;

  const supabaseSessao = await createClient();
  const {
    data: { user },
  } = await supabaseSessao.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const dados = await buscarDadosRelatorio(diagnosticoId);
  if (!dados) {
    return NextResponse.json({ error: "Diagnóstico não encontrado." }, { status: 404 });
  }

  const pdfBuffer = await gerarPdfRelatorio(dados);
  const nomeArquivo = `diagnostico-operandis-${(dados.empresa.fantasia || dados.empresa.razaoSocial || "relatorio")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nomeArquivo}"`,
    },
  });
}
