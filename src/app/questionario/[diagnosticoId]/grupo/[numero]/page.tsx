"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { QuestionInput } from "@/components/questionario/question-input";
import { answerSchema } from "@/lib/validations";
import {
  ETAPAS_QUESTIONARIO,
  condicaoSatisfeita,
  perguntaAninhadaDe,
  perguntasPrincipais,
  type RespostaValor,
} from "@/lib/questionario";
import type { Question } from "@/lib/types";

type LinhaResposta = { diagnostic_id: string; question_id: string } & RespostaValor;

// Salva linhas de resposta via RPC (security definer) em vez de upsert
// direto na tabela. Motivo: mesmo com policies de INSERT e UPDATE
// permissivas, o Postgres exige visibilidade via SELECT para resolver
// tanto ON CONFLICT DO UPDATE quanto um UPDATE simples (ele usa a policy
// de SELECT para localizar a linha-alvo) — testado e confirmado. Como a
// policy de SELECT em answers é restrita a usuários internos, um UPDATE
// direto do cliente (mesmo sem ON CONFLICT) não encontra a linha e não
// atualiza nada, silenciosamente. A RPC salvar_resposta roda como dona da
// tabela (sem RLS) e faz o insert/update internamente.
async function salvarLinhas(
  supabase: ReturnType<typeof createClient>,
  linhas: LinhaResposta[]
): Promise<{ error: { message: string; code?: string } | null }> {
  for (const linha of linhas) {
    const { error } = await supabase.rpc("salvar_resposta", {
      p_diagnostic_id: linha.diagnostic_id,
      p_question_id: linha.question_id,
      p_option_id: linha.option_id ?? null,
      p_texto: linha.texto ?? null,
      p_nota: linha.nota ?? null,
    });
    if (error) return { error };
  }
  return { error: null };
}

