import { NextResponse } from "next/server";
import { buscarDadosRelatorio } from "@/lib/relatorio";
import { gerarPdfRelatorio } from "@/lib/relatorio-pdf";
import { enviarRelatorioPorEmail } from "@/lib/email";

// Envia o relatório (PDF anexado) por e-mail para o responsável do
// diagnóstico. Usado tanto pelo botão "Enviar e-mail" do admin (reenvio
// manual) quanto pelo envio automático disparado pela própria revisão do
// questionário ao finalizar (fluxo público, sem sessão de admin) — por
// isso não exige autenticação: mesmo modelo de confiança já usado no
// resto do fluxo público (posse do diagnosticoId). O destinatário é
// sempre o e-mail já cadastrado naquele diagnóstico, nunca um valor
// informado na requisição.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ diagnosticoId: string }> }
) {
  const { diagnosticoId } = await params;

  const dados = await buscarDadosRelatorio(diagnosticoId);
  if (!dados) {
    return NextResponse.json({ ok: false, erro: "Diagnóstico não encontrado." }, { status: 404 });
  }

  const destinatario = dados.empresa.email;
  if (!destinatario) {
    return NextResponse.json(
      { ok: false, erro: "Este diagnóstico não tem e-mail de responsável cadastrado." },
      { status: 422 }
    );
  }

  const pdfBuffer = await gerarPdfRelatorio(dados);
  const nomeEmpresa = dados.empresa.fantasia || dados.empresa.razaoSocial;

  const resultado = await enviarRelatorioPorEmail({
    para: destinatario,
    nomeResponsavel: dados.empresa.responsavel || "",
    nomeEmpresa,
    pdfBuffer,
  });

  if (!resultado.ok) {
    console.error(`[enviar-email] falha ao enviar relatório do diagnóstico ${diagnosticoId}:`, resultado.erro);
    return NextResponse.json({ ok: false, erro: resultado.erro }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    id: resultado.id,
    remetente: resultado.remetente,
    destinatario: resultado.destinatario,
  });
}
