"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  condicaoSatisfeita,
  perguntaAninhadaDe,
  perguntasPrincipais,
  type RespostaValor,
} from "@/lib/questionario";
import type { Question } from "@/lib/types";

function formatarResposta(pergunta: Question, resposta: RespostaValor | undefined): string | null {
  if (!resposta) return null;

  if (pergunta.tipo === "multipla_escolha" && resposta.texto) {
    const textoPorId = new Map((pergunta.options ?? []).map((o) => [o.id, o.texto]));
    return resposta.texto
      .split(",")
      .filter(Boolean)
      .map((id) => textoPorId.get(id) ?? id)
      .join(", ");
  }
  if (pergunta.tipo === "escolha_unica" && resposta.option_id) {
    return pergunta.options?.find((o) => o.id === resposta.option_id)?.texto ?? resposta.option_id;
  }
  if ((pergunta.tipo === "escala" || pergunta.tipo === "slider") && resposta.nota !== undefined) {
    return pergunta.tipo === "slider" ? `${resposta.nota} / 10` : `${resposta.nota} / 5`;
  }
  if (resposta.texto) return resposta.texto;
  return null;
}

export default function RevisaoPage() {
  const params = useParams<{ diagnosticoId: string }>();
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [perguntas, setPerguntas] = useState<Question[]>([]);
  const [respostas, setRespostas] = useState<Record<string, RespostaValor>>({});

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      const supabase = createClient();

      const { data: qs } = await supabase
        .from("questions")
        .select("*, options(*)")
        .eq("ativa", true)
        .order("ordem", { ascending: true });
      if (cancelado) return;
      setPerguntas(qs ?? []);

      const { data: salvas } = await supabase.rpc("listar_respostas", {
        p_diagnostic_id: params.diagnosticoId,
      });
      if (cancelado) return;

      const mapa: Record<string, RespostaValor> = {};
      for (const a of salvas ?? []) {
        mapa[a.question_id] = {
          ...(a.option_id ? { option_id: a.option_id } : {}),
          ...(a.texto != null ? { texto: a.texto } : {}),
          ...(a.nota != null ? { nota: a.nota } : {}),
        };
      }
      setRespostas(mapa);
      setCarregando(false);
    }
    carregar();

    return () => {
      cancelado = true;
    };
  }, [params.diagnosticoId]);

  const perguntasPorId = useMemo(() => new Map(perguntas.map((p) => [p.id, p])), [perguntas]);
  const mains = useMemo(() => perguntasPrincipais(perguntas), [perguntas]);

  // Só perguntas principais cuja condição (se houver) está satisfeita, mais
  // o campo aninhado de cada uma quando também satisfeito. Mantém a
  // numeração 1..N das perguntas principais; o campo aninhado não recebe
  // número.
  const itensVisiveis = mains
    .filter((p) => !p.condicao || condicaoSatisfeita(p, respostas, perguntasPorId))
    .flatMap((p, i) => {
      const linhas: { pergunta: Question; numero: number | null }[] = [{ pergunta: p, numero: i + 1 }];
      const aninhada = perguntaAninhadaDe(p, perguntas);
      if (aninhada && condicaoSatisfeita(aninhada, respostas, perguntasPorId)) {
        linhas.push({ pergunta: aninhada, numero: null });
      }
      return linhas;
    });

  async function enviar() {
    setEnviando(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("diagnostics")
      .update({ status: "finalizado", fim: new Date().toISOString() })
      .eq("id", params.diagnosticoId);

    if (error) {
      setEnviando(false);
      alert("Erro ao enviar o diagnóstico. Tente novamente.");
      return;
    }

    // Envio do relatório por e-mail é disparado só depois do diagnóstico já
    // estar salvo como finalizado. Uma falha aqui (Resend fora do ar, etc.)
    // não deve impedir a navegação nem invalidar o diagnóstico — o admin
    // pode reenviar manualmente depois pelo botão "Enviar e-mail".
    fetch(`/api/relatorios/${params.diagnosticoId}/enviar-email`, { method: "POST" }).catch((e) => {
      console.error("[revisao] falha ao disparar envio automático de e-mail:", e);
    });

    router.push(`/questionario/${params.diagnosticoId}/conclusao`);
  }

  return (
    <main className="min-h-screen bg-secondary/30 px-6 py-16 flex justify-center">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Revisão</CardTitle>
          <CardDescription>
            Confira se todas as respostas foram preenchidas antes de enviar o diagnóstico.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {carregando ? (
            <p className="text-sm text-muted-foreground">Carregando respostas...</p>
          ) : (
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
              {itensVisiveis.map(({ pergunta, numero }) => {
                const valor = formatarResposta(pergunta, respostas[pergunta.id]);
                return (
                  <div key={pergunta.id} className="border-b border-border pb-3 last:border-0">
                    <p className="text-sm font-medium text-foreground">
                      {numero ? `${numero}. ` : ""}
                      {pergunta.titulo}
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {valor ?? <span className="italic">Sem resposta</span>}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            Ao enviar, o diagnóstico será marcado como finalizado e não poderá mais ser editado
            por aqui. A equipe Operandis irá analisar suas respostas e gerar o relatório completo.
          </p>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => router.back()}>
              Voltar e revisar
            </Button>
            <Button onClick={enviar} disabled={enviando || carregando}>
              {enviando ? "Enviando..." : "Enviar Diagnóstico"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