// Fluxo: Empresa -> Etapa 1..6 -> Revisão -> Enviar
//
// O questionário hoje vive em uma única categoria no banco; a divisão em
// etapas (ETAPAS_QUESTIONARIO) é só de apresentação, calculada sobre a
// numeração de exibição das perguntas ATIVAS (1..15) — não existe mais
// indexação por categoria como antes.
export default function GrupoPage() {
  const params = useParams<{ diagnosticoId: string; numero: string }>();
  const router = useRouter();
  const numero = Number(params.numero);

  const [perguntas, setPerguntas] = useState<Question[]>([]);
  const [respostas, setRespostas] = useState<Record<string, RespostaValor>>({});
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      setCarregando(true);
      const supabase = createClient();

      // Só perguntas ativas aparecem para novos diagnósticos. Perguntas
      // desativadas continuam no banco (histórico), mas não são
      // carregadas aqui.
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

      if (salvas && salvas.length > 0) {
        const mapa: Record<string, RespostaValor> = {};
        for (const a of salvas) {
          mapa[a.question_id] = {
            ...(a.option_id ? { option_id: a.option_id } : {}),
            ...(a.texto != null ? { texto: a.texto } : {}),
            ...(a.nota != null ? { nota: a.nota } : {}),
          };
        }
        setRespostas(mapa);
      }

      setCarregando(false);
    }
    carregar();

    return () => {
      cancelado = true;
    };
  }, [params.diagnosticoId]);

  const perguntasPorId = useMemo(
    () => new Map(perguntas.map((p) => [p.id, p])),
    [perguntas]
  );
  const mains = useMemo(() => perguntasPrincipais(perguntas), [perguntas]);
  const numeroExibicaoPorId = useMemo(() => {
    const mapa = new Map<string, number>();
    mains.forEach((p, i) => mapa.set(p.id, i + 1));
    return mapa;
  }, [mains]);

  const totalEtapas = ETAPAS_QUESTIONARIO.length;
  const [inicioEtapa, fimEtapa] = ETAPAS_QUESTIONARIO[numero - 1] ?? [1, mains.length];
  const perguntasDaEtapa = mains.slice(inicioEtapa - 1, fimEtapa);

  const progresso = Math.round((numero / (totalEtapas + 1)) * 100); // +1 = etapa de revisão

  function respostaVazia(resp?: RespostaValor) {
    if (!resp) return true;
    const { option_id, texto, nota } = resp;
    return !option_id && !texto?.trim() && nota === undefined;
  }

  // Perguntas realmente visíveis nesta etapa: as principais do intervalo
  // cuja condição (se houver) já está satisfeita, mais o campo aninhado de
  // cada uma, se também satisfeito. Perguntas condicionais que ainda não
  // se aplicam (ex.: pergunta 13/14 com a 12 = Não) simplesmente não
  // entram aqui — não são exigidas nem reenviadas.
  function perguntasVisiveisDaEtapa(): Question[] {
    const visiveis: Question[] = [];
    for (const principal of perguntasDaEtapa) {
      if (principal.condicao && !condicaoSatisfeita(principal, respostas, perguntasPorId)) {
        continue;
      }
      visiveis.push(principal);
      const aninhada = perguntaAninhadaDe(principal, perguntas);
      if (aninhada && condicaoSatisfeita(aninhada, respostas, perguntasPorId)) {
        visiveis.push(aninhada);
      }
    }
    return visiveis;
  }

  // Monta as linhas de resposta apenas das perguntas VISÍVEIS da etapa
  // atual. Perguntas condicionais ocultas não entram aqui: isso preserva
  // qualquer resposta antiga já salva para elas (nunca fazemos DELETE),
  // só deixamos de reenviá-la e de exigi-la enquanto oculta.
  function linhasDoGrupo() {
    return perguntasVisiveisDaEtapa()
      .filter((p) => !respostaVazia(respostas[p.id]))
      .map((p) => ({
        diagnostic_id: params.diagnosticoId,
        question_id: p.id,
        ...respostas[p.id],
      }))
      .filter((linha) => answerSchema.safeParse(linha).success);
  }

  async function salvarEAvancar() {
    const visiveis = perguntasVisiveisDaEtapa();
    const pendentes = visiveis.filter(
      (p) => p.obrigatoria && respostaVazia(respostas[p.id])
    );
    if (pendentes.length > 0) {
      alert(
        `Responda as perguntas obrigatórias antes de continuar:\n\n${pendentes
          .map((p) => `• ${p.titulo}`)
          .join("\n")}`
      );
      return;
    }

    const supabase = createClient();
    const linhas = linhasDoGrupo();
    if (linhas.length > 0) {
      const { error } = await salvarLinhas(supabase, linhas);

      if (error) {
        alert("Erro ao salvar as respostas. Tente novamente.");
        return;
      }
    }

    if (numero >= totalEtapas) {
      const { error: erroStatus } = await supabase
        .from("diagnostics")
        .update({ status: "finalizado", fim: new Date().toISOString() })
        .eq("id", params.diagnosticoId);
      if (erroStatus) {
        alert("Suas respostas foram salvas, mas não foi possível avançar para a revisão. Tente novamente.");
        return;
      }
      router.push(`/questionario/${params.diagnosticoId}/revisao`);
    } else {
      router.push(`/questionario/${params.diagnosticoId}/grupo/${numero + 1}`);
    }
  }

  // Salva o que já foi preenchido (sem exigir obrigatórias) antes de
  // voltar, para não perder nada ao navegar para trás.
  async function voltar() {
    const supabase = createClient();
    const linhas = linhasDoGrupo();
    if (linhas.length > 0) {
      const { error } = await salvarLinhas(supabase, linhas);

      if (error) {
        alert("Não foi possível salvar as respostas deste grupo antes de voltar. Tente novamente.");
        return;
      }
    }
    router.push(
      numero > 1 ? `/questionario/${params.diagnosticoId}/grupo/${numero - 1}` : "/"
    );
  }

  if (carregando) {
    return <main className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando...</main>;
  }

  return (
    <main className="min-h-screen bg-secondary/30 px-6 py-12">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Etapa {numero} de {totalEtapas}</span>
            <span>
              Pergunta{fimEtapa > inicioEtapa ? "s" : ""} {inicioEtapa}
              {fimEtapa > inicioEtapa ? `–${fimEtapa}` : ""} de {mains.length}
            </span>
          </div>
          <Progress value={progresso} />
        </div>

        <motion.div
          key={numero}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          {perguntasDaEtapa.map((pergunta) => {
              // Pergunta condicional numerada (ex.: 13/14) cuja condição
              // ainda não foi satisfeita pela resposta atual da pergunta-pai:
              // não é exibida, não é exigida, não é reenviada.
              if (pergunta.condicao && !condicaoSatisfeita(pergunta, respostas, perguntasPorId)) {
                return null;
              }

              const numeroExibicao = numeroExibicaoPorId.get(pergunta.id);
              const campoAninhado = perguntaAninhadaDe(pergunta, perguntas);
              const aninhadaVisivel =
                !!campoAninhado && condicaoSatisfeita(campoAninhado, respostas, perguntasPorId);

              return (
                <div key={pergunta.id} className="rounded-2xl border border-border bg-card p-6 space-y-3">
                  <div>
                    {numeroExibicao && (
                      <p className="text-xs font-medium text-primary/70 uppercase tracking-wide mb-1">
                        Pergunta {numeroExibicao} de {mains.length}
                      </p>
                    )}
                    <p className="font-medium text-foreground">
                      {pergunta.titulo}
                      {pergunta.obrigatoria && <span className="text-destructive ml-1">*</span>}
                    </p>
                    {pergunta.descricao && (
                      <p className="text-sm text-muted-foreground">{pergunta.descricao}</p>
                    )}
                  </div>
                  <QuestionInput
                    question={pergunta}
                    value={respostas[pergunta.id] ?? {}}
                    onChange={(v) =>
                      setRespostas((prev) => ({ ...prev, [pergunta.id]: { ...prev[pergunta.id], ...v } }))
                    }
                  />

                  {campoAninhado && aninhadaVisivel && (
                    <div className="ml-1 pl-4 border-l-2 border-primary/25 space-y-2 pt-2">
                      <p className="text-sm font-medium text-foreground">
                        {campoAninhado.titulo}
                        {campoAninhado.obrigatoria && <span className="text-destructive ml-1">*</span>}
                      </p>
                      <QuestionInput
                        question={campoAninhado}
                        value={respostas[campoAninhado.id] ?? {}}
                        onChange={(v) =>
                          setRespostas((prev) => ({
                            ...prev,
                            [campoAninhado.id]: { ...prev[campoAninhado.id], ...v },
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })}

          {perguntasDaEtapa.length === 0 && (
            <p className="text-center text-muted-foreground py-12">
              Nenhuma pergunta cadastrada nesta etapa ainda.
            </p>
          )}
        </motion.div>

        <div className="flex justify-between pt-4">
          <Button variant="outline" onClick={voltar}>
            Voltar
          </Button>
          <Button onClick={salvarEAvancar}>
            {numero >= totalEtapas ? "Ir para Revisão" : "Salvar e Continuar"}
          </Button>
        </div>
      </div>
    </main>
  );
}
