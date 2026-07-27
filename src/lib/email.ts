import { Resend } from "resend";

// Envio de e-mail via Resend — sempre server-side (API routes). A API key
// nunca é exposta ao cliente (não tem prefixo NEXT_PUBLIC_).
//
// Remetente: até o domínio operandis.com.br ser verificado no Resend, usa
// o domínio de teste onboarding@resend.dev (funciona sem verificação, mas
// só entrega para o e-mail da própria conta Resend). Assim que o domínio
// for verificado, defina RESEND_FROM_EMAIL="Operandis <relatorios@operandis.com.br>"
// nas variáveis de ambiente — nenhuma alteração de código é necessária.
const REMETENTE_PADRAO = "Operandis <onboarding@resend.dev>";

function montarHtml(nomeResponsavel: string, nomeEmpresa: string): string {
  const responsavel = nomeResponsavel || "responsável";
  return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:0;background-color:#f3f6fb;font-family:Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f6fb;padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
            <tr>
              <td style="background-color:#124B91;padding:24px 32px;">
                <span style="display:inline-block;width:28px;height:28px;background-color:#ffffff;border-radius:8px;text-align:center;line-height:28px;color:#124B91;font-weight:bold;font-size:15px;vertical-align:middle;">O</span>
                <span style="color:#ffffff;font-size:18px;font-weight:bold;margin-left:10px;vertical-align:middle;">Operandis</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1f2937;">Olá, ${escapeHtml(responsavel)}.</p>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1f2937;">
                  Seu Diagnóstico de Saúde e Segurança do Trabalho foi concluído.
                </p>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1f2937;">
                  Preparamos um relatório com os resultados do diagnóstico realizado para
                  <strong>${escapeHtml(nomeEmpresa)}</strong>. O documento está anexado a este e-mail.
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#1f2937;">
                  Os resultados apresentados têm como objetivo auxiliar na identificação de oportunidades de
                  melhoria e apoiar sua empresa na gestão de Saúde e Segurança do Trabalho.
                </p>
                <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />
                <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#1f2937;">
                  Acesse nosso site e conheça nossas soluções:
                </p>
                <p style="margin:0 0 20px;">
                  <a href="https://www.operandis.com.br" style="color:#124B91;font-size:16px;font-weight:bold;text-decoration:none;">www.operandis.com.br</a>
                </p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#4b5563;font-style:italic;">
                  Somos a parceira de SST de confiança da sua Contabilidade.
                </p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#1f2937;">
                  Atenciosamente,<br />Equipe Operandis
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color:#f3f6fb;padding:16px 32px;text-align:center;">
                <p style="margin:0;font-size:11px;color:#6b7280;">Operandis · Consultoria em Segurança e Saúde do Trabalho</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function montarTexto(nomeResponsavel: string, nomeEmpresa: string): string {
  const responsavel = nomeResponsavel || "responsável";
  return [
    `Olá, ${responsavel}.`,
    "",
    "Seu Diagnóstico de Saúde e Segurança do Trabalho foi concluído.",
    "",
    `Preparamos um relatório com os resultados do diagnóstico realizado para ${nomeEmpresa}. O documento está anexado a este e-mail.`,
    "",
    "Os resultados apresentados têm como objetivo auxiliar na identificação de oportunidades de melhoria e apoiar sua empresa na gestão de Saúde e Segurança do Trabalho.",
    "",
    "Acesse nosso site e conheça nossas soluções:",
    "www.operandis.com.br",
    "",
    "Somos a parceira de SST de confiança da sua Contabilidade.",
    "",
    "Atenciosamente,",
    "Equipe Operandis",
  ].join("\n");
}

function escapeHtml(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

export async function enviarRelatorioPorEmail(params: {
  para: string;
  nomeResponsavel: string;
  nomeEmpresa: string;
  pdfBuffer: Buffer;
}): Promise<
  | { ok: true; id: string | undefined; remetente: string; destinatario: string }
  | { ok: false; erro: string }
> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, erro: "RESEND_API_KEY não configurada." };

  const resend = new Resend(apiKey);
  const remetente = process.env.RESEND_FROM_EMAIL || REMETENTE_PADRAO;

  try {
    const resultado = await resend.emails.send({
      from: remetente,
      to: params.para,
      subject: "Seu Diagnóstico de Saúde e Segurança do Trabalho | Operandis",
      html: montarHtml(params.nomeResponsavel, params.nomeEmpresa),
      text: montarTexto(params.nomeResponsavel, params.nomeEmpresa),
      attachments: [
        {
          filename: "diagnostico-operandis.pdf",
          content: params.pdfBuffer,
        },
      ],
    });

    if (resultado.error) {
      return { ok: false, erro: resultado.error.message };
    }
    return { ok: true, id: resultado.data?.id, remetente, destinatario: params.para };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "Erro desconhecido ao enviar e-mail." };
  }
}
